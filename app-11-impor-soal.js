/* MY SEJARAH - Impor soal: tempel banyak soal + validasi
   Bagian 11 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // ================= IMPOR SOAL: tempel banyak soal + validasi otomatis =================
            const QSTART_A = /^\s*(?:(?:soal|no\.?|nomor)\s*)?(\d{1,3})\s*[\.\)\-:]\s*(.*)$/i;
            const QSTART_B = /^\s*soal\s*(?:no\.?\s*)?(\d{1,3})\s*[:\.\)]?\s*(.*)$/i;
            const OPT_RE = /^\s*[\(\[]?([A-Ea-e])[\)\]\.\:]\s*(.+)$/;
            const ANS_RE = /^\s*(?:jawaban|kunci|key|answer|ans|jwb|jawab)(?:\s+benar)?\s*[:=\-]\s*\(?\s*([A-Ea-e])\s*\)?(?![A-Za-z0-9])/i;
            const KEYHEAD_RE = /^\s*(?:kunci(?:\s+jawaban)?|jawaban|answer\s*key|answers?|key)\b\s*[:\-=]?\s*(.*)$/i;
            const EXPL_RE = /^\s*(?:pembahasan|penjelasan|alasan|explanation)\s*[:\-]/i;
            const NOISE_RE = /^\s*(?:tentu\b|berikut\b|baik[,!.\s]|oke\b|ok[,!.\s]|hai\b|halo\b|sure\b|here (?:are|is)\b|semoga\b|selamat (?:belajar|mengerjakan)|jika (?:anda|kamu|ada)\b|silakan\b|catatan\s*:|note\s*:)/i;
            const PAIR_SRC = '(\\d{1,3})\\s*[\\.\\)\\-:=]?\\s*\\(?([A-Ea-e])\\)?(?![A-Za-z0-9])';

            function allPairs(s) {
                const re = new RegExp(PAIR_SRC, 'g');
                const out = [];
                let m;
                while ((m = re.exec(s)) !== null) out.push([Number(m[1]), m[2].toUpperCase()]);
                return out;
            }
            function countPairs(s) { return allPairs(s).length; }
            function cleanQuizText(s) {
                return String(s || '').replace(/`+/g, '').replace(/\s+/g, ' ').replace(/^\s*(?:pertanyaan|soal)\s*[:\-]\s*/i, '').trim();
            }
            function parseOptionText(text) {
                let tx = String(text || '').replace(/\uFE0F/g, '').trim();
                let mark = false;
                if (/^[✅✔✓☑]\s*/.test(tx)) { mark = true; tx = tx.replace(/^[✅✔✓☑]\s*/, ''); }
                if (/\s*[✅✔✓☑]\s*$/.test(tx)) { mark = true; tx = tx.replace(/\s*[✅✔✓☑]\s*$/, ''); }
                const tagRe = /\s*[\(\[]\s*(?:benar|correct|kunci|jawaban)\s*[\)\]]\s*$/i;
                if (tagRe.test(tx)) { mark = true; tx = tx.replace(tagRe, ''); }
                if (/\*\s*$/.test(tx) || /^\*\s*/.test(tx)) { mark = true; tx = tx.replace(/\*+\s*$/, '').replace(/^\*+\s*/, ''); }
                return { text: tx.trim(), mark };
            }
            function splitInlineOptions(line, startCode) {
                const re = /(?:^|\s)[\(\[]?([A-Ea-e])[\)\]\.]\s+/g;
                const found = [];
                let m;
                while ((m = re.exec(line)) !== null) {
                    const lead = /^\s/.test(m[0]) ? 1 : 0;
                    found.push({ code: m[1].toUpperCase().charCodeAt(0), start: m.index + lead, end: re.lastIndex });
                }
                const seq = [];
                let expect = startCode;
                found.forEach((f) => { if (f.code === expect) { seq.push(f); expect++; } });
                if (seq.length < 2 || seq[0].code !== startCode) return null;
                return {
                    before: line.slice(0, seq[0].start).trim(),
                    opts: seq.map((f, i) => line.slice(f.end, i + 1 < seq.length ? seq[i + 1].start : line.length).trim())
                };
            }

            function evaluateImportItem(it, isEssay) {
                const issues = [];
                const add = (level, msg) => issues.push({ level, msg });
                if (!it.q || it.q.length < 5) add('error', 'Teks soal kosong atau terlalu pendek.');
                else if (it.q.length < 12) add('warn', 'Teks soal sangat pendek. Pastikan tidak terpotong.');
                if (!isEssay) {
                    const opts = it.opts || [];
                    if (opts.length < 2) add('error', 'Hanya ' + opts.length + ' pilihan jawaban terdeteksi (minimal 2).');
                    else if (opts.length < 4) add('warn', 'Hanya ' + opts.length + ' pilihan jawaban terdeteksi.');
                    if (opts.some((o) => !o)) add('error', 'Ada pilihan jawaban yang kosong.');
                    const norm = opts.map((o) => String(o || '').toLowerCase().replace(/\s+/g, ' '));
                    if (new Set(norm).size !== norm.length) add('warn', 'Ada dua pilihan jawaban yang isinya sama persis.');
                    if (!it.ans) add('error', 'Kunci jawaban tidak ditemukan. Pilih kuncinya di kolom kanan.');
                    else if (it.ans.charCodeAt(0) - 65 >= opts.length) add('error', 'Kunci ' + it.ans + ' menunjuk pilihan yang tidak ada.');
                    if (it.conflict) add('warn', 'Sumber kunci tidak sama (' + it.conflict + '). Dipakai: ' + (it.ans || '-') + '. Mohon cek.');
                }
                if (it.dupOf) add('warn', 'Soal ini mirip/ganda dengan soal nomor ' + it.dupOf + '.');
                it.issues = issues;
                return it;
            }

            function parseQuizPaste(raw, isEssay) {
                const notes = [];
                const text = String(raw || '').replace(/\r\n?/g, '\n').replace(/[\u00A0\u2007\u202F]/g, ' ').replace(/[\u200B-\u200D\uFEFF]/g, '');
                const lines = text.split('\n').map((l) => l.replace(/\t/g, ' ').replace(/\s+$/, ''));
                const strip = (l) => l.replace(/\*\*|__/g, '');

                // 1) Blok kunci jawaban di akhir teks (mis. "Kunci Jawaban: 1.A 2.C 3.B")
                const keyMap = {};
                let qLines = lines;
                for (let i = 0; i < lines.length; i++) {
                    const m = KEYHEAD_RE.exec(strip(lines[i]));
                    if (!m) continue;
                    const rest = (m[1] || '').trim();
                    if (/^\(?[A-Ea-e]\)?(?![A-Za-z0-9])/.test(rest) && countPairs(rest) < 2) continue; // "Jawaban: B" milik satu soal
                    const blockLines = [rest].concat(lines.slice(i + 1).map(strip)).filter((x) => x.trim());
                    const pairLines = blockLines.filter((x) => countPairs(x) > 0).length;
                    const pairs = allPairs(blockLines.join('\n'));
                    if (pairs.length >= 2 && pairLines / blockLines.length >= 0.6) {
                        pairs.forEach((pr) => { if (keyMap[pr[0]] === undefined) keyMap[pr[0]] = pr[1]; });
                        qLines = lines.slice(0, i);
                        notes.push('Kunci jawaban di akhir teks dikenali (' + Object.keys(keyMap).length + ' nomor).');
                        break;
                    }
                }

                // 2) Soal tanpa nomor: pisahkan berdasarkan baris kosong
                const hasNumbered = qLines.some((l) => { const s = strip(l); return QSTART_A.test(s) || QSTART_B.test(s); });
                if (!hasNumbered) {
                    const groups = [];
                    let g = [];
                    qLines.forEach((l) => {
                        if (!l.trim()) { if (g.length) { groups.push(g); g = []; } } else g.push(l);
                    });
                    if (g.length) groups.push(g);
                    qLines = [];
                    groups.forEach((grp, gi) => {
                        qLines.push((gi + 1) + '. ' + grp[0].trim());
                        grp.slice(1).forEach((x) => qLines.push(x));
                    });
                    if (groups.length) notes.push('Soal tidak bernomor. Dipisahkan berdasarkan baris kosong.');
                }

                // 3) Baca soal satu per satu
                const items = [];
                let cur = null;
                let preamble = 0;
                let noise = 0;
                let lastNum = 0;
                const pushCur = () => { if (cur) { items.push(cur); cur = null; } };
                qLines.forEach((rawLine) => {
                    const bold = /\*\*|__/.test(rawLine);
                    const line = strip(rawLine).replace(/^\s*[•▪◦●]\s+/, '').replace(/^\s*-\s+(?=[\(\[]?[A-Ea-e][\)\]\.\:]\s)/, '');
                    if (!line.trim()) return;
                    if (/^\s*(?:#{1,6}\s|[-_=*]{3,}\s*$)/.test(line)) return;
                    const qm = QSTART_A.exec(line) || QSTART_B.exec(line);
                    if (qm) {
                        const num = Number(qm[1]);
                        const looksQ = /[?？]\s*$|\.{3}\s*$|…\s*$|:\s*$/.test((qm[2] || '').trim());
                        const accept = !cur || (isEssay ? (num === lastNum + 1 || num === 1) : (cur.opts.length >= 2 || (num === lastNum + 1 && looksQ)));
                        if (accept) {
                            pushCur();
                            lastNum = num;
                            cur = { num, stem: (qm[2] || '').trim(), opts: [], marks: [], bold: [], inlineAns: '', skip: false };
                            return;
                        }
                    }
                    if (!cur) { preamble += 1; return; }
                    const am = ANS_RE.exec(line);
                    if (am) { cur.inlineAns = am[1].toUpperCase(); return; }
                    if (EXPL_RE.test(line)) { cur.skip = true; return; }
                    if (cur.skip) return;
                    if (NOISE_RE.test(line) && cur.opts.length) { noise += 1; return; }
                    if (isEssay) { cur.stem += ' ' + line.trim(); return; }
                    const startCode = 65 + cur.opts.length;
                    const inl = splitInlineOptions(line, startCode);
                    if (inl) {
                        if (inl.before) {
                            if (cur.opts.length) cur.opts[cur.opts.length - 1] += ' ' + inl.before;
                            else cur.stem += ' ' + inl.before;
                        }
                        inl.opts.forEach((o) => {
                            const po = parseOptionText(o);
                            cur.opts.push(po.text);
                            cur.marks.push(po.mark);
                            cur.bold.push(false);
                        });
                        return;
                    }
                    const om = OPT_RE.exec(line);
                    if (om && om[1].toUpperCase().charCodeAt(0) === startCode && cur.opts.length < 5) {
                        const po = parseOptionText(om[2]);
                        cur.opts.push(po.text);
                        cur.marks.push(po.mark);
                        cur.bold.push(bold);
                        return;
                    }
                    if (cur.opts.length) cur.opts[cur.opts.length - 1] += ' ' + line.trim();
                    else cur.stem += ' ' + line.trim();
                });
                pushCur();

                // 4) Rapikan teks & tentukan kunci jawaban dari berbagai sumber
                const seenStems = {};
                const out = items.map((it) => {
                    const q = cleanQuizText(it.stem);
                    const opts = isEssay ? [] : it.opts.map(cleanQuizText);
                    let ans = '';
                    let conflict = '';
                    let source = '';
                    if (!isEssay) {
                        const srcs = [];
                        if (it.inlineAns) srcs.push({ s: 'baris Jawaban', l: it.inlineAns });
                        const mk = it.marks.map((m, i) => (m ? i : -1)).filter((i) => i >= 0);
                        if (mk.length === 1) srcs.push({ s: 'tanda pada pilihan', l: String.fromCharCode(65 + mk[0]) });
                        const bd = it.bold.map((m, i) => (m ? i : -1)).filter((i) => i >= 0);
                        if (bd.length === 1 && it.opts.length > 1) srcs.push({ s: 'cetak tebal', l: String.fromCharCode(65 + bd[0]) });
                        if (keyMap[it.num]) srcs.push({ s: 'kunci di akhir', l: keyMap[it.num] });
                        if (srcs.length) {
                            ans = srcs[0].l;
                            source = srcs[0].s;
                            if (srcs.some((x) => x.l !== ans)) conflict = srcs.map((x) => x.s + '=' + x.l).join(', ');
                        }
                        if (mk.length > 1) conflict = (conflict ? conflict + '; ' : '') + 'lebih dari satu pilihan bertanda benar';
                    }
                    const norm = q.toLowerCase();
                    const item = { num: it.num, q, opts, ans, source, conflict, dupOf: seenStems[norm] || 0, issues: [] };
                    if (norm && !seenStems[norm]) seenStems[norm] = it.num;
                    return item;
                });

                if (preamble) notes.push(preamble + ' baris di awal teks (bukan soal) diabaikan.');
                if (noise) notes.push(noise + ' baris pengantar/penutup (misalnya "Semoga membantu") dibuang.');
                const nums = out.map((x) => x.num);
                const dupNums = Array.from(new Set(nums.filter((n, i) => nums.indexOf(n) !== i)));
                if (dupNums.length) notes.push('Nomor soal ganda: ' + dupNums.join(', ') + '.');
                const orphan = Object.keys(keyMap).map(Number).filter((n) => !nums.includes(n));
                if (orphan.length) notes.push('Kunci untuk nomor ' + orphan.join(', ') + ' tidak punya soal pasangannya.');
                out.forEach((it) => evaluateImportItem(it, isEssay));
                return { items: out, notes };
            }
            window.parseQuizPaste = parseQuizPaste;

            let importDraft = [];
            let importNotes = [];
            let importIsEssay = false;
            let importAnalyzed = false;

            function importGlobalNotes() {
                const notes = importNotes.slice();
                const withAns = importDraft.filter((x) => x.ans);
                if (!importIsEssay && withAns.length >= 8) {
                    const cnt = {};
                    withAns.forEach((x) => { cnt[x.ans] = (cnt[x.ans] || 0) + 1; });
                    const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
                    if (cnt[top] / withAns.length >= 0.7) {
                        notes.push('Kunci jawaban didominasi huruf ' + top + ' (' + Math.round(cnt[top] * 100 / withAns.length) + '%). Pastikan kuncinya benar.');
                    }
                }
                return notes;
            }
            function renderImportPreview() {
                const box = document.getElementById('import-preview');
                if (!box) return;
                if (!importAnalyzed) { box.innerHTML = ''; return; }
                if (importDraft.length === 0) {
                    box.innerHTML = '<div class="theme-card border rounded-xl p-3 font-bold text-red-700">Tidak ada soal yang terdeteksi. Pastikan setiap soal diawali nomor (1., 2., ...) dan pilihan diawali A., B., C., D.</div>';
                    return;
                }
                const stat = (it) => it.issues.some((x) => x.level === 'error') ? 'error' : it.issues.length ? 'warn' : 'ok';
                const nOk = importDraft.filter((x) => stat(x) === 'ok').length;
                const nWarn = importDraft.filter((x) => stat(x) === 'warn').length;
                const nErr = importDraft.filter((x) => stat(x) === 'error').length;
                let html = '<div class="theme-card border rounded-xl p-3 font-black">Terdeteksi ' + importDraft.length + ' soal: ' +
                    '<span class="text-emerald-700">' + nOk + ' siap</span> • <span class="text-amber-700">' + nWarn + ' perlu dicek</span> • <span class="text-red-700">' + nErr + ' perlu diperbaiki</span></div>';
                const gn = importGlobalNotes();
                if (gn.length) html += '<div class="theme-card border rounded-xl p-3 space-y-1 font-semibold">' + gn.map((n) => '<div>• ' + escapeHtml(n) + '</div>').join('') + '</div>';
                html += importDraft.map((it, i) => {
                    const st = stat(it);
                    const badge = st === 'ok' ? '<span class="bg-emerald-500/20 text-emerald-800 px-2 py-0.5 rounded-full font-black">✅ Siap</span>'
                        : st === 'warn' ? '<span class="bg-amber-500/20 text-amber-800 px-2 py-0.5 rounded-full font-black">⚠️ Periksa</span>'
                        : '<span class="bg-red-500/20 text-red-800 px-2 py-0.5 rounded-full font-black">❌ Perbaiki</span>';
                    const optsHtml = importIsEssay ? '' : '<div class="grid sm:grid-cols-2 gap-1">' + it.opts.map((o, oi) => {
                        const L = String.fromCharCode(65 + oi);
                        return '<div class="theme-card border rounded-lg px-2 py-1 ' + (it.ans === L ? 'ring-2 ring-emerald-500 font-black' : 'font-semibold') + '"><b>' + L + '.</b> ' + escapeHtml(o) + '</div>';
                    }).join('') + '</div>';
                    const sel = importIsEssay ? '' : '<select onchange="window.importSetAnswer(' + i + ', this.value)" class="theme-card border rounded-lg px-2 py-1 font-black"><option value="">(pilih kunci)</option>' +
                        it.opts.map((o, oi) => { const L = String.fromCharCode(65 + oi); return '<option value="' + L + '"' + (it.ans === L ? ' selected' : '') + '>Kunci ' + L + '</option>'; }).join('') + '</select>';
                    const issues = it.issues.map((x) => '<div class="' + (x.level === 'error' ? 'text-red-700' : 'text-amber-800') + ' font-semibold">' + (x.level === 'error' ? '❌ ' : '⚠️ ') + escapeHtml(x.msg) + '</div>').join('');
                    return '<div class="theme-card border rounded-xl p-3 space-y-2">' +
                        '<div class="flex flex-wrap items-center justify-between gap-2"><div class="flex items-center gap-2"><span class="font-black">No. ' + it.num + '</span>' + badge +
                        (it.source ? '<span class="theme-muted text-[11px] font-semibold">kunci dari: ' + escapeHtml(it.source) + '</span>' : '') + '</div>' +
                        '<div class="flex items-center gap-2">' + sel + '<button type="button" onclick="window.importRemove(' + i + ')" class="text-red-700 font-black px-2">Hapus</button></div></div>' +
                        '<div class="font-bold">' + escapeHtml(it.q) + '</div>' + optsHtml + issues + '</div>';
                }).join('');
                html += '<div class="flex flex-wrap gap-2 pt-1">' +
                    (nErr ? '<button type="button" onclick="window.importRemoveBad()" class="theme-card border px-4 py-2 rounded-xl font-black text-red-700">Hapus ' + nErr + ' soal bermasalah</button>' : '') +
                    '<button type="button" ' + (nErr ? 'disabled ' : '') + 'onclick="window.importApply()" class="' + (nErr ? 'opacity-50 cursor-not-allowed ' : '') + 'bg-emerald-700 hover:bg-emerald-600 text-white px-4 py-2 rounded-xl font-black">' +
                    (nErr ? 'Perbaiki dulu soal bermasalah' : 'Gunakan ' + importDraft.length + ' Soal Ini') + '</button></div>';
                box.innerHTML = html;
            }
            window.importAnalyze = () => {
                const raw = document.getElementById('import-paste-text').value || '';
                if (raw.trim().length < 10) return window.showToast('Tempel dulu soal-soalnya di kotak.');
                importIsEssay = document.getElementById('tugas-tipe-select').value === 'ESSAY';
                const res = parseQuizPaste(raw, importIsEssay);
                importDraft = res.items;
                importNotes = res.notes;
                importAnalyzed = true;
                renderImportPreview();
            };
            window.importClear = () => {
                document.getElementById('import-paste-text').value = '';
                importDraft = [];
                importNotes = [];
                importAnalyzed = false;
                renderImportPreview();
            };
            window.importSetAnswer = (i, v) => {
                const it = importDraft[i];
                if (!it) return;
                it.ans = v;
                it.source = v ? 'dipilih manual' : '';
                it.conflict = '';
                evaluateImportItem(it, importIsEssay);
                renderImportPreview();
            };
            window.importRemove = (i) => {
                importDraft.splice(i, 1);
                renderImportPreview();
            };
            window.importRemoveBad = () => {
                importDraft = importDraft.filter((it) => !it.issues.some((x) => x.level === 'error'));
                renderImportPreview();
            };
            window.importApply = () => {
                if (!importDraft.length) return;
                if (importDraft.some((it) => it.issues.some((x) => x.level === 'error'))) return window.showToast('Masih ada soal bermasalah. Perbaiki atau hapus dulu.');
                const items = importDraft.slice(0, 100);
                if (importDraft.length > 100) window.showToast('Hanya 100 soal pertama yang dimasukkan (batas per tugas).');
                document.getElementById('tugas-tipe-select').value = importIsEssay ? 'ESSAY' : 'PG';
                document.getElementById('tugas-jumlah-input').value = String(items.length);
                if (!importIsEssay) document.getElementById('tugas-bobot-input').value = String(Math.round((100 / items.length) * 100) / 100);
                window.renderQuizBuilderQuestions();
                items.forEach((it, i) => {
                    const qEl = document.getElementById('qb_q_' + i);
                    if (qEl) qEl.value = it.q;
                    if (!importIsEssay) {
                        ['a', 'b', 'c', 'd', 'e'].forEach((l, idx) => {
                            const el = document.getElementById('qb_' + l + '_' + i);
                            if (el) el.value = it.opts[idx] || '';
                        });
                        const ansEl = document.getElementById('qb_ans_' + i);
                        if (ansEl) ansEl.value = it.ans || 'A';
                    }
                });
                window.updateMaxScoreHint();
                document.getElementById('quiz-builder-questions-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                window.showToast(items.length + ' soal dimasukkan ke formulir. Periksa lagi lalu klik Simpan & Terbitkan.');
            };


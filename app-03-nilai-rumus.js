/* MY SEJARAH - Kolom tugas per kelas, rumus nilai, tab Penilaian guru, tempel dari Excel, salin/ekspor
   Bagian 3 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // ================= KOLOM TUGAS PER KELAS & RUMUS NILAI =================
            const DEFAULT_WEIGHTS = { tugas: 30, uts: 35, uas: 35 };   // bobot bawaan (persen); bisa diubah guru
            function wOf(k) {
                const w = state.weights;
                const v = w && typeof w === 'object' && w[k] !== undefined && w[k] !== null && w[k] !== '' ? Number(w[k]) : NaN;
                return Number.isNaN(v) ? DEFAULT_WEIGHTS[k] : v;
            }
            const GRADE_WEIGHTS = {
                get tugas() { return wOf('tugas'); },
                get uts() { return wOf('uts'); },
                get uas() { return wOf('uas'); }
            };

            function classCols(cid) {
                const e = state.gradeColumnsByClass && state.gradeColumnsByClass[cid];
                if (e && typeof e === 'object') {
                    const l = e.list;
                    if (Array.isArray(l)) return l;
                    if (l && typeof l === 'object') return Object.keys(l).sort((a, b) => Number(a) - Number(b)).map((k) => l[k]);
                    return [];
                }
                return Array.isArray(state.gradeColumns) ? state.gradeColumns : [];   // turunan dari daftar lama
            }
            function setClassCols(cid, arr) {
                if (!state.gradeColumnsByClass) state.gradeColumnsByClass = {};
                state.gradeColumnsByClass[cid] = { v: 1, list: arr.slice() };
            }
            function addColumnToClass(cid, col) {
                const cols = classCols(cid);
                if (!cols.includes(col)) setClassCols(cid, cols.concat([col]));
            }
            function addColumnToClasses(col, jenjang) {
                state.classes.forEach((c) => {
                    if ((c.jenjang === 'X' || c.jenjang === 'XI') && (!jenjang || jenjang === 'ALL' || c.jenjang === jenjang)) addColumnToClass(c.id, col);
                });
            }
            function quizColumnsForJenjang(j) {
                const out = [];
                state.tugas.forEach((t) => {
                    if ((!t.jenjang || t.jenjang === 'ALL' || t.jenjang === j) && !asArr(t.classes).length) {
                        const k = tugasColKey(t);
                        if (!out.includes(k)) out.push(k);
                    }
                });
                return out;
            }
            function numOrNull(raw) {
                if (raw === undefined || raw === null || raw === '') return null;
                const v = parseFloat(raw);
                return Number.isNaN(v) ? null : v;
            }
            function gradeFieldOrder(cid) {
                return classCols(cid || state.currentClassId).map((_, i) => 'c' + i).concat(['uts', 'uas', 'diversi']);
            }
            // Kosong = tidak ada tugas (tidak dihitung). Angka 0 = dikerjakan tapi nilainya 0 (dihitung).
            function taskStats(cid, rec) {
                const cols = classCols(cid);
                const vals = [];
                cols.forEach((c) => {
                    const v = numOrNull(rec && rec.cols ? rec.cols[c] : null);
                    if (v !== null) vals.push(v);
                });
                return { n: vals.length, total: cols.length, avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null };
            }
            function gradeResult(cid, rec) {
                const ts = taskStats(cid, rec);
                const uts = numOrNull(rec.uts);
                const uas = numOrNull(rec.uas);
                const parts = [];
                if (ts.avg !== null) parts.push([ts.avg, GRADE_WEIGHTS.tugas]);
                if (uts !== null) parts.push([uts, GRADE_WEIGHTS.uts]);
                if (uas !== null) parts.push([uas, GRADE_WEIGHTS.uas]);
                const wsum = parts.reduce((a, p) => a + p[1], 0);
                const base = wsum > 0 ? parts.reduce((a, p) => a + p[0] * p[1], 0) / wsum : 0;
                const bonus = parseFloat(rec.diversi) || 0;
                const hasAny = parts.length > 0 || bonus > 0;
                const akhir = hasAny ? Math.max(0, Math.min(100, Math.round((base + bonus) * 10) / 10)) : 0;
                const predikat = !hasAny ? '-' : akhir >= 90 ? 'A' : akhir >= 80 ? 'B' : akhir >= 70 ? 'C' : 'D';
                const provisional = hasAny && (ts.avg === null || uts === null || uas === null);
                return { avg: ts.avg, n: ts.n, total: ts.total, akhir, predikat, provisional, bonus };
            }
            function fmtAvg(r) {
                return r.avg === null ? '-' : String(Math.round(r.avg * 10) / 10);
            }
            function fmtAvgSub(r) {
                return r.avg === null ? '' : r.n + ' dari ' + r.total;
            }

            function gradeInput(fk, row, key, value) {
                return '<input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" data-grid="1" data-row="' + row + '" data-fk="' + fk +
                    '" data-key="' + escapeHtml(key) + '" value="' + escapeHtml(value === undefined || value === null ? '' : value) +
                    '" oninput="window.onGradeInput(this)" onchange="window.flushGradeSave()" onkeydown="window.gradeKeydown(event, this)" onpaste="window.gradePaste(event, this)" onfocus="this.select()" ' +
                    'class="theme-input border rounded-xl px-2 py-1.5 w-16 text-center font-bold">';
            }

            function renderGuruPenilaianTab() {
                syncClassDropdowns();
                const cid = state.currentClassId;
                const list = state.students[cid] || [];
                const cols = classCols(cid);
                const container = document.getElementById('penilaian-table-container');

                let html = `<table class="w-full text-left"><thead><tr class="border-b theme-border theme-muted uppercase text-[11px]">
                    <th class="py-3 px-2">NO</th>
                    <th class="py-3 px-2">NAMA SISWA</th>
                    ${cols.map((col, cIdx) => `
                        <th class="py-3 px-2 text-center">
                            <span>${escapeHtml(col)}</span>
                            <button type="button" onclick="window.removeGradeColumn(${cIdx})" class="ml-1 text-red-700 font-black">×</button>
                        </th>
                    `).join('')}
                    <th class="py-3 px-2 text-center">RATA² TUGAS<div class="normal-case font-semibold text-[10px]">(${GRADE_WEIGHTS.tugas}%)</div></th>
                    <th class="py-3 px-2 text-center">UTS<div class="normal-case font-semibold text-[10px]">(${GRADE_WEIGHTS.uts}%)</div></th>
                    <th class="py-3 px-2 text-center">UAS<div class="normal-case font-semibold text-[10px]">(${GRADE_WEIGHTS.uas}%)</div></th>
                    <th class="py-3 px-2 text-center">DIVERSI<div class="normal-case font-semibold text-[10px]">(+ / − poin)</div></th>
                    <th class="py-3 px-2 text-center">AKHIR</th>
                    <th class="py-3 px-2 text-center">% HADIR<div class="normal-case font-semibold text-[10px]">(presensi)</div></th>
                    <th class="py-3 px-2 text-center">PREDIKAT</th>
                </tr></thead><tbody class="divide-y theme-border">`;

                studentsSorted(list).forEach(({ s, idx: i }, n) => {
                    const key = `${cid}_${s.username}`;
                    const rec = state.grades[key] || { cols: {}, uts: '', uas: '', diversi: '' };
                    const rc = rec.cols || {};
                    const res = gradeResult(cid, { cols: rc, uts: rec.uts, uas: rec.uas, diversi: rec.diversi });

                    html += `<tr>
                        <td class="py-3 px-2 font-bold">${n + 1}</td>
                        <td class="py-3 px-2 font-black">${escapeHtml(s.name)}</td>
                        ${cols.map((c, ci) => `
                            <td class="py-3 px-2 text-center">${gradeInput('c' + ci, i, key, rc[c])}</td>
                        `).join('')}
                        <td class="py-3 px-2 text-center font-black"><span id="gavg-${i}">${fmtAvg(res)}</span><div id="gavgsub-${i}" class="text-[10px] theme-muted font-semibold">${fmtAvgSub(res)}</div></td>
                        <td class="py-3 px-2 text-center">${gradeInput('uts', i, key, rec.uts)}</td>
                        <td class="py-3 px-2 text-center">${gradeInput('uas', i, key, rec.uas)}</td>
                        <td class="py-3 px-2 text-center">
                            <div class="inline-flex items-center gap-1">
                                <button type="button" onclick="window.incrementDiversi('${escapeHtml(key)}', -1)" title="Kurangi 1 poin" class="theme-pill border px-2 py-1 rounded-lg text-[11px] font-black text-red-700 hover:opacity-80">−1</button>
                                ${gradeInput('diversi', i, key, rec.diversi)}
                                <button type="button" onclick="window.incrementDiversi('${escapeHtml(key)}', 1)" title="Tambah 1 poin" class="theme-pill border px-2 py-1 rounded-lg text-[11px] font-black text-emerald-700 hover:opacity-80">+1</button>
                                <button type="button" onclick="window.openDiversiModal('${escapeHtml(key)}', ${i})" title="Atur poin, alasan, dan lihat riwayat" class="theme-pill border px-2 py-1 rounded-lg text-[11px] font-black hover:opacity-80">±</button>
                            </div>
                        </td>
                        <td id="gakhir-${i}" class="py-3 px-2 text-center font-black text-emerald-700">${res.akhir}${res.provisional ? '*' : ''}</td>
                        <td id="gatt-${i}" class="py-3 px-2 text-center">${attChipHtml(cid, s.username)}</td>
                        <td id="gpred-${i}" class="py-3 px-2 text-center font-black">${res.predikat}</td>
                    </tr>`;
                });

                html += `</tbody></table>`;
                container.innerHTML = html;
                renderNilaiAkhir();
                renderPublishNilai();
                renderBobotUI();
            }

            // ---- simpan otomatis & navigasi dengan Enter ----
            let gradeSaveTimer = null;
            let gradeDirty = false;
            let pasteUndo = [];
            function setGradeStatus(txt, cls) {
                const el = document.getElementById('grade-save-status');
                if (el) { el.textContent = txt; el.className = 'text-[11px] font-bold ' + (cls || 'theme-muted'); }
            }
            function scheduleGradeSave() {
                gradeDirty = true;
                setGradeStatus('Menyimpan...', 'text-amber-700');
                clearTimeout(gradeSaveTimer);
                gradeSaveTimer = setTimeout(() => window.flushGradeSave(), 900);
            }
            window.flushGradeSave = () => {
                clearTimeout(gradeSaveTimer);
                if (!gradeDirty) return;
                gradeDirty = false;
                persistAll(true);
                const d = new Date();
                const p = (n) => String(n).padStart(2, '0');
                setGradeStatus('Tersimpan otomatis ' + p(d.getHours()) + ':' + p(d.getMinutes()), 'text-emerald-700');
            };
            function refreshGradeRow(row, rec) {
                const r = gradeResult(state.currentClassId, { cols: rec.cols || {}, uts: rec.uts, uas: rec.uas, diversi: rec.diversi });
                const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
                set('gakhir-' + row, String(r.akhir) + (r.provisional ? '*' : ''));
                set('gpred-' + row, r.predikat);
                set('gavg-' + row, fmtAvg(r));
                set('gavgsub-' + row, fmtAvgSub(r));
            }
            // Mengubah satu isian; mengembalikan nilai lama
            function setGradeValue(key, fk, v) {
                if (!state.grades[key]) state.grades[key] = { cols: {}, uts: '', uas: '', diversi: '' };
                const rec = state.grades[key];
                if (!rec.cols) rec.cols = {};
                const m = /^c(\d+)$/.exec(fk);
                if (m) {
                    const col = classCols(state.currentClassId)[Number(m[1])];
                    if (col === undefined) return { old: undefined, col: undefined, skip: true };
                    const old = rec.cols[col];
                    rec.cols[col] = v;
                    return { old, col };
                }
                const old = rec[fk];
                rec[fk] = v;
                return { old, col: null };
            }
            window.onGradeInput = (el) => {
                const isDiv = el.getAttribute('data-fk') === 'diversi';
                const rawIn = String(el.value || '').replace(/,/g, '.');
                const neg = isDiv && /^\s*[-\u2212\u2013]/.test(rawIn);
                let v = rawIn.replace(/[^0-9.]/g, '');
                const dot = v.indexOf('.');
                if (dot >= 0) v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, '');
                if (neg) v = '-' + v;
                if (v !== el.value) el.value = v;
                const key = el.getAttribute('data-key');
                setGradeValue(key, el.getAttribute('data-fk'), v);
                refreshGradeRow(el.getAttribute('data-row'), state.grades[key]);
                scheduleGradeSave();
            };
            window.gradeKeydown = (ev, el) => {
                const k = ev.key;
                if (k !== 'Enter' && k !== 'ArrowDown' && k !== 'ArrowUp') return;
                ev.preventDefault();
                const up = k === 'ArrowUp' || (k === 'Enter' && ev.shiftKey);
                const row = Number(el.getAttribute('data-row'));
                const fk = el.getAttribute('data-fk');
                window.flushGradeSave();
                const target = document.querySelector('input[data-grid="1"][data-fk="' + fk + '"][data-row="' + (up ? row - 1 : row + 1) + '"]');
                if (target) {
                    target.focus();
                    if (target.select) target.select();
                } else if (k === 'Enter' && !up) {
                    window.showToast('Itu siswa terakhir. Nilai sudah tersimpan.');
                }
            };

            // ---- tempel dari Excel ----
            function parsePasteMatrix(text) {
                const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
                while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
                return lines.map((l) => l.split('\t'));
            }
            function cleanPasteCell(raw) {
                return String(raw === undefined || raw === null ? '' : raw).trim().replace(/^"+|"+$/g, '').trim().replace(/%$/, '').trim();
            }
            // Sel kosong dilewati (tidak menghapus nilai lama). Sel bukan angka & angka > 100 (selain Diversi) dilewati.
            function applyGradeMatrix(matrix, startRow, startFieldIdx) {
                const cid = state.currentClassId;
                const list = state.students[cid] || [];
                const order = gradeFieldOrder(cid);
                let applied = 0, skippedText = 0, skippedBig = 0, extraRows = 0, extraCols = 0;
                const undo = [];
                const touched = new Set();
                matrix.forEach((cells, ri) => {
                    const r = startRow + ri;
                    if (r >= list.length) { extraRows++; return; }
                    cells.forEach((raw, ci) => {
                        const txt = cleanPasteCell(raw);
                        const fi = startFieldIdx + ci;
                        if (fi >= order.length) { if (txt !== '') extraCols++; return; }
                        if (txt === '') return;
                        const v = txt.replace(/,/g, '.');
                        const fk = order[fi];
                        if (!(fk === 'diversi' ? /^-?\d+(\.\d+)?$/ : /^\d+(\.\d+)?$/).test(v)) { skippedText++; return; }
                        if (fk !== 'diversi' && parseFloat(v) > 100) { skippedBig++; return; }
                        const key = cid + '_' + list[r].username;
                        const res = setGradeValue(key, fk, v);
                        if (res.skip) return;
                        undo.push({ key, fk, col: res.col, old: res.old });
                        applied++;
                        touched.add(r);
                    });
                });
                return { applied, skippedText, skippedBig, extraRows, extraCols, undo, rows: touched.size };
            }
            function finishPaste(res, focusRow, focusFk) {
                const msg = [];
                if (res.applied === 0) {
                    msg.push('Tidak ada nilai yang bisa ditempel. Pastikan yang disalin berupa angka.');
                } else {
                    msg.push('Berhasil menempel ' + res.applied + ' nilai pada ' + res.rows + ' siswa.');
                    pasteUndo = res.undo;
                    document.getElementById('btn-undo-paste')?.classList.remove('hidden');
                    renderGuruPenilaianTab();
                    scheduleGradeSave();
                    if (focusFk) {
                        const t = document.querySelector('input[data-grid="1"][data-fk="' + focusFk + '"][data-row="' + focusRow + '"]');
                        if (t) t.focus();
                    }
                }
                if (res.skippedText) msg.push(res.skippedText + ' sel bukan angka dilewati.');
                if (res.skippedBig) msg.push(res.skippedBig + ' nilai di atas 100 dilewati.');
                if (res.extraRows) msg.push(res.extraRows + ' baris melebihi jumlah siswa diabaikan.');
                if (res.extraCols) msg.push(res.extraCols + ' kolom melebihi tabel diabaikan.');
                window.showToast(msg.join(' '));
            }
            window.gradePaste = (ev, el) => {
                const cd = ev.clipboardData || window.clipboardData;
                const text = cd ? cd.getData('text') : '';
                if (!text || !/[\t\n\r]/.test(text.trim())) return;   // satu nilai biasa: perilaku normal
                ev.preventDefault();
                const row = Number(el.getAttribute('data-row'));
                const fk = el.getAttribute('data-fk');
                const startIdx = gradeFieldOrder().indexOf(fk);
                finishPaste(applyGradeMatrix(parsePasteMatrix(text), row, startIdx), row, fk);
            };
            window.undoGradePaste = () => {
                if (!pasteUndo.length) return;
                pasteUndo.forEach((u) => {
                    const rec = state.grades[u.key];
                    if (!rec) return;
                    const old = u.old === undefined || u.old === null ? '' : u.old;
                    if (u.col) { if (!rec.cols) rec.cols = {}; rec.cols[u.col] = old; } else rec[u.fk] = old;
                });
                const n = pasteUndo.length;
                pasteUndo = [];
                document.getElementById('btn-undo-paste')?.classList.add('hidden');
                renderGuruPenilaianTab();
                scheduleGradeSave();
                window.showToast('Tempel terakhir dibatalkan (' + n + ' nilai dikembalikan).');
            };

            window.openGradePaste = () => {
                const cid = state.currentClassId;
                const labels = classCols(cid).concat(['UTS', 'UAS', 'DIVERSI']);
                document.getElementById('gp-col').innerHTML = labels.map((l, i) => '<option value="' + i + '">' + escapeHtml(l) + '</option>').join('');
                document.getElementById('gp-text').value = '';
                document.getElementById('gp-preview').innerHTML = '';
                document.getElementById('modal-grade-paste').classList.remove('hidden');
            };
            window.closeGradePaste = () => {
                document.getElementById('modal-grade-paste').classList.add('hidden');
            };
            window.onGradePasteInput = () => {
                const matrix = parsePasteMatrix(document.getElementById('gp-text').value);
                const prev = document.getElementById('gp-preview');
                if (!matrix.length) { prev.innerHTML = ''; return; }
                const cid = state.currentClassId;
                const list = state.students[cid] || [];
                const maxCols = matrix.reduce((a, r) => Math.max(a, r.length), 0);
                let html = '<div class="font-black">Terbaca ' + matrix.length + ' baris × ' + maxCols + ' kolom. Siswa di kelas ini: ' + list.length + '.</div>';
                if (matrix.length !== list.length) html += '<div class="text-amber-800 font-bold">⚠️ Jumlah baris (' + matrix.length + ') tidak sama dengan jumlah siswa (' + list.length + '). Periksa urutannya agar nilai tidak bergeser.</div>';
                html += '<div class="theme-muted font-semibold">Pratinjau 5 baris pertama:</div>' + matrix.slice(0, 5).map((r, i) =>
                    '<div>' + (i + 1) + '. ' + escapeHtml(list[i] ? list[i].name : '(tidak ada siswa)') + ' ← ' + escapeHtml(r.map((x) => cleanPasteCell(x) || '(kosong)').join(' | ')) + '</div>').join('');
                prev.innerHTML = html;
            };
            window.applyGradePasteModal = () => {
                const matrix = parsePasteMatrix(document.getElementById('gp-text').value);
                if (!matrix.length) return window.showToast('Tempel dulu nilai dari Excel di kotak.');
                const startIdx = Number(document.getElementById('gp-col').value) || 0;
                window.closeGradePaste();
                finishPaste(applyGradeMatrix(matrix, 0, startIdx), 0, gradeFieldOrder()[startIdx]);
            };

            // ---- salin tabel & ekspor ----
            function buildGradesRows(cidArg) {
                const cid = cidArg || state.currentClassId;
                const cols = classCols(cid);
                const rows = [['NO', 'NAMA SISWA', ...cols, 'RATA-RATA TUGAS', 'UTS', 'UAS', 'DIVERSI', 'NILAI AKHIR', 'KEHADIRAN (%)', 'PREDIKAT', 'KETERANGAN']];
                studentsSorted(state.students[cid]).forEach(({ s }, idx) => {
                    const rec = state.grades[`${cid}_${s.username}`] || { cols: {}, uts: '', uas: '', diversi: '' };
                    const res = gradeResult(cid, { cols: rec.cols || {}, uts: rec.uts, uas: rec.uas, diversi: rec.diversi });
                    const att = attendanceStats(cid, s.username);
                    rows.push([
                        idx + 1,
                        s.name,
                        ...cols.map((c) => (rec.cols && rec.cols[c] !== undefined && rec.cols[c] !== null) ? rec.cols[c] : ''),
                        res.avg === null ? '' : Math.round(res.avg * 10) / 10,
                        rec.uts ?? '',
                        rec.uas ?? '',
                        rec.diversi ?? '',
                        res.akhir,
                        att.pct === null ? '' : att.pct,
                        res.predikat,
                        res.provisional ? 'sementara' : ''
                    ]);
                });
                return rows;
            }
                        window.copyGradesTable = async () => {
                const tsv = buildGradesRows().map((r) => r.join('\t')).join('\n');
                try {
                    await navigator.clipboard.writeText(tsv);
                    window.showToast('Tabel disalin. Tempel di Excel dengan Ctrl+V.');
                } catch (e) {
                    try {
                        const ta = document.createElement('textarea');
                        ta.value = tsv;
                        document.body.appendChild(ta);
                        ta.select();
                        document.execCommand('copy');
                        ta.remove();
                        window.showToast('Tabel disalin. Tempel di Excel dengan Ctrl+V.');
                    } catch (e2) {
                        window.showToast('Penyalinan ditolak browser. Gunakan tombol Ekspor Excel.');
                    }
                }
            };

            window.addGradeColumn = () => {
                window.openDialog('Tambah Kolom Tugas', 'Masukkan nama kolom penilaian baru untuk kelas ini:', true, (val) => {
                    if (!val) return;
                    const up = safeKey(val).toUpperCase();
                    if (!up) return;
                    if (classCols(state.currentClassId).includes(up)) return window.showToast('Kolom itu sudah ada di kelas ini.');
                    addColumnToClass(state.currentClassId, up);
                    persistAll(true);
                    renderGuruPenilaianTab();
                });
            };

            window.removeGradeColumn = (idx) => {
                const cid = state.currentClassId;
                const col = classCols(cid)[idx];
                if (col === undefined) return;
                window.openDialog('Hapus Kolom?', 'Hapus kolom "' + col + '" dari kelas ini? Kolom di kelas lain tidak berubah, dan nilai di kolom ini tidak akan tampil lagi.', false, () => {
                    setClassCols(cid, classCols(cid).filter((_, i) => i !== idx));
                    persistAll(true);
                    renderGuruPenilaianTab();
                });
            };

            window.incrementDiversi = (key, delta) => {
                const dlt = (delta === undefined || delta === null || Number.isNaN(Number(delta))) ? 1 : Number(delta);
                if (!state.grades[key]) state.grades[key] = { cols: {}, uts: '', uas: '', diversi: '' };
                const rec = state.grades[key];
                if (!rec.cols) rec.cols = {};
                rec.diversi = Math.round(((parseFloat(rec.diversi) || 0) + dlt) * 100) / 100;
                logDiversi(key, dlt, '', '');
                const el = document.querySelector('input[data-grid="1"][data-fk="diversi"][data-key="' + key + '"]');
                if (el) {
                    el.value = String(rec.diversi);
                    refreshGradeRow(el.getAttribute('data-row'), rec);
                }
                persistAll(true);
                setGradeStatus('Tersimpan otomatis', 'text-emerald-700');
            };

            window.saveAllGrades = () => {
                gradeDirty = false;
                clearTimeout(gradeSaveTimer);
                persistAll(true);
                setGradeStatus('Tersimpan', 'text-emerald-700');
                window.showToast('Semua nilai & poin diversi berhasil disimpan.');
            };

            window.exportGradesExcel = () => {
                if (!window.XLSX) return window.showToast('Library Excel belum siap.');
                const cid = state.currentClassId;
                if (!cid) return window.showToast('Pilih kelas dulu.');
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(buildGradesRows(cid)), 'Penilaian');
                XLSX.writeFile(wb, `Penilaian_${cid}.xlsx`);
            };
            window.exportGradesAll = () => {
                if (!window.XLSX) return window.showToast('Library Excel belum siap.');
                const classes = exportClasses();
                if (!classes.length) return window.showToast('Belum ada kelas.');
                const used = new Set();
                const wb = XLSX.utils.book_new();
                classes.forEach((c) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(buildGradesRows(c.id)), safeSheetName(c.name, used)));
                XLSX.writeFile(wb, 'Penilaian_Semua_Kelas.xlsx');
                window.showToast('Nilai ' + classes.length + ' kelas diekspor (satu sheet per kelas).');
            };

            // TAB 4: Materi Sejarah
            function renderGuruMateriTab() {
                const fbox = document.getElementById('guru-materi-filter');
                if (fbox) fbox.innerHTML = filterPills(materiFilter, 'window.setMateriFilter');
                const box = document.getElementById('guru-materi-list');
                if (!box) return;
                const babNum = (b) => parseInt(String(b || '').replace(/\D+/g, ''), 10) || 0;
                const items = state.materi.filter((m) => matchesJenjang(m.jenjang || 'ALL', materiFilter)).slice().sort((a, b) => babNum(a.bab) - babNum(b.bab));
                box.innerHTML = items.length === 0
                    ? '<div class="theme-card border rounded-3xl p-6 text-center text-xs theme-muted font-bold">Belum ada materi untuk pilihan jenjang ini.</div>'
                    : items.map((m) => {
                        const link = safeLink(m.link);
                        return `
                    <div class="theme-card border rounded-3xl p-4 space-y-2 shadow-sm">
                        <div class="flex items-start justify-between gap-2">
                            <div>
                                <span class="text-[10px] font-black theme-pill border px-2.5 py-0.5 rounded-full">${escapeHtml(m.bab)} • ${escapeHtml(jenjangLabel(m.jenjang))}</span>
                                <h4 class="font-black text-sm mt-1">${escapeHtml(m.title)}</h4>
                                <p class="text-xs theme-muted">${escapeHtml(m.desc)}</p>
                            </div>
                            <div class="flex items-center gap-3 shrink-0">
                                <button type="button" onclick="window.openEditMateri(${m.id})" class="text-xs font-black theme-pill border px-3 py-1 rounded-xl">Edit</button>
                                <button type="button" onclick="window.deleteMateri(${m.id})" class="text-red-700 text-xs font-bold">Hapus</button>
                            </div>
                        </div>
                        ${link ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer" class="inline-block theme-pill border px-3 py-1 rounded-xl text-[11px] font-black">Buka Link</a>` : ''}
                        <div class="space-y-1.5">${fileChipsHtml(m)}</div>
                    </div>`;
                    }).join('');
            }

            window.addMateriItem = async () => {
                if (materiUploading) return;
                const bab = document.getElementById('materi-bab-select').value;
                const jenjang = document.getElementById('materi-jenjang-select').value;
                const title = (document.getElementById('materi-title-input').value || '').trim();
                const desc = (document.getElementById('materi-desc-input').value || '').trim();
                const link = (document.getElementById('materi-link-input').value || '').trim();
                if (!title) return window.showToast('Judul materi wajib diisi.');
                if (link && !safeLink(link)) return window.showToast('Link harus diawali http:// atau https://');

                const files = pendingMateriFiles.slice();
                const modes = pendingMateriModes.slice();
                const metas = [];
                const btn = document.getElementById('btn-add-materi');
                if (files.length) {
                    if (!firebaseConfig.databaseUrl || !cloudReady) {
                        return window.showToast('Belum terhubung ke Firebase. Muat ulang halaman lalu coba lagi.');
                    }
                    materiUploading = true;
                    if (btn) btn.textContent = 'Mengunggah file...';
                    try {
                        for (let i = 0; i < files.length; i++) {
                            window.showToast('Mengunggah ' + (i + 1) + ' dari ' + files.length + ': ' + files[i].name);
                            const prepared = await prepareMateriFile(files[i]);
                            if (prepared.size > MATERI_MAX_FILE) throw new Error('toobig:' + files[i].name);
                            const fid = 'f' + Date.now().toString(36) + '_' + i + Math.random().toString(36).slice(2, 7);
                            await uploadFileToCloud(fid, prepared);
                            metas.push({ id: fid, name: prepared.name, size: prepared.size, mode: isViewableExt(fileExt(prepared.name)) ? (modes[i] || 'both') : 'download' });
                        }
                    } catch (e) {
                        metas.forEach((m) => deleteFileFromCloud(m.id));
                        materiUploading = false;
                        if (btn) btn.textContent = '+ Terbitkan Materi';
                        const big = /^toobig:/.test(String(e && e.message));
                        return window.showToast(big ? 'Ukuran file terlalu besar (maksimal 8 MB).' : 'Gagal mengunggah file. Periksa internet dan Rules Firebase, lalu coba lagi.');
                    }
                    materiUploading = false;
                    if (btn) btn.textContent = '+ Terbitkan Materi';
                }

                if (window.MateriDrive) window.MateriDrive.takePending('new').forEach((d) => metas.push(d));
                state.materi.unshift({ id: Date.now(), bab, jenjang, title, desc, link, files: metas });
                document.getElementById('materi-title-input').value = '';
                document.getElementById('materi-desc-input').value = '';
                document.getElementById('materi-link-input').value = '';
                pendingMateriFiles = [];
                pendingMateriModes = [];
                renderPendingMateriFiles();
                persistAll(true);
                renderGuruMateriTab();
                window.showToast('Materi diterbitkan' + (metas.length ? ' beserta ' + metas.length + ' file.' : '.'));
            };

            window.deleteMateri = (id) => {
                const m = state.materi.find((x) => x.id === id);
                if (!m) return;
                window.openDialog('Hapus Materi?', 'Hapus materi "' + m.title + '" beserta file lampirannya?', false, () => {
                    (m.files || []).forEach((f) => deleteFileFromCloud(f.id));
                    state.materi = state.materi.filter((x) => x.id !== id);
                    persistAll(true);
                    renderGuruMateriTab();
                    window.showToast('Materi dihapus.');
                });
            };


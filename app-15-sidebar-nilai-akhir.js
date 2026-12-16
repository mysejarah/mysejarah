/* MY SEJARAH - Sidebar, pencarian global, diversi +/-, Nilai Asli/Akhir (katrol), publikasi UTS/UAS, jadwal, tugas per kelas, pemberitahuan
   Bagian 15 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // =====================================================================
            // ===== BATCH FITUR BARU: sidebar, pencarian, katrol & nilai akhir,
            // ===== publikasi UTS/UAS, diversi +/-, jadwal, tugas per kelas, pemberitahuan
            // =====================================================================
            function asArr(v) {
                if (Array.isArray(v)) return v.filter((x) => x !== null && x !== undefined);
                if (v && typeof v === 'object') return Object.keys(v).sort((a, b) => Number(a) - Number(b)).map((k) => v[k]).filter((x) => x !== null && x !== undefined);
                return [];
            }
            function fmtNum(n) {
                if (n === null || n === undefined || Number.isNaN(Number(n))) return '';
                return String(Math.round(Number(n) * 10) / 10);
            }
            function predOf(v) { return v >= 90 ? 'A' : v >= 80 ? 'B' : v >= 70 ? 'C' : 'D'; }

            // ---------- Sidebar ----------
            const SB_KEY = 'MY_SEJARAH_SB_COLLAPSED_V1';
            function sbIsMobile() { return window.matchMedia('(max-width: 1023.98px)').matches; }
            window.toggleSidebar = () => {
                if (sbIsMobile()) {
                    document.body.classList.toggle('sb-mobile-open');
                } else {
                    const c = document.body.classList.toggle('sb-collapsed');
                    try { localStorage.setItem(SB_KEY, c ? '1' : '0'); } catch (e) {}
                }
            };
            window.sbCloseMobile = () => { document.body.classList.remove('sb-mobile-open'); };
            window.sbAfterTab = () => {
                window.sbCloseMobile();
                if (sbIsMobile()) { try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) {} }
            };
            function initSidebar() {
                try { if (localStorage.getItem(SB_KEY) === '1') document.body.classList.add('sb-collapsed'); } catch (e) {}
                document.querySelectorAll('.sb-nav > button, .sb-foot > button').forEach((b) => {
                    const l = b.querySelector('.sb-lbl');
                    if (l) b.title = l.textContent.trim();
                });
                window.addEventListener('resize', () => { if (!sbIsMobile()) document.body.classList.remove('sb-mobile-open'); });
                document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { window.sbCloseMobile(); window.gsClose(); } });
                document.addEventListener('click', (e) => {
                    const w = document.getElementById('gs-wrap');
                    if (w && !w.contains(e.target)) window.gsClose();
                });
            }

            // ---------- Pencarian global ----------
            let gsList = [];
            function gsGoClass(c) {
                guruJenjang = c.jenjang === 'XI' ? 'XI' : 'X';
                state.currentClassId = c.id;
            }
            function tabLabelOf(prefix, id) {
                const l = document.querySelector('#' + prefix + '-tab-' + id + ' .sb-lbl');
                return l ? l.textContent.trim() : id;
            }
            function gsBuild() {
                const sess = state.activeSession;
                const items = [];
                if (!sess) return items;
                if (sess.role === 'guru') {
                    ['beranda', 'kelas', 'online', 'absensi', 'penilaian', 'jadwal', 'materi', 'tugas', 'poin', 'bacaan', 'pesan', 'profil'].forEach((id) => {
                        items.push({ k: 'Menu', label: tabLabelOf('g', id), sub: 'Buka halaman', run: () => window.switchGuruTab(id) });
                    });
                    classesSorted(state.classes.filter((c) => c.jenjang === 'X' || c.jenjang === 'XI')).forEach((c) => {
                        items.push({ k: 'Kelas', label: c.name, sub: (state.students[c.id] || []).length + ' siswa', run: () => { gsGoClass(c); window.switchGuruTab('kelas'); } });
                        (state.students[c.id] || []).forEach((s) => {
                            items.push({ k: 'Siswa', label: s.name, sub: c.name + (s.registered ? ' • @' + s.username : ' • belum mendaftar'), run: () => { gsGoClass(c); window.switchGuruTab('kelas'); } });
                        });
                    });
                    (state.materi || []).forEach((m) => items.push({ k: 'Materi', label: m.title || '', sub: (m.bab || '') + ' • ' + jenjangLabel(m.jenjang), run: () => window.switchGuruTab('materi') }));
                    (state.tugas || []).forEach((t) => items.push({ k: 'Tugas', label: t.title || '', sub: tugasTargetLabel(t), run: () => window.switchGuruTab('tugas') }));
                    asArr(state.announcements).forEach((a) => items.push({ k: 'Pengumuman', label: String(a.text || '').slice(0, 70), sub: annTargetLabel(a), run: () => window.switchGuruTab('pesan') }));
                    asArr(state.books).forEach((b) => items.push({ k: 'Bacaan', label: b.title || b.judul || '', sub: 'Perpustakaan', run: () => window.switchGuruTab('bacaan') }));
                } else {
                    const cls = state.classes.find((c) => c.id === sess.cid);
                    const jen = cls ? cls.jenjang : 'XI';
                    ['beranda', 'materi', 'tugas', 'game', 'info', 'jadwal', 'kontak', 'perpus'].filter((id) => jen !== 'XII' || ['beranda', 'materi', 'game', 'perpus'].includes(id)).forEach((id) => {
                        items.push({ k: 'Menu', label: tabLabelOf('s', id), sub: 'Buka halaman', run: () => window.switchSiswaTab(id) });
                    });
                    (state.materi || []).filter((m) => materiVisibleFor(m, jen)).forEach((m) => {
                        items.push({ k: 'Materi', label: m.title || '', sub: m.bab || '', run: () => { if (m.bab) state.selectedBab = m.bab; window.switchSiswaTab('materi'); } });
                    });
                    (state.tugas || []).filter((t) => jen !== 'XII' && tugasAppliesTo(t, sess.cid)).forEach((t) => {
                        items.push({ k: 'Tugas', label: t.title || '', sub: t.type === 'PG' ? 'Pilihan ganda' : 'Essay', run: () => window.switchSiswaTab('tugas') });
                    });
                    asArr(state.books).filter((b) => jenjangOkForBook(b, jen)).forEach((b) => {
                        items.push({ k: 'Bacaan', label: b.title || b.judul || '', sub: 'Perpustakaan', run: () => window.switchSiswaTab('perpus') });
                    });
                }
                return items;
            }
            window.gsToggleMobile = () => {
                const box = document.getElementById('gs-box');
                if (!box) return;
                const hdr = document.querySelector('header');
                box.style.top = (hdr ? hdr.offsetHeight : 64) + 'px';
                const open = box.classList.toggle('gs-open');
                if (open) setTimeout(() => document.getElementById('gs-input')?.focus(), 30);
                else window.gsClose();
            };
            window.gsClose = () => {
                document.getElementById('gs-results')?.classList.add('hidden');
                if (sbIsMobile() || window.innerWidth < 768) document.getElementById('gs-box')?.classList.remove('gs-open');
            };
            window.gsInput = () => {
                const inp = document.getElementById('gs-input');
                const res = document.getElementById('gs-results');
                if (!inp || !res) return;
                const q = (inp.value || '').trim().toLowerCase();
                if (!q) { res.classList.add('hidden'); return; }
                const words = q.split(/\s+/).filter(Boolean);
                const scored = [];
                gsBuild().forEach((it) => {
                    const hay = (it.label + ' ' + (it.sub || '') + ' ' + it.k).toLowerCase();
                    if (!words.every((w) => hay.includes(w))) return;
                    const lab = String(it.label).toLowerCase();
                    let sc = 0;
                    if (lab === q) sc += 100;
                    if (lab.startsWith(q)) sc += 50; else if (lab.includes(q)) sc += 20;
                    if (it.k === 'Menu') sc += 5;
                    scored.push({ it, sc });
                });
                scored.sort((a, b) => b.sc - a.sc);
                gsList = scored.slice(0, 12).map((x) => x.it);
                res.classList.remove('hidden');
                res.className = 'theme-card border rounded-2xl shadow-2xl max-h-[70vh] overflow-y-auto z-50';
                res.innerHTML = gsList.length === 0
                    ? '<div class="px-4 py-4 text-xs font-bold theme-muted">Tidak ditemukan. Coba kata lain.</div>'
                    : gsList.map((it, i) => '<button type="button" onclick="window.gsPick(' + i + ')" class="w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 border-b theme-border">' +
                        '<span class="text-[10px] font-black theme-pill border rounded-full px-2 py-0.5 shrink-0 mt-0.5">' + escapeHtml(it.k) + '</span>' +
                        '<span class="min-w-0"><span class="block text-xs font-black truncate">' + escapeHtml(it.label) + '</span>' +
                        (it.sub ? '<span class="block text-[11px] theme-muted font-semibold truncate">' + escapeHtml(it.sub) + '</span>' : '') + '</span></button>').join('');
            };
            window.gsKey = (ev) => {
                if (ev.key === 'Enter') { ev.preventDefault(); if (gsList.length) window.gsPick(0); }
                else if (ev.key === 'Escape') window.gsClose();
            };
            window.gsPick = (i) => {
                const it = gsList[i];
                if (!it) return;
                const inp = document.getElementById('gs-input');
                if (inp) inp.value = '';
                window.gsClose();
                try { it.run(); } catch (e) {}
                lucide.createIcons();
            };

            // ---------- Diversi + / - dengan riwayat ----------
            function logDiversi(key, d, why, note) {
                if (!state.diversiLog || typeof state.diversiLog !== 'object') state.diversiLog = {};
                const arr = asArr(state.diversiLog[key]).slice();
                arr.unshift({ d: Number(d), why: why || '', note: note || '', t: Date.now() });
                state.diversiLog[key] = arr.slice(0, 60);
            }
            let dvKey = '';
            let dvRow = -1;
            let dvSign = 1;
            function studentNameByKey(key) {
                const i = key.indexOf('_');
                const cid = i >= 0 ? key.slice(0, i) : '';
                const u = i >= 0 ? key.slice(i + 1) : key;
                const s = (state.students[cid] || []).find((x) => x.username === u);
                return s ? s.name : u;
            }
            function renderDiversiModal() {
                const rec = state.grades[dvKey] || {};
                const total = parseFloat(rec.diversi) || 0;
                document.getElementById('dv-name').textContent = studentNameByKey(dvKey);
                document.getElementById('dv-total').textContent = (total > 0 ? '+' : '') + String(Math.round(total * 100) / 100);
                document.getElementById('dv-sign-plus').className = 'py-2 rounded-xl text-xs font-black ' + (dvSign > 0 ? 'bg-emerald-600 text-white' : 'theme-input border');
                document.getElementById('dv-sign-minus').className = 'py-2 rounded-xl text-xs font-black ' + (dvSign < 0 ? 'bg-red-600 text-white' : 'theme-input border');
                const log = asArr(state.diversiLog && state.diversiLog[dvKey]);
                document.getElementById('dv-history').innerHTML = log.length === 0
                    ? '<div class="theme-muted font-semibold">Belum ada riwayat perubahan.</div>'
                    : log.map((e) => '<div class="flex items-start justify-between gap-2 border-b theme-border pb-1.5"><div><div class="font-black ' + (Number(e.d) < 0 ? 'text-red-700' : 'text-emerald-700') + '">' +
                        (Number(e.d) > 0 ? '+' : '') + escapeHtml(String(e.d)) + (e.why ? ' • ' + escapeHtml(e.why) : '') + '</div>' +
                        (e.note ? '<div class="theme-muted font-semibold">' + escapeHtml(e.note) + '</div>' : '') + '</div>' +
                        '<div class="text-[10px] theme-muted font-bold shrink-0">' + escapeHtml(formatDateTime(e.t)) + '</div></div>').join('');
            }
            window.openDiversiModal = (key, row) => {
                dvKey = key;
                dvRow = Number(row);
                dvSign = -1;
                document.getElementById('dv-amount').value = '';
                document.getElementById('dv-note').value = '';
                document.getElementById('dv-why').value = 'Membolos';
                renderDiversiModal();
                document.getElementById('modal-diversi').classList.remove('hidden');
            };
            window.closeDiversiModal = () => { document.getElementById('modal-diversi').classList.add('hidden'); };
            window.dvSetSign = (s) => { dvSign = s; renderDiversiModal(); };
            window.dvQuick = (n) => {
                dvSign = n < 0 ? -1 : 1;
                document.getElementById('dv-amount').value = String(Math.abs(n));
                renderDiversiModal();
            };
            window.applyDiversiModal = () => {
                const raw = String(document.getElementById('dv-amount').value || '').replace(',', '.').replace(/[^0-9.]/g, '');
                const mag = parseFloat(raw);
                if (!mag || Number.isNaN(mag)) return window.showToast('Isi jumlah poin dulu.');
                const delta = dvSign * mag;
                if (!state.grades[dvKey]) state.grades[dvKey] = { cols: {}, uts: '', uas: '', diversi: '' };
                const rec = state.grades[dvKey];
                if (!rec.cols) rec.cols = {};
                rec.diversi = Math.round(((parseFloat(rec.diversi) || 0) + delta) * 100) / 100;
                logDiversi(dvKey, delta, document.getElementById('dv-why').value, (document.getElementById('dv-note').value || '').trim().slice(0, 80));
                const el = document.querySelector('input[data-grid="1"][data-fk="diversi"][data-key="' + dvKey + '"]');
                if (el) { el.value = String(rec.diversi); refreshGradeRow(el.getAttribute('data-row'), rec); }
                persistAll(true);
                document.getElementById('dv-amount').value = '';
                document.getElementById('dv-note').value = '';
                renderDiversiModal();
                renderNilaiAkhir();
                window.showToast('Diversi ' + (delta > 0 ? 'ditambah ' : 'dikurangi ') + Math.abs(delta) + ' poin.');
            };

            // ---------- Nilai Asli / Nilai Akhir (katrol) / Publikasi ----------
            let nilaiSub = 'asli';
            window.switchNilaiSub = (tab) => {
                nilaiSub = tab;
                ['asli', 'akhir', 'publish'].forEach((t) => {
                    document.getElementById('nl-pane-' + t)?.classList.toggle('hidden', t !== tab);
                    const b = document.getElementById('nl-sub-' + t);
                    if (b) b.className = 'px-4 py-2 rounded-full text-xs font-black border transition ' + (t === tab ? 'theme-primary-btn' : 'theme-pill');
                });
                if (tab === 'akhir') renderNilaiAkhir();
                if (tab === 'publish') renderPublishNilai();
                lucide.createIcons();
            };

            function katrolCfg(cid) {
                const k = state.katrol && state.katrol[cid];
                return k && typeof k === 'object' ? k : null;
            }
            function nilaiAkhirData(cid) {
                const list = state.students[cid] || [];
                const cfg = katrolCfg(cid);
                const rows = list.map((s) => {
                    const key = cid + '_' + s.username;
                    const rec = state.grades[key] || { cols: {}, uts: '', uas: '', diversi: '' };
                    const r = gradeResult(cid, { cols: rec.cols || {}, uts: rec.uts, uas: rec.uas, diversi: rec.diversi });
                    const has = r.n > 0 || numOrNull(rec.uts) !== null || numOrNull(rec.uas) !== null;
                    return { s, key, r, asli: r.akhir, has };
                });
                let amin = null;
                let amax = null;
                rows.filter((x) => x.has).forEach((x) => {
                    amin = amin === null ? x.asli : Math.min(amin, x.asli);
                    amax = amax === null ? x.asli : Math.max(amax, x.asli);
                });
                const on = !!(cfg && cfg.on);
                rows.forEach((x) => {
                    let k = x.asli;
                    if (on && x.has && amin !== null) {
                        const tmin = Number(cfg.min);
                        const tmax = Number(cfg.max);
                        k = amax > amin ? tmin + (x.asli - amin) * (tmax - tmin) / (amax - amin) : tmax;
                        if (cfg.noLower) k = Math.max(k, x.asli);
                        k = Math.max(0, Math.min(100, k));
                        k = cfg.round === false ? Math.round(k * 10) / 10 : Math.round(k);
                    }
                    x.katrol = x.has ? k : null;
                    const ov = state.finalGrades ? state.finalGrades[x.key] : undefined;
                    x.manual = ov !== undefined && ov !== null && ov !== '' && !Number.isNaN(parseFloat(ov));
                    x.final = x.manual ? parseFloat(ov) : (x.has ? k : null);
                });
                return { rows, amin, amax, cfg, on };
            }
            function renderNilaiAkhir() {
                const box = document.getElementById('nilai-akhir-container');
                if (!box) return;
                const cid = state.currentClassId;
                if (!cid) { box.innerHTML = '<div class="theme-muted font-bold py-4">Pilih kelas dulu.</div>'; return; }
                const d = nilaiAkhirData(cid);
                const setVal = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v; };
                setVal('kt-min', d.cfg && d.cfg.min !== undefined ? d.cfg.min : '');
                setVal('kt-max', d.cfg && d.cfg.max !== undefined ? d.cfg.max : '');
                const nl = document.getElementById('kt-nolower');
                if (nl) nl.checked = !!(d.cfg && d.cfg.noLower);
                const rd = document.getElementById('kt-round');
                if (rd) rd.checked = !(d.cfg && d.cfg.round === false);
                const st = document.getElementById('kt-status');
                if (st) {
                    if (d.amin === null) st.textContent = 'Belum ada nilai di kelas ini.';
                    else st.textContent = 'Rentang nilai asli: ' + fmtNum(d.amin) + ' sampai ' + fmtNum(d.amax) + '. ' +
                        (d.on ? 'Katrol AKTIF → ' + d.cfg.min + ' sampai ' + d.cfg.max + '.' : 'Katrol belum aktif, Nilai Akhir sama dengan Nilai Asli.');
                    st.className = 'text-[11px] font-bold ' + (d.on ? 'text-emerald-700' : 'theme-muted');
                }
                let html = '<table class="w-full text-left"><thead><tr class="border-b theme-border theme-muted uppercase text-[11px]">' +
                    '<th class="py-3 px-2">NO</th><th class="py-3 px-2">NAMA SISWA</th>' +
                    '<th class="py-3 px-2 text-center">NILAI ASLI</th><th class="py-3 px-2 text-center">HASIL KATROL</th>' +
                    '<th class="py-3 px-2 text-center">NILAI AKHIR<div class="normal-case font-semibold text-[10px]">(boleh diedit)</div></th>' +
                    '<th class="py-3 px-2 text-center">PREDIKAT</th><th class="py-3 px-2"></th></tr></thead><tbody class="divide-y theme-border">';
                if (d.rows.length === 0) html += '<tr><td colspan="7" class="py-6 text-center theme-muted font-bold">Belum ada siswa di kelas ini.</td></tr>';
                d.rows.forEach((x, i) => {
                    html += '<tr><td class="py-3 px-2 font-bold">' + (i + 1) + '</td><td class="py-3 px-2 font-black">' + escapeHtml(x.s.name) + '</td>' +
                        '<td class="py-3 px-2 text-center font-bold">' + (x.has ? fmtNum(x.asli) + (x.r.provisional ? '*' : '') : '-') + '</td>' +
                        '<td class="py-3 px-2 text-center font-bold theme-muted">' + (x.katrol === null ? '-' : fmtNum(x.katrol)) + '</td>' +
                        '<td class="py-3 px-2 text-center"><input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" data-ak-key="' + escapeHtml(x.key) + '" data-ak-row="' + i + '" value="' + escapeHtml(x.final === null ? '' : fmtNum(x.final)) +
                        '" oninput="window.onAkhirInput(this)" onchange="window.onAkhirChange(this)" onkeydown="window.akhirKeydown(event, this)" onfocus="this.select()" class="theme-input border rounded-xl px-2 py-1.5 w-20 text-center font-black ' + (x.manual ? 'ring-2 ring-amber-500' : '') + '"></td>' +
                        '<td id="ak-pred-' + i + '" class="py-3 px-2 text-center font-black">' + (x.final === null ? '-' : predOf(x.final)) + '</td>' +
                        '<td class="py-3 px-2 text-center">' + (x.manual ? '<button type="button" onclick="window.resetAkhirOne(\'' + escapeHtml(x.key) + '\')" title="Kembalikan ke nilai otomatis" class="theme-pill border px-2 py-1 rounded-lg text-[11px] font-black">↺ Otomatis</button>' : '') + '</td></tr>';
                });
                html += '</tbody></table>';
                box.innerHTML = html;
            }
            let akhirSaveTimer = null;
            function scheduleAkhirSave() {
                const el = document.getElementById('akhir-save-status');
                if (el) { el.textContent = 'Menyimpan...'; el.className = 'text-[11px] font-bold text-amber-700'; }
                clearTimeout(akhirSaveTimer);
                akhirSaveTimer = setTimeout(flushAkhirSave, 800);
            }
            function flushAkhirSave() {
                clearTimeout(akhirSaveTimer);
                persistAll(true);
                const el = document.getElementById('akhir-save-status');
                if (el) { el.textContent = 'Tersimpan otomatis'; el.className = 'text-[11px] font-bold text-emerald-700'; }
            }
            window.onAkhirInput = (el) => {
                let v = String(el.value || '').replace(/,/g, '.').replace(/[^0-9.]/g, '');
                const dot = v.indexOf('.');
                if (dot >= 0) v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, '');
                if (parseFloat(v) > 100) v = '100';
                if (v !== el.value) el.value = v;
                const key = el.getAttribute('data-ak-key');
                if (!state.finalGrades || typeof state.finalGrades !== 'object') state.finalGrades = {};
                const pv = parseFloat(v);
                if (v === '' || Number.isNaN(pv)) delete state.finalGrades[key]; else state.finalGrades[key] = v;
                const p = document.getElementById('ak-pred-' + el.getAttribute('data-ak-row'));
                if (p) p.textContent = Number.isNaN(pv) ? '-' : predOf(pv);
                const manual = !(v === '' || Number.isNaN(pv));
                el.classList.toggle('ring-2', manual);
                el.classList.toggle('ring-amber-500', manual);
                scheduleAkhirSave();
            };
            window.onAkhirChange = (el) => {
                flushAkhirSave();
                if (String(el.value || '') === '') {
                    const d = nilaiAkhirData(state.currentClassId);
                    const x = d.rows.find((r) => r.key === el.getAttribute('data-ak-key'));
                    el.value = x && x.final !== null ? fmtNum(x.final) : '';
                    const p = document.getElementById('ak-pred-' + el.getAttribute('data-ak-row'));
                    if (p) p.textContent = x && x.final !== null ? predOf(x.final) : '-';
                }
            };
            window.akhirKeydown = (ev, el) => {
                const k = ev.key;
                if (k !== 'Enter' && k !== 'ArrowDown' && k !== 'ArrowUp') return;
                ev.preventDefault();
                const up = k === 'ArrowUp' || (k === 'Enter' && ev.shiftKey);
                const row = Number(el.getAttribute('data-ak-row'));
                const t = document.querySelector('input[data-ak-row="' + (up ? row - 1 : row + 1) + '"]');
                if (t) { t.focus(); if (t.select) t.select(); }
                else if (k === 'Enter' && !up) { flushAkhirSave(); window.showToast('Itu siswa terakhir. Nilai sudah tersimpan.'); }
            };
            window.resetAkhirOne = (key) => {
                if (state.finalGrades) delete state.finalGrades[key];
                persistAll(true);
                renderNilaiAkhir();
            };
            window.clearAkhirManual = () => {
                const cid = state.currentClassId;
                if (!cid) return;
                window.openDialog('Hapus Semua Isian Manual?', 'Semua Nilai Akhir yang Bapak edit manual di kelas ini akan kembali mengikuti hasil katrol (atau Nilai Asli bila katrol mati). Nilai Asli tidak berubah.', false, () => {
                    (state.students[cid] || []).forEach((s) => { if (state.finalGrades) delete state.finalGrades[cid + '_' + s.username]; });
                    persistAll(true);
                    renderNilaiAkhir();
                    window.showToast('Isian manual dihapus.');
                });
            };
            window.applyKatrol = () => {
                const cid = state.currentClassId;
                if (!cid) return window.showToast('Pilih kelas dulu.');
                const mn = parseFloat(String(document.getElementById('kt-min').value || '').replace(',', '.'));
                const mx = parseFloat(String(document.getElementById('kt-max').value || '').replace(',', '.'));
                if (Number.isNaN(mn) || Number.isNaN(mx)) return window.showToast('Isi nilai terendah dan tertinggi yang diinginkan.');
                if (mn < 0 || mx > 100) return window.showToast('Nilai harus di antara 0 dan 100.');
                if (mn > mx) return window.showToast('Nilai terendah tidak boleh lebih besar dari nilai tertinggi.');
                if (!state.katrol || typeof state.katrol !== 'object') state.katrol = {};
                state.katrol[cid] = { on: true, min: mn, max: mx, noLower: !!document.getElementById('kt-nolower').checked, round: !!document.getElementById('kt-round').checked };
                persistAll(true);
                renderNilaiAkhir();
                window.showToast('Katrol diterapkan ke ' + classNameOf(cid) + '.');
            };
            window.disableKatrol = () => {
                const cid = state.currentClassId;
                const cfg = katrolCfg(cid);
                if (!cfg || !cfg.on) return window.showToast('Katrol di kelas ini memang belum aktif.');
                cfg.on = false;
                persistAll(true);
                renderNilaiAkhir();
                window.showToast('Katrol dimatikan. Nilai Akhir kembali sama dengan Nilai Asli.');
            };
            window.exportNilaiAkhir = () => {
                if (!window.XLSX) return window.showToast('Library Excel belum siap.');
                const cid = state.currentClassId;
                if (!cid) return window.showToast('Pilih kelas dulu.');
                const d = nilaiAkhirData(cid);
                const rows = [['No', 'Nama Siswa', 'Nilai Asli', 'Hasil Katrol', 'Nilai Akhir', 'Predikat']];
                d.rows.forEach((x, i) => rows.push([i + 1, x.s.name, x.has ? x.asli : '', x.katrol === null ? '' : x.katrol, x.final === null ? '' : x.final, x.final === null ? '' : predOf(x.final)]));
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Nilai Akhir');
                XLSX.writeFile(wb, 'NilaiAkhir_' + cid + '.xlsx');
            };

            // ---------- Publikasi UTS / UAS ke dashboard siswa ----------
            function pubOf(cid) {
                const p = state.publishNilai && state.publishNilai[cid];
                return p && typeof p === 'object' ? p : {};
            }
            function pubActive(cid, kind) {
                const p = pubOf(cid)[kind];
                if (!p || typeof p !== 'object') return false;
                const now = Date.now();
                const f = Number(p.from) || 0;
                const t = Number(p.to) || 0;
                return now >= f && (!t || now <= t);
            }
            function pubStatusHtml(cid, kind) {
                const p = pubOf(cid)[kind];
                if (!p || typeof p !== 'object') return '<span class="theme-muted font-bold">Tidak dipublikasikan</span>';
                const now = Date.now();
                const f = Number(p.from) || 0;
                const t = Number(p.to) || 0;
                let badge;
                if (now < f) badge = '<span class="bg-amber-500/20 text-amber-800 rounded-full px-2 py-0.5 text-[10px] font-black">Akan tampil</span>';
                else if (t && now > t) badge = '<span class="bg-red-500/15 text-red-800 rounded-full px-2 py-0.5 text-[10px] font-black">Sudah berakhir</span>';
                else badge = '<span class="bg-emerald-500/20 text-emerald-800 rounded-full px-2 py-0.5 text-[10px] font-black">Sedang tampil</span>';
                return badge + '<div class="text-[10px] theme-muted font-semibold mt-0.5">' + escapeHtml(formatDateTime(f)) + (t ? ' sampai ' + escapeHtml(formatDateTime(t)) : ' (tanpa batas akhir)') + '</div>' +
                    '<button type="button" onclick="window.unpublishNilai(\'' + escapeHtml(cid) + '\', \'' + kind + '\')" class="text-red-700 text-[11px] font-black mt-0.5">Hentikan</button>';
            }
            function renderPublishNilai() {
                const sel = document.getElementById('pb-scope');
                if (!sel) return;
                const cls = state.classes.filter((c) => c.jenjang === 'X' || c.jenjang === 'XI');
                const prev = sel.value;
                sel.innerHTML = '<option value="CUR">Kelas yang sedang dipilih (' + escapeHtml(classNameOf(state.currentClassId) || '-') + ')</option>' +
                    '<option value="ALL">Semua kelas</option><option value="X">Semua kelas X</option><option value="XI">Semua kelas XI</option>' +
                    cls.map((c) => '<option value="id:' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + '</option>').join('');
                if (prev && Array.from(sel.options).some((o) => o.value === prev)) sel.value = prev;
                const from = document.getElementById('pb-from');
                if (from && !from.value) from.value = toLocalInput(Date.now());
                const to = document.getElementById('pb-to');
                if (to && !to.value) to.value = toLocalInput(Date.now() + 7 * 24 * 3600 * 1000);
                const box = document.getElementById('pb-status');
                box.innerHTML = '<table class="w-full text-left text-xs"><thead><tr class="border-b theme-border theme-muted uppercase text-[11px]"><th class="py-3 px-2">KELAS</th><th class="py-3 px-2">NILAI UTS</th><th class="py-3 px-2">NILAI UAS</th></tr></thead><tbody class="divide-y theme-border">' +
                    cls.map((c) => '<tr><td class="py-3 px-2 font-black">' + escapeHtml(c.name) + '</td><td class="py-3 px-2">' + pubStatusHtml(c.id, 'uts') + '</td><td class="py-3 px-2">' + pubStatusHtml(c.id, 'uas') + '</td></tr>').join('') +
                    '</tbody></table>';
            }
            window.publishNilaiNow = () => {
                const kind = document.getElementById('pb-kind').value === 'uas' ? 'uas' : 'uts';
                const scope = document.getElementById('pb-scope').value;
                const from = parseDeadline(document.getElementById('pb-from').value) || Date.now();
                const to = parseDeadline(document.getElementById('pb-to').value);
                if (to && to <= from) return window.showToast('Waktu berakhir harus setelah waktu mulai.');
                const cls = state.classes.filter((c) => c.jenjang === 'X' || c.jenjang === 'XI');
                let targets;
                if (scope === 'CUR') targets = state.currentClassId ? [state.currentClassId] : [];
                else if (scope === 'ALL') targets = cls.map((c) => c.id);
                else if (scope === 'X' || scope === 'XI') targets = cls.filter((c) => c.jenjang === scope).map((c) => c.id);
                else targets = [scope.replace(/^id:/, '')];
                if (!targets.length) return window.showToast('Pilih kelas dulu.');
                if (!state.publishNilai || typeof state.publishNilai !== 'object') state.publishNilai = {};
                targets.forEach((cid) => {
                    const cur = Object.assign({}, pubOf(cid));
                    cur[kind] = to ? { from, to } : { from };
                    state.publishNilai[cid] = cur;
                });
                persistAll(true);
                renderPublishNilai();
                window.showToast('Nilai ' + kind.toUpperCase() + ' dipublikasikan untuk ' + targets.length + ' kelas.');
            };
            window.unpublishNilai = (cid, kind) => {
                const cur = Object.assign({}, pubOf(cid));
                delete cur[kind];
                if (Object.keys(cur).length === 0) delete state.publishNilai[cid]; else state.publishNilai[cid] = cur;
                persistAll(true);
                renderPublishNilai();
                window.showToast('Publikasi nilai ' + kind.toUpperCase() + ' dihentikan.');
            };
            function renderSiswaNilaiPublished() {
                const sess = state.activeSession;
                const card = document.getElementById('info-nilai-card');
                const grid = document.getElementById('info-nilai-grid');
                if (!sess || !card || !grid) return;
                const items = [['uts', 'UTS'], ['uas', 'UAS']].filter((x) => pubActive(sess.cid, x[0]));
                if (!items.length) { card.classList.add('hidden'); return; }
                card.classList.remove('hidden');
                const rec = state.grades[sess.cid + '_' + sess.username] || {};
                grid.innerHTML = items.map((x) => {
                    const v = numOrNull(rec[x[0]]);
                    const p = pubOf(sess.cid)[x[0]] || {};
                    const note = v === null ? 'Belum ada nilai' : (Number(p.to) ? 'Tampil sampai ' + formatDateTime(p.to) : '');
                    return '<div class="theme-input border rounded-2xl p-4 text-center"><div class="text-[11px] font-black uppercase theme-muted">' + x[1] + '</div>' +
                        '<div class="text-3xl font-black mt-0.5">' + (v === null ? '—' : escapeHtml(fmtNum(v))) + '</div>' +
                        '<div class="text-[10px] theme-muted font-semibold mt-0.5">' + escapeHtml(note) + '</div></div>';
                }).join('');
            }

            // ---------- Jadwal pelajaran per kelas ----------
            function scheduleOf(cid) {
                return asArr(state.schedule && state.schedule[cid]).filter((x) => x && typeof x === 'object');
            }
            function sortSchedule(arr) {
                return arr.slice().sort((a, b) => (Number(a.day) - Number(b.day)) || (hhmmToMin(a.start) - hhmmToMin(b.start)));
            }
            function renderJadwalGuru() {
                const box = document.getElementById('jadwal-guru-list');
                if (!box) return;
                const cid = state.currentClassId;
                const t = document.getElementById('jadwal-guru-title');
                if (t) t.textContent = 'Jadwal ' + (classNameOf(cid) || '-');
                const list = sortSchedule(scheduleOf(cid));
                box.innerHTML = list.length === 0
                    ? '<div class="theme-muted text-xs font-bold py-3">Belum ada jadwal untuk kelas ini.</div>'
                    : list.map((x) => '<div class="theme-input border rounded-2xl px-4 py-3 flex items-center justify-between gap-3"><div>' +
                        '<div class="text-[11px] font-black uppercase theme-muted">' + escapeHtml(DAY_NAMES[Number(x.day)] || '-') + '</div>' +
                        '<div class="text-sm font-black">' + escapeHtml(x.start) + ' – ' + escapeHtml(x.end) + ' WIB' + (Number(x.jp) ? ' • ' + Number(x.jp) + ' JP' : '') + '</div>' +
                        (x.note ? '<div class="text-xs theme-muted font-semibold">' + escapeHtml(x.note) + '</div>' : '') + '</div>' +
                        '<button type="button" onclick="window.deleteJadwal(\'' + escapeHtml(x.id) + '\')" class="text-red-700 text-[11px] font-black bg-red-500/10 px-3 py-1.5 rounded-xl">Hapus</button></div>').join('');
            }
            window.addJadwal = () => {
                const cid = state.currentClassId;
                if (!cid) return window.showToast('Pilih kelas dulu.');
                const day = Number(document.getElementById('jd-day').value);
                const start = document.getElementById('jd-start').value;
                const end = document.getElementById('jd-end').value;
                if (!start || !end) return window.showToast('Isi jam mulai dan jam selesai.');
                if (hhmmToMin(end) <= hhmmToMin(start)) return window.showToast('Jam selesai harus setelah jam mulai.');
                const note = (document.getElementById('jd-note').value || '').trim().slice(0, 60);
                const jp = Math.max(0, Math.min(12, Math.round(Number(document.getElementById('jd-jp').value) || 0)));
                const arr = scheduleOf(cid).slice();
                arr.push({ id: 'j' + Date.now().toString(36) + Math.floor(Math.random() * 100), day, start, end, note, jp });
                document.getElementById('jd-jp').value = '';
                if (!state.schedule || typeof state.schedule !== 'object') state.schedule = {};
                state.schedule[cid] = arr;
                document.getElementById('jd-note').value = '';
                persistAll(true);
                renderJadwalGuru();
                window.showToast('Jadwal ditambahkan.');
            };
            window.deleteJadwal = (id) => {
                const cid = state.currentClassId;
                const arr = scheduleOf(cid).filter((x) => x.id !== id);
                if (arr.length) state.schedule[cid] = arr; else if (state.schedule) delete state.schedule[cid];
                persistAll(true);
                renderJadwalGuru();
            };
            function renderSiswaJadwal() {
                const sess = state.activeSession;
                const box = document.getElementById('siswa-jadwal-list');
                const info = document.getElementById('jadwal-hari-ini');
                if (!sess || !box || !info) return;
                const list = scheduleOf(sess.cid);
                const today = wibNowParts().day;
                const todays = sortSchedule(list.filter((x) => Number(x.day) === today));
                info.textContent = list.length === 0
                    ? 'Jadwal belum diatur oleh guru.'
                    : (todays.length ? 'Hari ini (' + DAY_NAMES[today] + '): ' + todays.map((x) => x.start + ' – ' + x.end).join(', ') + ' WIB'
                        : 'Hari ini (' + DAY_NAMES[today] + ') tidak ada pelajaran Sejarah.');
                box.innerHTML = [1, 2, 3, 4, 5, 6].map((d) => {
                    const items = sortSchedule(list.filter((x) => Number(x.day) === d));
                    const isToday = d === today;
                    return '<div class="theme-card border ' + (isToday ? 'border-2 border-amber-500' : '') + ' rounded-3xl p-4 space-y-2 shadow-sm"><div class="flex items-center justify-between"><h4 class="font-black text-sm">' + DAY_NAMES[d] + '</h4>' +
                        (isToday ? '<span class="text-[10px] font-black bg-amber-500 text-white rounded-full px-2 py-0.5">HARI INI</span>' : '') + '</div>' +
                        (items.length ? items.map((x) => '<div class="theme-input border rounded-xl px-3 py-2 text-xs font-bold"><div class="font-black">' + escapeHtml(x.start) + ' – ' + escapeHtml(x.end) + ' WIB' + (Number(x.jp) ? ' • ' + Number(x.jp) + ' JP' : '') + '</div>' +
                            (x.note ? '<div class="theme-muted font-semibold">' + escapeHtml(x.note) + '</div>' : '') + '</div>').join('') : '<div class="text-xs theme-muted font-semibold">Tidak ada pelajaran</div>') + '</div>';
                }).join('');
            }

            // ---------- Tugas per kelas & batas waktu per kelas ----------
            function tugasAppliesTo(t, cid) {
                const cl = asArr(t.classes);
                if (cl.length) return cl.includes(cid);
                const c = state.classes.find((x) => x.id === cid);
                const jen = c ? c.jenjang : 'XI';
                return !t.jenjang || t.jenjang === 'ALL' || t.jenjang === jen;
            }
            function tugasDeadline(t, cid) {
                const d = t && t.deadlines && typeof t.deadlines === 'object' ? Number(t.deadlines[cid]) : 0;
                return d > 0 ? d : (Number(t && t.deadline) || 0);
            }
            function tugasTargetLabel(t) {
                const cl = asArr(t.classes);
                return cl.length ? cl.map(classNameOf).join(', ') : jenjangLabel(t.jenjang);
            }
            function deadlineSummaryHtml(t) {
                const d = t.deadlines && typeof t.deadlines === 'object' ? t.deadlines : {};
                const ks = Object.keys(d).filter((k) => Number(d[k]) > 0);
                if (!ks.length) return '';
                return '<div class="text-[11px] font-bold text-amber-800">Batas per kelas: ' + ks.map((k) => escapeHtml(classNameOf(k)) + ' → ' + escapeHtml(formatDateTime(d[k]))).join(' • ') + '</div>';
            }
            function renderTugasClassChecks() {
                const box = document.getElementById('tugas-kelas-checks');
                if (!box) return;
                const cls = state.classes.filter((c) => c.jenjang === 'X' || c.jenjang === 'XI');
                box.innerHTML = cls.length === 0 ? '<span class="theme-muted font-bold">Belum ada kelas.</span>'
                    : cls.map((c) => '<label class="theme-pill border rounded-full px-3 py-1.5 text-[11px] font-black flex items-center gap-1.5 cursor-pointer"><input type="checkbox" value="' + escapeHtml(c.id) + '"><span>' + escapeHtml(c.name) + '</span></label>').join('');
            }
            let dlkTugasId = null;
            window.openDeadlineKelas = (id) => {
                const t = state.tugas.find((x) => x.id === id);
                if (!t) return;
                dlkTugasId = id;
                document.getElementById('dlk-title').textContent = t.title;
                const cls = state.classes.filter((c) => (c.jenjang === 'X' || c.jenjang === 'XI') && tugasAppliesTo(t, c.id));
                document.getElementById('dlk-general').textContent = t.deadline ? 'Batas umum: ' + formatDateTime(t.deadline) : 'Belum ada batas umum.';
                document.getElementById('dlk-list').innerHTML = cls.length === 0 ? '<div class="theme-muted font-bold">Tidak ada kelas untuk tugas ini.</div>'
                    : cls.map((c) => '<div class="theme-input border rounded-2xl p-3 space-y-1.5"><div class="font-black text-xs">' + escapeHtml(c.name) + '</div>' +
                        '<input type="datetime-local" data-dlk-cid="' + escapeHtml(c.id) + '" value="' + escapeHtml(toLocalInput(t.deadlines && t.deadlines[c.id])) + '" class="theme-input w-full border rounded-xl px-3 py-2 text-xs font-bold">' +
                        '<div class="text-[10px] theme-muted font-semibold">Kosongkan jika kelas ini mengikuti batas umum.</div></div>').join('');
                document.getElementById('modal-deadline-kelas').classList.remove('hidden');
            };
            window.closeDeadlineKelas = () => { document.getElementById('modal-deadline-kelas').classList.add('hidden'); };
            window.saveDeadlineKelas = () => {
                const t = state.tugas.find((x) => x.id === dlkTugasId);
                if (!t) return;
                const out = {};
                document.querySelectorAll('#dlk-list input[data-dlk-cid]').forEach((el) => {
                    const ms = parseDeadline(el.value);
                    if (ms) out[el.getAttribute('data-dlk-cid')] = ms;
                });
                if (Object.keys(out).length) t.deadlines = out; else delete t.deadlines;
                persistAll(true);
                window.closeDeadlineKelas();
                renderGuruTugasTab();
                window.showToast('Batas pengerjaan per kelas disimpan.');
            };

            // ---------- Pemberitahuan: siswa tertentu + jangka waktu ----------
            function annTargetLabel(a) {
                if (a.target === 'SISWA') {
                    const us = asArr(a.users);
                    const names = us.slice(0, 3).map((x) => x.n || x.u).join(', ');
                    return 'Siswa tertentu • ' + classNameOf(a.cid) + ' • ' + us.length + ' siswa' + (names ? ' (' + names + (us.length > 3 ? ', dst' : '') + ')' : '');
                }
                return a.target === 'ALL' ? 'Semua siswa' : a.target === 'X' ? 'Kelas X' : a.target === 'XI' ? 'Kelas XI' : classNameOf(a.target);
            }
            function annPeriodHtml(a) {
                const f = Number(a.from) || 0;
                const t = Number(a.to) || 0;
                if (!f && !t) return '';
                const now = Date.now();
                const st = f && now < f ? 'belum tampil' : (t && now > t ? 'sudah berakhir' : 'sedang tampil');
                return ' • ' + (f ? 'mulai ' + formatDateTime(f) : '') + (t ? (f ? ' ' : '') + 'sampai ' + formatDateTime(t) : '') + ' • ' + st;
            }
            window.annTargetChanged = () => {
                const v = document.getElementById('ann-target').value;
                document.getElementById('ann-siswa-wrap')?.classList.toggle('hidden', v !== 'SISWA');
                if (v === 'SISWA') window.annRenderStudents();
            };
            function annInit() {
                const sel = document.getElementById('ann-siswa-kelas');
                if (!sel) return;
                const prev = sel.value;
                sel.innerHTML = classesSorted(state.classes.filter((c) => c.jenjang === 'X' || c.jenjang === 'XI')).map((c) => '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + '</option>').join('');
                if (prev && Array.from(sel.options).some((o) => o.value === prev)) sel.value = prev;
                else if (state.currentClassId && Array.from(sel.options).some((o) => o.value === state.currentClassId)) sel.value = state.currentClassId;
                if (document.getElementById('ann-target').value === 'SISWA') window.annRenderStudents();
            }
            window.annRenderStudents = () => {
                const cid = document.getElementById('ann-siswa-kelas').value;
                const list = state.students[cid] || [];
                document.getElementById('ann-siswa-list').innerHTML = list.length === 0
                    ? '<div class="theme-muted font-bold">Belum ada siswa di kelas ini.</div>'
                    : studentsSorted(list).map(({ s, idx: i }) => '<label class="flex items-center gap-2 font-bold cursor-pointer"><input type="checkbox" value="' + i + '"><span>' + escapeHtml(s.name) + '</span></label>').join('');
            };
            window.annSelectAll = (on) => {
                document.querySelectorAll('#ann-siswa-list input[type="checkbox"]').forEach((el) => { el.checked = !!on; });
            };


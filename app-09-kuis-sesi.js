/* MY SEJARAH - Kesempatan kuis, koreksi essay, sesi login, filter jenjang, ganti username
   Bagian 9 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // ================= KUIS: kesempatan & koreksi essay =================
            let resultsTugasId = null;
            let resultsCache = [];

            function getAttemptInfo(t, u) {
                const sub = state.submissions[t.id + '_' + u];
                const allowed = Math.max(1, Number(t.maxAttempts) || 1) + ((sub && Number(sub.bonus)) || 0);
                let used = 0;
                if (sub) used = Number(sub.attempts) || ((typeof sub.score === 'number' || sub.status) ? 1 : 0);
                return { sub, allowed, used };
            }
            function isSubmittedSub(sub) {
                return !!sub && (typeof sub.score === 'number' || sub.status === 'pending' || sub.status === 'done' || sub.status === 'graded');
            }
            function tugasColKey(t) {
                return safeKey(t.colName || t.title).toUpperCase();
            }
            function findStudentByUsername(u) {
                for (const cid of Object.keys(state.students)) {
                    const s = (state.students[cid] || []).find((x) => x.username === u);
                    if (s) return { name: s.name, cid };
                }
                return { name: u, cid: '' };
            }
            function tugasSubEntries(t) {
                const prefix = String(t.id) + '_';
                return Object.keys(state.submissions).filter((k) => k.indexOf(prefix) === 0).map((k) => {
                    const sub = state.submissions[k] || {};
                    const u = sub.u || k.slice(prefix.length);
                    const info = (sub.name && sub.cid) ? { name: sub.name, cid: sub.cid } : findStudentByUsername(u);
                    return { key: k, sub, u, name: info.name, cid: info.cid };
                });
            }
            function tugasSubmissionCount(t) { return tugasSubEntries(t).filter((e) => isSubmittedSub(e.sub)).length; }
            function tugasPendingCount(t) { return tugasSubEntries(t).filter((e) => e.sub.status === 'pending').length; }

            let resultsJenjang = 'ALL';
            let resultsClass = 'ALL';
            let resultsSort = 'absen';
            function violCount(sub) {
                return Array.isArray(sub.viol) ? sub.viol.length : (Number(sub.violations) || 0);
            }
            function violKindLabel(k) {
                return k === 'tab' ? 'pindah tab / keluar aplikasi' : 'membuka jendela lain';
            }
            function resultsClassesFor(t) {
                return state.classes.filter((c) => (c.jenjang === 'X' || c.jenjang === 'XI') &&
                    tugasAppliesTo(t, c.id) &&
                    (resultsJenjang === 'ALL' || c.jenjang === resultsJenjang));
            }
            function renderTugasResults() {
                const t = state.tugas.find((x) => x.id === resultsTugasId);
                const box = document.getElementById('results-list');
                if (!t || !box) return;
                document.getElementById('results-title').textContent = 'Hasil & Koreksi: ' + t.title;

                const jopts = (!t.jenjang || t.jenjang === 'ALL')
                    ? [['ALL', 'Semua Jenjang'], ['X', 'Kelas X'], ['XI', 'Kelas XI']]
                    : [[t.jenjang, jenjangLabel(t.jenjang)]];
                if (!jopts.some((o) => o[0] === resultsJenjang)) resultsJenjang = jopts[0][0];
                const jSel = document.getElementById('results-jenjang');
                if (jSel) {
                    jSel.innerHTML = jopts.map((o) => '<option value="' + o[0] + '">' + o[1] + '</option>').join('');
                    jSel.value = resultsJenjang;
                }
                const classes = resultsClassesFor(t);
                if (resultsClass !== 'ALL' && !classes.some((c) => c.id === resultsClass)) resultsClass = 'ALL';
                const cSel = document.getElementById('results-class');
                if (cSel) {
                    cSel.innerHTML = '<option value="ALL">Semua kelas</option>' + classes.map((c) => '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + '</option>').join('');
                    cSel.value = resultsClass;
                }
                const sSel = document.getElementById('results-sort');
                if (sSel) sSel.value = resultsSort;

                const classIds = new Set(classes.map((c) => c.id));
                const inScope = (cid) => classIds.has(cid) && (resultsClass === 'ALL' || cid === resultsClass);

                const entries = tugasSubEntries(t).filter((e) => inScope(e.cid));
                entries.forEach((e) => {
                    const sl = state.students[e.cid] || [];
                    e.abs = sl.findIndex((s) => s.username === e.u);
                    if (e.abs < 0) e.abs = 9999;
                    e.classOrder = state.classes.findIndex((c) => c.id === e.cid);
                });
                const byAbsen = (a, b) => (a.classOrder - b.classOrder) || (a.abs - b.abs);
                const BIG = Number.MAX_SAFE_INTEGER;
                const tsOf = (e) => Number(e.sub.submittedAt) || BIG;
                const scOf = (e) => (typeof e.sub.score === 'number' ? e.sub.score : null);
                const sorters = {
                    absen: byAbsen,
                    first: (a, b) => (tsOf(a) - tsOf(b)) || byAbsen(a, b),
                    last: (a, b) => ((Number(b.sub.submittedAt) || 0) - (Number(a.sub.submittedAt) || 0)) || byAbsen(a, b),
                    scoreDesc: (a, b) => ((scOf(b) === null ? -1 : scOf(b)) - (scOf(a) === null ? -1 : scOf(a))) || byAbsen(a, b),
                    scoreAsc: (a, b) => ((scOf(a) === null ? 1e9 : scOf(a)) - (scOf(b) === null ? 1e9 : scOf(b))) || byAbsen(a, b),
                    name: (a, b) => String(a.name).localeCompare(String(b.name)),
                    viol: (a, b) => (violCount(b.sub) - violCount(a.sub)) || byAbsen(a, b),
                    pending: (a, b) => (((b.sub.status === 'pending') ? 1 : 0) - ((a.sub.status === 'pending') ? 1 : 0)) || byAbsen(a, b)
                };
                entries.sort(sorters[resultsSort] || byAbsen);
                resultsCache = entries;

                document.getElementById('results-sub').textContent =
                    entries.length + ' siswa sudah memulai • ' + entries.filter((e) => e.sub.status === 'pending').length + ' menunggu koreksi';

                if (entries.length === 0) {
                    box.innerHTML = '<div class="theme-input border rounded-2xl p-5 text-center theme-muted font-bold">Belum ada siswa yang mengerjakan pada pilihan ini.</div>';
                } else {
                    box.innerHTML = entries.map((e, i) => {
                        const allowed = Math.max(1, Number(t.maxAttempts) || 1) + (Number(e.sub.bonus) || 0);
                        const used = Number(e.sub.attempts) || 1;
                        const hasScore = typeof e.sub.score === 'number';
                        const statusLabel = e.sub.status === 'pending' ? 'Menunggu koreksi' : hasScore ? 'Nilai: ' + e.sub.score : 'Belum selesai';
                        const cls = state.classes.find((c) => c.id === e.cid);
                        const submitted = Number(e.sub.submittedAt) || 0;
                        const started = Number(e.sub.startedAt) || 0;
                        const dur = submitted && started && submitted > started ? formatDuration(submitted - started) : '';
                        const vc = violCount(e.sub);
                        const violBadge = vc > 0
                            ? '<span class="bg-red-500/20 text-red-800 px-2 py-0.5 rounded-full text-[11px] font-black">⚠️ ' + vc + 'x pelanggaran</span>'
                            : '<span class="bg-emerald-500/20 text-emerald-800 px-2 py-0.5 rounded-full text-[11px] font-black">Tanpa pelanggaran</span>';
                        const lateBadge = e.sub.late ? '<span class="bg-red-500/20 text-red-800 px-2 py-0.5 rounded-full text-[11px] font-black">Terlambat</span>' : '';
                        const violList = (Array.isArray(e.sub.viol) && e.sub.viol.length)
                            ? '<div class="text-[11px] text-red-800 font-semibold">' + e.sub.viol.map((v) => escapeHtml(formatDateTime(v.t) + ' — ' + violKindLabel(v.k))).join('<br>') + '</div>'
                            : '';
                        let answersHtml = '';
                        let scoring = '';
                        if (t.type === 'ESSAY') {
                            answersHtml = t.questions.map((q, qi) =>
                                '<div class="theme-input border rounded-xl p-3"><p class="font-black">' + (qi + 1) + '. ' + escapeHtml(q.q) + '</p>' +
                                '<p class="mt-1 whitespace-pre-wrap theme-muted font-semibold">' + escapeHtml((e.sub.answers && e.sub.answers[qi]) || '(kosong)') + '</p></div>'
                            ).join('');
                            scoring = '<div class="flex items-center gap-2"><input type="number" min="0" max="100" id="essay-score-' + i + '" value="' + (hasScore ? e.sub.score : '') + '" placeholder="0-100" class="theme-input border rounded-xl px-3 py-1.5 w-24 font-black text-center">' +
                                '<button type="button" onclick="window.saveEssayScore(' + i + ')" class="bg-emerald-700 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-xl font-black">Simpan Nilai</button></div>';
                        }
                        return '<div class="theme-card border rounded-2xl p-4 space-y-2">' +
                            '<div class="flex flex-wrap items-center justify-between gap-2"><div>' +
                            '<div class="font-black text-sm">' + escapeHtml(e.name) + '</div>' +
                            '<div class="theme-muted text-[11px] font-bold">' + escapeHtml(cls ? cls.name : e.cid) + ' • Percobaan ' + used + '/' + allowed + '</div></div>' +
                            '<div class="flex flex-wrap items-center gap-1.5">' + lateBadge + violBadge + '<span class="theme-pill border px-2.5 py-0.5 rounded-full text-[11px] font-black">' + escapeHtml(statusLabel) + '</span></div></div>' +
                            '<div class="text-[11px] font-semibold theme-muted">Dikirim: <b>' + (submitted ? escapeHtml(formatDateTime(submitted)) : 'belum dikirim') + '</b>' +
                            (started ? ' • Mulai: ' + escapeHtml(formatDateTime(started)) : '') + (dur ? ' • Lama mengerjakan: <b>' + escapeHtml(dur) + '</b>' : '') + '</div>' +
                            violList + answersHtml +
                            '<div class="flex flex-wrap items-center justify-between gap-2">' + (scoring || '<span></span>') +
                            '<button type="button" onclick="window.grantRetake(' + i + ')" class="theme-input border px-3 py-1.5 rounded-xl font-black">+1 Kesempatan Ulang</button></div></div>';
                    }).join('');
                }

                const missingBox = document.getElementById('results-missing');
                if (missingBox) {
                    const missing = [];
                    classes.filter((c) => resultsClass === 'ALL' || c.id === resultsClass).forEach((c) => {
                        const co = state.classes.findIndex((x) => x.id === c.id);
                        (state.students[c.id] || []).forEach((s, i) => {
                            if (!state.submissions[t.id + '_' + s.username]) missing.push({ name: s.name, cls: c.name, i, co, reg: !!s.registered });
                        });
                    });
                    missing.sort(resultsSort === 'name' ? (a, b) => String(a.name).localeCompare(String(b.name)) : (a, b) => (a.co - b.co) || (a.i - b.i));
                    missingBox.innerHTML = missing.length === 0
                        ? '<div class="theme-input border rounded-2xl p-3 font-bold text-emerald-800">Semua siswa pada pilihan ini sudah mengerjakan.</div>'
                        : '<div class="font-black text-sm">Belum mengerjakan (' + missing.length + ')</div><div class="flex flex-wrap gap-1.5">' +
                            missing.map((m) => '<span class="theme-input border rounded-full px-2.5 py-1 font-bold">' + (m.i + 1) + '. ' + escapeHtml(m.name) +
                                ' <span class="theme-muted font-semibold">(' + escapeHtml(m.cls) + (m.reg ? '' : ', belum mendaftar') + ')</span></span>').join('') + '</div>';
                }
            }
            window.openTugasResults = (id) => {
                resultsTugasId = id;
                resultsJenjang = 'ALL';
                resultsClass = 'ALL';
                resultsSort = 'absen';
                renderTugasResults();
                document.getElementById('modal-tugas-results').classList.remove('hidden');
            };
            window.onResultsFilter = (which) => {
                if (which === 'jenjang') {
                    resultsJenjang = document.getElementById('results-jenjang').value;
                    resultsClass = 'ALL';
                } else if (which === 'class') {
                    resultsClass = document.getElementById('results-class').value;
                } else if (which === 'sort') {
                    resultsSort = document.getElementById('results-sort').value;
                }
                renderTugasResults();
            };
            window.closeTugasResults = () => {
                resultsTugasId = null;
                document.getElementById('modal-tugas-results').classList.add('hidden');
                renderGuruTugasTab();
            };
            window.refreshTugasResults = async () => {
                await window.syncCloudState(false);
                renderTugasResults();
            };

            window.saveEssayScore = (i) => {
                const e = resultsCache[i];
                const t = state.tugas.find((x) => x.id === resultsTugasId);
                if (!e || !t) return;
                const v = parseFloat(document.getElementById('essay-score-' + i)?.value);
                if (Number.isNaN(v) || v < 0 || v > 100) return window.showToast('Nilai harus berupa angka 0 sampai 100.');
                const sub = state.submissions[e.key];
                if (!sub) return;
                sub.score = Math.round(v * 10) / 10;
                sub.status = 'graded';
                sub.gradedAt = Date.now();
                const cid = e.cid || sub.cid;
                if (cid) {
                    const gKey = cid + '_' + e.u;
                    if (!state.grades[gKey]) state.grades[gKey] = { cols: {}, uts: '', uas: '', diversi: '' };
                    state.grades[gKey].cols[tugasColKey(t)] = sub.score;
                    addColumnToClass(cid, tugasColKey(t));
                }
                persistAll(true);
                renderTugasResults();
                window.showToast('Nilai ' + e.name + ' disimpan ke tabel Penilaian.');
            };
            window.grantRetake = (i) => {
                const e = resultsCache[i];
                if (!e) return;
                const sub = state.submissions[e.key];
                if (!sub) return;
                sub.bonus = (Number(sub.bonus) || 0) + 1;
                persistAll(true);
                renderTugasResults();
                window.showToast('Kesempatan ulang ditambahkan untuk ' + e.name + '.');
            };

            // ================= SESI LOGIN (bertahan saat refresh, hilang saat tab ditutup) =================
            const SESSION_KEY = 'MY_SEJARAH_SESSION_V1';
            function saveSession(obj) { try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(obj)); } catch (e) {} }
            function readSession() {
                try {
                    const raw = sessionStorage.getItem(SESSION_KEY);
                    return raw ? JSON.parse(raw) : null;
                } catch (e) { return null; }
            }
            function clearSession() { try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {} }
            function updateSessionTab(tab) {
                const s = readSession();
                if (s && state.activeSession) { s.tab = tab; saveSession(s); }
            }
            async function restoreSession() {
                const s = readSession();
                if (!s || !s.role) return;
                try {
                    if (firebaseConfig.databaseUrl && !cloudReady) return; // coba lagi saat halaman dimuat ulang
                    if (s.role === 'guru') {
                        if (!(await verifyGuruPin(String(s.secret || '')))) { clearSession(); return; }
                        await ensureTeacherKey(String(s.secret || ''));
                        state.activeSession = { role: 'guru' };
                        showSection('view-guru');
                        const tabs = ['beranda', 'kelas', 'online', 'absensi', 'penilaian', 'jadwal', 'materi', 'tugas', 'poin', 'bacaan', 'pesan', 'profil'];
                        window.switchGuruTab(tabs.includes(s.tab) ? s.tab : 'beranda');
                        updatePinWarning(false);
                        maybeMigrateAccountsV2();
                        materializeGradeColumns();
                    } else if (s.role === 'siswa') {
                        const found = (state.students[s.cid] || []).find((x) => x.username === s.username);
                        if (!found || !(await verifyStudentPassword(found, String(s.secret || '')))) { clearSession(); return; }
                        state.activeSession = { role: 'siswa', cid: s.cid, username: found.username, name: found.name };
                        if (!state.gameProgress[found.username]) {
                            state.gameProgress[found.username] = { passedLevel: 0, gamePts: 0, loginPts: loginPtsFor(s.cid), bonusPts: 0 };
                            persistAll(true);
                        }
                        showSection('view-siswa');
                        renderSiswaDashboard();
                        if (['beranda', 'materi', 'tugas', 'game', 'info', 'jadwal', 'kontak', 'perpus'].includes(s.tab)) window.switchSiswaTab(s.tab);
                        maybeForcePasswordChange();
                    }
                } catch (e) {
                    clearSession();
                }
            }

            // ================= FILTER JENJANG (materi & tugas) =================
            let materiFilter = 'ALL';
            let tugasFilter = 'ALL';
            function jenjangLabel(j) {
                return j === 'X' ? 'Kelas X' : j === 'XI' ? 'Kelas XI' : j === 'XII' ? 'Kelas XII' : 'Semua Jenjang';
            }
            function filterPills(current, handler) {
                return [['ALL', 'Semua Jenjang'], ['X', 'Kelas X'], ['XI', 'Kelas XI']].map((o) =>
                    '<button type="button" onclick="' + handler + "('" + o[0] + "')" + '" class="px-3.5 py-1.5 rounded-full text-xs font-black border ' +
                    (current === o[0] ? 'theme-primary-btn' : 'theme-pill') + '">' + o[1] + '</button>').join('');
            }
            function matchesJenjang(itemJenjang, filter) {
                return filter === 'ALL' || itemJenjang === 'ALL' || itemJenjang === filter;
            }
            function tugasFiltered() {
                return state.tugas.filter((t) => matchesJenjang(t.jenjang || 'ALL', tugasFilter));
            }
            window.setTugasFilter = (v) => { tugasFilter = v; renderGuruTugasTab(); };
            window.setMateriFilter = (v) => { materiFilter = v; renderGuruMateriTab(); };

            // ================= GANTI USERNAME: pindahkan semua data milik siswa =================
            function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\\-]/g, '\\$&'); }
            function renameStudentUsername(cid, oldU, newU) {
                const moveKey = (obj, from, to) => {
                    if (obj && Object.prototype.hasOwnProperty.call(obj, from)) { obj[to] = obj[from]; delete obj[from]; }
                };
                moveKey(state.grades, cid + '_' + oldU, cid + '_' + newU);
                moveKey(state.finalGrades, cid + '_' + oldU, cid + '_' + newU);
                moveKey(state.diversiLog, cid + '_' + oldU, cid + '_' + newU);
                moveKey(state.waContacted, cid + '_' + oldU, cid + '_' + newU);
                try { movePresence(cid, oldU, newU).catch(() => {}); } catch (e) {}
                const attRe = new RegExp('^' + escRe(cid) + '_(m_?\\d+)_' + escRe(oldU) + '$');
                Object.keys(state.attendance).forEach((k) => {
                    const m = attRe.exec(k);
                    if (m) moveKey(state.attendance, k, cid + '_' + m[1] + '_' + newU);
                });
                const subRe = new RegExp('^(\\d+)_' + escRe(oldU) + '$');
                Object.keys(state.submissions).forEach((k) => {
                    const m = subRe.exec(k);
                    if (!m) return;
                    const sub = state.submissions[k];
                    if (sub && sub.cid && sub.cid !== cid) return;
                    moveKey(state.submissions, k, m[1] + '_' + newU);
                    if (sub) sub.u = newU;
                });
                moveKey(state.gameProgress, oldU, newU);
                moveKey(state.studentBadges, oldU, newU);
                moveKey(state.studentPhotos, oldU, newU);
                Object.keys(state.readProgress || {}).forEach((k) => { if (k.indexOf(oldU + '~') === 0) moveKey(state.readProgress, k, newU + k.slice(oldU.length)); });
                try { moveInboxThread(cid, oldU, newU).catch(() => {}); } catch (e) {}
                const dcRe = new RegExp('^' + escRe(oldU) + '_((?:w_)?\\d{4}-\\d{2}-\\d{2})$');
                Object.keys(state.dailyClaimed).forEach((k) => {
                    const m = dcRe.exec(k);
                    if (m) moveKey(state.dailyClaimed, k, newU + '_' + m[1]);
                });
            }


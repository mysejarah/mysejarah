/* MY SEJARAH - Deteksi meninggalkan halaman kuis, batas pengerjaan, tab Game/Info/Materi/Tugas siswa
   Bagian 7 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // ================= DETEKSI MENINGGALKAN HALAMAN KUIS =================
            let quizAway = false;
            let quizAwayKind = '';
            function recordQuizViolation(kind) {
                if (!activeQuizObj || !state.activeSession || quizAway) return;
                quizAway = true;
                quizAwayKind = kind;
                quizViolations += 1;
                const counter = document.getElementById('runner-violations');
                if (counter) counter.textContent = String(quizViolations);
                const key = `${activeQuizObj.id}_${state.activeSession.username}`;
                const sub = state.submissions[key];
                if (sub) {
                    sub.viol = Array.isArray(sub.viol) ? sub.viol : [];
                    sub.viol.push({ t: Date.now(), k: kind, a: Number(sub.attempts) || 1 });
                    if (sub.viol.length > 30) sub.viol.shift();
                    sub.violations = quizViolations;
                    persistAll(true);
                }
                if (quizViolations >= 3) {
                    window.showToast('Jawaban dikumpulkan otomatis karena 3 kali meninggalkan halaman kuis.');
                    window.submitSiswaQuiz(true);
                }
            }
            function onQuizBack() {
                if (!quizAway) return;
                quizAway = false;
                if (!activeQuizObj) return;
                const left = Math.max(0, 3 - quizViolations);
                const txt = document.getElementById('quiz-warning-text');
                if (txt) {
                    txt.textContent = 'Anda terdeteksi meninggalkan halaman kuis (' + (quizAwayKind === 'tab' ? 'pindah tab atau keluar aplikasi' : 'membuka jendela lain') +
                        '). Pelanggaran ' + quizViolations + ' dari 3. ' + (left > 0 ? 'Jika mencapai 3, jawaban otomatis dikumpulkan.' : '');
                }
                document.getElementById('modal-quiz-warning')?.classList.remove('hidden');
            }
            function onQuizVisibility() {
                if (document.hidden) recordQuizViolation('tab');
                else onQuizBack();
            }
            function onQuizBlur() { recordQuizViolation(document.hidden ? 'tab' : 'fokus'); }
            function onQuizFocus() { onQuizBack(); }
            function removeQuizListeners() {
                document.removeEventListener('visibilitychange', onQuizVisibility);
                window.removeEventListener('blur', onQuizBlur);
                window.removeEventListener('focus', onQuizFocus);
                window.onbeforeunload = null;
                quizAway = false;
                document.getElementById('modal-quiz-warning')?.classList.add('hidden');
            }
            window.closeQuizWarning = () => {
                document.getElementById('modal-quiz-warning')?.classList.add('hidden');
            };

            // ================= BATAS PENGERJAAN =================
            window.saveDeadline = (id) => {
                const t = state.tugas.find((x) => x.id === id);
                if (!t) return;
                const v = document.getElementById('dl-' + id)?.value;
                const ms = parseDeadline(v);
                if (!ms) return window.showToast('Pilih tanggal dan jam batas pengerjaan dulu.');
                t.deadline = ms;
                persistAll(true);
                renderGuruTugasTab();
                window.showToast('Batas pengerjaan disimpan: ' + formatDateTime(ms));
            };
            window.clearDeadline = (id) => {
                const t = state.tugas.find((x) => x.id === id);
                if (!t) return;
                t.deadline = 0;
                persistAll(true);
                renderGuruTugasTab();
                window.showToast('Batas pengerjaan dihapus.');
            };

            window.submitSiswaQuiz = (force) => {
                if (!activeQuizObj || !state.activeSession) return;
                const t = activeQuizObj;
                const rt = activeQuizRuntime.length ? activeQuizRuntime : t.questions.map((q, i) => ({ q: q.q, answer: q.answer, qi: i }));
                const weightPerQuestion = Number(t.weight) || Math.round(100 / Math.max(1, t.questions.length));
                let totalEarned = 0;
                const answers = t.questions.map(() => '');

                rt.forEach((qItem, idx) => {
                    if (t.type === 'PG') {
                        const checked = document.querySelector(`input[name="q_opt_${idx}"]:checked`);
                        if (checked && checked.value === qItem.answer) totalEarned += weightPerQuestion;
                    } else {
                        answers[qItem.qi] = (document.getElementById(`q_ans_${idx}`)?.value || '').trim().slice(0, 3000);
                    }
                });

                if (t.type !== 'PG' && force !== true && !answers.some((a) => a)) {
                    return window.showToast('Isi minimal satu jawaban essay sebelum mengumpulkan.');
                }

                removeQuizListeners();
                const sess = state.activeSession;
                const u = sess.username;
                const cid = sess.cid;
                const key = `${t.id}_${u}`;
                const sub = state.submissions[key] || { attempts: 1 };
                sub.u = u;
                sub.cid = cid;
                sub.name = sess.name;
                sub.violations = quizViolations;
                sub.submittedAt = Date.now();
                const tFresh = state.tugas.find((x) => x.id === t.id) || t;
                const dlNow = tugasDeadline(tFresh, cid);
                sub.late = !!(dlNow && sub.submittedAt > dlNow);

                let msg;
                if (t.type === 'PG') {
                    const score = Math.min(100, Math.round(totalEarned * 10) / 10);
                    sub.lastScore = score;
                    sub.score = typeof sub.score === 'number' ? Math.max(sub.score, score) : score;
                    sub.status = 'done';
                    const gKey = `${cid}_${u}`;
                    if (!state.grades[gKey]) state.grades[gKey] = { cols: {}, uts: '', uas: '', diversi: '' };
                    state.grades[gKey].cols[tugasColKey(t)] = sub.score;
                    msg = `Kuis dikumpulkan! Nilaimu: ${score}` + (sub.score > score ? ` (nilai tertinggimu: ${sub.score})` : '');
                } else {
                    sub.answers = answers;
                    sub.status = 'pending';
                    msg = 'Jawaban essay dikumpulkan. Menunggu koreksi dari guru.';
                }
                state.submissions[key] = sub;

                activeQuizObj = null;
                activeQuizRuntime = [];
                document.getElementById('siswa-quiz-runner').classList.add('hidden');
                persistAll(true);
                renderSiswaTugas();
                window.showToast(msg);
            };

            function renderSiswaGameLevels() {
                const sess = state.activeSession;
                const cls = state.classes.find((c) => c.id === sess.cid);
                const jen = cls ? cls.jenjang : 'XI';
                applyAlumniUI(jen === 'XII');
                if (jen === 'XII') { renderXiiGameLevels(); return; }
                const board = getJenjangLeaderboard(jen);
                const myIdx = board.findIndex((r) => r.username === sess.username);
                const myStats = myIdx >= 0 ? board[myIdx] : { tugas: 0, hadir: 0, aktif: 0, login: 0, game: 0, bonus: 0, total: 0, passedLevel: 0 };

                document.getElementById('siswa-poin-header').textContent = String(myStats.total);
                document.getElementById('siswa-rank-header').textContent = `#${myIdx >= 0 ? myIdx + 1 : 1}`;
                document.getElementById('game-total-points-big').textContent = String(myStats.total);
                document.getElementById('game-rank-jenjang-label').textContent = `PERINGKAT KELAS ${jen}`;
                document.getElementById('game-rank-pos').textContent = `#${myIdx >= 0 ? myIdx + 1 : 1}`;
                document.getElementById('game-rank-total').textContent = String(board.length || 1);

                document.getElementById('game-points-breakdown').innerHTML = `
                    <span class="theme-input border px-3 py-1.5 rounded-xl">Tugas: <strong>${myStats.tugas}</strong></span>
                    <span class="theme-input border px-3 py-1.5 rounded-xl">Hadir: <strong>${myStats.hadir}</strong></span>
                    <span class="theme-input border px-3 py-1.5 rounded-xl">Aktif: <strong>${myStats.aktif}</strong></span>
                    <span class="theme-input border px-3 py-1.5 rounded-xl">Login: <strong>${myStats.login}</strong></span>
                    <span class="theme-input border px-3 py-1.5 rounded-xl">Game: <strong>${myStats.game}</strong></span>
                    <span class="theme-input border px-3 py-1.5 rounded-xl">Bonus: <strong>${myStats.bonus}</strong></span>
                    <span class="theme-input border px-3 py-1.5 rounded-xl">Baca: <strong>${myStats.baca || 0}</strong></span>
                `;

                const levelsList = jen === 'X' ? state.gameConfig.levelsX : state.gameConfig.levelsXI;
                const openLvl = jen === 'X' ? state.gameConfig.unlockedX : state.gameConfig.unlockedXI;
                const passedLvl = myStats.passedLevel || 0;

                document.getElementById('game-level-progress-text').textContent = `${passedLvl} / ${levelsList.length}`;

                const box = document.getElementById('siswa-game-levels-box');
                box.innerHTML = levelsList.map((item) => {
                    const isOpenedByTeacher = item.level <= openLvl;
                    const isSequentialReady = item.level <= passedLvl + 1;
                    const canPlay = isOpenedByTeacher && isSequentialReady;
                    const isPassed = item.level <= passedLvl;

                    return `<div class="theme-input border rounded-2xl p-4 flex items-center justify-between gap-3 ${canPlay ? '' : 'opacity-75'}">
                        <div class="space-y-1.5">
                            <div class="font-black text-base">Level ${item.level}${item.isFinal ? ' <span class="text-[10px] font-black theme-muted uppercase">• Penutup</span>' : ''}</div>
                            ${isPassed
                                ? `<span class="inline-block bg-emerald-500/20 text-emerald-800 px-2.5 py-0.5 rounded-full text-[11px] font-black">Lulus</span>`
                                : canPlay
                                    ? `<span class="inline-block theme-pill border px-2.5 py-0.5 rounded-full text-[11px] font-black">Terbuka</span>`
                                    : `<div class="text-[11px] font-bold theme-muted flex items-center gap-1"><i data-lucide="lock" class="w-3 h-3"></i><span>${!isOpenedByTeacher ? 'Belum dibuka guru' : 'Selesaikan level sebelumnya'}</span></div>`
                            }
                        </div>
                        ${canPlay
                            ? `<button type="button" onclick="window.startLevelChallenge(${item.level})" class="theme-primary-btn px-4 py-2 rounded-xl text-xs font-black shrink-0 shadow-sm">${isPassed ? 'Main Ulang' : 'Mulai'}</button>`
                            : ''
                        }
                    </div>`;
                }).join('');

                // Top 20 (pilih peringkat: Kelas X, Kelas XI, atau Global)
                const top10Card = document.getElementById('siswa-top10-card');
                const showTop10 = document.getElementById('toggle-top10-siswa')?.checked ?? state.gameConfig.showTop10;
                top10Card.classList.toggle('hidden', !showTop10);
                if (!['X', 'XI', 'ALL'].includes(gameBoardScope)) gameBoardScope = jen;
                const boardFor = (sc) => (sc === 'ALL'
                    ? getJenjangLeaderboard('X').concat(getJenjangLeaderboard('XI')).sort((a, b) => b.total - a.total)
                    : getJenjangLeaderboard(sc));
                const scopeBoard = gameBoardScope === jen ? board : boardFor(gameBoardScope);
                const scopeLabel = gameBoardScope === 'ALL' ? 'GLOBAL (KELAS X + XI)' : 'KELAS ' + gameBoardScope;
                document.getElementById('siswa-top10-heading').innerHTML = `<i data-lucide="trophy" class="w-4 h-4"></i><span>TOP 20 ${scopeLabel}</span>`;
                document.getElementById('siswa-top10-tabs').innerHTML = [['X', 'Kelas X'], ['XI', 'Kelas XI'], ['ALL', 'Global']].map((o) =>
                    `<button type="button" role="tab" aria-selected="${gameBoardScope === o[0]}" onclick="window.setGameBoard('${o[0]}')" class="gb-tab ${gameBoardScope === o[0] ? 'is-on' : ''}">${o[1]}${o[0] === jen ? ' <span class="gb-me">kamu</span>' : ''}</button>`).join('');
                const rowHtml = (r, idx, isMe) => `
                    <div class="theme-input border rounded-2xl px-4 py-3 flex items-center justify-between gap-3 ${isMe ? 'gb-row-me' : ''}">
                        <div class="flex items-center gap-3 min-w-0">
                            <span class="w-7 h-7 rounded-full theme-pill border flex items-center justify-center font-black text-xs shrink-0">${idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}</span>
                            <div class="min-w-0">
                                <div class="font-black text-xs uppercase flex items-center gap-2">${tinyAvatar(r.username)}<span class="truncate">${escapeHtml(r.name)}</span>${isMe ? '<span class="gb-me">kamu</span>' : ''}</div>
                                <div class="text-[11px] theme-muted font-bold">${escapeHtml(r.cls)}</div>
                            </div>
                        </div>
                        <span class="font-black text-sm shrink-0">${r.total}</span>
                    </div>`;
                const myScopeIdx = scopeBoard.findIndex((r) => r.username === sess.username && r.cls === (cls ? cls.name : r.cls));
                let topHtml = scopeBoard.slice(0, 20).map((r, idx) => rowHtml(r, idx, idx === myScopeIdx)).join('')
                    || '<div class="theme-muted text-xs font-bold">Belum ada data peringkat.</div>';
                if (myScopeIdx >= 20) topHtml += '<div class="text-center text-[11px] theme-muted font-black">• • •</div>' + rowHtml(scopeBoard[myScopeIdx], myScopeIdx, true);
                document.getElementById('siswa-top10-list').innerHTML = topHtml;

                lucide.createIcons();
            }

            window.startLevelChallenge = (levelNum) => {
                const sess = state.activeSession;
                const cls = state.classes.find((c) => c.id === sess.cid);
                const isXii = !!cls && cls.jenjang === 'XII';
                const jen = isXii ? xiiPack : (cls && cls.jenjang === 'X' ? 'X' : 'XI');
                const levelsList = jen === 'X' ? state.gameConfig.levelsX : state.gameConfig.levelsXI;
                const lvlObj = levelsList.find((x) => x.level === levelNum);
                if (!lvlObj) return;

                activeLevelChallenge = { ...lvlObj, jenjang: jen, noPoints: isXii };
                const pool = getQuestionsForLevel(jen, levelNum);
                activeLevelQuestions = shuffleArray(pool).slice(0, 10).map((item) => {
                    const order = shuffleArray(item.opts.map((_, i) => i));
                    return { q: item.q, opts: order.map((i) => item.opts[i]), ans: order.indexOf(item.ans) };
                });

                document.getElementById('arena-level-badge').textContent = `KELAS ${jen} • LEVEL ${lvlObj.level}${lvlObj.isFinal ? ' • PENUTUP' : ''}`;
                document.getElementById('arena-level-title').textContent = 'Level ' + lvlObj.level + (lvlObj.isFinal ? ' (Penutup)' : '');
                document.getElementById('arena-questions-container').innerHTML = activeLevelQuestions.map((item, idx) => `
                    <div class="theme-card border rounded-2xl p-3.5 space-y-2">
                        <div class="font-black">${idx + 1}. ${escapeHtml(item.q)}</div>
                        <div class="grid sm:grid-cols-2 gap-1.5">
                            ${item.opts.map((opt, oIdx) => `
                                <label class="theme-input border rounded-xl px-3 py-2 flex items-center gap-2 font-bold cursor-pointer">
                                    <input type="radio" name="lvl_q_${idx}" value="${oIdx}">
                                    <span>${escapeHtml(opt)}</span>
                                </label>
                            `).join('')}
                        </div>
                    </div>
                `).join('');

                const arena = document.getElementById('game-level-arena');
                arena.classList.remove('hidden');
                arena.scrollIntoView({ behavior: 'smooth', block: 'start' });
            };

            window.closeLevelArena = () => {
                activeLevelChallenge = null;
                document.getElementById('game-level-arena')?.classList.add('hidden');
            };

            window.submitLevelChallenge = () => {
                if (!activeLevelChallenge || !state.activeSession) return;
                let correct = 0;
                activeLevelQuestions.forEach((item, idx) => {
                    const picked = document.querySelector(`input[name="lvl_q_${idx}"]:checked`);
                    if (picked && Number(picked.value) === item.ans) correct++;
                });

                if (correct < activeLevelQuestions.length) {
                    return window.showToast(`Baru benar ${correct}/${activeLevelQuestions.length}. Harus benar semua untuk lulus level ini!`);
                }

                if (activeLevelChallenge.noPoints) {
                    window.showToast('Sempurna 10/10! Mode belajar kelas XII tidak menambah poin.');
                    window.closeLevelArena();
                    return;
                }
                const u = state.activeSession.username;
                if (!state.gameProgress[u]) state.gameProgress[u] = { passedLevel: 0, gamePts: 0, loginPts: 0, bonusPts: 0 };
                const prevPassed = state.gameProgress[u].passedLevel || 0;

                if (activeLevelChallenge.level > prevPassed) {
                    state.gameProgress[u].passedLevel = activeLevelChallenge.level;
                    const reward = activeLevelChallenge.isFinal ? 20 : 10;
                    state.gameProgress[u].gamePts += reward;
                    persistAll(true);
                    window.showToast(`Selamat! Lulus Level ${activeLevelChallenge.level} (+${reward} poin).`);
                } else {
                    window.showToast(`Sempurna 10/10! (Poin sudah pernah diklaim pada kelulusan pertama).`);
                }

                window.closeLevelArena();
                renderSiswaGameLevels();
            };

            window.claimDailyGamePoint = () => {
                if (isXiiSession()) return window.showToast('Poin tidak berlaku untuk kelas XII.');
                const u = state.activeSession.username;
                const now = new Date();
                const today = localDateStr(now);
                if (state.dailyClaimed[`${u}_${today}`]) return window.showToast('Klaim poin hari ini sudah diambil.');

                const monday = new Date(now);
                monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
                const weekPrefix = `${u}_w_${localDateStr(monday)}`;
                const weeklyCount = state.dailyClaimed[weekPrefix] || 0;
                if (weeklyCount >= 3) return window.showToast('Batas maksimal 3 poin klaim harian per minggu sudah tercapai.');

                state.dailyClaimed[`${u}_${today}`] = true;
                state.dailyClaimed[weekPrefix] = weeklyCount + 1;
                if (!state.gameProgress[u]) state.gameProgress[u] = { passedLevel: 0, gamePts: 0, loginPts: 0, bonusPts: 0 };
                state.gameProgress[u].bonusPts += 1;

                persistAll(true);
                renderSiswaGameLevels();
                window.showToast(`Berhasil klaim +1 poin! (${weeklyCount + 1}/3 minggu ini)`);
            };

            function renderSiswaInfo() {
                const u = state.activeSession.username;
                const cid = state.activeSession.cid;
                const rec = state.grades[`${cid}_${u}`] || { cols: {} };
                const cols = classCols(cid);
                // Kosong = belum ada nilai. (Angka 0 dihitung sebagai sudah ada nilai.)
                const empty = cols.filter((c) => numOrNull(rec.cols ? rec.cols[c] : null) === null);
                const lines = empty.map((c) => {
                    const t = state.tugas.find((x) => tugasColKey(x) === c);
                    let why = 'belum ada nilai dari guru';
                    if (t) {
                        const sub = state.submissions[`${t.id}_${u}`];
                        if (sub && sub.status === 'pending') why = 'menunggu koreksi guru';
                        else if (!isSubmittedSub(sub)) why = 'belum kamu kerjakan di aplikasi';
                        else why = 'belum ada nilai';
                    }
                    return { c, why };
                });
                const valEl = document.getElementById('info-tuntas-val');
                const subEl = document.getElementById('info-tuntas-sub');
                if (cols.length === 0) {
                    valEl.textContent = 'BELUM ADA TUGAS';
                    valEl.className = 'text-2xl sm:text-3xl font-black tracking-tight';
                    subEl.textContent = 'Belum ada tugas yang dicatat guru untuk kelasmu.';
                } else if (lines.length === 0) {
                    valEl.textContent = 'SEMUA NILAI TUGAS SUDAH TERISI';
                    valEl.className = 'text-xl sm:text-2xl font-black tracking-tight text-emerald-700';
                    subEl.textContent = 'Tidak ada nilai tugas yang kosong. Tetap semangat!';
                } else {
                    valEl.textContent = 'ADA ' + lines.length + ' NILAI TUGAS YANG MASIH KOSONG';
                    valEl.className = 'text-xl sm:text-2xl font-black tracking-tight text-amber-700';
                    subEl.innerHTML = lines.map((x) => '• <b>' + escapeHtml(x.c) + '</b> — ' + x.why).join('<br>');
                }

                const myJen = state.classes.find((c) => c.id === cid)?.jenjang || 'XI';
                const pending = state.tugas.filter((t) => tugasAppliesTo(t, cid) && !isSubmittedSub(state.submissions[`${t.id}_${u}`]));
                document.getElementById('info-tugas-summary').textContent = pending.length
                    ? `Ada ${pending.length} tugas atau kuis yang belum kamu kumpulkan:`
                    : 'Semua tugas dan kuis sudah kamu kumpulkan!';
                document.getElementById('info-pending-tugas-list').innerHTML = pending.map((t) => `
                    <div class="theme-input border rounded-2xl px-4 py-2.5 font-bold">${escapeHtml(t.title)}</div>
                `).join('');

                let hadir = 0;
                let hasRecord = false;
                state.meetings.forEach((m) => {
                    const st = state.attendance[`${cid}_${m.id}_${u}`];
                    if (st) hasRecord = true;
                    if (st === 'Hadir') hadir++;
                });
                const pct = state.meetings.length ? Math.round((hadir / state.meetings.length) * 100) : 0;
                document.getElementById('info-hadir-val').textContent = hasRecord
                    ? `Hadir ${hadir} dari ${state.meetings.length} pertemuan (${pct}%).`
                    : 'Belum ada data kehadiran.';
                renderSiswaNilaiPublished();
            }

            function renderSiswaMateri() {
                const sess = state.activeSession;
                const jen = state.classes.find((c) => c.id === sess?.cid)?.jenjang || 'XI';
                const babs = ['BAB 1', 'BAB 2', 'BAB 3', 'BAB 4', 'BAB 5', 'BAB 6', 'BAB 7', 'BAB 8'];
                const pills = document.getElementById('siswa-bab-pills');
                if (pills) {
                    pills.innerHTML = babs.map((b) => `
                        <button type="button" onclick="window.selectSiswaBab('${b}')" class="px-3.5 py-1.5 rounded-full text-xs font-black border ${state.selectedBab === b ? 'theme-primary-btn' : 'theme-pill'}">${b}</button>
                    `).join('');
                }
                const grid = document.getElementById('siswa-materi-grid');
                if (grid) {
                    const items = state.materi.filter((m) => materiVisibleFor(m, jen) && m.bab === state.selectedBab);
                    grid.innerHTML = items.length === 0
                        ? `<div class="col-span-full theme-card border rounded-3xl p-6 text-center text-xs theme-muted font-bold">Belum ada materi pada ${escapeHtml(state.selectedBab)}.</div>`
                        : items.map((m) => {
                            const link = safeLink(m.link);
                            return `
                            <div class="theme-card border rounded-3xl p-5 space-y-2 shadow-sm">
                                <span class="text-[10px] font-black theme-pill border px-2.5 py-0.5 rounded-full">${escapeHtml(m.bab)}</span>
                                <h4 class="font-black text-sm">${escapeHtml(m.title)}</h4>
                                <p class="text-xs theme-muted">${escapeHtml(m.desc)}</p>
                                ${link ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer" class="inline-block theme-pill border px-3 py-1 rounded-xl text-[11px] font-black">Buka Link</a>` : ''}
                                <div class="space-y-1.5">${fileChipsHtml(m)}</div>
                            </div>`;
                        }).join('');
                }
            }

            window.selectSiswaBab = (bab) => {
                state.selectedBab = bab;
                renderSiswaMateri();
            };

            function renderSiswaTugas() {
                const sess = state.activeSession;
                const jen = state.classes.find((c) => c.id === sess?.cid)?.jenjang || 'XI';
                const box = document.getElementById('siswa-tugas-list');
                if (!box) return;
                const list = state.tugas.filter((t) => tugasAppliesTo(t, sess.cid));
                box.innerHTML = list.length === 0
                    ? `<div class="theme-card border rounded-3xl p-6 text-center text-xs theme-muted font-bold">Belum ada tugas atau kuis tersedia.</div>`
                    : list.map((t) => {
                        const { sub, allowed, used } = getAttemptInfo(t, sess.username);
                        const hasScore = !!sub && typeof sub.score === 'number';
                        let status = 'Belum dikumpulkan';
                        if (sub && sub.status === 'pending') {
                            status = hasScore ? `Menunggu koreksi guru • Nilai sebelumnya: <strong>${sub.score}</strong>` : 'Sudah dikumpulkan • Menunggu koreksi guru';
                        } else if (hasScore) {
                            status = `Sudah dikumpulkan • Nilai: <strong>${sub.score}</strong>`;
                        }
                        const exhausted = used >= allowed;
                        const dlC = tugasDeadline(t, sess.cid);
                        const closed = !!dlC && Date.now() > dlC;
                        const btn = exhausted
                            ? `<span class="theme-pill border px-4 py-2 rounded-2xl text-xs font-black opacity-75">Kesempatan habis</span>`
                            : closed
                                ? `<span class="theme-pill border px-4 py-2 rounded-2xl text-xs font-black opacity-75">Ditutup</span>`
                                : `<button type="button" onclick="window.startSiswaQuiz(${t.id})" class="theme-primary-btn px-4 py-2 rounded-2xl text-xs font-black">${used > 0 ? 'Kerjakan Lagi' : 'Mulai'}</button>`;
                        return `
                            <div class="theme-card border rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                                <div>
                                    <span class="text-[10px] font-black theme-pill border px-2.5 py-0.5 rounded-full">${t.type === 'PG' ? 'Pilihan Ganda' : 'Essay'} • ${t.questions.length} Soal</span>
                                    <h4 class="font-black text-sm mt-1">${escapeHtml(t.title)}</h4>
                                    <p class="text-xs theme-muted">${status}</p>
                                    <p class="text-[11px] theme-muted font-semibold">Kesempatan: ${Math.min(used, allowed)} dari ${allowed} terpakai</p>
                                    ${dlC ? `<p class="text-[11px] font-bold ${closed ? 'text-red-700' : 'text-amber-800'}">Batas pengerjaan: ${escapeHtml(formatDateTime(dlC))}${closed ? ' (sudah lewat)' : ''}</p>` : ''}
                                </div>
                                ${btn}
                            </div>
                        `;
                    }).join('');
            }

            window.startSiswaQuiz = (quizId) => {
                const t = state.tugas.find((x) => x.id === quizId);
                if (!t || !state.activeSession) return;
                const attemptInfo = getAttemptInfo(t, state.activeSession.username);
                if (attemptInfo.used >= attemptInfo.allowed) {
                    return window.showToast('Kesempatan mengerjakan sudah habis. Minta guru menambah kesempatan.');
                }
                const dlS = tugasDeadline(t, state.activeSession.cid);
                if (dlS && Date.now() > dlS) {
                    return window.showToast('Batas pengerjaan sudah lewat (' + formatDateTime(dlS) + '). Hubungi guru.');
                }
                window.openDialog('Kode Rahasia Ujian', `Masukkan kode ujian untuk "${t.title}":`, true, (code) => {
                    if (code.toUpperCase() !== t.passcode) return window.showToast('Kode rahasia ujian salah.');
                    {
                        // catat 1 kesempatan terpakai begitu ujian dimulai
                        const sessNow = state.activeSession;
                        const key = `${t.id}_${sessNow.username}`;
                        const subNow = state.submissions[key] || {};
                        subNow.attempts = attemptInfo.used + 1;
                        subNow.startedAt = Date.now();
                        subNow.u = sessNow.username;
                        subNow.cid = sessNow.cid;
                        subNow.name = sessNow.name;
                        if (!subNow.status) subNow.status = 'started';
                        state.submissions[key] = subNow;
                        persistAll(true);
                    }
                    activeQuizObj = t;
                    quizViolations = 0;
                    document.getElementById('runner-violations').textContent = '0';
                    document.getElementById('runner-quiz-title').textContent = t.title;
                    const qBox = document.getElementById('runner-questions-box');
                    let order = t.questions.map((_, i) => i);
                    if (t.acakSoal) order = shuffleArray(order);
                    activeQuizRuntime = order.map((qi) => {
                        const q = t.questions[qi];
                        let opts = (q.options || []).map((text, i) => ({ value: ['A', 'B', 'C', 'D', 'E'][i] || 'A', text }));
                        if (t.type === 'PG' && t.acakOpsi) opts = shuffleArray(opts);
                        return { q: q.q, answer: q.answer, opts, qi };
                    });
                    qBox.innerHTML = activeQuizRuntime.map((q, idx) => `
                        <div class="theme-input border rounded-2xl p-4 space-y-2">
                            <p class="font-black text-xs">${idx + 1}. ${escapeHtml(q.q)}</p>
                            ${t.type === 'PG'
                                ? q.opts.map((opt, oIdx) => {
                                    const letter = ['A', 'B', 'C', 'D', 'E'][oIdx] || 'A';
                                    return `<label class="theme-card border rounded-xl px-3 py-2 flex items-center gap-2 text-xs font-bold cursor-pointer">
                                        <input type="radio" name="q_opt_${idx}" value="${opt.value}">
                                        <span>${letter}. ${escapeHtml(opt.text)}</span>
                                    </label>`;
                                }).join('')
                                : `<textarea id="q_ans_${idx}" rows="3" placeholder="Tulis jawaban essay..." class="theme-card border w-full rounded-xl p-2.5 text-xs font-bold"></textarea>`
                            }
                        </div>
                    `).join('');
                    document.getElementById('siswa-quiz-runner').classList.remove('hidden');
                    quizAway = false;
                    document.addEventListener('visibilitychange', onQuizVisibility);
                    window.addEventListener('blur', onQuizBlur);
                    window.addEventListener('focus', onQuizFocus);
                    window.onbeforeunload = (ev) => { ev.preventDefault(); ev.returnValue = ''; return ''; };
                });
            };

            window.syncCloudState = async (notify) => {
                loadFirebaseConfig();
                if (gradeDirty) {
                    window.flushGradeSave();
                    try { await flushCloud(); } catch (e) {}
                }
                const restUrl = getFirebaseRestUrl();
                if (!restUrl) {
                    if (notify) window.showToast('Data lokal aktif. Masukkan URL Firebase di tab Profil & Keamanan PIN.');
                    return;
                }
                try {
                    const res = await fetch(restUrl, { cache: 'no-store' });
                    if (res.ok) {
                        const remoteData = await res.json();
                        const authSel = captureAuthSelection();
                        if (remoteData && typeof remoteData === 'object' && !remoteData.error) {
                            applyExternalState(remoteData, true);
                            saveLocalState();
                            lastSynced = flattenForSync(buildSyncPayload());
                        } else {
                            // Database masih kosong: tulisan pertama akan mengisi semuanya
                            lastSynced = {};
                        }
                        cloudReady = true;

                        restoreAuthSelection(authSel);

                        if (state.activeSession?.role === 'guru') {
                            renderGuruKelasTab();
                            renderGuruAbsensiTab();
                            renderGuruPenilaianTab();
                            renderGuruMateriTab();
                            renderGuruTugasTab();
                            window.renderPoinGuru();
                            if (window.Beranda) window.Beranda.refresh();
                        } else if (state.activeSession?.role === 'siswa') {
                            renderSiswaDashboard();
                        }
                        if (notify) window.showToast('Sinkronisasi Firebase selesai.');
                        return;
                    }
                    window.showToast('Gagal memuat dari Firebase. Periksa URL atau Rules Database.');
                } catch (e) {
                    window.showToast('Gagal terhubung ke Firebase. Periksa koneksi internet.');
                }
            };


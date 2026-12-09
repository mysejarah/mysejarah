/* MY SEJARAH - Soal game per level, poin siswa, papan peringkat, dashboard siswa
   Bagian 6 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            function getQuestionsForLevel(jen, levelNum) {
                const jenBank = GAME_QUESTION_BANK[jen] || GAME_QUESTION_BANK.XI;
                return jenBank[levelNum] || jenBank[1] || [];
            }

            function computeStudentPoints(cid, s) {
                const gRec = state.grades[`${cid}_${s.username}`] || { cols: {}, diversi: 0 };
                const tugasPts = Math.round((taskStats(cid, gRec).avg || 0) * 10) / 10;
                const aktifPts = parseFloat(gRec.diversi) || 0;
                const prog = state.gameProgress[s.username] || { passedLevel: 0, gamePts: 0, loginPts: 0, bonusPts: 0 };

                let hadirPts = 0;
                state.meetings.forEach((m) => {
                    if ((state.attendance[`${cid}_${m.id}_${s.username}`] || '') === 'Hadir') hadirPts += 1;
                });

                const bacaPts = readPoints(s.username);
                const total = Math.max(0, tugasPts + hadirPts + aktifPts + prog.loginPts + prog.gamePts + prog.bonusPts + bacaPts);
                return {
                    tugas: tugasPts,
                    hadir: hadirPts,
                    aktif: aktifPts,
                    login: prog.loginPts,
                    game: prog.gamePts,
                    bonus: prog.bonusPts,
                    baca: bacaPts,
                    total,
                    passedLevel: prog.passedLevel || 0
                };
            }

            function getJenjangLeaderboard(jen) {
                const rows = [];
                state.classes.filter((c) => c.jenjang === jen).forEach((c) => {
                    (state.students[c.id] || []).forEach((s) => {
                        const pts = computeStudentPoints(c.id, s);
                        rows.push({
                            username: s.username,
                            name: s.name,
                            cls: c.name,
                            ...pts
                        });
                    });
                });
                rows.sort((a, b) => b.total - a.total);
                return rows;
            }

            window.switchSiswaTab = (tab) => {
                if (isXiiSession() && !['beranda', 'materi', 'game', 'perpus'].includes(tab)) tab = 'beranda';
                const tabs = ['beranda', 'materi', 'tugas', 'game', 'info', 'jadwal', 'kontak', 'perpus'];
                updateSessionTab(tab);
                tabs.forEach((t) => {
                    document.getElementById(`s-panel-${t}`)?.classList.toggle('hidden', t !== tab);
                    const btn = document.getElementById(`s-tab-${t}`);
                    if (btn) {
                        btn.className = t === tab
                            ? 'px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 theme-primary-btn'
                            : 'px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 border theme-pill';
                    }
                });
                if (tab === 'materi') renderSiswaMateri();
                if (tab === 'tugas') renderSiswaTugas();
                if (tab === 'game') renderSiswaGameLevels();
                if (tab === 'info') renderSiswaInfo();
                if (tab === 'kontak') renderSiswaKontak();
                if (tab === 'perpus') renderSiswaPerpus();
                if (tab === 'jadwal') renderSiswaJadwal();
                { const sb = document.getElementById('sejarah-banner'); if (sb) sb.style.display = tab === 'beranda' ? '' : 'none'; }
                if (window.Beranda) window.Beranda.onSiswaTab(tab);
                window.sbAfterTab();
                lucide.createIcons();
            };

            function renderSiswaDashboard() {
                const sess = state.activeSession;
                if (!sess) return;
                gameBoardScope = null;   // peringkat game kembali ke jenjang siswa yang login
                const cls = state.classes.find((c) => c.id === sess.cid);
                const jen = cls ? cls.jenjang : 'XI';
                const board = getJenjangLeaderboard(jen);
                const myIdx = board.findIndex((r) => r.username === sess.username);
                const myStats = myIdx >= 0 ? board[myIdx] : { total: 0 };

                document.getElementById('siswa-nama-header').textContent = sess.name;
                document.getElementById('siswa-kelas-header').textContent = cls ? cls.name : sess.cid;
                document.getElementById('siswa-poin-header').textContent = String(myStats.total);
                document.getElementById('siswa-rank-header').textContent = `#${myIdx >= 0 ? myIdx + 1 : 1}`;
                renderSiswaAvatarAndBadge();
                renderSiswaAnnounce();
                renderSejarahBanner();
                window.switchSiswaTab('beranda');
            }

            window.openEditAkunModal = () => {
                const sess = state.activeSession;
                if (!sess) return;
                document.getElementById('akun-current-pass').value = '';
                document.getElementById('akun-new-username').value = sess.username;
                document.getElementById('akun-new-pass').value = '';
                document.getElementById('akun-new-pass2').value = '';
                document.getElementById('modal-edit-akun').classList.remove('hidden');
            };
            window.closeEditAkunModal = () => {
                document.getElementById('modal-edit-akun').classList.add('hidden');
            };
            window.saveAkun = async () => {
                const sess = state.activeSession;
                if (!sess || sess.role !== 'siswa') return;
                const lockMsg = loginLockMessage('siswa');
                if (lockMsg) return window.showToast(lockMsg);
                const cur = document.getElementById('akun-current-pass').value || '';
                const newU = (document.getElementById('akun-new-username').value || '').trim().toLowerCase();
                const p1 = document.getElementById('akun-new-pass').value || '';
                const p2 = document.getElementById('akun-new-pass2').value || '';
                const s = (state.students[sess.cid] || []).find((x) => x.username === sess.username);
                if (!s) return window.showToast('Data akun tidak ditemukan.');
                if (!cur) return window.showToast('Masukkan password saat ini untuk konfirmasi.');
                let okPass = false;
                try {
                    okPass = await verifyStudentPassword(s, cur);
                } catch (e) {
                    return window.showToast('Browser tidak mendukung pengamanan password. Gunakan browser terbaru dan alamat https.');
                }
                if (!okPass) {
                    registerLoginFail('siswa');
                    return window.showToast('Password saat ini salah.');
                }
                registerLoginOk('siswa');
                if (!/^[a-z0-9_-]{3,20}$/.test(newU)) return window.showToast('Username 3-20 karakter: huruf kecil, angka, tanda - dan _ (tanpa spasi).');
                if (p1 || p2) {
                    if (p1.length < 4) return window.showToast('Password baru minimal 4 karakter.');
                    if (p1 !== p2) return window.showToast('Konfirmasi password baru tidak sama.');
                }
                const changingUser = newU !== s.username;
                if (!changingUser && !p1) return window.showToast('Tidak ada perubahan yang disimpan.');
                if (changingUser) {
                    const taken = Object.keys(state.students).some((cid) => (state.students[cid] || []).some((x) => x !== s && String(x.username || '').toLowerCase() === newU));
                    if (taken) return window.showToast('Username sudah dipakai siswa lain. Pilih yang lain.');
                }
                if (p1) {
                    try {
                        s.passHash = await hashSecret(p1);
                    } catch (e) {
                        return window.showToast('Browser tidak mendukung pengamanan password. Gunakan browser terbaru dan alamat https.');
                    }
                    delete s.password;
                    delete s.mustChange;
                    { const enc = await encryptForTeacher(p1); if (enc) s.pwEnc = enc; else delete s.pwEnc; }
                }
                if (changingUser) {
                    renameStudentUsername(sess.cid, s.username, newU);
                    s.username = newU;
                    sess.username = newU;
                }
                const ss = readSession();
                if (ss && ss.role === 'siswa') {
                    ss.username = s.username;
                    if (p1) ss.secret = p1;
                    saveSession(ss);
                }
                persistAll(true);
                window.closeEditAkunModal();
                renderSiswaAvatarAndBadge();
                renderSiswaGameLevels();
                window.showToast(changingUser ? 'Username' + (p1 ? ' dan password' : '') + ' berhasil diubah. Gunakan username baru saat masuk.' : 'Password berhasil diubah.');
            };


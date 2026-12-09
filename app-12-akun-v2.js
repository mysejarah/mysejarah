/* MY SEJARAH - Utilitas baru & akun siswa V2 (daftar mandiri)
   Bagian 12 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // ================= UTILITAS BARU =================
            const sleepMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
            function randomId(n) {
                const a = new Uint8Array(n);
                crypto.getRandomValues(a);
                return Array.from(a).map((b) => (b % 36).toString(36)).join('');
            }
            function usernameExists(u, except) {
                const x = String(u || '').toLowerCase();
                return Object.keys(state.students).some((cid) => (state.students[cid] || []).some((s) => s !== except && String(s.username || '').toLowerCase() === x));
            }
            function newPlaceholderUsername() {
                let nu;
                do { nu = '_' + randomId(8); } while (usernameExists(nu));
                return nu;
            }
            async function flushCloud() {
                clearTimeout(cloudSaveTimer);
                for (let i = 0; i < 100 && pushing; i++) await sleepMs(30);
                await pushCloudState(false);
                for (let i = 0; i < 100 && (pushing || pushAgain); i++) await sleepMs(30);
            }
            function parseDeadline(v) {
                if (!v) return 0;
                const ms = new Date(v).getTime();
                return Number.isNaN(ms) ? 0 : ms;
            }
            function toLocalInput(ts) {
                if (!ts) return '';
                const d = new Date(Number(ts));
                if (Number.isNaN(d.getTime())) return '';
                const p = (n) => String(n).padStart(2, '0');
                return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
            }
            function formatDateTime(ts) {
                if (!ts) return '-';
                try {
                    return new Date(Number(ts)).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace(/\./g, ':');
                } catch (e) { return String(ts); }
            }
            function formatDuration(ms) {
                if (!(ms > 0)) return '';
                const s = Math.round(ms / 1000);
                if (s < 60) return s + ' detik';
                const m = Math.floor(s / 60);
                if (m < 60) return m + ' menit' + (s % 60 ? ' ' + (s % 60) + ' detik' : '');
                return Math.floor(m / 60) + ' jam ' + (m % 60) + ' menit';
            }

            // ================= AKUN SISWA V2: semua mendaftar sendiri =================
            function migrateAccountsV2() {
                const seen = new Set();
                Object.keys(state.students).forEach((cid) => {
                    (state.students[cid] || []).forEach((s) => {
                        let nu;
                        do { nu = '_' + randomId(8); } while (seen.has(nu) || usernameExists(nu));
                        seen.add(nu);
                        if (s.username) renameStudentUsername(cid, s.username, nu);
                        s.username = nu;
                        s.passHash = null;
                        delete s.password;
                        delete s.prevUsername;
                        s.registered = false;
                        delete s.registeredAt;
                    });
                });
                state.accountsV2 = true;
                persistAll(true);
                renderGuruKelasTab();
                window.showToast('Semua akun siswa dikosongkan. Nama, nilai, dan poin tetap aman. Siswa kini mendaftar lewat tombol Daftar.');
            }
            function maybeMigrateAccountsV2() {
                if (state.accountsV2) return;
                window.openDialog('Pembaruan Sistem Akun Siswa',
                    'Semua username dan password siswa akan DIKOSONGKAN. Nama siswa, kelas, nilai, presensi, dan poin TETAP AMAN. Setelah ini setiap siswa mendaftar sendiri lewat tombol Daftar: pilih kelas dan nama, lalu buat username dan password. Lanjutkan?',
                    false, () => { migrateAccountsV2(); });
            }
            function finalizeRename(cid, s) {
                if (!s || !s.prevUsername) return false;
                const oldU = s.prevUsername;
                delete s.prevUsername;
                if (oldU !== s.username) renameStudentUsername(cid, oldU, s.username);
                return true;
            }
            function captureAuthSelection() {
                const kSel = document.getElementById('auth-kelas');
                const nSel = document.getElementById('daftar-nama-select');
                const cid = kSel ? kSel.value : '';
                let name = '';
                if (cid && nSel && nSel.value !== '') name = ((state.students[cid] || [])[Number(nSel.value)] || {}).name || '';
                return { cid, name };
            }
            function restoreAuthSelection(sel) {
                window.onAuthJenjangChange();
                const kSel = document.getElementById('auth-kelas');
                const nSel = document.getElementById('daftar-nama-select');
                if (kSel && sel.cid && Array.from(kSel.options || []).some((o) => o.value === sel.cid)) {
                    kSel.value = sel.cid;
                    window.onAuthKelasChange();
                    if (sel.name && nSel) {
                        const idx = (state.students[sel.cid] || []).findIndex((s) => s.name === sel.name && !s.registered);
                        if (idx >= 0) nSel.value = String(idx);
                    }
                }
            }
            async function verifyRegistrationClaim(uname, hash, name) {
                const url = firebaseConfig.databaseUrl ? firebaseConfig.databaseUrl + '/' + firebaseConfig.rootPath + '/state/students.json' : '';
                if (!url) return { ok: true };
                let data;
                try {
                    const res = await fetch(url, { cache: 'no-store' });
                    if (!res.ok) return { ok: false, reason: 'net' };
                    data = await res.json();
                } catch (e) { return { ok: false, reason: 'net' }; }
                const matches = [];
                Object.keys(data || {}).forEach((cid) => {
                    const v = data[cid];
                    const arr = Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.keys(v).map((k) => v[k]) : []);
                    arr.forEach((s) => { if (s && String(s.username || '').toLowerCase() === uname) matches.push({ cid, s }); });
                });
                const mine = matches.find((m) => m.s.passHash === hash && m.s.name === name);
                if (!mine) return { ok: false, reason: 'lost' };
                if (matches.length > 1) {
                    const sorted = matches.slice().sort((a, b) => ((a.s.registeredAt || 0) - (b.s.registeredAt || 0)) || String(a.cid + a.s.name).localeCompare(String(b.cid + b.s.name)));
                    if (sorted[0] !== mine) return { ok: false, reason: 'dup' };
                }
                return { ok: true };
            }
            // Mengembalikan data siswa bila berhasil, atau null (setelah menampilkan pesan)
            async function registerStudent(cid, selName, uname, pass, pass2) {
                const list = state.students[cid] || [];
                const idx = list.findIndex((s) => s.name === selName && !s.registered);
                if (idx < 0) {
                    window.showToast('Nama ini sudah terdaftar. Bila itu nama Anda dan bukan Anda yang mendaftar, minta guru mereset.');
                    return null;
                }
                if (!/^[a-z0-9][a-z0-9_-]{2,19}$/.test(uname)) {
                    window.showToast('Username 3-20 karakter: huruf kecil, angka, tanda - dan _ (diawali huruf/angka, tanpa spasi atau titik).');
                    return null;
                }
                if (usernameExists(uname, list[idx])) { window.showToast('Username sudah dipakai siswa lain. Pilih yang lain.'); return null; }
                if (pass.length < 4) { window.showToast('Password minimal 4 karakter.'); return null; }
                if (pass !== pass2) { window.showToast('Ulangi password dengan benar. Isi kedua kolom password harus sama.'); return null; }

                const target = list[idx];
                const oldU = target.username;
                let hash;
                try { hash = await hashSecret(pass); } catch (e) {
                    window.showToast('Browser tidak mendukung pengamanan password. Gunakan browser terbaru dan alamat https.');
                    return null;
                }
                const pwEnc = await encryptForTeacher(pass);
                const rollback = () => {
                    target.username = oldU;
                    target.passHash = null;
                    target.registered = false;
                    delete target.registeredAt;
                    delete target.prevUsername;
                    delete target.pwEnc;
                };
                // Langkah 1: klaim nama dulu (data lama belum dipindah)
                target.username = uname;
                target.passHash = hash;
                delete target.password;
                if (pwEnc) target.pwEnc = pwEnc; else delete target.pwEnc;
                target.registered = true;
                target.registeredAt = Date.now();
                if (oldU && oldU !== uname) target.prevUsername = oldU; else delete target.prevUsername;
                persistAll(false);
                await flushCloud();
                const check = await verifyRegistrationClaim(uname, hash, target.name);
                if (!check.ok) {
                    if (check.reason === 'lost') {
                        await window.syncCloudState(false);
                        window.showToast('Pendaftaran bentrok dengan siswa lain. Pilih nama Anda lagi lalu coba kembali.');
                    } else if (check.reason === 'dup') {
                        rollback();
                        persistAll(false);
                        await flushCloud();
                        window.showToast('Username sudah dipakai siswa lain. Pilih username yang lain.');
                    } else {
                        rollback();
                        persistAll(false);
                        window.showToast('Koneksi bermasalah saat mendaftar. Coba lagi.');
                    }
                    return null;
                }
                // Langkah 2: pindahkan nilai/presensi/poin lama ke username baru
                finalizeRename(cid, target);
                persistAll(true);
                return target;
            }

            function materializeGradeColumns() {
                let changed = false;
                state.classes.forEach((c) => {
                    if (c.jenjang !== 'X' && c.jenjang !== 'XI') return;
                    const e = state.gradeColumnsByClass && state.gradeColumnsByClass[c.id];
                    if (!e || typeof e !== 'object') { setClassCols(c.id, classCols(c.id)); changed = true; }
                });
                if (changed) persistAll(true);
            }


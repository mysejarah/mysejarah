/* MY SEJARAH - Hash PIN & password, pembatasan login, foto profil & badge
   Bagian 8 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // ================= KEAMANAN: hash PIN & password =================
            function b64FromBytes(buf) {
                let s = '';
                new Uint8Array(buf).forEach((b) => { s += String.fromCharCode(b); });
                return btoa(s);
            }
            function bytesFromB64(b64) {
                const s = atob(b64);
                const a = new Uint8Array(s.length);
                for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
                return a;
            }
            async function pbkdf2Bits(secret, saltBytes, iterations) {
                const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
                return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations }, key, 256);
            }
            async function hashSecret(secret) {
                const salt = crypto.getRandomValues(new Uint8Array(16));
                const iterations = 100000;
                const bits = await pbkdf2Bits(String(secret), salt, iterations);
                return 'p1$' + iterations + '$' + b64FromBytes(salt) + '$' + b64FromBytes(bits);
            }
            async function verifyHash(secret, stored) {
                try {
                    const parts = String(stored).split('$');
                    if (parts[0] !== 'p1' || parts.length !== 4) return false;
                    const bits = await pbkdf2Bits(String(secret), bytesFromB64(parts[2]), parseInt(parts[1], 10));
                    return b64FromBytes(bits) === parts[3];
                } catch (e) {
                    return false;
                }
            }
            function isPersonalized(s) {
                return !!(s && (s.passHash || (s.password && s.password !== '123')));
            }
            async function verifyStudentPassword(s, pass) {
                if (s.passHash) return verifyHash(pass, s.passHash);
                if (s.password) return s.password === pass;   // data lama (teks biasa), dimigrasi setelah login
                return false;
            }
            async function verifyGuruPin(pin) {
                if (state.guruPinHash) return verifyHash(pin, state.guruPinHash);
                if (state.guruPin) return pin === state.guruPin;  // data lama (teks biasa)
                return pin === '123456';                           // PIN awal
            }

            const loginGuard = { siswa: { fails: 0, until: 0 }, guru: { fails: 0, until: 0 } };
            function loginLockMessage(kind) {
                const left = loginGuard[kind].until - Date.now();
                return left > 0 ? 'Terlalu banyak percobaan salah. Coba lagi dalam ' + Math.ceil(left / 1000) + ' detik.' : '';
            }
            function registerLoginFail(kind) {
                const g = loginGuard[kind];
                g.fails += 1;
                if (g.fails >= 5) { g.until = Date.now() + 60000; g.fails = 0; }
            }
            function registerLoginOk(kind) { loginGuard[kind].fails = 0; }

            function updatePinWarning(showToast) {
                const el = document.getElementById('pin-default-warning');
                const isDefault = !state.guruPinHash && !state.guruPin;
                if (el) el.classList.toggle('hidden', !isDefault);
                if (isDefault && showToast) window.showToast('PIN guru masih bawaan. Segera ganti di tab Profil & Keamanan PIN.');
            }

            // Mengamankan data lama (PIN & password teks biasa) setelah guru berhasil masuk
            async function secureLegacyData(pin) {
                try {
                    let changed = false;
                    if (!state.guruPinHash && state.guruPin) {
                        state.guruPinHash = await hashSecret(pin);
                        state.guruPin = null;
                        pendingLegacyCleanup = true;
                        changed = true;
                    }
                    if (!state.accountsV2) {
                        // Akun siswa akan dikosongkan oleh pembaruan sistem akun; jangan diproses dulu
                        if (changed) persistAll(true);
                        return;
                    }
                    let needHash = false;
                    Object.keys(state.students).forEach((cid) => {
                        (state.students[cid] || []).forEach((s) => {
                            if (s.password !== undefined && s.password !== '123' && s.password !== '') needHash = true;
                        });
                    });
                    if (needHash) window.showToast('Mengamankan password siswa, mohon tunggu...');
                    for (const cid of Object.keys(state.students)) {
                        for (const s of (state.students[cid] || [])) {
                            if (s.password === undefined) continue;
                            if (s.password === '123' || s.password === '') {
                                if (!s.passHash) s.passHash = null;
                            } else if (!s.passHash) {
                                s.passHash = await hashSecret(String(s.password));
                            }
                            delete s.password;
                            changed = true;
                        }
                    }
                    if (changed) {
                        persistAll(true);
                        renderGuruKelasTab();
                    }
                } catch (e) {}
            }

            // ================= FOTO PROFIL & BADGE =================
            const BADGE_CATALOG = [
                { name: 'Sejarawan Muda', emoji: '📜', min: 0 },
                { name: 'Penjelajah Nusantara', emoji: '🧭', min: 0 },
                { name: 'Pelacak Prasasti', emoji: '🪨', min: 0 },
                { name: 'Penjaga Candi', emoji: '🏯', min: 0 },
                { name: 'Kolektor Arsip', emoji: '🗂️', min: 0 },
                { name: 'Saksi Zaman', emoji: '⏳', min: 0 },
                { name: 'Pelaut Jalur Rempah', emoji: '⛵', min: 25 },
                { name: 'Pejuang Proklamasi', emoji: '🚩', min: 50 },
                { name: 'Cendekia Majapahit', emoji: '📖', min: 100 },
                { name: 'Pahlawan Digital', emoji: '🏅', min: 150 },
                { name: 'Guru Besar Sejarah', label: 'Legenda Nusantara', emoji: '🏆', min: 250 },
                { name: 'Pembaca Pemula', emoji: '📚', min: 0, bab: 3 },
                { name: 'Kutu Buku Sejarah', emoji: '🐛', min: 0, bab: 10 },
                { name: 'Pustakawan Nusantara', emoji: '🏛️', min: 0, bab: 25 }
            ];
            const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/;
            let pendingPhoto;          // undefined = tidak berubah, '' = hapus foto
            let pendingBadge = '';

            function badgeLabel(name) {
                const b = BADGE_CATALOG.find((x) => x.name === name);
                return b ? b.emoji + ' ' + (b.label || b.name) : String(name || '');
            }
            function getSafePhoto(u) {
                const p = state.studentPhotos && state.studentPhotos[u];
                return (typeof p === 'string' && p.length < 60000 && PHOTO_RE.test(p)) ? p : '';
            }
            function tinyAvatar(u) {
                const p = getSafePhoto(u);
                return p ? '<img src="' + escapeHtml(p) + '" alt="" class="w-7 h-7 rounded-full object-cover border theme-border shrink-0">' : '';
            }
            function currentTotalPoints() {
                const sess = state.activeSession;
                if (!sess) return 0;
                const cls = state.classes.find((c) => c.id === sess.cid);
                const board = getJenjangLeaderboard(cls ? cls.jenjang : 'XI');
                const me = board.find((r) => r.username === sess.username);
                return me ? me.total : 0;
            }
            function renderSiswaAvatarAndBadge() {
                const sess = state.activeSession;
                if (!sess) return;
                const img = document.getElementById('siswa-avatar-img');
                const ini = document.getElementById('siswa-avatar-initial');
                const photo = getSafePhoto(sess.username);
                if (img) {
                    if (photo) { img.src = photo; img.classList.remove('hidden'); }
                    else { img.removeAttribute('src'); img.classList.add('hidden'); }
                }
                if (ini) {
                    ini.textContent = String(sess.name || 'S').trim().charAt(0).toUpperCase() || 'S';
                    ini.classList.toggle('hidden', !!photo);
                }
                const badgeEl = document.querySelector('#siswa-badge-pill span');
                if (badgeEl) badgeEl.textContent = badgeLabel(state.studentBadges[sess.username] || 'Sejarawan Muda');
            }
            function resizePhotoFile(file) {
                return new Promise((resolve, reject) => {
                    const url = URL.createObjectURL(file);
                    const img = new Image();
                    img.onload = () => {
                        try {
                            const size = 96;
                            const canvas = document.createElement('canvas');
                            canvas.width = size;
                            canvas.height = size;
                            const ctx = canvas.getContext('2d');
                            const s = Math.min(img.width, img.height);
                            ctx.fillStyle = '#ffffff';
                            ctx.fillRect(0, 0, size, size);
                            ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
                            const out = canvas.toDataURL('image/jpeg', 0.65);
                            URL.revokeObjectURL(url);
                            resolve(out);
                        } catch (e) { URL.revokeObjectURL(url); reject(e); }
                    };
                    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')); };
                    img.src = url;
                });
            }
            function renderProfilModal() {
                const sess = state.activeSession;
                if (!sess) return;
                const shown = pendingPhoto === undefined ? getSafePhoto(sess.username) : pendingPhoto;
                const img = document.getElementById('profil-photo-img');
                const ini = document.getElementById('profil-photo-initial');
                if (img) {
                    if (shown) { img.src = shown; img.classList.remove('hidden'); }
                    else { img.removeAttribute('src'); img.classList.add('hidden'); }
                }
                if (ini) {
                    ini.textContent = String(sess.name || 'S').trim().charAt(0).toUpperCase() || 'S';
                    ini.classList.toggle('hidden', !!shown);
                }
                const pts = currentTotalPoints();
                document.getElementById('profil-badge-grid').innerHTML = BADGE_CATALOG.map((b, i) => {
                    const locked = !badgeUnlocked(b, pts);
                    const sel = pendingBadge === b.name;
                    return '<button type="button" ' + (locked ? 'disabled ' : '') + 'onclick="window.selectProfilBadge(' + i + ')" class="rounded-2xl px-3 py-2.5 flex items-center gap-3 text-left border ' + (sel ? 'theme-primary-btn' : 'theme-input') + (locked ? ' opacity-50 cursor-not-allowed' : '') + '">' +
                        '<span class="text-xl">' + b.emoji + '</span>' +
                        '<span><span class="block font-black text-xs">' + escapeHtml(b.label || b.name) + '</span>' +
                        '<span class="block text-[11px] font-bold opacity-80">' + (locked ? badgeNeedText(b) : (sel ? 'Sedang dipakai' : 'Tersedia')) + '</span></span></button>';
                }).join('');
            }
            window.openEditProfilModal = () => {
                const sess = state.activeSession;
                if (!sess) return;
                pendingPhoto = undefined;
                pendingBadge = state.studentBadges[sess.username] || 'Sejarawan Muda';
                renderProfilModal();
                document.getElementById('modal-edit-profil').classList.remove('hidden');
            };
            window.closeEditProfilModal = () => {
                document.getElementById('modal-edit-profil').classList.add('hidden');
            };
            window.handleProfilPhotoChange = async (input) => {
                const f = input && input.files && input.files[0];
                if (input) input.value = '';
                if (!f) return;
                if (!/^image\//.test(f.type)) return window.showToast('File harus berupa gambar (JPG atau PNG).');
                if (f.size > 10 * 1024 * 1024) return window.showToast('Ukuran foto terlalu besar (maksimal 10 MB).');
                try {
                    pendingPhoto = await resizePhotoFile(f);
                    renderProfilModal();
                } catch (e) {
                    window.showToast('Foto tidak bisa dibaca. Coba foto berformat JPG atau PNG.');
                }
            };
            window.removeProfilPhoto = () => {
                pendingPhoto = '';
                renderProfilModal();
            };
            window.selectProfilBadge = (i) => {
                const b = BADGE_CATALOG[i];
                if (!b) return;
                if (!badgeUnlocked(b, currentTotalPoints())) return window.showToast(b.bab ? 'Badge ini terbuka setelah kamu menyelesaikan ' + b.bab + ' bab bacaan.' : 'Badge ini terbuka setelah poinmu mencapai ' + b.min + '.');
                pendingBadge = b.name;
                renderProfilModal();
            };
            window.saveProfil = () => {
                const sess = state.activeSession;
                if (!sess) return;
                const u = sess.username;
                const chosen = BADGE_CATALOG.find((b) => b.name === pendingBadge);
                if (chosen && !badgeUnlocked(chosen, currentTotalPoints())) return window.showToast('Badge ini belum terbuka.');
                if (pendingPhoto !== undefined) {
                    if (pendingPhoto && PHOTO_RE.test(pendingPhoto)) state.studentPhotos[u] = pendingPhoto;
                    else delete state.studentPhotos[u];
                }
                state.studentBadges[u] = pendingBadge;
                persistAll(true);
                window.closeEditProfilModal();
                renderSiswaAvatarAndBadge();
                renderSiswaGameLevels();
                window.showToast('Profil diperbarui.');
            };
            window.removeStudentPhoto = (idx) => {
                const s = (state.students[state.currentClassId] || [])[idx];
                if (!s) return;
                delete state.studentPhotos[s.username];
                persistAll(true);
                renderGuruKelasTab();
                window.showToast('Foto profil ' + s.name + ' dihapus.');
            };


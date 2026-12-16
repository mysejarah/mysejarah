/* MY SEJARAH - Kunci guru, reset password/akun/nilai, wajib ganti password, tab Presensi guru
   Bagian 2 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // ================= KUNCI GURU: password siswa dienkripsi khusus untuk guru =================
            let teacherPriv = null;   // kunci pribadi guru (hanya di memori, setelah PIN dimasukkan)
            const TK_ITER = 150000;
            async function deriveWrapKey(pin, saltBytes, iter) {
                const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pin)), 'PBKDF2', false, ['deriveKey']);
                return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: saltBytes, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
            }
            async function wrapPrivateKey(pkcs8, pin) {
                const salt = crypto.getRandomValues(new Uint8Array(16));
                const iv = crypto.getRandomValues(new Uint8Array(12));
                const key = await deriveWrapKey(pin, salt, TK_ITER);
                const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, pkcs8);
                return { salt: b64FromBytes(salt), iv: b64FromBytes(iv), data: b64FromBytes(data), iter: TK_ITER };
            }
            async function createTeacherKey(pin) {
                const kp = await crypto.subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
                const pub = await crypto.subtle.exportKey('spki', kp.publicKey);
                const priv = await crypto.subtle.exportKey('pkcs8', kp.privateKey);
                const w = await wrapPrivateKey(priv, pin);
                state.teacherKey = Object.assign({ v: 1, pub: b64FromBytes(pub) }, w);
                teacherPriv = kp.privateKey;
            }
            async function unlockTeacherKey(pin) {
                const tk = state.teacherKey;
                if (!tk || !tk.data) return false;
                try {
                    const key = await deriveWrapKey(pin, bytesFromB64(tk.salt), Number(tk.iter) || TK_ITER);
                    const pkcs8 = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytesFromB64(tk.iv) }, key, bytesFromB64(tk.data));
                    teacherPriv = await crypto.subtle.importKey('pkcs8', pkcs8, { name: 'RSA-OAEP', hash: 'SHA-256' }, true, ['decrypt']);
                    return true;
                } catch (e) { return false; }
            }
            async function ensureTeacherKey(pin) {
                try {
                    if (!state.teacherKey) { await createTeacherKey(pin); persistAll(true); }
                    else if (!teacherPriv) { await unlockTeacherKey(pin); }
                } catch (e) {}
            }
            async function rewrapTeacherKey(newPin) {
                if (!teacherPriv || !state.teacherKey) return false;
                const pkcs8 = await crypto.subtle.exportKey('pkcs8', teacherPriv);
                const w = await wrapPrivateKey(pkcs8, newPin);
                state.teacherKey = Object.assign({}, state.teacherKey, w);
                return true;
            }
            // Mengembalikan teks terenkripsi (base64), atau '' bila kunci guru belum ada
            async function encryptForTeacher(text) {
                const tk = state.teacherKey;
                if (!tk || !tk.pub) return '';
                try {
                    const pub = await crypto.subtle.importKey('spki', bytesFromB64(tk.pub), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
                    const ct = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, new TextEncoder().encode(String(text)));
                    return b64FromBytes(ct);
                } catch (e) { return ''; }
            }
            async function decryptForTeacher(b64) {
                if (!teacherPriv) throw new Error('locked');
                const pt = await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, teacherPriv, bytesFromB64(b64));
                return new TextDecoder().decode(pt);
            }
            function genTempPassword() {
                const cs = 'abcdefghjkmnpqrstuvwxyz23456789';
                const a = new Uint8Array(6);
                crypto.getRandomValues(a);
                return Array.from(a).map((b) => cs[b % cs.length]).join('');
            }

            window.showStudentPassword = async (idx) => {
                const s = (state.students[state.currentClassId] || [])[idx];
                if (!s || !s.pwEnc) return window.showToast('Password belum tersedia untuk siswa ini. Tersedia setelah siswa masuk atau mengganti password.');
                if (!teacherPriv) return window.showToast('Kunci password belum terbuka. Keluar lalu masuk lagi sebagai guru.');
                try {
                    const pw = await decryptForTeacher(s.pwEnc);
                    const cell = document.getElementById('pwcell-' + idx);
                    if (cell) cell.innerHTML = '<span class="font-mono font-black">' + escapeHtml(pw) + '</span>';
                    setTimeout(() => { if (state.activeSession && state.activeSession.role === 'guru') renderGuruKelasTab(); }, 8000);
                } catch (e) {
                    window.showToast('Password tidak bisa dibuka (kunci tidak cocok).');
                }
            };

            // ---- Reset Password (data tetap, password sementara) ----
            window.resetStudentPassword = (idx) => {
                const s = (state.students[state.currentClassId] || [])[idx];
                if (!s) return;
                if (!s.registered) return window.showToast('Siswa ini belum mendaftar, belum ada password yang bisa direset.');
                window.openDialog('Reset Password?',
                    'Password ' + s.name + ' akan diganti password sementara. Username, nilai, dan poin tetap. Siswa wajib membuat password baru saat masuk. Lanjutkan?',
                    false, async () => {
                        const temp = genTempPassword();
                        try { s.passHash = await hashSecret(temp); } catch (e) { return window.showToast('Browser tidak mendukung pengamanan password.'); }
                        delete s.password;
                        s.mustChange = true;
                        const enc = await encryptForTeacher(temp);
                        if (enc) s.pwEnc = enc; else delete s.pwEnc;
                        persistAll(true);
                        renderGuruKelasTab();
                        document.getElementById('tp-name').textContent = s.name;
                        document.getElementById('tp-user').textContent = s.username;
                        document.getElementById('tp-pass').textContent = temp;
                        document.getElementById('modal-temp-pass').classList.remove('hidden');
                    });
            };
            window.closeTempPass = () => {
                document.getElementById('modal-temp-pass').classList.add('hidden');
                document.getElementById('tp-pass').textContent = '';
            };
            window.copyTempPass = async () => {
                const txt = 'Username: ' + document.getElementById('tp-user').textContent + '\nPassword sementara: ' + document.getElementById('tp-pass').textContent + '\nSetelah masuk, kamu akan diminta membuat password baru.';
                try { await navigator.clipboard.writeText(txt); window.showToast('Disalin. Kirim ke siswa lewat WhatsApp.'); } catch (e) { window.showToast('Salin manual dari layar.'); }
            };

            // ---- Hapus data siswa (dipakai Reset Nilai & Reset Akun) ----
            function wipeStudentData(cid, u, o) {
                const done = [];
                if (o.quiz) {
                    const subRe = new RegExp('^\\d+_' + escRe(u) + '$');
                    Object.keys(state.submissions).forEach((k) => {
                        if (!subRe.test(k)) return;
                        const sub = state.submissions[k];
                        if (!sub || !sub.cid || sub.cid === cid) delete state.submissions[k];
                    });
                    const g = state.grades[cid + '_' + u];
                    if (g && g.cols) state.tugas.forEach((t) => { delete g.cols[tugasColKey(t)]; });
                    done.push('hasil kuis/tugas');
                }
                if (o.poin) {
                    delete state.gameProgress[u];
                    Object.keys(state.dailyClaimed).forEach((k) => { if (k.indexOf(u + '_') === 0) delete state.dailyClaimed[k]; });
                    done.push('poin game');
                }
                if (o.manual) {
                    delete state.grades[cid + '_' + u];
                    if (state.finalGrades) delete state.finalGrades[cid + '_' + u];
                    if (state.diversiLog) delete state.diversiLog[cid + '_' + u];
                    done.push('nilai manual (UTS, UAS, Diversi, kolom tugas)');
                }
                if (o.hadir) {
                    const attRe = new RegExp('^' + escRe(cid) + '_m_?\\d+_' + escRe(u) + '$');
                    Object.keys(state.attendance).forEach((k) => { if (attRe.test(k)) delete state.attendance[k]; });
                    if (draftAttendance) Object.keys(draftAttendance).forEach((k) => { if (attRe.test(k)) delete draftAttendance[k]; });
                    done.push('presensi');
                }
                if (o.baca) {
                    Object.keys(state.readProgress || {}).forEach((k) => { if (k.indexOf(u + '~') === 0) delete state.readProgress[k]; });
                    done.push('progres & poin bacaan');
                }
                if (o.profil) {
                    delete state.studentBadges[u];
                    delete state.studentPhotos[u];
                    done.push('badge & foto');
                }
                return done;
            }

            let resetNilaiIdx = -1;
            window.openResetNilai = (idx) => {
                const s = (state.students[state.currentClassId] || [])[idx];
                if (!s) return;
                resetNilaiIdx = idx;
                document.getElementById('reset-nilai-name').textContent = s.name;
                document.getElementById('rn-quiz').checked = true;
                document.getElementById('rn-poin').checked = true;
                document.getElementById('rn-baca').checked = false;
                document.getElementById('rn-manual').checked = false;
                document.getElementById('rn-hadir').checked = false;
                document.getElementById('modal-reset-nilai').classList.remove('hidden');
            };
            window.closeResetNilai = () => {
                resetNilaiIdx = -1;
                document.getElementById('modal-reset-nilai').classList.add('hidden');
            };
            window.confirmResetNilai = () => {
                const cid = state.currentClassId;
                const s = (state.students[cid] || [])[resetNilaiIdx];
                if (!s) return window.closeResetNilai();
                const done = wipeStudentData(cid, s.username, {
                    quiz: document.getElementById('rn-quiz').checked,
                    poin: document.getElementById('rn-poin').checked,
                    baca: document.getElementById('rn-baca').checked,
                    manual: document.getElementById('rn-manual').checked,
                    hadir: document.getElementById('rn-hadir').checked
                });
                window.closeResetNilai();
                if (!done.length) return window.showToast('Tidak ada yang dipilih.');
                persistAll(true);
                renderGuruKelasTab();
                renderGuruPenilaianTab();
                window.showToast('Reset untuk ' + s.name + ': ' + done.join(', ') + '.');
            };

            // ---- Reset Akun: akun dikosongkan + SEMUA data siswa dihapus (nama tetap) ----
            window.resetStudentAkun = (idx) => {
                const cid = state.currentClassId;
                const s = (state.students[cid] || [])[idx];
                if (!s) return;
                window.openDialog('Reset Akun?',
                    'Akun ' + s.name + ' dikosongkan dan SEMUA datanya dihapus (nilai, poin, catatan kuis, presensi, bacaan, badge, foto). Hanya nama yang tetap ada, siswa harus mendaftar ulang dari awal. Tindakan ini tidak bisa dibatalkan. Lanjutkan?',
                    false, () => {
                        const oldU = s.username;
                        wipeStudentData(cid, oldU, { quiz: true, poin: true, manual: true, hadir: true, baca: true, profil: true });
                        deleteInboxThread(cid, oldU);
                        s.username = newPlaceholderUsername();
                        s.passHash = null;
                        delete s.password;
                        delete s.pwEnc;
                        delete s.mustChange;
                        delete s.prevUsername;
                        s.registered = false;
                        delete s.registeredAt;
                        persistAll(true);
                        renderGuruKelasTab();
                        renderGuruPenilaianTab();
                        window.showToast('Akun ' + s.name + ' direset total. Siswa bisa mendaftar ulang dari awal.');
                    });
            };

            // ---- Siswa wajib membuat password baru setelah reset password ----
            function maybeForcePasswordChange() {
                const sess = state.activeSession;
                if (!sess || sess.role !== 'siswa') return;
                const s = (state.students[sess.cid] || []).find((x) => x.username === sess.username);
                if (s && s.mustChange) {
                    document.getElementById('fp-new').value = '';
                    document.getElementById('fp-new2').value = '';
                    document.getElementById('modal-force-pass').classList.remove('hidden');
                }
            }
            window.saveForcePass = async () => {
                const sess = state.activeSession;
                if (!sess) return;
                const s = (state.students[sess.cid] || []).find((x) => x.username === sess.username);
                if (!s) return;
                const p1 = document.getElementById('fp-new').value || '';
                const p2 = document.getElementById('fp-new2').value || '';
                if (p1.length < 4) return window.showToast('Password baru minimal 4 karakter.');
                if (p1 !== p2) return window.showToast('Konfirmasi password tidak sama.');
                try {
                    if (s.passHash && await verifyHash(p1, s.passHash)) return window.showToast('Password baru tidak boleh sama dengan password sementara.');
                    s.passHash = await hashSecret(p1);
                } catch (e) { return window.showToast('Browser tidak mendukung pengamanan password.'); }
                const enc = await encryptForTeacher(p1);
                if (enc) s.pwEnc = enc; else delete s.pwEnc;
                delete s.mustChange;
                delete s.password;
                const ss = readSession();
                if (ss && ss.role === 'siswa') { ss.secret = p1; saveSession(ss); }
                persistAll(true);
                document.getElementById('modal-force-pass').classList.add('hidden');
                window.showToast('Password baru tersimpan. Gunakan password ini untuk masuk berikutnya.');
            };

            window.removeStudent = (idx) => {
                (state.students[state.currentClassId] || []).splice(idx, 1);
                persistAll(true);
                renderGuruKelasTab();
                window.showToast('Siswa dihapus.');
            };

            // TAB 2: Presensi / Absensi
            function ensureDraftAttendance() {
                if (!draftAttendance) {
                    draftAttendance = JSON.parse(JSON.stringify(state.attendance));
                }
            }

            function renderGuruAbsensiTab() {
                syncClassDropdowns();
                ensureDraftAttendance();
                const list = state.students[state.currentClassId] || [];
                const container = document.getElementById('absensi-matrix-container');

                const statusEl = document.getElementById('absensi-dirty-status');
                if (statusEl) {
                    statusEl.textContent = attendanceDirty ? 'Belum disimpan' : 'Semua perubahan tersimpan';
                    statusEl.className = attendanceDirty ? 'text-xs font-black text-red-700' : 'text-xs font-black text-emerald-700';
                }

                const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

                let html = `<table class="w-full text-left"><thead><tr class="border-b theme-border theme-muted uppercase text-[11px]">
                    <th class="py-3 px-2">NO</th>
                    <th class="py-3 px-2">NAMA SISWA</th>`;

                state.meetings.forEach((m, idx) => {
                    const dObj = new Date(m.date + 'T00:00:00');
                    const dayName = Number.isNaN(dObj.getTime()) ? '' : dayNames[dObj.getDay()];
                    html += `<th class="py-2 px-3 text-center">
                        <div class="flex items-center justify-center gap-1 font-black">
                            <span>PERTEMUAN ${idx + 1}</span>
                            <button type="button" onclick="window.removeMeeting('${m.id}')" class="text-red-700 font-black">×</button>
                        </div>
                        <div class="mt-1">
                            <input type="date" value="${escapeHtml(m.date)}" onchange="window.updateMeetingDate('${m.id}', this.value)" class="theme-input border rounded-xl px-2.5 py-1 text-xs font-bold">
                        </div>
                        <div class="mt-1 flex items-center justify-center gap-1 text-[11px]">
                            <span>${dayName} •</span>
                            <input type="number" min="1" max="10" value="${m.jp}" onchange="window.updateMeetingJp('${m.id}', this.value)" class="theme-input border rounded-lg px-1.5 py-0.5 w-11 text-center font-black">
                            <span>JP</span>
                        </div>
                    </th>`;
                });

                html += `<th class="py-3 px-2 text-center">H</th>
                    <th class="py-3 px-2 text-center">I</th>
                    <th class="py-3 px-2 text-center">S</th>
                    <th class="py-3 px-2 text-center">A</th>
                    <th class="py-3 px-2 text-center">B</th>
                    <th class="py-3 px-2 text-center">% HADIR</th>
                </tr></thead><tbody class="divide-y theme-border">`;

                studentsSorted(list).forEach(({ s }, rowIdx) => {
                    let h = 0, iz = 0, sk = 0, al = 0, bo = 0;
                    html += `<tr>
                        <td class="py-3 px-2 font-bold">${rowIdx + 1}</td>
                        <td class="py-3 px-2 font-black">${escapeHtml(s.name)}</td>`;

                    state.meetings.forEach((m) => {
                        const key = `${state.currentClassId}_${m.id}_${s.username}`;
                        const val = draftAttendance[key] || 'Hadir';
                        if (val === 'Hadir') h++;
                        else if (val === 'Izin') iz++;
                        else if (val === 'Sakit') sk++;
                        else if (val === 'Alpa') al++;
                        else if (val === 'Bolos') bo++;

                        html += `<td class="py-3 px-2 text-center">
                            <select onchange="window.setDraftAtt('${m.id}', '${s.username}', this.value)" class="theme-input border rounded-xl px-2.5 py-1 text-xs font-bold">
                                <option value="Hadir" ${val === 'Hadir' ? 'selected' : ''}>Hadir</option>
                                <option value="Izin" ${val === 'Izin' ? 'selected' : ''}>Izin</option>
                                <option value="Sakit" ${val === 'Sakit' ? 'selected' : ''}>Sakit</option>
                                <option value="Alpa" ${val === 'Alpa' ? 'selected' : ''}>Alpa</option>
                                <option value="Bolos" ${val === 'Bolos' ? 'selected' : ''}>Bolos</option>
                            </select>
                        </td>`;
                    });

                    const total = state.meetings.length || 1;
                    const pct = Math.round((h / total) * 100);

                    html += `<td class="py-3 px-2 text-center font-black text-emerald-700">${h}</td>
                        <td class="py-3 px-2 text-center font-bold">${iz}</td>
                        <td class="py-3 px-2 text-center font-bold text-amber-700">${sk}</td>
                        <td class="py-3 px-2 text-center font-bold text-red-700">${al}</td>
                        <td class="py-3 px-2 text-center font-bold text-red-800">${bo}</td>
                        <td class="py-3 px-2 text-center font-black brand-title-color">${pct}%</td>
                    </tr>`;
                });

                html += `</tbody></table>`;
                container.innerHTML = html;
            }

            window.addAttendanceMeeting = () => {
                const today = localDateStr();
                state.meetings.push({ id: 'm_' + Date.now(), date: today, jp: 2 });
                attendanceDirty = true;
                renderGuruAbsensiTab();
            };

            window.removeMeeting = (mid) => {
                if (state.meetings.length <= 1) return window.showToast('Minimal 1 pertemuan dipertahankan.');
                state.meetings = state.meetings.filter((m) => m.id !== mid);
                attendanceDirty = true;
                renderGuruAbsensiTab();
            };

            window.updateMeetingDate = (mid, newDate) => {
                const m = state.meetings.find((x) => x.id === mid);
                if (m && newDate) m.date = newDate;
                attendanceDirty = true;
                renderGuruAbsensiTab();
            };

            window.updateMeetingJp = (mid, newJp) => {
                const m = state.meetings.find((x) => x.id === mid);
                if (m) m.jp = Math.max(1, Number(newJp) || 2);
                attendanceDirty = true;
            };

            window.setDraftAtt = (mid, uname, val) => {
                ensureDraftAttendance();
                draftAttendance[`${state.currentClassId}_${mid}_${uname}`] = val;
                attendanceDirty = true;
                renderGuruAbsensiTab();
            };

            window.saveAttendanceChanges = () => {
                ensureDraftAttendance();
                state.attendance = JSON.parse(JSON.stringify(draftAttendance));
                attendanceDirty = false;
                persistAll(true);
                renderGuruAbsensiTab();
                window.showToast('Perubahan presensi berhasil disimpan.');
            };

            window.discardAttendanceChanges = () => {
                draftAttendance = JSON.parse(JSON.stringify(state.attendance));
                attendanceDirty = false;
                renderGuruAbsensiTab();
                window.showToast('Perubahan presensi dibatalkan.');
            };

            // TAB 3: Penilaian & Diversi (Sesuai Gambar 1)

/* MY SEJARAH - Tab Tugas guru, bank soal & koreksi, hasil kuis
   Bagian 5 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            function renderGuruTugasTab() {
                const box = document.getElementById('guru-tugas-list');
                const fbox = document.getElementById('guru-tugas-filter');
                if (fbox) fbox.innerHTML = filterPills(tugasFilter, 'window.setTugasFilter');
                box.innerHTML = (tugasFiltered().length === 0 ? '<div class="theme-card border rounded-3xl p-6 text-center text-xs theme-muted font-bold">Belum ada tugas atau kuis untuk pilihan jenjang ini.</div>' : '') + tugasFiltered().map((t) => `
                    <div class="theme-card border rounded-3xl p-4 flex flex-wrap items-center justify-between gap-2 shadow-sm">
                        <div class="space-y-1">
                            <div class="flex items-center gap-2">
                                <span class="text-[10px] font-black theme-pill border px-2.5 py-0.5 rounded-full">Kode: ${escapeHtml(t.passcode)}</span>
                                <span class="text-[10px] font-black theme-pill border px-2.5 py-0.5 rounded-full">${t.type === 'PG' ? 'Pilihan Ganda' : 'Essay'}</span>
                                <span class="text-[10px] font-bold theme-muted">${escapeHtml(tugasTargetLabel(t))}</span>
                            </div>
                            <h4 class="font-black text-sm">${escapeHtml(t.title)}</h4>
                            <p class="text-xs theme-muted">${t.questions.length} Soal • ${Math.max(1, Number(t.maxAttempts) || 1)}× kesempatan • Kolom Penilaian: <strong>${escapeHtml(t.colName || t.title)}</strong></p>
                            <div class="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                                <span class="theme-muted">Batas pengerjaan (umum):</span>
                                <input type="datetime-local" id="dl-${t.id}" value="${toLocalInput(t.deadline)}" class="theme-input border rounded-lg px-2 py-1 font-bold">
                                <button type="button" onclick="window.saveDeadline(${t.id})" class="theme-pill border px-2.5 py-1 rounded-lg font-black">Simpan</button>
                                ${t.deadline ? `<button type="button" onclick="window.clearDeadline(${t.id})" class="text-red-700 font-black">Hapus batas</button>` : '<span class="theme-muted">(tanpa batas)</span>'}
                                <button type="button" onclick="window.openDeadlineKelas(${t.id})" class="theme-primary-btn px-2.5 py-1 rounded-lg font-black">Batas per kelas</button>
                            </div>
                            ${deadlineSummaryHtml(t)}
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" onclick="window.openTugasResults(${t.id})" class="theme-primary-btn text-xs font-black px-3 py-1.5 rounded-xl">Hasil &amp; Koreksi (${tugasSubmissionCount(t)})${tugasPendingCount(t) ? ` • ${tugasPendingCount(t)} menunggu` : ''}</button>
                            <button type="button" onclick="window.deleteTugas(${t.id})" class="text-red-700 text-xs font-black px-3 py-1.5 rounded-xl bg-red-500/10">Hapus</button>
                        </div>
                    </div>
                `).join('');
            }

            window.publishTugasItem = () => {
                const type = document.getElementById('tugas-tipe-select').value;
                let jenjang = document.getElementById('tugas-jenjang-select').value;
                const selClasses = Array.from(document.querySelectorAll('#tugas-kelas-checks input[type="checkbox"]:checked')).map((x) => x.value);
                if (selClasses.length) {
                    const js = new Set(selClasses.map((id) => (state.classes.find((c) => c.id === id) || {}).jenjang));
                    jenjang = js.size === 1 ? Array.from(js)[0] : 'ALL';
                }
                const passcode = (document.getElementById('tugas-kode-input').value || '').trim().toUpperCase();
                const title = (document.getElementById('tugas-judul-input').value || '').trim();
                const colInput = (document.getElementById('tugas-kolom-input').value || '').trim();
                const count = Math.max(1, Number(document.getElementById('tugas-jumlah-input').value) || 1);
                const weight = Math.max(1, Number(document.getElementById('tugas-bobot-input').value) || 10);

                if (!passcode || !title) return window.showToast('Kode rahasia ujian dan judul tugas wajib diisi.');

                const questions = [];
                const LET = ['A', 'B', 'C', 'D', 'E'];
                for (let i = 0; i < count; i++) {
                    const qText = (document.getElementById(`qb_q_${i}`)?.value || '').trim() || `Pertanyaan ${i + 1}`;
                    if (type === 'ESSAY') {
                        questions.push({ q: qText, options: [], answer: '' });
                        continue;
                    }
                    const raw = LET.map((l) => (document.getElementById(`qb_${l.toLowerCase()}_${i}`)?.value || '').trim());
                    let last = 1;
                    raw.forEach((v, idx) => { if (v) last = Math.max(last, idx); });
                    const opts = raw.slice(0, last + 1).map((v, idx) => v || `Pilihan ${LET[idx]}`);
                    let ans = document.getElementById(`qb_ans_${i}`)?.value || 'A';
                    if (LET.indexOf(ans) > last) ans = 'A';
                    questions.push({ q: qText, options: opts, answer: ans });
                }

                const colName = safeKey(colInput || title).toUpperCase() || 'TUGAS';
                if (selClasses.length) selClasses.forEach((cidSel) => addColumnToClass(cidSel, colName));
                else addColumnToClasses(colName, jenjang);

                state.tugas.unshift({
                    id: Date.now(),
                    title,
                    colName,
                    passcode,
                    jenjang,
                    classes: selClasses,
                    type,
                    weight,
                    maxAttempts: Math.max(1, Math.min(10, Number(document.getElementById('tugas-attempts-input')?.value) || 1)),
                    deadline: parseDeadline(document.getElementById('tugas-deadline-input')?.value),
                    acakSoal: !!document.getElementById('tugas-acak-soal')?.checked,
                    acakOpsi: !!document.getElementById('tugas-acak-opsi')?.checked,
                    questions
                });

                window.toggleCreateTugasModal(false);
                persistAll(true);
                renderGuruTugasTab();
                window.showToast('Tugas/Kuis diterbitkan & kolom nilai ditambahkan.');
            };

            window.deleteTugas = (id) => {
                state.tugas = state.tugas.filter((t) => t.id !== id);
                persistAll(true);
                renderGuruTugasTab();
            };

            // TAB 6: Poin & Peringkat (Sesuai Gambar 2)
            window.adjustUnlockedLevel = (jenjang, delta) => {
                if (jenjang === 'X') {
                    state.gameConfig.unlockedX = Math.max(1, Math.min(state.gameConfig.maxX, state.gameConfig.unlockedX + delta));
                    document.getElementById('level-open-X').textContent = `${state.gameConfig.unlockedX} / ${state.gameConfig.maxX}`;
                } else if (jenjang === 'XI') {
                    state.gameConfig.unlockedXI = Math.max(1, Math.min(state.gameConfig.maxXI, state.gameConfig.unlockedXI + delta));
                    document.getElementById('level-open-XI').textContent = `${state.gameConfig.unlockedXI} / ${state.gameConfig.maxXI}`;
                }
                persistAll(true);
            };

            window.renderPoinGuru = () => {
                document.getElementById('level-open-X').textContent = `${state.gameConfig.unlockedX} / ${state.gameConfig.maxX}`;
                document.getElementById('level-open-XI').textContent = `${state.gameConfig.unlockedXI} / ${state.gameConfig.maxXI}`;

                const jen = document.getElementById('poin-jenjang-select').value === 'X' ? 'X' : 'XI';
                const maxLvl = jen === 'XI' ? state.gameConfig.maxXI : state.gameConfig.maxX;

                const rows = [];
                state.classes.filter((c) => c.jenjang === jen).forEach((c) => {
                    (state.students[c.id] || []).forEach((s) => {
                        const gRec = state.grades[`${c.id}_${s.username}`] || { cols: {}, diversi: 0 };
                        const tugasPts = Math.round((taskStats(c.id, gRec).avg || 0) * 10) / 10;
                        const aktifPts = parseFloat(gRec.diversi) || 0;
                        const prog = state.gameProgress[s.username] || { passedLevel: 0, gamePts: 0, loginPts: 0, bonusPts: 0 };

                        let hadirPts = 0;
                        state.meetings.forEach((m) => {
                            if ((state.attendance[`${c.id}_${m.id}_${s.username}`] || '') === 'Hadir') hadirPts += 1;
                        });

                        const bacaPts = readPoints(s.username);
                        const total = Math.max(0, tugasPts + hadirPts + aktifPts + prog.loginPts + prog.gamePts + prog.bonusPts + bacaPts);
                        rows.push({
                            name: s.name,
                            cls: c.name,
                            tugas: tugasPts,
                            hadir: hadirPts,
                            aktif: aktifPts,
                            login: prog.loginPts,
                            game: prog.gamePts,
                            bonus: prog.bonusPts,
                            baca: bacaPts,
                            total,
                            passedLevel: prog.passedLevel
                        });
                    });
                });

                rows.sort((a, b) => b.total - a.total);

                const container = document.getElementById('poin-ranking-container');
                container.innerHTML = `<table class="w-full text-left">
                    <thead>
                        <tr class="border-b theme-border theme-muted text-[11px]">
                            <th class="py-2.5 px-2">#</th>
                            <th class="py-2.5 px-2">Nama</th>
                            <th class="py-2.5 px-2">Kelas</th>
                            <th class="py-2.5 px-2 text-center">Tugas</th>
                            <th class="py-2.5 px-2 text-center">Hadir</th>
                            <th class="py-2.5 px-2 text-center">Aktif</th>
                            <th class="py-2.5 px-2 text-center">Login</th>
                            <th class="py-2.5 px-2 text-center">Game</th>
                            <th class="py-2.5 px-2 text-center">Bonus</th>
                            <th class="py-2.5 px-2 text-center">Baca</th>
                            <th class="py-2.5 px-2 text-center">Total</th>
                            <th class="py-2.5 px-2 text-center">Level</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y theme-border">
                        ${rows.length === 0
                            ? `<tr><td colspan="12" class="py-4 text-center theme-muted">Belum ada siswa di jenjang ini.</td></tr>`
                            : rows.map((r, idx) => `
                                <tr>
                                    <td class="py-2.5 px-2 font-black">${idx + 1}</td>
                                    <td class="py-2.5 px-2 font-black">${escapeHtml(r.name)}</td>
                                    <td class="py-2.5 px-2">${escapeHtml(r.cls)}</td>
                                    <td class="py-2.5 px-2 text-center">${r.tugas}</td>
                                    <td class="py-2.5 px-2 text-center">${r.hadir}</td>
                                    <td class="py-2.5 px-2 text-center">${r.aktif}</td>
                                    <td class="py-2.5 px-2 text-center">${r.login}</td>
                                    <td class="py-2.5 px-2 text-center">${r.game}</td>
                                    <td class="py-2.5 px-2 text-center">${r.bonus}</td>
                                    <td class="py-2.5 px-2 text-center">${r.baca}</td>
                                    <td class="py-2.5 px-2 text-center font-black">${r.total}</td>
                                    <td class="py-2.5 px-2 text-center font-bold">${r.passedLevel}/${maxLvl}</td>
                                </tr>
                            `).join('')
                        }
                    </tbody>
                </table>`;

                const lvlGrid = document.getElementById('level-completion-grid');
                const totalStudents = rows.length;
                let lvlHtml = '';
                for (let l = 1; l <= maxLvl; l++) {
                    const passedCount = rows.filter((r) => r.passedLevel >= l).length;
                    lvlHtml += `<div class="theme-input border rounded-2xl px-4 py-2.5 flex items-center justify-between font-bold">
                        <span>Level ${l}</span>
                        <span class="font-black">${passedCount} / ${totalStudents}</span>
                    </div>`;
                }
                lvlGrid.innerHTML = lvlHtml;
            };

            // TAB 7: Profil & PIN
            window.updateGuruPin = async () => {
                const p = (document.getElementById('new-guru-pin-input').value || '').trim();
                if (p.length < 8) return window.showToast('PIN minimal 8 karakter, campuran huruf dan angka. PIN ini juga melindungi password siswa yang bisa Anda lihat.');
                try {
                    state.guruPinHash = await hashSecret(p);
                } catch (e) {
                    return window.showToast('Browser tidak mendukung pengamanan PIN. Gunakan browser terbaru dan alamat https.');
                }
                try { await rewrapTeacherKey(p); } catch (e) {}
                state.guruPin = null;
                pendingLegacyCleanup = true;
                document.getElementById('new-guru-pin-input').value = '';
                persistAll(true);
                updatePinWarning(false);
                { const ss = readSession(); if (ss && ss.role === 'guru') { ss.secret = p; saveSession(ss); } }
                window.showToast('PIN Guru diperbarui.');
            };

            window.downloadBackupJson = () => {
                const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `my_sejarah_backup_${Date.now()}.json`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            };

            window.applyNewSemester = async () => {
                const newLabel = (document.getElementById('sem-new-label').value || '').trim();
                if (!newLabel) return window.showToast('Isi nama semester baru.');
                // Ambil data terbaru dulu supaya nilai dari perangkat lain ikut terhapus saat reset
                await window.syncCloudState(false);
                if (firebaseConfig.databaseUrl && !cloudReady) {
                    return window.showToast('Belum terhubung ke Firebase. Coba lagi setelah internet stabil.');
                }
                state.semesterLabel = newLabel;
                document.getElementById('active-semester-badge').textContent = newLabel;
                if (document.getElementById('sem-reset-nilai').checked) {
                    try { window.downloadBackupJson(); } catch (e) {}   // cadangan otomatis sebelum dikosongkan
                    state.grades = {};
                    state.attendance = {};
                    draftAttendance = {};
                    state.submissions = {};
                    state.meetings = [{ id: 'm_' + Date.now(), date: localDateStr(), jp: 2 }];
                    attendanceDirty = false;
                }
                window.toggleSemesterModal(false);
                persistAll(true);
                window.showToast(`Semester aktif: ${newLabel}`);
            };

            // Siswa Tabs & Features
            let activeLevelChallenge = null;
            let activeLevelQuestions = [];

            // Bank soal khusus per jenjang (Kelas X dan Kelas XI) serta per level
            const GAME_QUESTION_BANK = {
                X: {
                    1: [
                        { q: 'Apa arti kata "history" yang berasal dari bahasa Yunani "historia"?', opts: ['Penyelidikan atau pengetahuan yang diperoleh melalui penelitian', 'Cerita dongeng turun-temurun', 'Catatan keuangan kerajaan', 'Ramalan masa depan'], ans: 0 },
                        { q: 'Unsur utama dalam sejarah yang menunjukkan kapan suatu peristiwa terjadi disebut...', opts: ['Waktu', 'Ruang', 'Manusia', 'Kausalitas'], ans: 0 },
                        { q: 'Cara berpikir sejarah yang memanjang dalam waktu tetapi menyempit dalam ruang disebut...', opts: ['Diakronik', 'Sinkronik', 'Anakronis', 'Spekulatif'], ans: 0 },
                        { q: 'Cara berpikir sejarah yang meluas dalam ruang tetapi terbatas pada satu waktu tertentu disebut...', opts: ['Sinkronik', 'Diakronik', 'Kronologis', 'Periodisasi'], ans: 0 },
                        { q: 'Urutan peristiwa sejarah sesuai waktu kejadiannya secara beruntun disebut...', opts: ['Kronologis', 'Kausalitas', 'Historiografi', 'Heuristik'], ans: 0 },
                        { q: 'Hubungan sebab-akibat antarperistiwa dalam sejarah disebut...', opts: ['Kausalitas', 'Periodisasi', 'Anakronisme', 'Verifikasi'], ans: 0 },
                        { q: 'Pembabakan waktu dalam sejarah untuk memudahkan pemahaman disebut...', opts: ['Periodisasi', 'Kronik', 'Interpretasi', 'Autentisitas'], ans: 0 },
                        { q: 'Manusia berperan ganda dalam sejarah, yaitu sebagai objek sekaligus...', opts: ['Subjek sejarah', 'Benda purbakala', 'Sumber primer', 'Fosil kehidupan'], ans: 0 },
                        { q: 'Kesalahan menempatkan tokoh, benda, atau peristiwa tidak sesuai zamannya disebut...', opts: ['Anakronisme', 'Diakronik', 'Sinkronik', 'Rekonstruksi'], ans: 0 },
                        { q: 'Fungsi edukatif sejarah bagi kehidupan sehari-hari adalah...', opts: ['Memberikan pelajaran dan kearifan dari masa lalu', 'Menghafal seluruh angka tahun saja', 'Mengganti ilmu ekonomi', 'Meramal kejadian alam'], ans: 0 }
                    ],
                    2: [
                        { q: 'Tahapan pertama dalam penelitian sejarah untuk mencari dan mengumpulkan sumber disebut...', opts: ['Heuristik', 'Verifikasi', 'Interpretasi', 'Historiografi'], ans: 0 },
                        { q: 'Kritik ekstern pada tahap verifikasi bertujuan untuk meneliti...', opts: ['Keaslian dan fisik sumber sejarah', 'Kredibilitas isi kesaksian saksi', 'Makna simbolik peristiwa', 'Gaya bahasa penulis'], ans: 0 },
                        { q: 'Kritik intern pada tahap verifikasi bertujuan untuk menilai...', opts: ['Kredibilitas dan kebenaran isi sumber', 'Jenis kertas dan tinta naskah', 'Tahun pembuatan prasasti', 'Asal usul penemu artefak'], ans: 0 },
                        { q: 'Tahap penafsiran fakta-fakta sejarah yang saling berhubungan disebut...', opts: ['Interpretasi', 'Heuristik', 'Bibliografi', 'Katalogisasi'], ans: 0 },
                        { q: 'Tahap akhir penelitian sejarah berupa penulisan kisah sejarah disebut...', opts: ['Historiografi', 'Verifikasi', 'Heuristik', 'Observasi'], ans: 0 },
                        { q: 'Sumber yang berasal langsung dari zaman peristiwa terjadi seperti prasasti dan arsip disebut...', opts: ['Sumber primer', 'Sumber sekunder', 'Sumber tersier', 'Sumber fiksi'], ans: 0 },
                        { q: 'Buku sejarah yang ditulis berdasarkan kajian atas sumber primer disebut...', opts: ['Sumber sekunder', 'Sumber primer', 'Artefak asli', 'Fosil organik'], ans: 0 },
                        { q: 'Benda hasil karya manusia masa lalu seperti kapak, keris, dan candi termasuk...', opts: ['Artefak', 'Fosil', 'Ekofak', 'Kronik'], ans: 0 },
                        { q: 'Sisa makhluk hidup purba seperti tulang belulang yang membatu disebut...', opts: ['Fosil', 'Artefak', 'Prasasti', 'Babad'], ans: 0 },
                        { q: 'Penulisan sejarah yang berpusat pada raja dan lingkungan istana disebut...', opts: ['Historiografi tradisional', 'Historiografi kolonial', 'Historiografi nasional', 'Historiografi modern'], ans: 0 }
                    ],
                    3: [
                        { q: 'Teori asal-usul nenek moyang bangsa Indonesia yang menyatakan berasal dari Taiwan disebut...', opts: ['Teori Out of Taiwan', 'Teori Out of Africa', 'Teori Nusantara', 'Teori Yunnan'], ans: 0 },
                        { q: 'Rumpun bahasa utama yang digunakan oleh sebagian besar penutur di Nusantara adalah...', opts: ['Austronesia', 'Dravida', 'Sino-Tibet', 'Hamito-Semitik'], ans: 0 },
                        { q: 'Bangsa Proto Melayu masuk ke Nusantara membawa kebudayaan...', opts: ['Neolitikum (Beliung Persegi & Kapak Lonjong)', 'Paleolitikum (Kapak Perimbas)', 'Megalitikum (Menhir & Dolmen)', 'Perunggu (Nekara & Moko)'], ans: 0 },
                        { q: 'Bangsa Deutro Melayu masuk ke Nusantara gelombang kedua membawa kebudayaan...', opts: ['Logam / Perunggu', 'Kapak Genggam Awal', 'Berburu dan Meramu', 'Kuasai Api Sederhana'], ans: 0 },
                        { q: 'Jalur perdagangan rempah kuno yang menghubungkan Nusantara dengan Asia dan Eropa dikenal sebagai...', opts: ['Jalur Rempah', 'Jalur Sutera Darat', 'Jalur Pos Anyer-Panarukan', 'Jalur Trans-Siberia'], ans: 0 },
                        { q: 'Kepulauan di Maluku yang sejak lama dijuluki sebagai Spice Islands penghasil cengkih dan pala adalah...', opts: ['Ternate, Tidore, Bacan, dan Banda', 'Jawa, Bali, Lombok, dan Sumba', 'Bangka, Belitung, Nias, dan Mentawai', 'Sangihe, Talaud, Rote, dan Alor'], ans: 0 },
                        { q: 'Peran Selat Malaka dalam jalur rempah Nusantara adalah...', opts: ['Gerbang penghubung pelayaran Samudra Hindia dan Laut Cina Selatan', 'Batas tertutup larangan berlayar', 'Danau pedalaman di Pulau Jawa', 'Pusat tambang emas di pegunungan'], ans: 0 },
                        { q: 'Pengaruh pertukaran budaya di jalur pelayaran dan perdagangan rempah melahirkan...', opts: ['Akulturasi budaya dan agama di pesisir', 'Isolasi total antar-pulau', 'Hilangnya bahasa daerah', 'Penghapusan tradisi lokal'], ans: 0 },
                        { q: 'Kapal bercadik yang digunakan pelaut Nusantara sejak masa lampau berfungsi untuk...', opts: ['Menjaga keseimbangan kapal di perairan bergelombang', 'Mengangkut hasil tambang batu bara', 'Menjadi benteng pertahanan darat', 'Mengukur kedalaman laut dengan sonar'], ans: 0 },
                        { q: 'Komoditas rempah utama yang sangat dicari bangsa-bangsa di dunia karena nilai ekonominya tinggi adalah...', opts: ['Lada, cengkih, dan pala', 'Karet, kopi, dan teh', 'Tembakau, kina, dan kelapa sawit', 'Gandum, barley, dan oat'], ans: 0 }
                    ],
                    4: [
                        { q: 'Masa praaksara adalah masa ketika manusia belum mengenal...', opts: ['Tulisan', 'Alat batu', 'Api', 'Pertanian'], ans: 0 },
                        { q: 'Zaman batu tua yang ditandai alat batu masih kasar seperti kapak perimbas disebut...', opts: ['Paleolitikum', 'Mesolitikum', 'Neolitikum', 'Megalitikum'], ans: 0 },
                        { q: 'Kjokkenmoddinger adalah tumpukan sampah dapur berupa kulit kerang yang ditemukan di...', opts: ['Pantai timur Sumatra', 'Dataran tinggi Dieng', 'Pegunungan Jayawijaya', ' Lembah Sungai Nil'], ans: 0 },
                        { q: 'Abri sous roche merupakan ciri kehidupan pada masa...', opts: ['Mesolitikum (tinggal di ceruk/gua payung)', 'Zaman Es Kuarter Awal', ' Revolusi Industri', 'Masa Kerajaan Islam'], ans: 0 },
                        { q: 'Perubahan besar dari food gathering menuju food producing terjadi pada masa...', opts: ['Neolitikum', 'Paleolitikum', 'Zaman Arkaikum', 'Zaman Paleozoikum'], ans: 0 },
                        { q: 'Bangunan batu besar untuk pemujaan arwah leluhur seperti menhir, dolmen, dan sarkofagus ciri masa...', opts: ['Megalitikum', 'Paleolitikum', 'Mesolitikum', 'Epipaleolitikum'], ans: 0 },
                        { q: 'Jenis manusia purba yang fosilnya banyak ditemukan di Sangiran dan Trinil oleh Eugene Dubois adalah...', opts: ['Pithecanthropus erectus', 'Australopithecus afarensis', 'Neanderthalensis', 'Cro-Magnon'], ans: 0 },
                        { q: 'Nekara perunggu merupakan benda peninggalan penting pada zaman...', opts: ['Perundagian / Logam', 'Paleolitikum', 'Azoikum', 'Arkais'], ans: 0 },
                        { q: 'Kepercayaan bahwa benda-benda tertentu memiliki kekuatan gaib disebut...', opts: ['Dinamisme', 'Animisme', 'Totemisme', 'Monoteisme'], ans: 0 },
                        { q: 'Kepercayaan bahwa roh nenek moyang mendiami tempat atau benda tertentu disebut...', opts: ['Animisme', 'Dinamisme', 'Panteisme', 'Sekularisme'], ans: 0 }
                    ],
                    5: [
                        { q: 'Kerajaan Hindu tertua di Indonesia yang meninggalkan tujuh prasasti Yupa di Kalimantan Timur adalah...', opts: ['Kerajaan Kutai', 'Kerajaan Tarumanegara', 'Kerajaan Sriwijaya', 'Kerajaan Mataram Kuno'], ans: 0 },
                        { q: 'Prasasti Tugu dan Kebon Kopi merupakan peninggalan kerajaan...', opts: ['Tarumanegara', 'Majapahit', 'Singhasari', 'Kalingga'], ans: 0 },
                        { q: 'Kerajaan maritim Buddha yang menjadi pusat perdagangan dan pembelajaran agama Buddha di Sumatra adalah...', opts: ['Sriwijaya', 'Majapahit', 'Kediri', 'Tarumanegara'], ans: 0 },
                        { q: 'Candi Borobudur merupakan mahakarya arsitektur bercorak...', opts: ['Buddha Mahayana', 'Hindu Siwa', 'Kepercayaan Kapitayan', 'Islam Demak'], ans: 0 },
                        { q: 'Candi Prambanan merupakan kompleks candi Hindu terbesar yang dipersembahkan untuk...', opts: ['Trimurti (Brahma, Wisnu, Siwa)', 'Catur Paramita', 'Walisongo', 'Dewi Sri'], ans: 0 },
                        { q: 'Raja Majapahit yang didampingi Mahapatih Gajah Mada membawa puncak kejayaan adalah...', opts: ['Hayam Wuruk', 'Raden Wijaya', 'Kertarajasa', 'Vikramawardhana'], ans: 0 },
                        { q: 'Sumpah Palapa diucapkan oleh Gajah Mada dengan cita-cita menyatukan...', opts: ['Nusantara', 'Jazirah Arab', 'Eropa Barat', 'Amerika Latin'], ans: 0 },
                        { q: 'Kitab Negarakertagama dikarang oleh Mpu Prapanca pada masa kerajaan...', opts: ['Majapahit', 'Kutai', 'Sriwijaya', 'Pajajaran'], ans: 0 },
                        { q: 'Kerajaan yang didirikan oleh Ken Arok di Malang sebelum berkembang pada masa Kertanegara adalah...', opts: ['Singhasari', 'Majapahit', 'Buleleng', 'Pajang'], ans: 0 },
                        { q: 'Istilah "Bhinneka Tunggal Ika" berasal dari kitab Sutasoma karya...', opts: ['Mpu Tantular', 'Mpu Sedah', 'Mpu Panuluh', 'Empu Kanwa'], ans: 0 }
                    ],
                    6: [
                        { q: 'Kesultanan Islam pertama di Nusantara yang terletak di pesisir Aceh adalah...', opts: ['Samudra Pasai', 'Demak', 'Banten', 'Ternate'], ans: 0 },
                        { q: 'Kerajaan Islam pertama di Pulau Jawa yang menjadi pusat penyebaran Islam oleh Walisongo adalah...', opts: ['Kesultanan Demak', 'Kesultanan Cirebon', 'Kesultanan Mataram Islam', 'Kesultanan Goa-Tallo'], ans: 0 },
                        { q: 'Raden Patah merupakan raja pertama dari...', opts: ['Kesultanan Demak', 'Kesultanan Banjar', 'Kesultanan Pontianak', 'Kesultanan Deli'], ans: 0 },
                        { q: 'Raja Mataram Islam yang terkenal dengan sikap tegas menentang VOC di Batavia adalah...', opts: ['Sultan Agung Hanyokrokusumo', 'Amangkurat I', 'Pakubuwono II', 'Hamengkubuwono I'], ans: 0 },
                        { q: 'Sultan Hasanuddin dari Kesultanan Gowa-Tallo di Sulawesi Selatan dijuluki Belanda sebagai...', opts: ['Ayam Jantan dari Timur', 'Singa dari Utara', 'Elang dari Barat', 'Rajawali dari Selatan'], ans: 0 },
                        { q: 'Persekutuan dagang di Maluku yang dipimpin oleh Ternate adalah...', opts: ['Uli Lima', 'Uli Siwa', 'VOC', 'Kongsi Tiga'], ans: 0 },
                        { q: 'Salah satu saluran penyebaran Islam di Nusantara melalui seni pertunjukan wayang dilakukan oleh...', opts: ['Sunan Kalijaga', 'Sunan Ampel', 'Sunan Giri', 'Sunan Gunung Jati'], ans: 0 },
                        { q: 'Kesultanan Banten mencapai puncak kejayaan perdagangan lada pada masa pemerintahan...', opts: ['Sultan Ageng Tirtayasa', 'Sultan Haji', 'Raden Fatah', 'Sultan Babullah'], ans: 0 },
                        { q: 'Perjanjian Bongaya tahun 1667 menandai melemahnya posisi kesultanan...', opts: ['Gowa-Tallo (Makassar)', 'Samudra Pasai', 'Palembang Darussalam', 'Banjarmasin'], ans: 0 },
                        { q: 'Kesultanan Islam di Kalimantan Selatan yang berpusat di Martapura/Banjarmasin adalah...', opts: ['Kesultanan Banjar', 'Kesultanan Siak', 'Kesultanan Sambas', 'Kesultanan Bulungan'], ans: 0 }
                    ],
                    7: [
                        { q: 'Masuknya unsur budaya luar yang diterima tanpa menghilangkan kepribadian budaya asli disebut...', opts: ['Akulturasi', 'Asimilasi total', 'Segregasi', 'Kolonialisasi'], ans: 0 },
                        { q: 'Punden berundak pada masa megalitikum berakulturasi dengan bangunan...', opts: ['Candi', 'Benteng modern', 'Stadion', 'Pelabuhan kontainer'], ans: 0 },
                        { q: 'Atap masjid kuno di Nusantara seperti Masjid Agung Demak yang bertingkat ganjil menyerupai...', opts: ['Meru / atap tumpang tradisional', 'Kubah baja modern', 'Piramida kaca', 'Menara jam'], ans: 0 },
                        { q: 'Penggunaan huruf Pallawa dan bahasa Sanskerta pada awal masa Hindu-Buddha berkembang menjadi...', opts: ['Huruf dan bahasa Jawa Kuno / Kawi', 'Huruf Hiroglif', 'Huruf Paku', 'Bahasa Latin resmi'], ans: 0 },
                        { q: 'Seni ukir dan relief pada candi serta nisan kuno menunjukkan kelanjutan tradisi...', opts: ['Seni rupa dan ukir tradisi lokal Nusantara', 'Lukis kubisme Eropa', 'Patung Yunani kuno', 'Kaligrafi Jepang'], ans: 0 },
                        { q: 'Kalender Saka yang digunakan di Jawa memadukan perhitungan Hindu dengan penyesuaian...', opts: ['Tradisi lokal dan kelak sistem Hijriah pada masa Sultan Agung', 'Kalender Maya', 'Kalender Romawi Kuno', 'Kalender Julian murni'], ans: 0 },
                        { q: 'Tradisi grebeg di lingkungan keraton Jawa merupakan bentuk akulturasi antara...', opts: ['Upacara tradisi keraton/lokal dan perayaan keagamaan', 'Upacara panen gandum Eropa', 'Festival musim salju', 'Pesta olahraga'], ans: 0 },
                        { q: 'Gamelan sebagai ansambel musik tradisional Nusantara digunakan pula sebagai...', opts: ['Media pengiring dakwah, upacara adat, dan seni pertunjukan', 'Alat komunikasi telegraf', 'Mesin penggerak kapal', 'Alat ukur gempa'], ans: 0 },
                        { q: 'Pengaruh aksara Arab yang diadaptasi untuk menulis bahasa Melayu disebut...', opts: ['Tulisan Arab Melayu / Jawi', 'Tulisan Hangul', 'Tulisan Kanji', 'Tulisan Sirilik'], ans: 0 },
                        { q: 'Sikap terbuka masyarakat Nusantara dalam menerima budaya baru sambil menyaringnya menunjukkan...', opts: ['Ketahanan dan kearifan budaya lokal', 'Ketidakmampuan berkarya', 'Penolakan terhadap ilmu', 'Kehilangan jati diri'], ans: 0 }
                    ],
                    8: [
                        { q: 'Berpikir diakronik menekankan pada...', opts: ['Proses peristiwa yang berkesinambungan dari waktu ke waktu', 'Analisis struktur pada satu saat saja', 'Perbandingan cuaca global', 'Perhitungan matematika'], ans: 0 },
                        { q: 'Kritik sumber dalam penelitian sejarah terbagi menjadi kritik...', opts: ['Ekstern dan intern', 'Visual dan audio', 'Kuantitatif dan statistik', 'Geografis dan astronomis'], ans: 0 },
                        { q: 'Jalur rempah berperan penting menjadikan kepulauan Nusantara sebagai...', opts: ['Pusat pertemuan niaga dan budaya lintas bangsa', 'Wilayah tertutup tanpa perdagangan', 'Padang pasir kering', 'Benua terpisah'], ans: 0 },
                        { q: 'Kjokkenmoddinger berasal dari bahasa Denmark yang berarti...', opts: ['Sampah dapur', 'Istana raja', 'Benteng batu', 'Kapal layar'], ans: 0 },
                        { q: 'Prasasti Yupa menggunakan huruf Pallawa dan bahasa...', opts: ['Sanskerta', 'Melayu modern', 'Belanda', 'Portugis'], ans: 0 },
                        { q: 'Kesultanan Samudra Pasai terletak di wilayah...', opts: ['Aceh', 'Jawa Timur', 'Bali', 'Papua'], ans: 0 },
                        { q: 'Kitab Sutasoma yang memuat ungkapan Bhinneka Tunggal Ika ditulis oleh...', opts: ['Mpu Tantular', 'Ranggawarsita', 'Pramoedya', 'Hamka'], ans: 0 },
                        { q: 'Akulturasi budaya terjadi ketika...', opts: ['Dua kebudayaan bertemu dan saling memengaruhi dengan tetap mempertahankan ciri khasnya', 'Budaya lokal musnah sepenuhnya', 'Tidak ada kontak antarbudaya', 'Hanya satu bahasa dipakai'], ans: 0 },
                        { q: 'Candi Borobudur terletak di provinsi...', opts: ['Jawa Tengah', 'Sumatra Utara', 'Kalimantan Barat', 'Sulawesi Selatan'], ans: 0 },
                        { q: 'Tujuan mempelajari sejarah bagi pelajar adalah...', opts: ['Mengambil hikmah, menumbuhkan kesadaran identitas, dan berpikir kritis', 'Menghafal tanpa memahami makna', 'Menyalahkan masa lalu', 'Mengabaikan fakta'], ans: 0 }
                    ]
                },
                XI: {
                    1: [
                        { q: 'Jatuhnya kota Konstantinopel ke tangan Kesultanan Ottoman pada tahun 1453 mendorong bangsa Eropa mencari...', opts: ['Jalur pelayaran langsung ke pusat rempah-rempah', 'Wilayah kutub selatan', 'Pulau-pulau di Samudra Pasifik', 'Benua Antartika'], ans: 0 },
                        { q: 'Semboyan 3G dalam penjelajahan samudra bangsa Barat terdiri atas...', opts: ['Gold, Glory, Gospel', 'Gold, Green, Glory', 'Glory, Grace, Gold', 'Gospel, Guard, Gold'], ans: 0 },
                        { q: 'Pelaut Portugis yang berhasil menguasai pusat perdagangan Malaka pada tahun 1511 adalah...', opts: ['Alfonso de Albuquerque', 'Cornelis de Houtman', 'Jacob van Neck', 'Francis Drake'], ans: 0 },
                        { q: 'Rombongan ekspedisi dagang Belanda pertama yang mendarat di Banten tahun 1596 dipimpin oleh...', opts: ['Cornelis de Houtman', 'Jan Pieterszoon Coen', 'Herman Willem Daendels', 'Thomas Stamford Raffles'], ans: 0 },
                        { q: 'Perusahaan dagang Hindia Timur milik Belanda (VOC) didirikan pada tahun...', opts: ['1602', '1511', '1799', '1816'], ans: 0 },
                        { q: 'Hak istimewa VOC yang mencakup monopoli perdagangan, mencetak uang, dan membentuk tentara disebut...', opts: ['Hak Oktroi', 'Hak Patronase', 'Hak Veto', 'Hak Interpelasi'], ans: 0 },
                        { q: 'Gubernur Jenderal VOC yang memindahkan pusat kekuasaan ke Jayakarta (Batavia) adalah...', opts: ['Jan Pieterszoon Coen', 'Pieter Both', 'Rijkloff van Goens', 'Speelman'], ans: 0 },
                        { q: 'Kebijakan VOC untuk menjaga harga rempah agar tetap tinggi dengan menebang tanaman berlebih disebut...', opts: ['Pelayaran Hongi', 'Contingenten', 'Landrente', 'Preanger Stelsel'], ans: 0 },
                        { q: 'Kebijakan VOC untuk membatasi jumlah tanaman rempah milik rakyat agar tidak melebihi kuota disebut...', opts: ['Ekstirpasi', 'Cultuurstelsel', 'Agrarische Wet', 'Politik Etis'], ans: 0 },
                        { q: 'VOC dibubarkan pemerintah Belanda pada akhir tahun 1799 akibat...', opts: ['Korupsi internal, utang menumpuk, dan kemunduran perdagangan', 'Kemenangan mutlak rakyat di seluruh pulau', 'Bencana alam di Amsterdam', 'Pengambilalihan oleh Portugis'], ans: 0 }
                    ],
                    2: [
                        { q: 'Perlawanan rakyat Maluku terhadap monopoli perdagangan VOC dipimpin oleh tokoh...', opts: ['Sultan Baabullah dan Pattimura', 'Diponegoro dan Imam Bonjol', 'Teuku Umar dan Cut Nyak Dhien', 'Sisingamangaraja XII'], ans: 0 },
                        { q: 'Perang Diponegoro (1825-1830) di Jawa Tengah dipicu oleh...', opts: ['Pemasangan patok jalan melewati makam leluhur dan pajak yang memberatkan rakyat', 'Pembukaan jalur kereta api modern', 'Pendirian Universitas Gadjah Mada', 'Pemindahan ibu kota ke Bandung'], ans: 0 },
                        { q: 'Siasat perang yang digunakan Jenderal De Kock untuk mempersempit gerak pasukan Pangeran Diponegoro adalah...', opts: ['Sistem Benteng Stelsel', 'Gerilya Laut', 'Bumi Hangus Batavia', 'Blokade Samudra'], ans: 0 },
                        { q: 'Perang Padri di Sumatra Barat awalnya merupakan konflik internal terkait...', opts: ['Pemurnian ajaran agama dan adat setempat sebelum campur tangan Belanda', 'Perebutan jalur tambang timah', 'Sengketa perbatasan laut', 'Pembukaan perkebunan karet'], ans: 0 },
                        { q: 'Tokoh pemimpin Perang Padri di Sumatra Barat yang terkenal gigih melawan kolonial Belanda adalah...', opts: ['Tuanku Imam Bonjol', 'Pangeran Antasari', 'Patimura', 'Hasanuddin'], ans: 0 },
                        { q: 'Perang Banjar di Kalimantan Selatan dipimpin antara lain oleh...', opts: ['Pangeran Antasari', 'Sultan Agung', 'Untung Suropati', 'Trunojoyo'], ans: 0 },
                        { q: 'Perang Aceh berlangsung sangat lama dan diwarnai perlawanan tokoh seperti...', opts: ['Teuku Umar, Cut Nyak Dhien, dan Panglima Polim', 'Kapitan Pattimura', 'Pangeran Diponegoro', 'I Gusti Ketut Jelantik'], ans: 0 },
                        { q: 'Penasihat militer Belanda yang merumuskan strategi memecah belah dan menaklukkan Aceh adalah...', opts: ['Snouck Hurgronje', 'Daendels', 'Raffles', 'Van den Bosch'], ans: 0 },
                        { q: 'Perlawanan rakyat Bali terhadap campur tangan Belanda dikenal dengan tradisi heroik...', opts: ['Perang Puputan', 'Perang Bubat', 'Perang Sapta Marga', 'Perang Tondano'], ans: 0 },
                        { q: 'Ciri umum perlawanan sebelum tahun 1908 adalah...', opts: ['Bersifat kedaerahan, bergantung pada kharisma pemimpin, dan masih menggunakan senjata tradisional', 'Terorganisasi secara nasional lintas daerah', 'Dipimpin partai politik modern', 'Menggunakan diplomasi PBB'], ans: 0 }
                    ],
                    3: [
                        { q: 'Tanggal 20 Mei diperingati sebagai Hari Kebangkitan Nasional karena berdirinya organisasi...', opts: ['Budi Utomo', 'Sarekat Islam', 'Indische Partij', 'Partai Nasional Indonesia'], ans: 0 },
                        { q: 'Organisasi pergerakan yang didirikan Tiga Serangkai (Douwes Dekker, Tjipto Mangunkusumo, Ki Hajar Dewantara) adalah...', opts: ['Indische Partij', 'Budi Utomo', 'Taman Siswa', 'Muhammadiyah'], ans: 0 },
                        { q: 'Sarekat Islam yang dipimpin H.O.S. Tjokroaminoto berkembang pesat sebagai organisasi...', opts: ['Ekonomi, keagamaan, dan pergerakan rakyat', 'Militer kerajaan', 'Pelayaran niaga Belanda', 'Pendidikan kedokteran militer'], ans: 0 },
                        { q: 'Kongres Pemuda II pada 28 Oktober 1928 melahirkan ikrar...', opts: ['Sumpah Pemuda', 'Piagam Jakarta', 'Dekrit Presiden', 'Tri Tuntutan Rakyat'], ans: 0 },
                        { q: 'Lagu kebangsaan "Indonesia Raya" ciptaan Wage Rudolf Supratman diperdengarkan pertama kali pada...', opts: ['Kongres Pemuda II tahun 1928', 'Proklamasi 1945', 'Konferensi Asia Afrika', 'Sumpah Palapa'], ans: 0 },
                        { q: 'Perguruan kebangsaan yang didirikan oleh Ki Hajar Dewantara pada 3 Juli 1922 adalah...', opts: ['Taman Siswa', 'STOVIA', 'Volksraad', 'Kweekschool'], ans: 0 },
                        { q: 'Organisasi keagamaan yang didirikan K.H. Ahmad Dahlan pada tahun 1912 adalah...', opts: ['Muhammadiyah', 'Nahdlatul Ulama', 'Persatuan Islam', 'Al-Irsyad'], ans: 0 },
                        { q: 'Organisasi keagamaan yang didirikan K.H. Hasyim Asy\'ari pada tahun 1926 adalah...', opts: ['Nahdlatul Ulama (NU)', 'Budi Utomo', 'Indische Partij', 'Partindo'], ans: 0 },
                        { q: 'Partai Nasional Indonesia (PNI) yang didirikan Ir. Soekarno pada 1927 menetapkan asas perjuangan...', opts: ['Nonkooperatif dan berdiri di atas kaki sendiri (Marhaenisme)', 'Bergabung penuh dengan pasukan kolonial', 'Menghapus bahasa Indonesia', 'Membatasi pendidikan rakyat'], ans: 0 },
                        { q: 'Kongres Perempuan Indonesia pertama diselenggarakan pada tahun 1928 di kota...', opts: ['Yogyakarta', 'Surabaya', 'Medan', 'Makassar'], ans: 0 }
                    ],
                    4: [
                        { q: 'Tentara pendudukan Jepang masuk ke wilayah Indonesia pada awal tahun...', opts: ['1942', '1935', '1945', '1950'], ans: 0 },
                        { q: 'Semboyan propaganda Jepang di awal kedatangannya untuk menarik simpati rakyat adalah...', opts: ['Gerakan Tiga A (Nippon Cahaya Asia, Pelindung Asia, Pemimpin Asia)', 'Trias Politica', 'Bhinneka Tunggal Ika', 'Tut Wuri Handayani'], ans: 0 },
                        { q: 'Organisasi bentukan Jepang pada tahun 1943 yang dipimpin empat serangkai (Soekarno, Hatta, Ki Hajar, K.H. Mas Mansur) adalah...', opts: ['Putera (Pusat Tenaga Rakyat)', 'BPUPKI', 'PPKI', 'KNIP'], ans: 0 },
                        { q: 'Organisasi semi-militer pemuda bentukan Jepang yang melatih baris-berbaris dan bela diri adalah...', opts: ['Seinendan', 'Hokokai', 'Chuo Sangi In', 'Keibodanko'], ans: 0 },
                        { q: 'Kesatuan militer bentukan Jepang yang beranggotakan putra Indonesia untuk membantu pertahanan adalah...', opts: ['PETA (Pembela Tanah Air)', 'KNIL', 'VOC', 'NICA'], ans: 0 },
                        { q: 'Pengerahan tenaga rakyat secara paksa oleh Jepang untuk proyek militer dan infrastruktur disebut...', opts: ['Romusha', 'Rodig', 'Tanam Paksa', 'Sewa Tanah'], ans: 0 },
                        { q: 'Pemberontakan tentara PETA melawan Jepang di Blitar pada Februari 1945 dipimpin oleh...', opts: ['Supriyadi', 'Sudirman', 'Gatot Subroto', 'Ahmad Yani'], ans: 0 },
                        { q: 'Badan yang dibentuk Jepang pada 1 Maret 1945 untuk menyelidiki persiapan kemerdekaan Indonesia adalah...', opts: ['BPUPKI (Dokuritsu Junbi Cosakai)', 'PPKI', 'KNI', 'BKR'], ans: 0 },
                        { q: 'Sidang pertama BPUPKI (29 Mei - 1 Juni 1945) membahas tentang...', opts: ['Dasar negara Indonesia merdeka', 'Pemilihan umum legislatif', 'Pembentukan kabinet parlementer', 'Perjanjian Linggarjati'], ans: 0 },
                        { q: 'Janji kemerdekaan dari Jepang yang disampaikan Perdana Menteri Koiso pada September 1944 dikenal sebagai...', opts: ['Janji Koiso', 'Dekrit Presiden', 'Maklumat Wakil Presiden', 'Perjanjian Renville'], ans: 0 }
                    ],
                    5: [
                        { q: 'Peristiwa penculikan Bung Karno dan Bung Hatta ke luar kota menjelang proklamasi dikenal sebagai peristiwa...', opts: ['Rengasdengklok', 'Bandung Lautan Api', 'Pertempuran Ambarawa', 'Agresi Militer I'], ans: 0 },
                        { q: 'Tujuan golongan muda membawa Soekarno dan Hatta ke Rengasdengklok adalah...', opts: ['Menjauhkan dari pengaruh Jepang dan mempercepat proklamasi kemerdekaan', 'Menyerahkan kekuasaan kepada sekutu', 'Mengadakan pemilu lokal', 'Menunda kemerdekaan hingga 1950'], ans: 0 },
                        { q: 'Teks Proklamasi Kemerdekaan Indonesia diketik oleh...', opts: ['Sayuti Melik', 'Sukarni', 'Ahmad Soebardjo', 'B.M. Diah'], ans: 0 },
                        { q: 'Naskah Proklamasi ditandatangani atas nama bangsa Indonesia oleh...', opts: ['Soekarno dan Mohammad Hatta', 'Dr. Radjiman dan Moh. Yamin', 'Sutan Sjahrir dan Amir Sjarifuddin', 'Sudirman dan Urip Sumoharjo'], ans: 0 },
                        { q: 'Proklamasi Kemerdekaan Indonesia dibacakan pada tanggal 17 Agustus 1945 di...', opts: ['Jalan Pegangsaan Timur No. 56 Jakarta', 'Lapangan IKADA', 'Gedung Merdeka Bandung', 'Istana Bogor'], ans: 0 },
                        { q: 'Lembaga yang dibentuk pada 7 Agustus 1945 untuk melanjutkan persiapan kemerdekaan setelah BPUPKI adalah...', opts: ['PPKI (Dokuritsu Junbi Inkai)', 'BPUPKI', 'DPD', 'MPR'], ans: 0 },
                        { q: 'Sidang PPKI tanggal 18 Agustus 1945 menghasilkan keputusan penting, antara lain...', opts: ['Mengesahkan UUD 1945 serta memilih Soekarno sebagai Presiden dan Hatta sebagai Wakil Presiden', 'Membubarkan Negara Kesatuan Republik Indonesia', 'Menetapkan sistem monarki absolut', 'Membentuk parlemen federal RIS'], ans: 0 },
                        { q: 'Pembagian wilayah Indonesia pada awal kemerdekaan (sidang PPKI 19 Agustus 1945) terdiri atas...', opts: ['8 provinsi', '34 provinsi', '5 provinsi', '15 provinsi'], ans: 0 },
                        { q: 'Badan keamanan yang dibentuk PPKI pada sidang 22 Agustus 1945 sebelum menjadi TKR/TNI adalah...', opts: ['BKR (Badan Keamanan Rakyat)', 'PETA', 'NICA', 'KNIL'], ans: 0 },
                        { q: 'Makna proklamasi bagi bangsa Indonesia adalah...', opts: ['Puncak perjuangan pergerakan nasional dan titik awal berdirinya negara merdeka yang berdaulat', 'Akhir dari seluruh kegiatan belajar', 'Penyerahan kekuasaan dari sekutu tanpa perjuangan', 'Berlakunya hukum kolonial'], ans: 0 }
                    ],
                    6: [
                        { q: 'Pertempuran heroik di Surabaya yang diperingati sebagai Hari Pahlawan terjadi pada tanggal...', opts: ['10 November 1945', '19 Desember 1948', '1 Maret 1949', '27 Desember 1949'], ans: 0 },
                        { q: 'Tokoh yang membakar semangat arek-arek Suroboyo melalui siaran radio pada pertempuran Surabaya adalah...', opts: ['Bung Tomo', 'Jenderal Sudirman', 'Pangeran Diponegoro', 'Sultan Hasanuddin'], ans: 0 },
                        { q: 'Peristiwa pembumihangusan kota bagian selatan oleh rakyat dan pejuang agar tidak dipakai sekutu terjadi di...', opts: ['Bandung Lautan Api', 'Palagan Ambarawa', 'Puputan Margarana', 'Pertempuran Medan Area'], ans: 0 },
                        { q: 'Pertempuran Ambarawa dipimpin oleh Kolonel Sudirman dengan taktik...', opts: ['Gelar Supit Urang', 'Benteng Stelsel', 'Bumi Hangus', 'Perang Parit'], ans: 0 },
                        { q: 'Perjanjian antara Indonesia dan Belanda yang ditandatangani pada 25 Maret 1947 di dekat Cirebon adalah...', opts: ['Perjanjian Linggarjati', 'Perjanjian Renville', 'Perjanjian Roem-Royen', 'Konferensi Meja Bundar'], ans: 0 },
                        { q: 'Perjanjian yang ditandatangani di atas kapal perang milik Amerika Serikat pada awal 1948 adalah...', opts: ['Perjanjian Renville', 'Perjanjian Linggarjati', 'Perjanjian Bongaya', 'Perjanjian Giyanti'], ans: 0 },
                        { q: 'Serangan Umum 1 Maret 1949 di Yogyakarta diprakarsai untuk membuktikan kepada dunia bahwa...', opts: ['TNI dan Republik Indonesia masih ada dan kuat', 'Ibu kota telah dipindahkan ke luar negeri', 'Perang telah berakhir selamanya', 'Belanda menguasai seluruh desa'], ans: 0 },
                        { q: 'Perundingan yang membuka jalan pemulihan pemerintahan Republik Indonesia di Yogyakarta adalah...', opts: ['Perjanjian Roem-Royen', 'Perjanjian Bongaya', 'Perjanjian Saragosa', 'Perjanjian Tordesillas'], ans: 0 },
                        { q: 'Pengakuan kedaulatan Republik Indonesia oleh Belanda melalui Konferensi Meja Bundar (KMB) berlangsung pada...', opts: ['27 Desember 1949', '17 Agustus 1945', '28 Oktober 1928', '1 Juni 1945'], ans: 0 },
                        { q: 'Kembali ke bentuk Negara Kesatuan Republik Indonesia (NKRI) dari RIS resmi terjadi pada tanggal...', opts: ['17 Agustus 1950', '18 Agustus 1945', '5 Juli 1959', '11 Maret 1966'], ans: 0 }
                    ],
                    7: [
                        { q: 'Sistem pemerintahan Indonesia pada periode 1950-1959 yang ditandai sering bergantinya kabinet adalah...', opts: ['Demokrasi Liberal', 'Demokrasi Pancasila', 'Monarki Konstitusional', 'Sistem Parlementer Inggris'], ans: 0 },
                        { q: 'Konferensi Asia Afrika (KAA) tahun 1955 diselenggarakan di kota...', opts: ['Bandung', 'Jakarta', 'Yogyakarta', 'Surabaya'], ans: 0 },
                        { q: 'Dasasila Bandung merupakan hasil kesepakatan penting dari...', opts: ['Konferensi Asia Afrika (KAA) 1955', 'Sidang BPUPKI', 'Kongres Pemuda I', 'Perjanjian Renville'], ans: 0 },
                        { q: 'Dekrit Presiden tanggal 5 Juli 1959 menetapkan, antara lain...', opts: ['Kembali berlakunya UUD 1945 dan pembubaran Konstituante', 'Pembubaran DPR secara permanen', 'Penggabungan dengan negara persemakmuran', 'Penghapusan lagu kebangsaan'], ans: 0 },
                        { q: 'Masa pemerintahan setelah Dekrit Presiden 5 Juli 1959 hingga pertengahan 1960-an dikenal sebagai...', opts: ['Demokrasi Terpimpin', 'Demokrasi Liberal', 'Era Reformasi', 'Masa Pendudukan Belanda'], ans: 0 },
                        { q: 'Pemilihan umum pertama di Indonesia yang berlangsung demokratis dengan partisipasi tinggi terjadi pada tahun...', opts: ['1955', '1945', '1950', '1965'], ans: 0 },
                        { q: 'Politik luar negeri Indonesia yang tidak memihak blok militer mana pun dan aktif perdamaian dunia disebut...', opts: ['Bebas aktif', 'Isolasionis tertutup', 'Ekspansionis', 'Netral pasif tanpa peran'], ans: 0 },
                        { q: 'Pembangunan Monumen Nasional dan Gelora Bung Karno pada masa Demokrasi Terpimpin terkait dengan...', opts: ['Kebijakan proyek mercusuar dan kebanggaan nasional', 'Sistem tanam paksa kolonial', 'Perjanjian KMB', 'Masa pendudukan Jepang'], ans: 0 },
                        { q: 'Lembaga perwakilan yang bertugas menyusun undang-undang dasar baru sebelum Dekrit 1959 adalah...', opts: ['Konstituante', 'DPD', 'Mahkamah Agung', 'BPK'], ans: 0 },
                        { q: 'Salah satu faktor ketidakstabilan politik pada masa Demokrasi Liberal adalah...', opts: ['Sering terjadinya pergantian kabinet dalam waktu singkat', 'Tidak adanya partai politik sama sekali', 'Kekuasaan absolut tunggal tanpa parlemen', 'Berlakunya sistem satu partai'], ans: 0 }
                    ],
                    8: [
                        { q: 'Surat Perintah Sebelas Maret (Supersemar) dikeluarkan pada tahun...', opts: ['1966', '1965', '1959', '1998'], ans: 0 },
                        { q: 'Masa pemerintahan yang dimulai setelah peralihan kekuasaan pertengahan 1960-an hingga 1998 disebut...', opts: ['Orde Baru', 'Orde Lama', 'Demokrasi Liberal', 'Masa RIS'], ans: 0 },
                        { q: 'Program pembangunan jangka panjang pada masa Orde Baru disusun dalam rencana lima tahunan yang disebut...', opts: ['Repelita (Rencana Pembangunan Lima Tahun)', 'Cultuurstelsel', 'Rencana Kasimo', 'Program Benteng'], ans: 0 },
                        { q: 'Swasembada beras dicapai Indonesia pada masa Orde Baru pada tahun...', opts: ['1984', '1955', '1965', '1998'], ans: 0 },
                        { q: 'Krisis moneter Asia tahun 1997-1998 berdampak pada...', opts: ['Melemahnya ekonomi, naiknya harga kebutuhan, dan memicu tuntutan reformasi', 'Penguatan nilai tukar rupiah berlipat ganda', 'Berakhirnya seluruh kegiatan ekonomi', 'Pemindahan ibu kota ke luar negeri'], ans: 0 },
                        { q: 'Peristiwa pengunduran diri Presiden Soeharto yang menandai lahirnya Era Reformasi terjadi pada...', opts: ['21 Mei 1998', '17 Agustus 1945', '5 Juli 1959', '27 Desember 1949'], ans: 0 },
                        { q: 'Salah satu agenda utama Reformasi 1998 adalah...', opts: ['Amandemen UUD 1945, penegakan supremasi hukum, pemberantasan KKN, dan otonomi daerah', 'Menghapus pemilihan umum', 'Menutup akses pers dan kebebasan berpendapat', 'Membentuk pemerintahan militer tertutup'], ans: 0 },
                        { q: 'Kebebasan pers dan demokrasi elektoral setelah 1998 ditandai dengan...', opts: ['Pemilu multipartai secara langsung dan semakin terbukanya informasi publik', 'Pembatasan hanya satu partai peserta pemilu', 'Larangan menerbitkan media massa', 'Penghapusan hak pilih warga'], ans: 0 },
                        { q: 'Pelaksanaan otonomi daerah pada era reformasi memberikan kewenangan lebih luas kepada...', opts: ['Pemerintah daerah untuk mengatur dan mengurus urusan rumah tangganya sendiri', 'Pemerintah pusat atas seluruh urusan desa', 'Lembaga asing', 'Perusahaan swasta'], ans: 0 },
                        { q: 'Pelajaran penting dari dinamika Orde Baru hingga Reformasi adalah...', opts: ['Pentingnya keseimbangan pembangunan ekonomi, demokrasi, transparansi, dan keadilan sosial', 'Mengabaikan peran rakyat', 'Menutup ruang kritik', 'Melupakan sejarah'], ans: 0 }
                    ],
                    9: [
                        { q: 'Semboyan 3G dalam penjelajahan samudra bangsa Barat terdiri atas...', opts: ['Gold, Glory, Gospel', 'Gold, Green, Glory', 'Glory, Grace, Gold', 'Gospel, Guard, Gold'], ans: 0 },
                        { q: 'VOC dibentuk pada tahun...', opts: ['1602', '1511', '1811', '1908'], ans: 0 },
                        { q: 'Hari Kebangkitan Nasional (20 Mei) diperingati atas berdirinya...', opts: ['Budi Utomo', 'Sarekat Islam', 'PNI', 'Indische Partij'], ans: 0 },
                        { q: 'Sumpah Pemuda diikrarkan pada tanggal...', opts: ['28 Oktober 1928', '20 Mei 1908', '17 Agustus 1945', '10 November 1945'], ans: 0 },
                        { q: 'Pengetik naskah Proklamasi Kemerdekaan Indonesia adalah...', opts: ['Sayuti Melik', 'Sukarni', 'Ahmad Soebardjo', 'Latief Hendraningrat'], ans: 0 },
                        { q: 'Hari Pahlawan diperingati setiap tanggal...', opts: ['10 November', '17 Agustus', '1 Juni', '21 April'], ans: 0 },
                        { q: 'Konferensi Asia Afrika (KAA) 1955 berlangsung di...', opts: ['Bandung', 'Jakarta', 'Solo', 'Bogor'], ans: 0 },
                        { q: 'Dekrit Presiden dikeluarkan pada tanggal...', opts: ['5 Juli 1959', '18 Agustus 1945', '21 Mei 1998', '1 Maret 1949'], ans: 0 },
                        { q: 'Era Reformasi di Indonesia dimulai pada tahun...', opts: ['1998', '1945', '1950', '1966'], ans: 0 },
                        { q: 'Prinsip politik luar negeri Indonesia yang dijalankan sejak awal kemerdekaan adalah...', opts: ['Bebas aktif', 'Blok Barat', 'Blok Timur', 'Ekspansi wilayah'], ans: 0 }
                    ]
                }
            };


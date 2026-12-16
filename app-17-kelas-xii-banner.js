/* MY SEJARAH - Kelas XII, naik kelas, ubah nama kelas, banner "Hari ini dalam sejarah", window.onload
   Bagian 17 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // =====================================================================
            // ===== TAHAP 3: naik kelas, mode kelas XII, banner "hari ini dalam sejarah"
            // =====================================================================

            // ---------- Kelas XII (alumni): hanya Materi, Game, Perpustakaan, tanpa poin ----------
            function isXiiSession() {
                const sess = state.activeSession;
                const c = sess && state.classes.find((x) => x.id === sess.cid);
                return !!c && c.jenjang === 'XII';
            }
            function materiVisibleFor(m, jen) { return jen === 'XII' ? true : (m.jenjang === 'ALL' || m.jenjang === jen); }
            function loginPtsFor(cid) {
                const c = state.classes.find((x) => x.id === cid);
                return c && c.jenjang === 'XII' ? 0 : 1;
            }
            let xiiPack = 'XI';
            let gameBoardScope = null;
            window.setGameBoard = (sc) => { gameBoardScope = ['X', 'XI', 'ALL'].includes(sc) ? sc : null; renderSiswaGameLevels(); };
            window.setXiiPack = (p) => { xiiPack = p === 'X' ? 'X' : 'XI'; renderSiswaGameLevels(); };
            function applyAlumniUI(xii) {
                ['tugas', 'info', 'jadwal', 'kontak'].forEach((id) => {
                    const b = document.getElementById('s-tab-' + id);
                    if (b) b.style.display = xii ? 'none' : '';
                });
                const poinP = document.getElementById('siswa-poin-header')?.closest('p');
                if (poinP) poinP.style.display = xii ? 'none' : '';
                ['game-card-poin', 'game-card-klaim', 'siswa-top10-card'].forEach((id) => {
                    const el = document.getElementById(id);
                    if (el) el.style.display = xii ? 'none' : '';
                });
                const desc = document.getElementById('game-level-progress-text')?.closest('p');
                if (desc) desc.style.display = xii ? 'none' : '';
                document.getElementById('game-xii-banner')?.classList.toggle('hidden', !xii);
            }
            function renderXiiGameLevels() {
                const list = xiiPack === 'X' ? state.gameConfig.levelsX : state.gameConfig.levelsXI;
                ['X', 'XI'].forEach((p) => {
                    const b = document.getElementById('xii-pack-' + p);
                    if (b) b.className = 'px-4 py-2 rounded-full text-xs font-black border ' + (xiiPack === p ? 'theme-primary-btn' : 'theme-pill');
                });
                document.getElementById('game-level-progress-text').textContent = 'semua level terbuka';
                document.getElementById('siswa-game-levels-box').innerHTML = list.map((item) =>
                    '<div class="theme-input border rounded-2xl p-4 flex items-center justify-between gap-3"><div class="space-y-1">' +
                    '<div class="font-black text-base">Level ' + item.level + (item.isFinal ? ' <span class="text-[10px] font-black theme-muted uppercase">• Penutup</span>' : '') + '</div></div>' +
                    '<button type="button" onclick="window.startLevelChallenge(' + item.level + ')" class="theme-primary-btn px-4 py-2 rounded-xl text-xs font-black shrink-0 shadow-sm">Latihan</button></div>').join('');
                lucide.createIcons();
            }

            // ---------- Naik kelas / tahun ajaran baru ----------
            function nkNewName(name, from, to) {
                const NUM = { X: '10', XI: '11', XII: '12' };
                const parts = String(name).trim().split(/\s+/);
                let i = 0;
                let changed = false;
                if (parts[i] && parts[i].toUpperCase() === from) { parts[i] = to; i++; changed = true; }
                else if (parts[i] === NUM[from]) { parts[i] = NUM[to]; i++; changed = true; }
                if (changed && parts[i] === NUM[from]) parts[i] = NUM[to];
                return changed ? parts.join(' ') : to + ' ' + parts.join(' ');
            }
            function nkPlan() {
                return {
                    grad: state.classes.filter((c) => c.jenjang === 'XII'),
                    toXII: state.classes.filter((c) => c.jenjang === 'XI'),
                    toXI: state.classes.filter((c) => c.jenjang === 'X')
                };
            }
            function nkCount(c) { return (state.students[c.id] || []).length; }
            window.nkToggle = () => {
                document.getElementById('nk-reset-wrap').classList.toggle('hidden', !document.getElementById('nk-reset').checked);
            };
            window.openNaikKelas = () => {
                const p = nkPlan();
                const line = (c, to, note) => '<div class="theme-input border rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-1"><span class="font-black">' + escapeHtml(c.name) + ' <span class="theme-muted">→</span> ' + escapeHtml(to) + '</span><span class="text-[11px] theme-muted font-bold">' + nkCount(c) + ' siswa' + (note ? ' • ' + note : '') + '</span></div>';
                let html = '';
                p.toXI.forEach((c) => { html += line(c, nkNewName(c.name, 'X', 'XI'), 'naik ke XI'); });
                p.toXII.forEach((c) => { html += line(c, nkNewName(c.name, 'XI', 'XII'), 'naik ke XII'); });
                p.grad.forEach((c) => { html += line(c, 'LULUS (dihapus)', 'XII lama'); });
                if (!html) html = '<div class="theme-muted font-bold">Belum ada kelas.</div>';
                document.getElementById('nk-preview').innerHTML = html;
                document.getElementById('nk-grad-wrap').classList.toggle('hidden', p.grad.length === 0);
                document.getElementById('nk-grad-ok').checked = false;
                document.getElementById('nk-reset').checked = true;
                document.getElementById('nk-poin').checked = false;
                document.getElementById('nk-label').value = '';
                window.nkToggle();
                document.getElementById('modal-naik').classList.remove('hidden');
            };
            window.closeNaikKelas = () => { document.getElementById('modal-naik').classList.add('hidden'); };
            window.applyNaikKelas = async () => {
                const p = nkPlan();
                if (!p.grad.length && !p.toXI.length && !p.toXII.length) return window.showToast('Tidak ada kelas yang bisa dinaikkan.');
                if (p.grad.length && !document.getElementById('nk-grad-ok').checked) return window.showToast('Centang dulu pernyataan bahwa kelas XII lama boleh dihapus.');
                const doReset = document.getElementById('nk-reset').checked;
                const resetPoin = document.getElementById('nk-poin').checked;
                const label = (document.getElementById('nk-label').value || '').trim();
                if (doReset && !label) return window.showToast('Isi nama semester atau tahun ajaran baru.');
                await window.syncCloudState(false);
                if (firebaseConfig.databaseUrl && !cloudReady) return window.showToast('Belum terhubung ke Firebase. Coba lagi setelah internet stabil.');
                const plan = nkPlan();   // data terbaru setelah sinkron
                try { window.downloadBackupJson(); } catch (e) {}   // cadangan otomatis sebelum perubahan

                // 1. Kelas XII lama lulus: semua datanya dihapus
                plan.grad.forEach((c) => {
                    (state.students[c.id] || []).forEach((s) => {
                        wipeStudentData(c.id, s.username, { quiz: true, poin: true, manual: true, hadir: true, baca: true, profil: true });
                        deleteInboxThread(c.id, s.username);
                        if (presenceBase()) {
                            presenceReq('DELETE', 'presence/' + c.id + '_' + s.username).catch(() => {});
                            presenceReq('DELETE', 'presenceDays/' + c.id + '_' + s.username).catch(() => {});
                        }
                    });
                    delete state.students[c.id];
                    if (state.gradeColumnsByClass) delete state.gradeColumnsByClass[c.id];
                    ['katrol', 'publishNilai', 'schedule'].forEach((k) => { if (state[k]) delete state[k][c.id]; });
                });
                const gradIds = new Set(plan.grad.map((c) => c.id));
                state.classes = state.classes.filter((c) => !gradIds.has(c.id));

                // 2. XI naik ke XII (tidak lagi diajar: hanya Materi, Game, Perpustakaan tanpa poin)
                plan.toXII.forEach((c) => {
                    c.name = nkNewName(c.name, 'XI', 'XII');
                    c.jenjang = 'XII';
                });
                // 3. X naik ke XI (progres level game dimulai lagi dari level 1 di soal kelas XI)
                plan.toXI.forEach((c) => {
                    c.name = nkNewName(c.name, 'X', 'XI');
                    c.jenjang = 'XI';
                    (state.students[c.id] || []).forEach((s) => {
                        if (state.gameProgress[s.username]) state.gameProgress[s.username].passedLevel = 0;
                        if (resetPoin) state.gameProgress[s.username] = { passedLevel: 0, gamePts: 0, loginPts: 1, bonusPts: 0 };
                    });
                });
                if (resetPoin) {
                    plan.toXII.forEach((c) => (state.students[c.id] || []).forEach((s) => {
                        state.gameProgress[s.username] = { passedLevel: 0, gamePts: 0, loginPts: 0, bonusPts: 0 };
                    }));
                }

                // 4. Tahun ajaran baru: kosongkan data nilai (poin permainan dan bacaan tetap, kecuali dipilih)
                if (doReset) {
                    state.grades = {};
                    state.attendance = {};
                    draftAttendance = {};
                    state.submissions = {};
                    state.finalGrades = {};
                    state.diversiLog = {};
                    state.katrol = {};
                    state.publishNilai = {};
                    state.schedule = {};
                    state.meetings = [{ id: 'm_' + Date.now(), date: localDateStr(), jp: 2 }];
                    attendanceDirty = false;
                    state.semesterLabel = label;
                    const badge = document.getElementById('active-semester-badge');
                    if (badge) badge.textContent = label;
                    state.classes.filter((c) => c.jenjang === 'X' || c.jenjang === 'XI').forEach((c) => setClassCols(c.id, quizColumnsForJenjang(c.jenjang)));
                } else {
                    materializeGradeColumns();
                }

                const first = state.classes.find((c) => c.jenjang === 'X' || c.jenjang === 'XI');
                state.currentClassId = first ? first.id : '';
                guruJenjang = first && first.jenjang === 'XI' ? 'XI' : 'X';
                persistAll(true);
                window.closeNaikKelas();
                syncClassDropdowns();
                renderGuruKelasTab();
                renderGuruPenilaianTab();
                window.showToast('Naik kelas selesai. Buat kelas X baru lewat tombol Buat Kelas Baru.');
            };


            // ---------- Ubah nama kelas ----------
            window.openRenameKelas = () => {
                const c = state.classes.find((x) => x.id === state.currentClassId);
                if (!c) return window.showToast('Pilih kelas dulu.');
                document.getElementById('rk-name').value = c.name;
                document.getElementById('modal-rename-kelas').classList.remove('hidden');
            };
            window.closeRenameKelas = () => { document.getElementById('modal-rename-kelas').classList.add('hidden'); };
            window.saveRenameKelas = () => {
                const c = state.classes.find((x) => x.id === state.currentClassId);
                if (!c) return;
                const v = String(document.getElementById('rk-name').value || '').trim().toUpperCase().replace(/\s+/g, ' ');
                if (!v) return window.showToast('Nama kelas wajib diisi.');
                if (state.classes.some((x) => x.id !== c.id && x.name === v)) return window.showToast('Nama itu sudah dipakai kelas lain.');
                c.name = v;
                persistAll(true);
                window.closeRenameKelas();
                syncClassDropdowns();
                renderGuruKelasTab();
                renderGuruPenilaianTab();
                window.showToast('Nama kelas diubah menjadi ' + v + '.');
            };

            // ---------- Banner "Hari ini dalam sejarah" ----------
            // Hanya sejarah sejak masa kolonisasi di Indonesia (1511) sampai sekarang.
            // [tanggal MM-DD, tahun, judul, uraian, jenis (p = Indonesia, w = dunia, h = hari peringatan), nama hari]
            const SEJARAH_DATA = [
                ['01-03', 1946, 'Kementerian Agama lahir', 'Kemenag resmi dibentuk. Tanggalnya sekarang jadi Hari Amal Bakti Kemenag.', 'h', 'Hari Amal Bakti Kemenag'],
                ['01-04', 1946, 'Ibu kota pindah ke Yogyakarta', 'Jakarta lagi nggak aman karena pasukan Sekutu dan NICA, jadi pemerintah RI pindah markas ke Yogyakarta.', 'p'],
                ['01-11', 1942, 'Jepang mendarat di Tarakan', 'Pasukan Jepang mulai menyerbu Hindia Belanda lewat Tarakan, Kalimantan Timur. Dari sini wilayah Indonesia jatuh satu per satu ke tangan Jepang.', 'p'],
                ['01-15', 1974, 'Peristiwa Malari', 'Demo mahasiswa saat kunjungan PM Jepang ke Jakarta berubah jadi kerusuhan besar. Isu utamanya: protes terhadap dominasi modal asing.', 'p'],
                ['01-17', 1948, 'Perjanjian Renville', 'RI dan Belanda teken perjanjian di atas kapal USS Renville, tapi hasilnya bikin wilayah RI makin sempit. Kurang menguntungkan, deh.', 'p'],
                ['01-31', 1926, 'Nahdlatul Ulama berdiri', 'KH Hasyim Asy\'ari mendirikan NU di Surabaya. Sekarang NU jadi salah satu organisasi Islam terbesar di dunia.', 'p'],
                ['02-09', 1946, 'PWI berdiri', 'Para wartawan Indonesia bikin wadah sendiri bernama PWI di Surakarta. Tanggalnya diperingati sebagai Hari Pers Nasional.', 'h', 'Hari Pers Nasional'],
                ['02-11', 1899, 'Teuku Umar gugur', 'Pejuang Aceh yang terkenal dengan siasatnya ini gugur di Meulaboh saat melawan Belanda.', 'p'],
                ['02-14', 1945, 'PETA melawan di Blitar', 'Supriyadi dan pasukannya berani angkat senjata melawan Jepang di Blitar. Muda, nekat, dan berani!', 'p'],
                ['03-01', 1942, 'Jepang mendarat di Jawa', 'Pasukan Jepang mendarat di beberapa titik di Jawa. Hanya seminggu kemudian, Belanda menyerah.', 'p'],
                ['03-01', 1949, 'Serangan Umum 1 Maret', 'TNI menguasai Yogyakarta selama enam jam. Pesannya jelas: RI dan TNI masih ada, nggak kalah!', 'p'],
                ['03-08', 1942, 'Belanda menyerah kepada Jepang', 'Pemerintah Hindia Belanda menyerah lewat perundingan di Kalijati, Subang. Era penjajahan Belanda berakhir, era pendudukan Jepang dimulai.', 'p'],
                ['03-09', 1903, 'W.R. Supratman lahir', 'Pencipta lagu Indonesia Raya lahir hari ini. Makanya tanggal ini jadi Hari Musik Nasional.', 'h', 'Hari Musik Nasional'],
                ['03-11', 1966, 'Supersemar', 'Presiden Soekarno menandatangani Surat Perintah Sebelas Maret yang memberi wewenang kepada Letjen Soeharto untuk memulihkan keamanan. Surat ini jadi titik penting peralihan kekuasaan.', 'p'],
                ['03-20', 1602, 'VOC didirikan', 'Bayangin: perusahaan dagang yang punya tentara sendiri. Itulah VOC, yang akhirnya menguasai perdagangan rempah di Nusantara.', 'p'],
                ['03-24', 1946, 'Bandung Lautan Api', 'Warga Bandung rela membakar rumahnya sendiri sebelum pergi supaya kota nggak dipakai Sekutu dan NICA. Pengorbanan yang luar biasa.', 'p'],
                ['03-25', 1947, 'Perjanjian Linggarjati diteken', 'Belanda mengakui kekuasaan de facto RI atas Jawa, Madura, dan Sumatra. Tapi kesepakatannya nggak bertahan lama.', 'p'],
                ['03-26', 1873, 'Perang Aceh dimulai', 'Belanda menyatakan perang kepada Kesultanan Aceh. Perangnya berlangsung puluhan tahun, salah satu perlawanan terlama melawan Belanda.', 'p'],
                ['03-28', 1830, 'Diponegoro ditangkap', 'Pangeran Diponegoro ditangkap Belanda lewat jebakan perundingan di Magelang. Perang Jawa pun berakhir.', 'p'],
                ['04-12', 1961, 'Manusia pertama ke luar angkasa', 'Yuri Gagarin dari Uni Soviet mengorbit Bumi dan jadi manusia pertama di luar angkasa.', 'w'],
                ['04-15', 1912, 'Titanic tenggelam', 'Kapal yang dijuluki "tak bisa tenggelam" ini karam setelah menabrak gunung es di Atlantik Utara pada pelayaran perdananya.', 'w'],
                ['04-18', 1955, 'Konferensi Asia Afrika dibuka', 'Bandung jadi pusat perhatian dunia! KAA menghasilkan Dasasila Bandung yang menyuarakan solidaritas negara Asia-Afrika.', 'p'],
                ['04-21', 1879, 'R.A. Kartini lahir', 'Kartini berjuang lewat tulisan supaya perempuan bisa sekolah dan maju.', 'h', 'Hari Kartini'],
                ['05-01', 1963, 'Irian Barat kembali ke RI', 'Wilayah Irian Barat (sekarang Papua) diserahkan secara administratif kepada Indonesia.', 'p'],
                ['05-02', 1889, 'Ki Hajar Dewantara lahir', 'Bapak Pendidikan Nasional ini lahir hari ini, jadi tanggalnya dirayakan sebagai Hari Pendidikan Nasional.', 'h', 'Hari Pendidikan Nasional'],
                ['05-07', 1949, 'Perjanjian Roem-Royen', 'Kesepakatan ini membuka jalan supaya pemerintah RI bisa balik lagi ke Yogyakarta.', 'p'],
                ['05-08', 1945, 'Jerman menyerah di Perang Dunia II', 'Jerman Nazi menyerah tanpa syarat, dan perang di Eropa pun berakhir.', 'w'],
                ['05-20', 1908, 'Budi Utomo berdiri', 'Organisasi modern pertama di Indonesia ini dirintis para pelajar STOVIA. Tanggalnya jadi Hari Kebangkitan Nasional.', 'h', 'Hari Kebangkitan Nasional'],
                ['05-21', 1998, 'Soeharto mengundurkan diri', 'Setelah lebih dari 30 tahun berkuasa, Soeharto berhenti dan Era Reformasi dimulai.', 'p'],
                ['05-29', 1945, 'Sidang BPUPKI dimulai', 'Para tokoh bangsa mulai membahas dasar negara di sidang pertama BPUPKI, berlangsung sampai 1 Juni 1945.', 'p'],
                ['06-01', 1945, 'Lahirnya Pancasila', 'Soekarno menyampaikan pidato tentang dasar negara. Tanggalnya diperingati sebagai Hari Lahir Pancasila.', 'h', 'Hari Lahir Pancasila'],
                ['06-06', 1901, 'Soekarno lahir', 'Proklamator sekaligus presiden pertama RI lahir pada hari ini.', 'p'],
                ['06-07', 1999, 'Pemilu pertama era Reformasi', 'Rakyat kembali memilih wakilnya di pemilu yang diikuti banyak partai, tak lama setelah Orde Baru berakhir.', 'p'],
                ['06-12', 1670, 'Sultan Hasanuddin wafat', 'Raja Gowa yang dijuluki Ayam Jantan dari Timur ini wafat. Semangat juangnya melawan VOC masih dikenang sampai sekarang.', 'p'],
                ['06-17', 1864, 'Rel kereta api pertama mulai dibangun', 'Pencangkulan pertama jalur Kemijen (Semarang) menuju Tanggung menandai awal sejarah perkeretaapian di Indonesia.', 'p'],
                ['06-21', 1970, 'Soekarno wafat', 'Presiden pertama RI wafat dan dimakamkan di Blitar, Jawa Timur.', 'p'],
                ['06-22', 1945, 'Piagam Jakarta ditandatangani', 'Panitia Sembilan menyepakati naskah yang kelak jadi bahan penting rancangan Pembukaan UUD 1945.', 'p'],
                ['06-28', 1914, 'Franz Ferdinand dibunuh', 'Pembunuhan putra mahkota Austria-Hongaria di Sarajevo jadi pemicu langsung Perang Dunia I.', 'w'],
                ['07-03', 1922, 'Taman Siswa berdiri', 'Ki Hajar Dewantara mendirikan Taman Siswa di Yogyakarta, sekolah untuk anak bangsa dengan semangat kebangsaan.', 'p'],
                ['07-04', 1776, 'Amerika Serikat memproklamasikan kemerdekaan', 'Tiga belas koloni Amerika menyatakan lepas dari Inggris.', 'w'],
                ['07-04', 1927, 'PNI berdiri', 'Soekarno dan kawan-kawan mendirikan Partai Nasional Indonesia di Bandung dengan tujuan Indonesia merdeka.', 'p'],
                ['07-05', 1959, 'Dekrit Presiden', 'Soekarno membubarkan Konstituante dan memberlakukan kembali UUD 1945.', 'p'],
                ['07-05', 2004, 'Pilpres langsung pertama', 'Untuk pertama kalinya, rakyat Indonesia memilih presiden secara langsung (putaran pertama).', 'p'],
                ['07-14', 1789, 'Penyerbuan Bastille', 'Rakyat Paris menyerbu penjara Bastille, simbol dimulainya Revolusi Prancis.', 'w'],
                ['07-20', 1825, 'Perang Jawa dimulai', 'Pangeran Diponegoro memimpin perlawanan besar melawan Belanda. Perang ini berlangsung sampai 1830 dan menguras kas Belanda.', 'p'],
                ['07-20', 1969, 'Manusia pertama di Bulan', 'Neil Armstrong menginjakkan kaki di Bulan lewat misi Apollo 11.', 'w'],
                ['07-21', 1947, 'Agresi Militer Belanda I', 'Belanda menyerang wilayah RI dengan dalih "aksi polisionil".', 'p'],
                ['07-23', 1979, 'UU Kesejahteraan Anak disahkan', 'Undang-Undang No. 4 Tahun 1979 disahkan pada tanggal ini. Lewat Keppres No. 44 Tahun 1984, 23 Juli ditetapkan sebagai Hari Anak Nasional.', 'h', 'Hari Anak Nasional'],
                ['08-06', 1945, 'Bom atom Hiroshima', 'Amerika Serikat menjatuhkan bom atom di Hiroshima, disusul Nagasaki tiga hari kemudian. Peristiwa ini mempercepat berakhirnya Perang Dunia II.', 'w'],
                ['08-07', 1945, 'PPKI dibentuk', 'Jepang membentuk Panitia Persiapan Kemerdekaan Indonesia (PPKI) yang diketuai Soekarno.', 'p'],
                ['08-08', 1967, 'ASEAN berdiri', 'Indonesia, Malaysia, Filipina, Singapura, dan Thailand mendeklarasikan ASEAN di Bangkok.', 'p'],
                ['08-10', 1867, 'Kereta api pertama di Jawa resmi dibuka', 'Jalur Semarang–Tanggung diresmikan setelah pembangunan sejak 1864.', 'p'],
                ['08-10', 1995, 'Pesawat N250 terbang perdana', 'Pesawat karya BJ Habibie dan IPTN ini terbang perdana. Tanggalnya diperingati sebagai Hari Kebangkitan Teknologi Nasional.', 'h', 'Hari Kebangkitan Teknologi Nasional'],
                ['08-14', 1961, 'Pramuka diperkenalkan', 'Gerakan Pramuka diperkenalkan ke publik lewat pawai besar di Jakarta.', 'h', 'Hari Pramuka'],
                ['08-15', 1945, 'Jepang menyerah kepada Sekutu', 'Jepang menyerah dan terjadi kekosongan kekuasaan di Indonesia. Momen ini dimanfaatkan para pemuda untuk mendesak proklamasi.', 'p'],
                ['08-15', 2005, 'Damai Aceh di Helsinki', 'Pemerintah RI dan GAM menandatangani MoU Helsinki yang mengakhiri konflik bersenjata di Aceh.', 'p'],
                ['08-16', 1945, 'Peristiwa Rengasdengklok', 'Para pemuda membawa Soekarno dan Hatta ke Rengasdengklok supaya segera memproklamasikan kemerdekaan tanpa menunggu Jepang.', 'p'],
                ['08-17', 1945, 'Proklamasi Kemerdekaan', 'Soekarno dan Hatta membacakan Proklamasi di Jalan Pegangsaan Timur 56, Jakarta. Merdeka!', 'h', 'Hari Kemerdekaan RI'],
                ['08-17', 1950, 'Kembali jadi negara kesatuan', 'RIS bubar, dan Indonesia kembali berbentuk Negara Kesatuan Republik Indonesia.', 'p'],
                ['08-18', 1930, 'Pledoi "Indonesia Menggugat"', 'Soekarno membacakan pembelaannya di pengadilan Bandung dan mengkritik keras penjajahan.', 'p'],
                ['08-18', 1945, 'PPKI mengesahkan UUD 1945', 'PPKI mengesahkan UUD 1945 serta memilih Soekarno dan Hatta sebagai presiden dan wakil presiden pertama.', 'p'],
                ['08-18', 2018, 'Asian Games 2018 dibuka', 'Indonesia jadi tuan rumah Asian Games 2018 di Jakarta dan Palembang.', 'p'],
                ['08-22', 1945, 'BKR dibentuk', 'Badan Keamanan Rakyat dibentuk sebagai cikal bakal tentara nasional.', 'p'],
                ['08-24', 1511, 'Malaka jatuh ke Portugis', 'Portugis menguasai Malaka, pintu gerbang perdagangan rempah. Inilah awal kehadiran bangsa Eropa di wilayah Nusantara.', 'p'],
                ['08-24', 1962, 'Asian Games 1962 dibuka', 'Jakarta jadi tuan rumah Asian Games, dan Stadion Gelora Bung Karno dibangun untuk ajang ini.', 'p'],
                ['08-28', 1963, '"I Have a Dream"', 'Martin Luther King Jr. berpidato di Washington, D.C. menuntut kesetaraan hak sipil.', 'w'],
                ['08-29', 1945, 'KNIP dilantik', 'Komite Nasional Indonesia Pusat dilantik sebagai badan pembantu presiden.', 'p'],
                ['08-30', 1999, 'Referendum Timor Timur', 'Rakyat Timor Timur memilih lewat referendum yang diselenggarakan PBB, dan mayoritas memilih lepas dari Indonesia.', 'p'],
                ['09-01', 1939, 'Perang Dunia II dimulai', 'Jerman menyerbu Polandia dan perang dunia kedua pun pecah di Eropa.', 'w'],
                ['09-07', 1944, 'Janji Koiso', 'Jepang yang mulai terdesak berjanji akan memberi kemerdekaan kepada Indonesia "di kemudian hari".', 'p'],
                ['09-10', 1912, 'Sarekat Islam berdiri', 'Anggaran dasar Sarekat Islam disahkan di hadapan notaris di Solo. Organisasi ini berkembang besar di bawah H.O.S. Tjokroaminoto.', 'p'],
                ['09-11', 1945, 'RRI berdiri', 'Radio Republik Indonesia berdiri dan jadi corong perjuangan RI. Tanggalnya diperingati sebagai Hari Radio.', 'h', 'Hari Radio'],
                ['09-11', 2001, 'Serangan 11 September', 'Serangan teroris di Amerika Serikat mengubah politik keamanan dunia.', 'w'],
                ['09-17', 1901, 'Politik Etis diumumkan', 'Ratu Wilhelmina menyinggung "hutang budi" Belanda kepada rakyat Hindia dalam pidatonya. Inilah awal Politik Etis.', 'p'],
                ['09-17', 1945, 'PMI berdiri', 'Palang Merah Indonesia dibentuk hanya sebulan setelah proklamasi. Tanggalnya diperingati sebagai Hari PMI.', 'h', 'Hari PMI'],
                ['09-18', 1948, 'Pemberontakan PKI di Madiun', 'Pemberontakan di Madiun dihadapi pemerintah RI yang saat itu juga sedang menghadapi Belanda.', 'p'],
                ['09-19', 1945, 'Rapat Raksasa di Lapangan Ikada', 'Puluhan ribu rakyat memadati Lapangan Ikada, Jakarta, menunjukkan dukungan pada pemerintah RI.', 'p'],
                ['09-28', 1945, 'Kereta api diambil alih dari Jepang', 'Para pegawai kereta api Indonesia mengambil alih Jawatan Kereta Api dari Jepang. Tanggalnya diperingati sebagai Hari Kereta Api.', 'h', 'Hari Kereta Api'],
                ['09-29', 1955, 'Pemilu pertama', 'Rakyat memilih anggota DPR dalam Pemilu pertama Indonesia. Pemilihan Konstituante menyusul pada 15 Desember 1955.', 'p'],
                ['09-30', 1965, 'Gerakan 30 September', 'Sejumlah perwira tinggi TNI Angkatan Darat diculik dan dibunuh dalam peristiwa yang mengubah arah politik Indonesia.', 'p'],
                ['10-01', 1965, 'Hari Kesaktian Pancasila', 'Setiap 1 Oktober diperingati sebagai Hari Kesaktian Pancasila.', 'h', 'Hari Kesaktian Pancasila'],
                ['10-02', 2009, 'Batik diakui UNESCO', 'Batik resmi diakui UNESCO sebagai Warisan Budaya Takbenda, bikin bangga!', 'h', 'Hari Batik Nasional'],
                ['10-03', 1943, 'PETA dibentuk', 'Jepang membentuk Pembela Tanah Air (PETA), pasukan sukarela yang kelak jadi bekal penting bagi tentara Indonesia.', 'p'],
                ['10-03', 1990, 'Jerman bersatu lagi', 'Jerman Barat dan Jerman Timur resmi bersatu kembali.', 'w'],
                ['10-04', 1957, 'Sputnik diluncurkan', 'Uni Soviet meluncurkan Sputnik 1, satelit buatan pertama, dan memulai era perlombaan luar angkasa.', 'w'],
                ['10-05', 1945, 'TKR dibentuk', 'Tentara Keamanan Rakyat dibentuk. Tanggalnya diperingati sebagai Hari TNI.', 'h', 'Hari TNI'],
                ['10-15', 1945, 'Pertempuran Lima Hari di Semarang', 'Rakyat dan pemuda Semarang bertempur melawan pasukan Jepang selama lima hari.', 'p'],
                ['10-16', 1945, 'Maklumat Wakil Presiden No. X', 'Maklumat ini mengubah KNIP jadi lembaga legislatif sementara dan membuka jalan sistem multipartai.', 'p'],
                ['10-19', 1999, 'Amandemen pertama UUD 1945', 'MPR mengesahkan perubahan pertama UUD 1945, salah satunya membatasi masa jabatan presiden.', 'p'],
                ['10-22', 1945, 'Resolusi Jihad', 'KH Hasyim Asy\'ari menyerukan jihad mempertahankan kemerdekaan. Tanggalnya jadi Hari Santri.', 'h', 'Hari Santri'],
                ['10-24', 1945, 'PBB berdiri', 'PBB resmi berdiri setelah Perang Dunia II untuk menjaga perdamaian dunia.', 'w'],
                ['10-28', 1928, 'Sumpah Pemuda', 'Pemuda dari berbagai daerah berikrar satu nusa, satu bangsa, satu bahasa: Indonesia.', 'h', 'Hari Sumpah Pemuda'],
                ['10-31', 1517, 'Martin Luther dan Reformasi Gereja', 'Menurut tradisi, Martin Luther memaku 95 Tesis di pintu gereja Wittenberg dan memicu Reformasi Protestan di Eropa.', 'w'],
                ['11-02', 1949, 'KMB berakhir', 'Konferensi Meja Bundar di Den Haag berakhir dengan kesepakatan penyerahan kedaulatan kepada Indonesia.', 'p'],
                ['11-06', 1908, 'Cut Nyak Dhien wafat', 'Pejuang perempuan Aceh ini wafat di pengasingannya di Sumedang.', 'p'],
                ['11-09', 1989, 'Tembok Berlin runtuh', 'Runtuhnya Tembok Berlin jadi simbol berakhirnya Perang Dingin.', 'w'],
                ['11-10', 1945, 'Pertempuran Surabaya', 'Arek-arek Surabaya berjuang mati-matian melawan pasukan Sekutu. Hari ini kita peringati sebagai Hari Pahlawan.', 'h', 'Hari Pahlawan'],
                ['11-11', 1918, 'Perang Dunia I berakhir', 'Gencatan senjata antara Sekutu dan Jerman mulai berlaku.', 'w'],
                ['11-12', 1959, 'Soekarno menyemprot DDT di Kalasan', 'Presiden Soekarno secara simbolis menyemprotkan DDT di Kalasan, Yogyakarta, menandai gerakan nasional memberantas malaria. Tanggal ini jadi Hari Kesehatan Nasional (pertama diperingati 12 November 1964).', 'h', 'Hari Kesehatan Nasional'],
                ['11-15', 1946, 'Naskah Linggarjati diparaf', 'Delegasi Indonesia dan Belanda memaraf naskah Linggarjati. Resminya baru diteken 25 Maret 1947.', 'p'],
                ['11-18', 1667, 'Perjanjian Bongaya', 'Kerajaan Gowa dipaksa menandatangani perjanjian dengan VOC setelah kalah perang.', 'p'],
                ['11-18', 1912, 'Muhammadiyah berdiri', 'KH Ahmad Dahlan mendirikan Muhammadiyah di Yogyakarta.', 'p'],
                ['11-25', 1945, 'PGRI berdiri', 'Para guru Indonesia bersatu dalam PGRI. Tanggalnya diperingati sebagai Hari Guru Nasional. Terima kasih, Bapak dan Ibu guru!', 'h', 'Hari Guru Nasional'],
                ['12-07', 1941, 'Serangan Pearl Harbor', 'Jepang menyerang pangkalan Amerika di Pearl Harbor dan membuat Amerika Serikat terjun ke Perang Dunia II.', 'w'],
                ['12-10', 1948, 'DUHAM disahkan', 'PBB mengesahkan Deklarasi Universal Hak Asasi Manusia.', 'w'],
                ['12-15', 1945, 'Palagan Ambarawa', 'Pertempuran melawan Sekutu di Ambarawa mencapai puncaknya. Tanggalnya jadi Hari Juang Kartika TNI Angkatan Darat.', 'h', 'Hari Juang Kartika'],
                ['12-16', 1773, 'Boston Tea Party', 'Para kolonis Amerika membuang teh ke laut sebagai protes terhadap pajak Inggris.', 'w'],
                ['12-16', 1817, 'Pattimura dihukum gantung', 'Kapitan Pattimura, pemimpin perlawanan rakyat Maluku, dihukum gantung Belanda di Ambon.', 'p'],
                ['12-19', 1948, 'Agresi Militer Belanda II', 'Belanda menyerang Yogyakarta, lalu Syafruddin Prawiranegara membentuk PDRI. Tanggalnya jadi Hari Bela Negara.', 'h', 'Hari Bela Negara'],
                ['12-22', 1928, 'Kongres Perempuan Indonesia I', 'Perempuan dari berbagai daerah berkumpul di Yogyakarta. Tanggalnya diperingati sebagai Hari Ibu.', 'h', 'Hari Ibu'],
                ['12-25', 1912, 'Indische Partij berdiri', 'Tiga Serangkai mendirikan partai pertama yang terang-terangan menuntut kemerdekaan Hindia.', 'p'],
                ['12-26', 1991, 'Uni Soviet bubar', 'Uni Soviet resmi dibubarkan, menandai berakhirnya Perang Dingin.', 'w'],
                ['12-26', 2004, 'Tsunami Aceh', 'Gempa dan tsunami dahsyat melanda Aceh dan wilayah sekitar Samudra Hindia, salah satu bencana terbesar abad ini.', 'p'],
                ['12-27', 1949, 'Penyerahan kedaulatan', 'Belanda menyerahkan kedaulatan kepada Republik Indonesia Serikat setelah KMB.', 'p'],
                ['12-31', 1799, 'VOC dibubarkan', 'VOC resmi bubar karena bangkrut dan terlilit utang.', 'p']
            ];
            // 1 hari 1 fakta (sejarah masa kolonial sampai sekarang). Urutannya diacak per hari dan baru berulang setelah semua fakta terpakai.
            const SEJARAH_FAKTA = [
                'VOC dulu disebut-sebut sebagai salah satu perusahaan terkaya sepanjang masa. Tapi ujung-ujungnya bangkrut dan bubar tahun 1799. Plot twist banget, kan?',
                'VOC itu perusahaan dagang, tapi punya tentara sendiri dan boleh berperang serta bikin perjanjian atas nama Belanda. Hak istimewa ini disebut hak oktroi.',
                'Batavia dibangun VOC tahun 1619 di atas kota Jayakarta yang direbut dari penguasa setempat. Jakarta yang kamu kenal sekarang berawal dari sini.',
                'Maluku dijuluki Kepulauan Rempah karena cengkeh dan palanya jadi incaran bangsa Eropa. Rempah-rempah inilah alasan utama mereka berlayar jauh ke Nusantara.',
                'Dalam Perjanjian Breda 1667, Inggris mempertahankan New Amsterdam (kini New York), sedangkan Belanda tetap menguasai Pulau Run, penghasil pala di Maluku. Pala saat itu berharga banget!',
                'Gubernur Jenderal Daendels membangun Jalan Raya Pos dari Anyer sampai Panarukan, sekitar 1.000 km. Jalur itu jadi cikal bakal jalur Pantura yang kita kenal sekarang.',
                'Kebun Raya Bogor didirikan tahun 1817 dan jadi salah satu kebun botani tertua di Asia Tenggara.',
                'Inggris sempat berkuasa di Jawa tahun 1811 sampai 1816 di bawah Thomas Stamford Raffles, penulis buku The History of Java.',
                'Sistem Tanam Paksa dimulai tahun 1830. Petani dipaksa menanam tanaman ekspor seperti kopi, tebu, dan nila demi keuntungan pemerintah kolonial.',
                'Novel Max Havelaar karya Multatuli (1860) membongkar penderitaan rakyat akibat Tanam Paksa dan bikin heboh publik Belanda.',
                'Multatuli itu nama pena. Penulis aslinya Eduard Douwes Dekker, mantan pejabat kolonial.',
                'Politik Etis awal abad ke-20 menekankan tiga program: irigasi, edukasi, dan migrasi. Dari pendidikanlah lahir banyak tokoh pergerakan nasional.',
                'Raden Saleh, pelukis Indonesia pertama yang mendunia, melukis "Penangkapan Pangeran Diponegoro" pada tahun 1857.',
                'Perang Jawa (1825 sampai 1830) disebut sebagai salah satu perang terbesar dan paling mahal yang dihadapi Belanda di Hindia.',
                'Perang Padri berlangsung dari 1803 sampai 1838 di Sumatra Barat. Tuanku Imam Bonjol adalah salah satu tokoh sentralnya.',
                'Perang Aceh dimulai tahun 1873 dan berlangsung puluhan tahun. Rakyat Aceh terkenal sangat gigih melawan Belanda.',
                'Cut Nyak Dhien terus memimpin perlawanan di hutan Aceh setelah suaminya, Teuku Umar, gugur.',
                'Kartini menulis banyak surat untuk sahabat-sahabatnya di Belanda. Kumpulan suratnya terbit tahun 1911 dengan judul Door Duisternis tot Licht, atau Habis Gelap Terbitlah Terang.',
                'Dewi Sartika mendirikan sekolah khusus perempuan di Bandung tahun 1904 bernama Sakola Istri.',
                'Medan Prijaji (1907) yang dirintis Tirto Adhi Soerjo dianggap sebagai surat kabar pertama yang dimiliki dan dikelola bumiputra.',
                'Budi Utomo (1908) digagas para pelajar STOVIA, sekolah kedokteran di Batavia.',
                'Indische Partij (1912) adalah partai politik pertama di Hindia yang terang-terangan menuntut kemerdekaan. Pendirinya dikenal sebagai Tiga Serangkai.',
                'Ki Hajar Dewantara menulis "Seandainya Aku Seorang Belanda" tahun 1913, kritik tajam terhadap perayaan kemerdekaan Belanda di tanah jajahan. Akibatnya ia diasingkan.',
                'H.O.S. Tjokroaminoto dijuluki "Raja Jawa tanpa mahkota". Soekarno muda pernah indekos di rumahnya di Surabaya.',
                'Soekarno lulus sebagai insinyur sipil dari Technische Hoogeschool di Bandung (sekarang ITB) tahun 1926.',
                'Mohammad Hatta kuliah ekonomi di Rotterdam, Belanda, dan aktif di organisasi mahasiswa Perhimpunan Indonesia.',
                'Tahun 1925, organisasi mahasiswa Indonesia di Belanda berganti nama jadi Perhimpunan Indonesia, salah satu organisasi pertama yang memakai kata "Indonesia" secara politis.',
                'Kongres Pemuda II (1928) digelar di Batavia. Gedungnya sekarang jadi Museum Sumpah Pemuda di Jalan Kramat Raya.',
                'Lagu Indonesia Raya pertama kali diperdengarkan lewat gesekan biola W.R. Supratman di Kongres Pemuda II tahun 1928.',
                'Bahasa Indonesia berakar dari bahasa Melayu. Para pemuda 1928 memilihnya sebagai bahasa persatuan, bukan bahasa Jawa yang penuturnya paling banyak.',
                'Soekarno membacakan pembelaan berjudul "Indonesia Menggugat" di pengadilan Bandung tahun 1930.',
                'Soekarno pernah diasingkan ke Ende (Flores) dan Bengkulu, sedangkan Hatta dan Sjahrir diasingkan ke Boven Digoel lalu Banda Neira.',
                'Nama "Jakarta" resmi dipakai sejak masa pendudukan Jepang tahun 1942, ketika Batavia diganti jadi Djakarta.',
                'Jepang menduduki Indonesia sekitar tiga setengah tahun (1942 sampai 1945), tapi dampaknya besar: ada PETA, ada juga romusha.',
                'PETA adalah tentara sukarela bentukan Jepang tahun 1943. Banyak perwira tentara Indonesia kemudian berasal dari sini.',
                'Teks Proklamasi 17 Agustus 1945 itu pendek banget, cuma dua paragraf. Tapi dampaknya mengubah sejarah.',
                'Naskah Proklamasi dirumuskan di rumah Laksamana Maeda di Jakarta, yang sekarang jadi Museum Perumusan Naskah Proklamasi.',
                'Bendera Merah Putih yang berkibar saat Proklamasi dijahit oleh Ibu Fatmawati dan dikenal dengan nama Sang Saka Merah Putih.',
                'Soekarno dan Hatta disebut "Dwitunggal" karena berpasangan memimpin Indonesia di awal kemerdekaan.',
                'Pertempuran Surabaya 10 November 1945 bikin Surabaya dijuluki Kota Pahlawan.',
                'Bung Tomo membakar semangat arek-arek Surabaya lewat pidato di radio.',
                'Jenderal Soedirman memimpin perang gerilya dalam kondisi sakit, bahkan sering ditandu.',
                'Pesawat pertama milik Republik, RI-001 Seulawah, dibeli dari sumbangan rakyat Aceh pada tahun 1948.',
                'Yogyakarta pernah jadi ibu kota RI (1946 sampai 1949), dan Sri Sultan Hamengkubuwono IX mendukung penuh Republik.',
                'Oeang Republik Indonesia (ORI), uang pertama yang dikeluarkan Republik, mulai beredar akhir Oktober 1946.',
                'Lambang negara Garuda Pancasila dirancang Sultan Hamid II dan ditetapkan tahun 1950 setelah beberapa kali disempurnakan.',
                'Konferensi Meja Bundar di Den Haag (1949) menghasilkan pengakuan kedaulatan Indonesia oleh Belanda.',
                'Setelah KMB, Indonesia sempat berbentuk Republik Indonesia Serikat (RIS), lalu kembali jadi negara kesatuan pada 17 Agustus 1950.',
                'Pada masa Demokrasi Liberal (1950 sampai 1959), kabinet silih berganti dalam waktu singkat. Ada tujuh kabinet dalam sekitar sembilan tahun.',
                'Pemilu 1955 sering dianggap salah satu pemilu paling demokratis dalam sejarah Indonesia.',
                'Pemilu 1955 digelar dua kali: September untuk memilih DPR dan Desember untuk memilih Konstituante.',
                'Konferensi Asia Afrika 1955 digelar di Gedung Merdeka, Bandung, dan dihadiri 29 negara.',
                'Soekarno termasuk penggagas Gerakan Non-Blok, bersama pemimpin dunia seperti Nehru dan Tito.',
                'Stadion Utama Gelora Bung Karno dibangun untuk Asian Games 1962.',
                'TVRI mulai mengudara tahun 1962, menjelang Asian Games di Jakarta.',
                'Monumen Nasional (Monas) dibangun atas gagasan Soekarno dan diresmikan untuk umum tahun 1975.',
                'Jakarta pernah jadi tuan rumah Ganefo 1963 (Games of the New Emerging Forces), ajang olahraga tandingan Olimpiade versi Soekarno.',
                'Indonesia sempat keluar dari PBB tahun 1965, lalu bergabung kembali tahun 1966.',
                'Dekrit Presiden 5 Juli 1959 mengakhiri masa Demokrasi Liberal dan membawa Indonesia ke Demokrasi Terpimpin.',
                'Soeharto menjabat presiden dari tahun 1967 sampai 1998, periode yang dikenal sebagai Orde Baru.',
                'Orde Baru dikenal dengan program pembangunan lima tahunan yang disebut Repelita.',
                'Program Keluarga Berencana digencarkan pada masa Orde Baru dengan slogan "dua anak cukup".',
                'Indonesia mendapat penghargaan dari FAO tahun 1985 karena berhasil swasembada beras.',
                'Satelit Palapa A1 diluncurkan tahun 1976, menjadikan Indonesia salah satu negara pertama yang punya satelit komunikasi domestik.',
                'Indonesia termasuk salah satu pendiri ASEAN tahun 1967, bersama Malaysia, Filipina, Singapura, dan Thailand.',
                'Krisis moneter 1997 sampai 1998 bikin nilai rupiah anjlok tajam dan memicu krisis ekonomi serta politik.',
                'Era Reformasi dimulai tahun 1998 setelah mahasiswa dan masyarakat menuntut perubahan besar.',
                'UUD 1945 sudah diamandemen empat kali, antara tahun 1999 sampai 2002.',
                'Abdurrahman Wahid (Gus Dur) terpilih sebagai presiden keempat RI pada Oktober 1999.',
                'Megawati Soekarnoputri adalah presiden perempuan pertama Indonesia (2001 sampai 2004).',
                'Mahkamah Konstitusi dibentuk tahun 2003 sebagai hasil dari amandemen UUD 1945.',
                'KPK dibentuk berdasarkan undang-undang tahun 2002 untuk memberantas korupsi.',
                'Pemilihan presiden secara langsung pertama kali digelar tahun 2004, dan Susilo Bambang Yudhoyono terpilih sebagai presiden.',
                'Timor Leste resmi merdeka pada 20 Mei 2002 setelah referendum tahun 1999.',
                'Tsunami Aceh 2004 jadi salah satu bencana terbesar abad ini dan memicu bantuan dari seluruh dunia.',
                'Perjanjian Helsinki 2005 mengakhiri konflik bersenjata di Aceh lewat jalur damai.',
                'Batik Indonesia diakui UNESCO tahun 2009 sebagai Warisan Budaya Takbenda.',
                'Wayang, keris, angklung, noken Papua, dan tari Saman termasuk warisan budaya Indonesia yang diakui UNESCO.',
                'Indonesia dua kali jadi tuan rumah Asian Games: 1962 di Jakarta dan 2018 di Jakarta-Palembang.',
                'Prabowo Subianto dilantik sebagai presiden ke-8 Indonesia pada 20 Oktober 2024.',
                'Sampai sekarang Indonesia sudah punya delapan presiden: Soekarno, Soeharto, Habibie, Gus Dur, Megawati, SBY, Jokowi, dan Prabowo.',
                'Jam Gadang di Bukittinggi dibangun tahun 1926 sebagai hadiah dari Ratu Belanda untuk sekretaris kota.',
                'Pelabuhan Tanjung Priok dibuka tahun 1885 dan jadi pelabuhan penting di Hindia Belanda.',
                'Terusan Suez dibuka tahun 1869 dan mempersingkat pelayaran dari Eropa ke Hindia Belanda.',
                'Puputan Badung (1906) di Bali: raja dan rakyat Badung memilih bertempur sampai titik darah penghabisan melawan Belanda.',
                'Pangeran Antasari memimpin Perang Banjar di Kalimantan Selatan melawan Belanda sejak tahun 1859.',
                'Sisingamangaraja XII, raja Batak, gugur melawan Belanda pada tahun 1907.',
                'Kapitan Pattimura memimpin perlawanan rakyat Maluku melawan Belanda tahun 1817.',
                'Martha Christina Tiahahu, pejuang remaja dari Maluku, ikut berperang bersama Pattimura saat masih sangat muda.',
                'Sultan Hasanuddin dari Gowa dijuluki "Ayam Jantan dari Timur" oleh Belanda.',
                'Muhammadiyah (1912) dan Nahdlatul Ulama (1926) adalah dua organisasi Islam besar yang lahir pada masa kolonial.',
                'Sarekat Islam menjadi organisasi massa yang besar di bawah kepemimpinan H.O.S. Tjokroaminoto.',
                'Kongres Perempuan Indonesia I (1928) di Yogyakarta membahas pendidikan dan hak-hak perempuan.',
                'Rohana Kudus menerbitkan surat kabar perempuan Soenting Melajoe tahun 1912, salah satu pelopor jurnalis perempuan di Indonesia.',
                'Surat kabar Sin Po pernah memuat lagu Indonesia Raya pada tahun 1928.',
                'Hindia Belanda (Nederlandsch-Indie) adalah nama wilayah jajahan Belanda sebelum Indonesia merdeka.',
                'Piagam Jakarta disusun oleh Panitia Sembilan pada 22 Juni 1945 dan jadi bahan penting penyusunan Pembukaan UUD 1945.',
                'Tokoh yang menyampaikan gagasan dasar negara di sidang BPUPKI antara lain Mohammad Yamin, Soepomo, dan Soekarno.',
                'Rumusan final Pancasila seperti yang kita kenal sekarang disahkan PPKI pada 18 Agustus 1945.',
                'Palang Merah Indonesia dibentuk 17 September 1945, hanya sebulan setelah proklamasi.',
                'RRI lahir 11 September 1945 dan jadi corong perjuangan di masa revolusi.',
                'Di masa revolusi (1945 sampai 1949), Indonesia berjuang lewat dua jalur sekaligus: perjuangan bersenjata dan diplomasi.',
                'Serangan Umum 1 Maret 1949 menunjukkan ke dunia bahwa TNI masih ada, tepat saat Belanda mengklaim RI sudah tamat.',
                'PDRI di Sumatra Barat menjaga kelangsungan Republik saat para pemimpin ditawan Belanda.',
                'Perjanjian Linggarjati dan Renville sama-sama sulit bertahan karena Belanda kembali melancarkan agresi militer.',
                'Presiden BJ Habibie adalah presiden ketiga RI dan dikenal sebagai ahli teknologi pesawat terbang.',
                'Pesawat N250 karya IPTN terbang perdana tahun 1995.',
                'Gerakan 30 September 1965 jadi titik balik yang mengubah arah politik Indonesia.',
                'Raden Ajeng Kartini wafat di usia 25 tahun, tapi gagasannya tentang pendidikan perempuan terus hidup sampai sekarang.',
                'Gedung Merdeka di Bandung, tempat KAA 1955, dulunya gedung pertemuan masa kolonial bernama Concordia.',
                'Nama "Indonesia" mulai dipakai dalam tulisan ilmiah abad ke-19, lalu jadi simbol persatuan para pejuang pergerakan nasional.'
            ];
            const SJ_HEADS = ['Spill fakta sejarah buat kamu', 'Fun fact, no cap', 'Biar makin kece hari ini', 'Plot twist sejarah', 'Catat dulu, ya', 'Jangan skip, ini seru', 'Biar nggak ketinggalan info'];
            const BULAN_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
            let sjIdx = 0;
            let sjTotal = 0;
            let sjTimer = null;
            let sjTouchX = null;
            function sjToday() {
                const d = new Date(Date.now() + 7 * 3600 * 1000);
                return { m: d.getUTCMonth() + 1, d: d.getUTCDate(), y: d.getUTCFullYear(), dayNum: Math.floor(d.getTime() / 86400000) };
            }
            function sjGcd(a, b) { return b ? sjGcd(b, a % b) : a; }
            function sjFactIndex(dayNum) {
                const n = SEJARAH_FAKTA.length;
                const k = [37, 41, 43, 47, 53].find((x) => sjGcd(x, n) === 1) || 1;
                return ((dayNum * k) % n + n) % n;   // semua fakta terpakai sebelum ada yang berulang
            }
            const sjDetail = (e) => (window.SEJARAH_DETAIL || {})[e[0] + '|' + e[1]] || '';
            let sjCache = [];
            function sjSlides() {
                const t = sjToday();
                const key = String(t.m).padStart(2, '0') + '-' + String(t.d).padStart(2, '0');
                const dateLbl = t.d + ' ' + BULAN_ID[t.m - 1];
                const today = SEJARAH_DATA.filter((e) => e[0] === key);
                const rank = (e) => (e[4] === 'h' ? 0 : e[4] === 'p' ? 1 : 2);
                today.sort((a, b) => rank(a) - rank(b) || a[1] - b[1]);
                const slides = today.slice(0, 3).map((e) => {
                    const n = t.y - e[1];
                    const ago = n > 0 ? n + ' tahun lalu' : 'tahun ini';
                    if (e[4] === 'h') return { cls: 'sj-k-hari', icon: '✨', chip: 'Hari spesial', head: 'Hari ini: ' + e[5], title: e[2] + ' • ' + ago + ' (' + e[1] + ')', text: sjDetail(e) || e[3], more: !!sjDetail(e), year: String(e[1]) };
                    const world = e[4] === 'w';
                    return { cls: world ? 'sj-k-dunia' : 'sj-k-per', icon: world ? '🌍' : '⏪', chip: world ? 'Flashback dunia' : 'Flashback', head: n > 0 ? n + ' tahun lalu, tepat hari ini' : 'Tepat hari ini', title: e[2] + ' • ' + dateLbl + ' ' + e[1], text: sjDetail(e) || e[3], more: !!sjDetail(e), year: String(e[1]) };
                });
                slides.push({ cls: 'sj-k-fakta', icon: '🧠', chip: '1 hari 1 fakta', head: SJ_HEADS[t.dayNum % SJ_HEADS.length], title: '', text: SEJARAH_FAKTA[sjFactIndex(t.dayNum)], year: '' });
                let extra = [];
                try { extra = typeof window.BerandaSlides === 'function' ? (window.BerandaSlides() || []).slice(0, 2) : []; } catch (e) { extra = []; }
                return extra.concat(slides);
            }
            function sjDots() { document.querySelectorAll('#sj-dots .sj-dot').forEach((d, k) => d.classList.toggle('on', k === sjIdx)); }
            function sjGo(i, instant) {
                const tr = document.getElementById('sj-track');
                if (!tr || !sjTotal) return;
                sjIdx = (i + sjTotal) % sjTotal;
                const calm = instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                tr.scrollTo({ left: sjIdx * tr.clientWidth, behavior: calm ? 'auto' : 'smooth' });
                sjDots();
            }
            function sjCloseModal() {
                const m = document.getElementById('sj-modal');
                if (m) m.classList.remove('on');
                document.body.style.overflow = '';
                sjRestart();
            }
            window.sjOpen = (i) => {
                const s = sjCache[i];
                if (!s) return;
                let m = document.getElementById('sj-modal');
                if (!m) {
                    m = document.createElement('div');
                    m.id = 'sj-modal'; m.className = 'sj-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
                    document.body.appendChild(m);
                    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-sj-close]')) sjCloseModal(); });
                    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') sjCloseModal(); });
                }
                const paras = String(s.text || '').split(/\n+/).map((p) => '<p>' + escapeHtml(p) + '</p>').join('');
                m.innerHTML = '<div class="sj-modal-box ' + s.cls + '"><button type="button" class="sj-modal-x" data-sj-close aria-label="Tutup">&times;</button>' +
                    '<span class="sj-chip">' + s.icon + ' ' + escapeHtml(s.chip) + '</span>' +
                    '<div class="sj-head">' + escapeHtml(s.head) + '</div>' + (s.title ? '<div class="sj-title">' + escapeHtml(s.title) + '</div>' : '') +
                    '<div class="sj-modal-text">' + paras + '</div>' +
                    '<div class="sj-modal-note">Ringkasan untuk belajar. Cek lagi di buku pelajaran atau tanyakan ke guru ya.</div></div>';
                m.classList.add('on'); document.body.style.overflow = 'hidden'; sjStop();
            };
            window.sjMove = (dir) => { sjGo(sjIdx + dir); sjRestart(); };
            window.sjDot = (i) => { sjGo(i); sjRestart(); };
            function sjStop() { if (sjTimer) { clearInterval(sjTimer); sjTimer = null; } }
            function sjRestart() {
                sjStop();
                if (sjTotal > 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) sjTimer = setInterval(() => sjGo(sjIdx + 1), 10000);
            }
            function renderSejarahBanner() {
                const box = document.getElementById('sejarah-banner');
                const tr = document.getElementById('sj-track');
                if (!box || !tr) return;
                const slides = sjSlides();
                sjCache = slides;
                sjTotal = slides.length;
                tr.innerHTML = slides.map((s, idx) =>
                    '<div class="sj-slide ' + s.cls + '">' +
                    (s.year ? '<div class="sj-year">' + escapeHtml(s.year) + '</div>' : '') +
                    '<span class="sj-chip">' + s.icon + ' ' + escapeHtml(s.chip) + '</span>' +
                    '<div class="sj-head">' + escapeHtml(s.head) + '</div>' +
                    (s.title ? '<div class="sj-title">' + escapeHtml(s.title) + '</div>' : '') +
                    '<div class="sj-text">' + escapeHtml(s.text) + '</div>' +
                    (s.more || String(s.text || '').length > 150 ? '<button type="button" class="sj-more" onclick="window.sjOpen(' + idx + ')">Baca selengkapnya &rsaquo;</button>' : '') +
                    (s.go ? '<button type="button" class="sj-more" onclick="window.switchSiswaTab(\'' + s.go + '\')">' + escapeHtml(s.goLabel || 'Buka') + ' &rsaquo;</button>' : '') +
                    '</div>').join('');
                document.getElementById('sj-dots').innerHTML = slides.map((_, i) => '<button type="button" class="sj-dot' + (i === 0 ? ' on' : '') + '" onclick="window.sjDot(' + i + ')" aria-label="Slide ' + (i + 1) + '"></button>').join('');
                box.querySelectorAll('.sj-nav').forEach((b) => { b.style.display = sjTotal > 1 ? '' : 'none'; });
                if (!box.dataset.bound) {
                    box.dataset.bound = '1';
                    let sjScrollT = null;
                    tr.addEventListener('scroll', () => {
                        clearTimeout(sjScrollT);
                        sjScrollT = setTimeout(() => {
                            const k = Math.round(tr.scrollLeft / (tr.clientWidth || 1));
                            if (k !== sjIdx && k >= 0 && k < sjTotal) { sjIdx = k; sjDots(); }
                        }, 60);
                    }, { passive: true });
                    box.addEventListener('touchstart', sjStop, { passive: true });
                    box.addEventListener('touchend', () => { setTimeout(sjRestart, 6000); }, { passive: true });
                    box.addEventListener('mouseenter', sjStop);
                    box.addEventListener('mouseleave', sjRestart);
                }
                sjGo(0, true);
                sjRestart();
            }

            // Jembatan untuk modul beranda.js (membaca data & helper yang sama dengan aplikasi)
            let beranOk = false;
            window.BerandaBridge = {
                state: () => state,
                session: () => state.activeSession,
                persist: () => persistAll(true),
                toast: (m) => window.showToast(m),
                goClass: (c) => gsGoClass(c),
                inbox: () => {
                    try {
                        return {
                            unreadThreads: threadsFromCache().filter((t) => t.unread > 0).length,
                            unreadLupa: lupaFromCache().filter((m) => m.read !== 1).length,
                            ready: !!firebaseConfig.databaseUrl
                        };
                    } catch (e) { return { unreadThreads: 0, unreadLupa: 0, ready: false }; }
                },
                refreshInbox: async () => {
                    if (!firebaseConfig.databaseUrl) return false;
                    try { await loadInboxAll(); return true; } catch (e) { return false; }
                },
                presence: async () => { beranOk = await loadPresence(); return presenceCache || {}; },
                presenceCached: () => presenceCache || {},
                presenceOk: () => beranOk,
                h: {
                    escapeHtml, formatDateTime, scheduleOf, sortSchedule, DAY_NAMES, tugasAppliesTo, tugasDeadline,
                    isSubmittedSub, announceMatches, getJenjangLeaderboard, badgeLabel, getSafePhoto, pubActive, pubOf,
                    numOrNull, fmtNum, gradeResult, localDateStr, isOnlineRec, readKey, jenjangOkForBook, isXiiSession
                }
            };

            // Jembatan untuk modul perpustakaan.js (data, penyimpanan, dan alamat Firebase yang sama)
            window.PerpusBridge = {
                state: () => state,
                session: () => state.activeSession,
                persist: () => persistAll(true),
                toast: (m) => window.showToast(m),
                restBase: () => presenceBase()
            };

            window.onload = async () => {
                loadLocalState();
                initSidebar();
                initPresence();
                loadFirebaseConfig();
                window.onAuthJenjangChange();
                showSection('view-login');
                lucide.createIcons();
                await window.syncCloudState(false);
                await restoreSession();
            };

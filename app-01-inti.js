/* MY SEJARAH - Inti: state, konfigurasi Firebase, penyimpanan lokal, sinkron awan, login siswa, tab Kelas guru
   Bagian 1 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
            'use strict';

            const state = {
                semesterLabel: 'Ganjil 2026/2027',
                guruPinHash: null,
                guruPin: null,
                accountsV2: false,
                kkm: 70,
                currentClassId: 'XI-AK-1',
                selectedBab: 'BAB 1',
                classes: [
                    { id: 'XI-AK-1', jenjang: 'XI', name: 'XI AKUNTANSI 1' },
                    { id: 'X-AK-1', jenjang: 'X', name: 'X AKUNTANSI 1' }
                ],
                students: {
                    'XI-AK-1': [
                        { name: 'Citra Dewi', username: 'citra', passHash: null, registered: false },
                        { name: 'CIKA', username: 'cika', passHash: null, registered: false }
                    ],
                    'X-AK-1': [
                        { name: 'Ahmad Dahlan', username: 'ahmad', passHash: null, registered: false },
                        { name: 'Budi Santoso', username: 'budi', passHash: null, registered: false }
                    ]
                },
                meetings: [
                    { id: 'm1', date: '2026-11-21', jp: 2 }
                ],
                attendance: {
                    'XI-AK-1_m1_citra': 'Hadir',
                    'XI-AK-1_m1_cika': 'Hadir'
                },
                gradeColumns: ['TUGAS 1', 'KUIS LATIHAN 1 - KERAJAAN MAJAPAHIT'],
                gradeColumnsByClass: {},
                grades: {},
                materi: [
                    { id: 1, bab: 'BAB 1', jenjang: 'ALL', title: 'Konsep Berpikir Sejarah', desc: 'Kronologis, diakronik, sinkronik, dan kausalitas.', link: '' }
                ],
                tugas: [
                    {
                        id: 101,
                        title: 'Kuis Latihan 1 - Kerajaan Majapahit',
                        colName: 'KUIS LATIHAN 1 - KERAJAAN MAJAPAHIT',
                        passcode: 'HIST101',
                        jenjang: 'ALL',
                        type: 'PG',
                        weight: 100,
                        questions: [
                            { q: 'Siapakah raja terkenal dari Kerajaan Majapahit?', options: ['Hayam Wuruk', 'Ken Arok', 'Kertanegara', 'Airlangga'], answer: 'A' }
                        ]
                    }
                ],
                submissions: {},
                gameConfig: {
                    unlockedX: 1,
                    maxX: 8,
                    unlockedXI: 1,
                    maxXI: 9,
                    showTop10: true,
                    levelsX: [
                        { level: 1, title: 'Bab 1: Konsep Dasar Ilmu Sejarah', isFinal: false },
                        { level: 2, title: 'Bab 2: Penelitian dan Penulisan Sejarah', isFinal: false },
                        { level: 3, title: 'Bab 3: Asal-Usul Nenek Moyang dan Jalur Rempah', isFinal: false },
                        { level: 4, title: 'Bab 4: Masa Praaksara di Nusantara', isFinal: false },
                        { level: 5, title: 'Bab 5: Kerajaan Hindu-Buddha di Nusantara', isFinal: false },
                        { level: 6, title: 'Bab 6: Kerajaan Islam di Nusantara', isFinal: false },
                        { level: 7, title: 'Bab 7: Akulturasi Budaya Nusantara', isFinal: false },
                        { level: 8, title: 'Level Penutup: Campuran Bab 1 sampai 7', isFinal: true }
                    ],
                    levelsXI: [
                        { level: 1, title: 'Bab 1: Masuknya Bangsa Barat ke Indonesia', isFinal: false },
                        { level: 2, title: 'Bab 2A: Perlawanan terhadap Belanda', isFinal: false },
                        { level: 3, title: 'Bab 2B: Pergerakan Nasional', isFinal: false },
                        { level: 4, title: 'Bab 3: Pendudukan Jepang', isFinal: false },
                        { level: 5, title: 'Bab 4: Indonesia Merdeka dan Pembentukan NKRI', isFinal: false },
                        { level: 6, title: 'Bab 5: Mempertahankan Kemerdekaan', isFinal: false },
                        { level: 7, title: 'Bab 6A: Orde Lama', isFinal: false },
                        { level: 8, title: 'Bab 6B: Orde Baru dan Reformasi', isFinal: false },
                        { level: 9, title: 'Level Penutup: Campuran Bab 1 sampai 6', isFinal: true }
                    ]
                },
                gameProgress: {},
                dailyClaimed: {},
                studentBadges: {},
                studentPhotos: {},
                teacherKey: null,
                contact: { wa: '', days: [1, 2, 3, 4, 5, 6], start: '07:00', end: '17:00' },
                announcements: [],
                books: [],
                readProgress: {},
                katrol: {},
                finalGrades: {},
                publishNilai: {},
                schedule: {},
                diversiLog: {},
                waContacted: {},
                libraryContent: {},
                libraryEvents: {},
                removedSeedBooks: {},
                libraryVideos: {},
                driveCfg: {},
                libraryTerms: {},
                weights: { tugas: 30, uts: 35, uas: 35 },
                activeSession: null
            };

            let draftAttendance = null;
            let attendanceDirty = false;
            let siswaAuthMode = 'masuk';
            let activeQuizObj = null;
            let activeQuizRuntime = [];
            let quizViolations = 0;
            let dialogCb = null;
            let cloudSaveTimer = null;
            let isApplyingRemoteState = false;

            const STORAGE_KEY = 'MY_SEJARAH_STATE_V1';
            const FIREBASE_CFG_KEY = 'MY_SEJARAH_FIREBASE_CFG_V1';

            // =====================================================================
            // >>> ISI URL FIREBASE REALTIME DATABASE ANDA DI BARIS DI BAWAH INI <<<
            // Contoh: 'https://my-sejarah-12345-default-rtdb.asia-southeast1.firebasedatabase.app'
            // Setelah diisi, semua HP/browser langsung terhubung tanpa input manual.
            // =====================================================================
            const DEFAULT_FIREBASE_URL = 'https://mysejarah-default-rtdb.asia-southeast1.firebasedatabase.app';
            const DEFAULT_FIREBASE_PATH = 'my_sejarah_pgri3';

            function cleanDefaultUrl() {
                const u = String(DEFAULT_FIREBASE_URL || '').trim().replace(/\/+$/, '');
                return /^https:\/\/[^\s]+$/.test(u) ? u : '';
            }

            let firebaseConfig = {
                databaseUrl: cleanDefaultUrl(),
                rootPath: DEFAULT_FIREBASE_PATH
            };
            let cloudReady = false;   // true setelah berhasil membaca data dari Firebase
            let lastSynced = {};      // salinan data terakhir yang sama dengan Firebase
            let pushing = false;
            let pushAgain = false;
            let pendingLegacyCleanup = false; // true = hapus guruPin (teks biasa) lama dari Firebase

            function loadFirebaseConfig() {
                try {
                    const raw = localStorage.getItem(FIREBASE_CFG_KEY);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        if (parsed && typeof parsed === 'object') {
                            firebaseConfig.databaseUrl = String(parsed.databaseUrl || cleanDefaultUrl()).trim().replace(/\/+$/, '');
                            firebaseConfig.rootPath = String(parsed.rootPath || DEFAULT_FIREBASE_PATH).trim().replace(/^\/+|\/+$/g, '') || DEFAULT_FIREBASE_PATH;
                        }
                    }
                } catch (e) {}

                const urlInp = document.getElementById('firebase-db-url-input');
                const pathInp = document.getElementById('firebase-db-path-input');
                if (urlInp) urlInp.value = firebaseConfig.databaseUrl;
                if (pathInp) pathInp.value = firebaseConfig.rootPath;
            }

            function getFirebaseRestUrl() {
                if (!firebaseConfig.databaseUrl) return '';
                return `${firebaseConfig.databaseUrl}/${firebaseConfig.rootPath}/state.json`;
            }

            window.saveFirebaseSettings = async () => {
                const rawUrl = (document.getElementById('firebase-db-url-input')?.value || '').trim().replace(/\/+$/, '');
                const rawPath = (document.getElementById('firebase-db-path-input')?.value || 'my_sejarah_pgri3').trim().replace(/^\/+|\/+$/g, '');
                firebaseConfig.databaseUrl = rawUrl;
                firebaseConfig.rootPath = rawPath || DEFAULT_FIREBASE_PATH;
                cloudReady = false;
                lastSynced = {};
                try {
                    localStorage.setItem(FIREBASE_CFG_KEY, JSON.stringify(firebaseConfig));
                } catch (e) {}

                if (!firebaseConfig.databaseUrl) {
                    return window.showToast('URL Firebase dikosongkan. Menggunakan penyimpanan lokal.');
                }
                await window.syncCloudState(true);
                if (cloudReady) await pushCloudState(true);
            };

            function saveLocalState() {
                try {
                    const snapshot = JSON.stringify({
                        semesterLabel: state.semesterLabel,
                        guruPinHash: state.guruPinHash,
                        accountsV2: state.accountsV2,
                        guruPin: state.guruPin,
                        kkm: state.kkm,
                        currentClassId: state.currentClassId,
                        selectedBab: state.selectedBab,
                        classes: state.classes,
                        students: state.students,
                        meetings: state.meetings,
                        attendance: state.attendance,
                        gradeColumns: state.gradeColumns,
                        gradeColumnsByClass: state.gradeColumnsByClass,
                        grades: state.grades,
                        materi: state.materi,
                        tugas: state.tugas,
                        submissions: state.submissions,
                        gameConfig: state.gameConfig,
                        gameProgress: state.gameProgress,
                        dailyClaimed: state.dailyClaimed,
                        studentBadges: state.studentBadges,
                        studentPhotos: state.studentPhotos,
                        teacherKey: state.teacherKey,
                        contact: state.contact,
                        announcements: state.announcements,
                        books: state.books,
                        readProgress: state.readProgress,
                        katrol: state.katrol,
                        finalGrades: state.finalGrades,
                        publishNilai: state.publishNilai,
                        schedule: state.schedule,
                        diversiLog: state.diversiLog,
                        waContacted: state.waContacted,
                        libraryContent: state.libraryContent,
                        libraryEvents: state.libraryEvents,
                        removedSeedBooks: state.removedSeedBooks,
                        libraryVideos: state.libraryVideos,
                        driveCfg: state.driveCfg,
                        libraryTerms: state.libraryTerms,
                        weights: state.weights,
                        theme: document.documentElement.getAttribute('data-theme') || 'history'
                    });
                    localStorage.setItem(STORAGE_KEY, snapshot);
                } catch (e) {}
            }

            function loadLocalState() {
                try {
                    const raw = localStorage.getItem(STORAGE_KEY);
                    if (!raw) return;
                    const parsed = JSON.parse(raw);
                    applyExternalState(parsed);
                } catch (e) {}
            }

            function applyExternalState(data, fromCloud = false) {
                if (!data || typeof data !== 'object') return;
                isApplyingRemoteState = true;
                try {
                    if (data.semesterLabel) state.semesterLabel = String(data.semesterLabel);
                    if (data.guruPin) state.guruPin = String(data.guruPin);
                    if (data.guruPinHash) state.guruPinHash = String(data.guruPinHash);
                    if (data.accountsV2) state.accountsV2 = true;
                    if (typeof data.kkm === 'number' && data.kkm > 0) state.kkm = data.kkm;
                    if (data.currentClassId) state.currentClassId = String(data.currentClassId);
                    if (data.selectedBab) state.selectedBab = String(data.selectedBab);
                    if (Array.isArray(data.classes) && data.classes.length > 0) state.classes = data.classes;
                    if (data.students && typeof data.students === 'object') {
                        state.students = data.students;
                        Object.keys(state.students).forEach((cid) => {
                            const v = state.students[cid];
                            if (Array.isArray(v)) state.students[cid] = v.filter(Boolean);
                            else state.students[cid] = (v && typeof v === 'object') ? Object.keys(v).sort((a, b) => Number(a) - Number(b)).map((k) => v[k]).filter(Boolean) : [];
                        });
                    }
                    if (Array.isArray(data.meetings) && data.meetings.length > 0) state.meetings = data.meetings;
                    if (data.attendance && typeof data.attendance === 'object') state.attendance = data.attendance;
                    if (Array.isArray(data.gradeColumns) && data.gradeColumns.length > 0) state.gradeColumns = data.gradeColumns;
                    if (data.gradeColumnsByClass && typeof data.gradeColumnsByClass === 'object') state.gradeColumnsByClass = data.gradeColumnsByClass;
                    if (data.grades && typeof data.grades === 'object') state.grades = data.grades;
                    if (Array.isArray(data.materi)) state.materi = data.materi;
                    if (Array.isArray(data.tugas)) state.tugas = data.tugas;
                    if (data.submissions && typeof data.submissions === 'object') state.submissions = data.submissions;
                    if (data.gameConfig && typeof data.gameConfig === 'object') {
                        state.gameConfig = {
                            ...state.gameConfig,
                            ...data.gameConfig,
                            levelsX: Array.isArray(data.gameConfig.levelsX) && data.gameConfig.levelsX.length > 0 ? data.gameConfig.levelsX : state.gameConfig.levelsX,
                            levelsXI: Array.isArray(data.gameConfig.levelsXI) && data.gameConfig.levelsXI.length > 0 ? data.gameConfig.levelsXI : state.gameConfig.levelsXI
                        };
                    }
                    if (data.gameProgress && typeof data.gameProgress === 'object') state.gameProgress = data.gameProgress;
                    if (data.dailyClaimed && typeof data.dailyClaimed === 'object') state.dailyClaimed = data.dailyClaimed;
                    if (data.studentBadges && typeof data.studentBadges === 'object') state.studentBadges = data.studentBadges;
                    if (data.studentPhotos && typeof data.studentPhotos === 'object') state.studentPhotos = data.studentPhotos;
                    if (data.teacherKey && typeof data.teacherKey === 'object') state.teacherKey = data.teacherKey;
                    if (data.contact && typeof data.contact === 'object') state.contact = data.contact;
                    if (Array.isArray(data.announcements)) state.announcements = data.announcements.filter(Boolean);
                    if (Array.isArray(data.books)) state.books = data.books.filter(Boolean);
                    if (data.readProgress && typeof data.readProgress === 'object') state.readProgress = data.readProgress;
                    if (data.katrol && typeof data.katrol === 'object') state.katrol = data.katrol;
                    if (data.finalGrades && typeof data.finalGrades === 'object') state.finalGrades = data.finalGrades;
                    if (data.publishNilai && typeof data.publishNilai === 'object') state.publishNilai = data.publishNilai;
                    if (data.schedule && typeof data.schedule === 'object') state.schedule = data.schedule;
                    if (data.diversiLog && typeof data.diversiLog === 'object') state.diversiLog = data.diversiLog;
                    if (data.waContacted && typeof data.waContacted === 'object') state.waContacted = data.waContacted;
                    if (data.libraryContent && typeof data.libraryContent === 'object') state.libraryContent = data.libraryContent;
                    if (data.libraryEvents && typeof data.libraryEvents === 'object') state.libraryEvents = data.libraryEvents;
                    if (data.removedSeedBooks && typeof data.removedSeedBooks === 'object') state.removedSeedBooks = data.removedSeedBooks;
                    if (data.libraryVideos && typeof data.libraryVideos === 'object') state.libraryVideos = data.libraryVideos;
                    if (data.driveCfg && typeof data.driveCfg === 'object') state.driveCfg = data.driveCfg;
                    if (data.libraryTerms && typeof data.libraryTerms === 'object') state.libraryTerms = data.libraryTerms;
                    if (data.weights && typeof data.weights === 'object') state.weights = data.weights;
                    if (data.theme && !fromCloud) window.changeTheme(String(data.theme), false);

                    if (fromCloud) {
                        // Firebase membuang data kosong; yang tidak ada di cloud berarti kosong.
                        if (!data.grades) state.grades = {};
                        if (!data.attendance) state.attendance = {};
                        if (!data.submissions) state.submissions = {};
                        if (!data.gameProgress) state.gameProgress = {};
                        if (!data.dailyClaimed) state.dailyClaimed = {};
                        if (!data.studentBadges) state.studentBadges = {};
                        if (!data.studentPhotos) state.studentPhotos = {};
                        if (!data.teacherKey) state.teacherKey = null;
                        if (!data.contact) state.contact = { wa: '', days: [1, 2, 3, 4, 5, 6], start: '07:00', end: '17:00' };
                        if (!Array.isArray(data.announcements)) state.announcements = [];
                        if (!Array.isArray(data.books)) state.books = [];
                        if (!data.readProgress) state.readProgress = {};
                        if (!data.katrol) state.katrol = {};
                        if (!data.finalGrades) state.finalGrades = {};
                        if (!data.publishNilai) state.publishNilai = {};
                        if (!data.schedule) state.schedule = {};
                        if (!data.diversiLog) state.diversiLog = {};
                        if (!data.waContacted) state.waContacted = {};
                        if (!data.libraryContent) state.libraryContent = {};
                        if (!data.libraryEvents) state.libraryEvents = {};
                        if (!data.removedSeedBooks) state.removedSeedBooks = {};
                        if (!data.libraryVideos) state.libraryVideos = {};
                        if (!data.driveCfg) state.driveCfg = {};
                        if (!data.libraryTerms) state.libraryTerms = {};
                        if (!data.weights) state.weights = { tugas: 30, uts: 35, uas: 35 };
                        if (!data.guruPinHash) state.guruPinHash = null;
                        if (!data.guruPin) state.guruPin = null;
                        if (!data.accountsV2) state.accountsV2 = false;
                        if (!Array.isArray(data.materi)) state.materi = [];
                        if (!Array.isArray(data.tugas)) state.tugas = [];
                        if (!Array.isArray(data.gradeColumns)) state.gradeColumns = [];
                        if (!data.gradeColumnsByClass) state.gradeColumnsByClass = {};
                    }
                    Object.keys(state.grades).forEach((k) => {
                        const r = state.grades[k];
                        if (!r || typeof r !== 'object') state.grades[k] = { cols: {}, uts: '', uas: '', diversi: '' };
                        else if (!r.cols || typeof r.cols !== 'object') r.cols = {};
                    });

                    if (typeof ensureSeedBooks === 'function') ensureSeedBooks();
                    if (window.MateriDrive && window.MateriDrive.mount) window.MateriDrive.mount();
                    draftAttendance = JSON.parse(JSON.stringify(state.attendance));
                    attendanceDirty = false;
                    const badge = document.getElementById('active-semester-badge');
                    if (badge) badge.textContent = state.semesterLabel;
                } finally {
                    isApplyingRemoteState = false;
                }
            }

            function persistAll(syncCloud = true) {
                saveLocalState();
                if (syncCloud && !isApplyingRemoteState) {
                    clearTimeout(cloudSaveTimer);
                    cloudSaveTimer = setTimeout(() => {
                        pushCloudState(false);
                    }, 350);
                }
            }

            const SYNC_MAP_KEYS = ['students', 'attendance', 'grades', 'submissions', 'gameProgress', 'dailyClaimed', 'studentBadges', 'studentPhotos', 'gradeColumnsByClass', 'katrol', 'finalGrades', 'publishNilai', 'schedule', 'diversiLog', 'waContacted', 'libraryContent', 'libraryEvents', 'removedSeedBooks', 'libraryVideos', 'driveCfg', 'libraryTerms'];

            function buildSyncPayload() {
                return {
                    semesterLabel: state.semesterLabel,
                    guruPinHash: state.guruPinHash,
                    accountsV2: state.accountsV2,
                    kkm: state.kkm,
                    currentClassId: state.currentClassId,
                    selectedBab: state.selectedBab,
                    classes: state.classes,
                    students: state.students,
                    meetings: state.meetings,
                    attendance: state.attendance,
                    gradeColumns: state.gradeColumns,
                    gradeColumnsByClass: state.gradeColumnsByClass,
                    grades: state.grades,
                    materi: state.materi,
                    tugas: state.tugas,
                    submissions: state.submissions,
                    gameConfig: state.gameConfig,
                    gameProgress: state.gameProgress,
                    dailyClaimed: state.dailyClaimed,
                    studentBadges: state.studentBadges,
                    studentPhotos: state.studentPhotos,
                    teacherKey: state.teacherKey,
                    contact: state.contact,
                    announcements: state.announcements,
                    books: state.books,
                    readProgress: state.readProgress,
                    katrol: state.katrol,
                    finalGrades: state.finalGrades,
                    publishNilai: state.publishNilai,
                    schedule: state.schedule,
                    diversiLog: state.diversiLog,
                    waContacted: state.waContacted,
                    libraryContent: state.libraryContent,
                    libraryEvents: state.libraryEvents,
                    removedSeedBooks: state.removedSeedBooks,
                    libraryVideos: state.libraryVideos,
                    driveCfg: state.driveCfg,
                    libraryTerms: state.libraryTerms,
                    weights: state.weights
                };
            }

            function flattenForSync(payload) {
                const flat = {};
                Object.keys(payload).forEach((key) => {
                    const val = payload[key];
                    if (key === 'students' && val && typeof val === 'object' && !Array.isArray(val)) {
                        // satu siswa = satu jalur data, supaya pendaftaran siswa tidak saling menimpa
                        Object.keys(val).forEach((cid) => {
                            const arr = val[cid];
                            if (Array.isArray(arr)) {
                                arr.forEach((st, i) => {
                                    const s = JSON.stringify(st);
                                    flat['students/' + cid + '/' + i] = s === undefined ? 'null' : s;
                                });
                            } else {
                                const s = JSON.stringify(arr);
                                flat['students/' + cid] = s === undefined ? 'null' : s;
                            }
                        });
                    } else if ((key === 'grades' || key === 'submissions' || key === 'readProgress') && val && typeof val === 'object' && !Array.isArray(val)) {
                        // satu isian = satu jalur data, supaya nilai yang diketik guru dan nilai kuis siswa tidak saling menimpa
                        const leaf = (path, v) => { const s = JSON.stringify(v); flat[path] = s === undefined ? 'null' : s; };
                        Object.keys(val).forEach((rk) => {
                            const rec = val[rk];
                            if (rec && typeof rec === 'object' && !Array.isArray(rec)) {
                                Object.keys(rec).forEach((f) => {
                                    const fv = rec[f];
                                    if (fv && typeof fv === 'object' && !Array.isArray(fv)) {
                                        Object.keys(fv).forEach((c) => leaf(key + '/' + rk + '/' + f + '/' + c, fv[c]));
                                    } else {
                                        leaf(key + '/' + rk + '/' + f, fv);
                                    }
                                });
                            } else {
                                leaf(key + '/' + rk, rec);
                            }
                        });
                    } else if (SYNC_MAP_KEYS.includes(key) && val && typeof val === 'object' && !Array.isArray(val)) {
                        Object.keys(val).forEach((child) => {
                            const s = JSON.stringify(val[child]);
                            flat[key + '/' + child] = s === undefined ? 'null' : s;
                        });
                    } else {
                        const s = JSON.stringify(val);
                        flat[key] = s === undefined ? 'null' : s;
                    }
                });
                return flat;
            }

            async function pushCloudState(notify) {
                const restUrl = getFirebaseRestUrl();
                if (!restUrl) {
                    if (notify) {
                        window.showToast('Atur URL Firebase Realtime Database di tab Profil & Keamanan PIN (atau gunakan data lokal).');
                    }
                    return;
                }
                if (!cloudReady) {
                    // Belum berhasil membaca data cloud: jangan menulis agar data asli tidak tertimpa.
                    if (notify) window.showToast('Belum terhubung ke Firebase. Tekan "Sinkronkan Firebase" dulu.');
                    return;
                }
                if (pushing) { pushAgain = true; return; }
                pushing = true;
                try {
                    const current = flattenForSync(buildSyncPayload());
                    const updates = {};
                    Object.keys(current).forEach((path) => {
                        if (lastSynced[path] !== current[path]) updates[path] = JSON.parse(current[path]);
                    });
                    Object.keys(lastSynced).forEach((path) => {
                        if (!(path in current)) updates[path] = null;
                    });

                    if (pendingLegacyCleanup) updates.guruPin = null;
                    if (Object.keys(updates).length === 0) {
                        if (notify) window.showToast('Data sudah sama dengan Firebase.');
                        return;
                    }
                    updates.updatedAt = Date.now();

                    const res = await fetch(restUrl, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(updates)
                    });
                    if (res.ok) {
                        lastSynced = current;
                        pendingLegacyCleanup = false;
                        if (notify) window.showToast('Data tersinkronisasi ke Firebase Realtime Database.');
                    } else {
                        window.showToast('Gagal menyimpan ke Firebase. Periksa URL & aturan (Rules) Database.');
                    }
                } catch (e) {
                    window.showToast('Koneksi Firebase gagal. Perubahan tersimpan di perangkat ini saja.');
                } finally {
                    pushing = false;
                    if (pushAgain) { pushAgain = false; pushCloudState(false); }
                }
            }

            window.showToast = (msg) => {
                const wrap = document.getElementById('toast-container');
                if (!wrap) return;
                const el = document.createElement('div');
                el.className = 'theme-card border-2 px-4 py-2.5 rounded-2xl shadow-xl text-xs font-extrabold';
                el.textContent = msg;
                wrap.appendChild(el);
                setTimeout(() => el.remove(), 3200);
            };

            // Tema disimpan per perangkat (tidak dikirim ke Firebase)
            window.changeTheme = (val, shouldPersist = true) => {
                document.documentElement.setAttribute('data-theme', val);
                const sel = document.getElementById('theme-selector');
                if (sel) sel.value = val;
                if (shouldPersist) saveLocalState();
            };

            window.openDialog = (title, message, withInput, cb) => {
                document.getElementById('dialog-title').textContent = title;
                document.getElementById('dialog-message').textContent = message;
                const inp = document.getElementById('dialog-input');
                inp.value = '';
                inp.type = /password/i.test(title) ? 'password' : 'text';
                inp.classList.toggle('hidden', !withInput);
                dialogCb = cb;
                document.getElementById('modal-dialog').classList.remove('hidden');
            };

            window.closeDialog = (ok) => {
                const inp = document.getElementById('dialog-input');
                const val = inp ? inp.value.trim() : '';
                document.getElementById('modal-dialog').classList.add('hidden');
                const cb = dialogCb;
                dialogCb = null;
                if (ok && typeof cb === 'function') cb(val);
            };

            window.toggleCreateClassModal = (show) => {
                document.getElementById('modal-create-class')?.classList.toggle('hidden', !show);
            };

            window.toggleAddStudentsModal = (show) => {
                document.getElementById('modal-add-students')?.classList.toggle('hidden', !show);
            };

            window.toggleCreateTugasModal = (show) => {
                const modal = document.getElementById('modal-create-tugas');
                if (!modal) return;
                modal.classList.toggle('hidden', !show);
                if (show) {
                    window.renderQuizBuilderQuestions();
                    window.updateMaxScoreHint();
                    renderTugasClassChecks();
                }
            };

            window.toggleSemesterModal = (show) => {
                document.getElementById('sem-old-label').value = state.semesterLabel;
                document.getElementById('modal-semester')?.classList.toggle('hidden', !show);
            };

            window.switchMobilePortal = (role) => {
                const sCol = document.getElementById('col-login-siswa');
                const gCol = document.getElementById('col-login-guru');
                const sBtn = document.getElementById('mobile-tab-siswa');
                const gBtn = document.getElementById('mobile-tab-guru');
                if (role === 'siswa') {
                    sCol.classList.remove('hidden');
                    gCol.classList.add('hidden');
                    sBtn.className = 'py-2.5 rounded-xl text-xs font-black bg-emerald-600 text-white';
                    gBtn.className = 'py-2.5 rounded-xl text-xs font-black theme-muted';
                } else {
                    gCol.classList.remove('hidden');
                    sCol.classList.add('hidden');
                    gBtn.className = 'py-2.5 rounded-xl text-xs font-black theme-primary-btn';
                    sBtn.className = 'py-2.5 rounded-xl text-xs font-black theme-muted';
                }
            };

            window.setSiswaAuthMode = (mode) => {
                siswaAuthMode = mode;
                const isDaftar = mode === 'daftar';
                document.getElementById('siswa-auth-heading').textContent = isDaftar ? 'Daftar Siswa' : 'Login Siswa';
                document.getElementById('wrap-daftar-nama').classList.toggle('hidden', !isDaftar);
                document.getElementById('wrap-daftar-kelas')?.classList.toggle('hidden', !isDaftar);
                document.getElementById('wrap-daftar-pass2')?.classList.toggle('hidden', !isDaftar);
                document.getElementById('btn-submit-siswa-auth').textContent = isDaftar ? 'Daftar Akun Siswa' : 'Masuk Ruang Belajar Siswa';
                document.getElementById('tab-siswa-masuk').className = isDaftar ? 'px-3 py-1 rounded-lg theme-muted' : 'px-3 py-1 rounded-lg bg-emerald-600 text-white';
                document.getElementById('tab-siswa-daftar').className = isDaftar ? 'px-3 py-1 rounded-lg bg-emerald-700 text-white' : 'px-3 py-1 rounded-lg theme-muted';
            };

            window.onAuthJenjangChange = () => {
                const j = document.getElementById('auth-jenjang').value;
                const kSel = document.getElementById('auth-kelas');
                kSel.innerHTML = '<option value="">-- Pilih Kelas --</option>';
                classesSorted(state.classes.filter((c) => !j || c.jenjang === j)).forEach((c) => {
                    kSel.innerHTML += `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`;
                });
                window.onAuthKelasChange();
            };

            window.onAuthKelasChange = () => {
                const cid = document.getElementById('auth-kelas').value;
                const nSel = document.getElementById('daftar-nama-select');
                const list = state.students[cid] || [];
                const open = studentsSorted(list).filter((x) => !x.s.registered);
                nSel.innerHTML = '<option value="">-- Pilih Nama Siswa --</option>' +
                    open.map((x) => `<option value="${x.idx}">${escapeHtml(x.s.name)}</option>`).join('');
                const hint = document.getElementById('daftar-nama-hint');
                if (hint) {
                    hint.textContent = !cid ? '' : (list.length > 0 && open.length === 0
                        ? 'Semua siswa di kelas ini sudah mendaftar. Jika ada yang belum, minta guru mereset.'
                        : open.length + ' nama belum mendaftar. Nama yang sudah mendaftar tidak ditampilkan.');
                }
            };

            window.togglePasswordVisibility = (show) => {
                ['auth-password', 'auth-password2'].forEach((id) => {
                    const el = document.getElementById(id);
                    if (el) el.type = show ? 'text' : 'password';
                });
            };

            function completeSiswaLogin(cid, found, pass) {
                state.activeSession = { role: 'siswa', cid, username: found.username, name: found.name };
                saveSession({ role: 'siswa', cid, username: found.username, secret: pass, tab: 'beranda' });
                ['auth-password', 'auth-password2', 'auth-username'].forEach((id) => {
                    const el = document.getElementById(id);
                    if (el) el.value = '';
                });
                if (!state.gameProgress[found.username]) {
                    state.gameProgress[found.username] = { passedLevel: 0, gamePts: 0, loginPts: loginPtsFor(cid), bonusPts: 0 };
                    persistAll(true);
                }
                showSection('view-siswa');
                renderSiswaDashboard();
                maybeForcePasswordChange();
                window.showToast(`Selamat datang, ${found.name}!`);
            }

            window.handleSiswaAuth = async () => {
                let cid = document.getElementById('auth-kelas').value;
                const uname = (document.getElementById('auth-username').value || '').trim().toLowerCase();
                const pass = (document.getElementById('auth-password').value || '').trim();
                const pass2 = (document.getElementById('auth-password2')?.value || '').trim();
                if (siswaAuthMode === 'daftar' && !cid) return window.showToast('Pilih jenjang dan kelas terlebih dahulu.');

                // Catat nama yang dipilih SEBELUM data disegarkan dari Firebase
                let selName = '';
                if (siswaAuthMode === 'daftar') {
                    const iv = document.getElementById('daftar-nama-select').value;
                    if (iv === '') return window.showToast('Pilih nama lengkap Anda.');
                    selName = ((state.students[cid] || [])[Number(iv)] || {}).name || '';
                    if (!selName) return window.showToast('Pilih nama lengkap Anda.');
                }
                if (!uname || !pass) return window.showToast('Lengkapi username dan password.');

                await window.syncCloudState(false);
                if (firebaseConfig.databaseUrl && !cloudReady) {
                    return window.showToast('Belum bisa terhubung ke server. Periksa internet lalu coba lagi.');
                }
                const list = state.students[cid] || [];

                if (siswaAuthMode === 'daftar') {
                    const created = await registerStudent(cid, selName, uname, pass, pass2);
                    if (!created) return;
                    return completeSiswaLogin(cid, created, pass);
                }

                const lockMsg = loginLockMessage('siswa');
                if (lockMsg) return window.showToast(lockMsg);
                // Login hanya dengan username + password: cari di semua kelas (username sudah unik antar siswa)
                let found = null;
                let passOk = false;
                try {
                    const cands = [];
                    Object.keys(state.students).forEach((k) => (state.students[k] || []).forEach((s) => {
                        if (s && s.registered !== false && String(s.username || '').trim().toLowerCase() === uname) cands.push({ k, s });
                    }));
                    for (const c of cands) {
                        if (await verifyStudentPassword(c.s, pass)) { found = c.s; cid = c.k; passOk = true; break; }
                    }
                } catch (e) {
                    return window.showToast('Browser tidak mendukung pengamanan password. Gunakan browser terbaru dan alamat https.');
                }
                if (!passOk) {
                    registerLoginFail('siswa');
                    return window.showToast('Username atau password salah. Belum punya akun? Klik Daftar.');
                }
                registerLoginOk('siswa');
                let changed = finalizeRename(cid, found);
                if (!found.passHash && found.password) {
                    // migrasi password lama (teks biasa) menjadi hash
                    let newHash = null;
                    try { newHash = await hashSecret(pass); } catch (e) { newHash = undefined; }
                    if (newHash !== undefined && newHash !== null) {
                        found.passHash = newHash;
                        delete found.password;
                        changed = true;
                    }
                }
                if (!found.pwEnc && state.teacherKey) {
                    const enc = await encryptForTeacher(pass);
                    if (enc) { found.pwEnc = enc; changed = true; }
                }
                if (changed) persistAll(true);
                completeSiswaLogin(cid, found, pass);
            };

            window.handleGuruLogin = async () => {
                const pin = (document.getElementById('auth-pin-guru').value || '').trim();
                await window.syncCloudState(false);
                if (firebaseConfig.databaseUrl && !cloudReady) {
                    return window.showToast('Belum bisa terhubung ke server. Periksa internet lalu coba lagi.');
                }
                const lockMsg = loginLockMessage('guru');
                if (lockMsg) return window.showToast(lockMsg);
                let pinOk = false;
                try {
                    pinOk = await verifyGuruPin(pin);
                } catch (e) {
                    return window.showToast('Browser tidak mendukung pengamanan PIN. Gunakan browser terbaru dan alamat https.');
                }
                if (!pinOk) {
                    registerLoginFail('guru');
                    return window.showToast('PIN Guru salah.');
                }
                registerLoginOk('guru');
                await ensureTeacherKey(pin);
                state.activeSession = { role: 'guru' };
                saveSession({ role: 'guru', secret: pin, tab: 'beranda' });
                document.getElementById('auth-pin-guru').value = '';
                showSection('view-guru');
                window.switchGuruTab('beranda');
                window.showToast('Masuk Dashboard Guru / Pengajar.');
                materializeGradeColumns();
                maybeMigrateAccountsV2();
                secureLegacyData(pin);
                updatePinWarning(true);
            };

            window.logoutUser = () => {
                state.activeSession = null;
                clearSession();
                activeQuizObj = null;
                activeQuizRuntime = [];
                removeQuizListeners();
                window.closeReader();
                stopPolling();
                stopOnlineTimer();
                teacherPriv = null;
                ['auth-username', 'auth-password', 'auth-password2', 'auth-pin-guru', 'dialog-input'].forEach((id) => {
                    const el = document.getElementById(id);
                    if (el) el.value = '';
                });
                const nSel = document.getElementById('daftar-nama-select');
                if (nSel) nSel.value = '';
                window.setSiswaAuthMode('masuk');
                document.getElementById('siswa-quiz-runner')?.classList.add('hidden');
                showSection('view-login');
            };

            function showSection(id) {
                ['view-login', 'view-guru', 'view-siswa'].forEach((v) => {
                    document.getElementById(v)?.classList.toggle('hidden', v !== id);
                });
                document.getElementById('btn-logout-global')?.classList.toggle('hidden', id === 'view-login');
                const sbBtn = document.getElementById('btn-sidebar-toggle');
                if (sbBtn) { sbBtn.classList.toggle('hidden', id === 'view-login'); sbBtn.style.display = id === 'view-login' ? 'none' : 'flex'; }
                document.getElementById('gs-wrap')?.classList.toggle('hidden', id === 'view-login');
                document.body.classList.remove('sb-mobile-open');
                if (typeof window.gsClose === 'function') window.gsClose();
                if (id === 'view-login') stopPolling(); else startPolling();
                if (id === 'view-siswa') startHeartbeat(); else stopHeartbeat();
                if (id !== 'view-siswa') sjStop();
                lucide.createIcons();
            }

            // Sinkronisasi pilihan jenjang & kelas di semua tab guru (hanya kelas X dan XI)
            let guruJenjang = '';
            // ---- Pengurutan TAMPILAN (data asli tidak diurutkan: siswa tersimpan per nomor urut di Firebase) ----
            function cmpText(x, y) { return String(x || '').localeCompare(String(y || ''), 'id', { sensitivity: 'base', numeric: true }); }
            function studentsSorted(list) {
                return (list || []).map((s, idx) => ({ s, idx })).filter((x) => x.s).sort((p, q) => cmpText(p.s.name, q.s.name) || (p.idx - q.idx));
            }
            const JENJANG_ORDER = { X: 1, XI: 2, XII: 3 };
            function classesSorted(arr) {
                return (arr || []).slice().sort((p, q) => ((JENJANG_ORDER[p.jenjang] || 9) - (JENJANG_ORDER[q.jenjang] || 9)) || cmpText(p.name, q.name));
            }

            function syncClassDropdowns() {
                const cur = state.classes.find((c) => c.id === state.currentClassId);
                if (!guruJenjang) {
                    guruJenjang = (cur && cur.jenjang === 'XI') ? 'XI' : 'X';
                    if (!state.classes.some((c) => c.jenjang === guruJenjang)) {
                        const alt = state.classes.find((c) => c.jenjang === 'X' || c.jenjang === 'XI');
                        if (alt) guruJenjang = alt.jenjang;
                    }
                }
                const list = classesSorted(state.classes.filter((c) => c.jenjang === guruJenjang));
                if (list.length === 0) {
                    state.currentClassId = '';
                } else if (!list.some((c) => c.id === state.currentClassId)) {
                    state.currentClassId = list[0].id;
                }
                const opts = list.length
                    ? list.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('')
                    : '<option value="">(Belum ada kelas di jenjang ini)</option>';
                ['guru-active-class-1', 'guru-active-class-2', 'guru-active-class-3', 'guru-active-class-4', 'guru-active-class-6'].forEach((id) => {
                    const el = document.getElementById(id);
                    if (el) {
                        el.innerHTML = opts;
                        el.value = state.currentClassId;
                    }
                });
                ['guru-jenjang-1', 'guru-jenjang-2', 'guru-jenjang-3', 'guru-jenjang-4', 'guru-jenjang-6'].forEach((id) => {
                    const el = document.getElementById(id);
                    if (el) el.value = guruJenjang;
                });
            }

            window.onGuruJenjangChange = (j) => {
                guruJenjang = j === 'XI' ? 'XI' : 'X';
                const first = state.classes.find((c) => c.jenjang === guruJenjang);
                state.currentClassId = first ? first.id : '';
                syncClassDropdowns();
                renderGuruKelasTab();
                renderGuruAbsensiTab();
                renderGuruPenilaianTab();
                renderJadwalGuru();
                lucide.createIcons();
            };

            window.onGuruClassChange = (cid) => {
                state.currentClassId = cid;
                syncClassDropdowns();
                renderGuruKelasTab();
                renderGuruAbsensiTab();
                renderGuruPenilaianTab();
                renderJadwalGuru();
                lucide.createIcons();
            };

            // Navigasi 7 Tab Guru
            window.switchGuruTab = (tab) => {
                const tabs = ['beranda', 'kelas', 'online', 'absensi', 'penilaian', 'jadwal', 'materi', 'tugas', 'poin', 'bacaan', 'pesan', 'profil'];
                tabs.forEach((t) => {
                    document.getElementById(`g-panel-${t}`)?.classList.toggle('hidden', t !== tab);
                    const btn = document.getElementById(`g-tab-${t}`);
                    if (btn) {
                        btn.className = t === tab
                            ? 'px-4 py-2.5 rounded-full text-xs font-black flex items-center gap-2 shadow-sm transition theme-primary-btn'
                            : 'px-4 py-2.5 rounded-full text-xs font-black flex items-center gap-2 border transition theme-pill';
                    }
                });
                updateSessionTab(tab);
                syncClassDropdowns();
                if (window.Beranda) window.Beranda.onGuruTab(tab);
                if (tab === 'kelas') renderGuruKelasTab();
                if (tab === 'absensi') renderGuruAbsensiTab();
                if (tab === 'penilaian') renderGuruPenilaianTab();
                if (tab === 'materi') renderGuruMateriTab();
                if (tab === 'tugas') renderGuruTugasTab();
                if (tab === 'poin') window.renderPoinGuru();
                if (tab === 'profil') { updatePinWarning(false); renderContactSettings(); }
                if (tab === 'bacaan') renderBacaanTab();
                if (tab === 'pesan') renderPesanTab();
                if (tab === 'jadwal') renderJadwalGuru();
                if (tab === 'online') startOnlineTimer(); else stopOnlineTimer();
                window.sbAfterTab();
                lucide.createIcons();
            };

            // TAB 1: Daftar Siswa & Kelas
            function renderGuruKelasTab() {
                syncClassDropdowns();
                const list = state.students[state.currentClassId] || [];
                const nReg = list.filter((s) => s.registered).length;
                document.getElementById('daftar-siswa-heading').textContent = `Daftar Siswa (${state.currentClassId || '-'})`;
                document.getElementById('daftar-siswa-count-pill').textContent = `${list.length} Siswa • ${nReg} sudah mendaftar`;

                const tbody = document.getElementById('guru-students-tbody');
                tbody.innerHTML = list.length === 0
                    ? `<tr><td colspan="7" class="py-6 text-center theme-muted font-bold">Belum ada siswa di kelas ini.</td></tr>`
                    : studentsSorted(list).map(({ s, idx: i }, n) => `
                        <tr>
                            <td class="py-3 px-3 font-bold">${n + 1}</td>
                            <td class="py-3 px-3 font-black"><div class="flex items-center gap-2">${tinyAvatar(s.username)}<span>${escapeHtml(s.name)}</span></div></td>
                            <td class="py-3 px-3 font-mono">${s.registered ? escapeHtml(s.username) : '<span class="theme-muted">—</span>'}</td>
                            <td class="py-3 px-3" id="pwcell-${i}">${s.registered ? (s.pwEnc ? `<button type="button" onclick="window.showStudentPassword(${i})" class="theme-pill border px-2.5 py-1 rounded-lg text-[11px] font-black">Lihat</button>` : '<span class="theme-muted text-[11px] font-semibold" title="Tersedia setelah siswa masuk lagi atau mengganti password">belum tersedia</span>') : '<span class="theme-muted">—</span>'}${s.mustChange ? '<div class="text-[10px] text-amber-800 font-black">wajib ganti password</div>' : ''}</td>
                            <td class="py-3 px-3">
                                <span class="px-2.5 py-1 rounded-full text-[11px] font-black ${s.registered ? 'bg-emerald-500/20 text-emerald-800' : 'bg-amber-500/20 text-amber-800'}">
                                    ${s.registered ? 'Sudah mendaftar' : 'Belum mendaftar'}
                                </span>
                                ${s.registered && s.registeredAt ? `<div class="text-[10px] theme-muted font-semibold mt-0.5">${escapeHtml(formatDateTime(s.registeredAt))}</div>` : ''}
                            </td>
                            <td class="py-3 px-3">${s.registered ? presenceCell(state.currentClassId, s.username) : '<span class="theme-muted">—</span>'}</td>
                            <td class="py-3 px-3 text-right">
                                <div class="inline-flex flex-wrap items-center justify-end gap-1.5">
                                    ${getSafePhoto(s.username) ? `<button type="button" onclick="window.removeStudentPhoto(${i})" title="Hapus Foto Profil" class="w-8 h-8 rounded-xl bg-red-500/20 text-red-700 inline-flex items-center justify-center hover:opacity-80"><i data-lucide="image-off" class="w-3.5 h-3.5"></i></button>` : ''}
                                    <button type="button" onclick="window.resetStudentPassword(${i})" title="Ganti password sementara (data tetap)" class="px-2.5 py-1.5 rounded-xl bg-amber-500/20 text-amber-800 text-[11px] font-black hover:opacity-80">Reset Password</button>
                                    <button type="button" onclick="window.openResetNilai(${i})" title="Hapus nilai/poin siswa ini" class="px-2.5 py-1.5 rounded-xl bg-sky-500/20 text-sky-800 text-[11px] font-black hover:opacity-80">Reset Nilai</button>
                                    <button type="button" onclick="window.resetStudentAkun(${i})" title="Kosongkan akun dan hapus semua data siswa (nama tetap)" class="px-2.5 py-1.5 rounded-xl bg-red-500/20 text-red-800 text-[11px] font-black hover:opacity-80">Reset Akun</button>
                                    <button type="button" onclick="window.removeStudent(${i})" title="Hapus Siswa" class="w-8 h-8 rounded-xl bg-red-500/20 text-red-700 inline-flex items-center justify-center hover:opacity-80">
                                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('');
                lucide.createIcons();
                ensurePresence();
            }

            window.addClass = () => {
                const jenjang = document.getElementById('new-class-jenjang').value;
                const rawName = (document.getElementById('new-class-name').value || '').trim().toUpperCase();
                if (!rawName) return window.showToast('Nama kelas wajib diisi.');
                const numJ = jenjang === 'X' ? '10' : jenjang === 'XI' ? '11' : '12';
                const fullName = (rawName.startsWith(jenjang + ' ') || rawName.startsWith(numJ + ' ')) ? rawName : `${jenjang} ${rawName}`;
                let id = fullName.replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '');
                if (!id) return window.showToast('Nama kelas tidak valid.');
                if (state.classes.some((c) => c.name === fullName)) return window.showToast('Kelas sudah ada.');
                { const baseId = id; let n = 2; while (state.classes.some((c) => c.id === id)) { id = baseId + '-' + n; n++; } }
                state.classes.push({ id, jenjang, name: fullName });
                state.students[id] = [];
                setClassCols(id, quizColumnsForJenjang(jenjang));
                state.currentClassId = id;
                guruJenjang = jenjang === 'XI' ? 'XI' : 'X';
                document.getElementById('new-class-name').value = '';
                window.toggleCreateClassModal(false);
                persistAll(true);
                renderGuruKelasTab();
                window.showToast(`Kelas ${fullName} berhasil dibuat.`);
            };

            window.deleteActiveClass = () => {
                if (state.classes.length <= 1) return window.showToast('Minimal 1 kelas harus dipertahankan.');
                window.openDialog('Hapus Kelas?', `Hapus kelas ${state.currentClassId} beserta daftar siswanya?`, false, () => {
                    state.classes = state.classes.filter((c) => c.id !== state.currentClassId);
                    delete state.students[state.currentClassId];
                    state.currentClassId = state.classes[0].id;
                    guruJenjang = state.classes[0].jenjang === 'XI' ? 'XI' : 'X';
                    persistAll(true);
                    renderGuruKelasTab();
                    window.showToast('Kelas berhasil dihapus.');
                });
            };

            window.addStudentsBulk = () => {
                const raw = (document.getElementById('bulk-student-names').value || '').trim();
                if (!raw) return window.showToast('Isi nama siswa terlebih dahulu.');
                if (!state.currentClassId) return window.showToast('Pilih kelas terlebih dahulu.');
                if (!state.students[state.currentClassId]) state.students[state.currentClassId] = [];
                raw.split('\n').map((x) => x.trim()).filter(Boolean).forEach((name) => {
                    state.students[state.currentClassId].push({ name, username: newPlaceholderUsername(), passHash: null, registered: false });
                });
                document.getElementById('bulk-student-names').value = '';
                window.toggleAddStudentsModal(false);
                persistAll(true);
                renderGuruKelasTab();
                window.showToast('Siswa ditambahkan. Mereka mendaftar sendiri lewat tombol Daftar di halaman depan.');
            };


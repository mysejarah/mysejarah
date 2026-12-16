/* ==========================================================
   BERANDA - MY SEJARAH  (beranda.js)
   Modul terpisah untuk:
   - Beranda Siswa & Beranda Guru
   - Strip profil ringkas di tab lain & header guru ringkas
   - Menu ikon kecil (...) di tab Penilaian & Diversi
   - Panel deteksi UTS/UAS kosong / belum mengerjakan
   Data dibaca lewat window.BerandaBridge (didefinisikan di index.html),
   sehingga state, sinkronisasi Firebase, dan fitur lama tidak berubah.
   Semua teks dinamis di-escape (esc) dan aksi memakai delegasi event
   (data-act), bukan onclick hasil interpolasi string.
   ========================================================== */
(function () {
    'use strict';

    var B = window.BerandaBridge;
    if (!B) { console.warn('beranda.js: BerandaBridge tidak ditemukan.'); return; }
    var H = B.h;

    /* ---------------- util umum ---------------- */
    function $(id) { return document.getElementById(id); }
    function S() { return B.state(); }
    function esc(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function arr(v) { return Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.keys(v).map(function (k) { return v[k]; }) : []); }
    function icons() { try { if (window.lucide) window.lucide.createIcons(); } catch (e) { /* abaikan */ } }
    function toast(m) { try { B.toast(m); } catch (e) { /* abaikan */ } }
    function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); }
    function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* penyimpanan penuh/diblokir */ } }
    function titleCase(s) {
        return String(s || '').toLowerCase().replace(/(^|[\s.'-])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
    }
    function firstName(s) { return titleCase(String(s || '').trim().split(/\s+/)[0] || ''); }
    function greetWord() {
        var h = new Date().getHours();
        return h >= 4 && h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam';
    }
    function hhmm(s) { var p = String(s || '').split(':'); return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0); }
    function nowMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
    function dayName(i) { return (H.DAY_NAMES && H.DAY_NAMES[i]) || ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][i] || '-'; }
    function ago(ts) {
        var s = Math.max(0, Math.round((Date.now() - num(ts)) / 1000));
        if (s < 90) return 'baru saja';
        if (s < 3600) return Math.round(s / 60) + ' menit lalu';
        if (s < 86400) return Math.round(s / 3600) + ' jam lalu';
        return Math.round(s / 86400) + ' hari lalu';
    }
    function untilLabel(ts) {
        var d = num(ts) - Date.now();
        if (d <= 0) return { t: 'Lewat ' + ago(ts).replace(' lalu', ''), cls: 'bn-chip-danger' };
        var h = d / 3600000;
        if (h < 24) return { t: Math.max(1, Math.round(h)) + ' jam lagi', cls: 'bn-chip-danger' };
        var days = Math.ceil(h / 24);
        return { t: days + ' hari lagi', cls: days <= 3 ? 'bn-chip-warn' : 'bn-chip-ok' };
    }
    function go(kind, tab) {
        try { (kind === 'g' ? window.switchGuruTab : window.switchSiswaTab)(tab); } catch (e) { /* abaikan */ }
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { /* abaikan */ }
    }
    function chip(text, cls, icon) {
        return '<span class="bn-chip ' + (cls || '') + '">' + (icon ? '<i data-lucide="' + esc(icon) + '"></i>' : '') + esc(text) + '</span>';
    }
    function cardHead(icon, title, end) {
        return '<h3 class="bn-h"><i data-lucide="' + esc(icon) + '"></i><span>' + esc(title) + '</span>' + (end ? '<span class="bn-h-end">' + end + '</span>' : '') + '</h3>';
    }
    function btn(label, act, arg, cls, icon) {
        return '<button type="button" class="bn-btn ' + (cls || '') + '" data-act="' + esc(act) + '"' + (arg != null ? ' data-arg="' + esc(arg) + '"' : '') + '>' +
            (icon ? '<i data-lucide="' + esc(icon) + '"></i>' : '') + '<span>' + esc(label) + '</span></button>';
    }

    var QUOTES = [
        { q: 'Jangan sekali-kali meninggalkan sejarah.', a: 'Ir. Soekarno (Jasmerah, 1966)' },
        { q: 'Ing ngarsa sung tuladha, ing madya mangun karsa, tut wuri handayani.', a: 'Ki Hajar Dewantara' },
        { q: 'Menulis adalah bekerja untuk keabadian.', a: 'Pramoedya Ananta Toer' },
        { q: 'Tidak mengetahui apa yang terjadi sebelum kita lahir berarti tetap menjadi anak kecil selamanya.', a: 'Cicero' },
        { q: 'Mereka yang tidak mengingat masa lalu ditakdirkan untuk mengulanginya.', a: 'George Santayana' },
        { q: 'Bangsa yang besar adalah bangsa yang menghargai jasa para pahlawannya.', a: 'Ir. Soekarno' }
    ];
    var MOTIVASI = [
        'Satu bab hari ini, satu langkah lebih dekat memahami perjalanan bangsa.',
        'Belajar sejarah itu seru: setiap peristiwa punya cerita dan pelajaran.',
        'Kumpulkan poinmu, kerjakan tugasmu, dan naiklah di papan peringkat!',
        'Masa lalu adalah guru terbaik. Yuk, belajar dari para pelaku sejarah.'
    ];
    function dayOfYear() { var n = new Date(); return Math.floor((n - new Date(n.getFullYear(), 0, 0)) / 86400000); }

    /* =======================================================
       BERANDA SISWA
       ======================================================= */
    var rankScope = 'jenjang';

    function sCtx() {
        var st = S(), ss = st.activeSession;
        if (!ss || ss.role !== 'siswa') return null;
        var cls = (st.classes || []).filter(function (c) { return c.id === ss.cid; })[0] || {};
        var stu = arr(st.students && st.students[ss.cid]).filter(function (x) { return x && x.username === ss.username; })[0] || {};
        return { st: st, ss: ss, cid: ss.cid, u: ss.username, name: ss.name || stu.name || ss.username, cls: cls, jen: cls.jenjang || 'XI', stu: stu, xii: !!H.isXiiSession() };
    }

    function sBadge(c) {
        var key = (c.st.studentBadges && c.st.studentBadges[c.u]) || 'Sejarawan Muda';
        return H.badgeLabel(key);
    }

    function sBoard(c) {
        if (c.xii) return [];
        try { return H.getJenjangLeaderboard(c.jen); } catch (e) { return []; }
    }

    function avatarHtml(c, small) {
        var photo = H.getSafePhoto(c.u);
        var ini = String(c.name || 'S').trim().charAt(0).toUpperCase() || 'S';
        return '<span class="bn-avatar' + (small ? ' bn-avatar-sm' : '') + '">' + (photo ? '<img src="' + esc(photo) + '" alt="Foto profil">' : esc(ini)) + '</span>';
    }

    function ensureSiswaSkeleton() {
        var root = $('bn-siswa-root');
        if (!root) return null;
        if (!root.getAttribute('data-ready')) {
            root.setAttribute('data-ready', '1');
            root.innerHTML =
                '<div id="bn-s-hero"></div>' +
                '<div class="bn-grid-2 bn-grid-profile"><div id="bn-s-profile"></div>' +
                '<div class="bn-banner-wrap" id="bn-s-banner"><div class="bn-banner-title"><i data-lucide="landmark"></i><span>Hari ini dalam sejarah</span></div></div></div>' +
                '<div id="bn-s-announce"></div>' +
                '<div class="bn-grid-2"><div id="bn-s-today"></div><div id="bn-s-continue"></div></div>' +
                '<div id="bn-s-shortcuts"></div>' +
                '<div class="bn-grid-2 bn-grid-wide"><div id="bn-s-library"></div><div id="bn-s-claim"></div></div>' +
                '<div id="bn-s-rank"></div>' +
                '<div id="bn-s-quote"></div>';
            // Banner "Hari ini dalam sejarah" dipindah dari tab Game (elemen & logikanya tetap sama).
            var sb = $('sejarah-banner');
            if (sb) $('bn-s-banner').appendChild(sb);
            // Pengumuman & kartu profil lama diganti versi Beranda; elemennya dipertahankan (disembunyikan)
            // agar render lama yang mengisi ID-nya tetap aman.
            var old = $('siswa-announce'); if (old) old.style.display = 'none';
            var oldCard = $('siswa-profile-card') || ($('siswa-nama-header') && $('siswa-nama-header').closest('.theme-card'));
            if (oldCard) oldCard.style.display = 'none';
        }
        return root;
    }

    function sHero(c, board) {
        var me = board.filter(function (r) { return r.username === c.u; })[0];
        var rank = me ? board.indexOf(me) + 1 : 0;
        var pts = me ? Math.round(me.total * 10) / 10 : 0;
        var note = MOTIVASI[dayOfYear() % MOTIVASI.length];
        var stats = chip(sBadge(c), '', 'scroll-text');
        if (!c.xii) {
            stats += '<span class="bn-chip"><i data-lucide="star"></i>Poin <b>' + esc(pts) + '</b></span>';
            stats += '<span class="bn-chip"><i data-lucide="trophy"></i>Peringkat <b>#' + esc(rank || '-') + '</b>' + (board.length ? ' dari ' + esc(board.length) : '') + '</span>';
        } else {
            stats += chip('Kelas XII • poin tidak berlaku');
        }
        return '<section class="bn-hero" aria-label="Sambutan">' +
            '<p class="bn-hero-greet">' + esc(greetWord()) + ', ' + esc(titleCase(c.name)) + '! 👋</p>' +
            '<p class="bn-hero-note">' + esc(note) + '</p>' +
            '<div class="bn-hero-stats">' + stats + '</div></section>';
    }

    function sStats(c) {
        var st = c.st, cid = c.cid, u = c.u;
        var meetings = arr(st.meetings), recorded = 0, hadir = 0;
        meetings.forEach(function (m) {
            var v = st.attendance && st.attendance[cid + '_' + m.id + '_' + u];
            if (v) { recorded++; if (v === 'Hadir') hadir++; }
        });
        var tugas = arr(st.tugas).filter(function (t) { return H.tugasAppliesTo(t, cid); });
        var done = tugas.filter(function (t) { return H.isSubmittedSub(st.submissions && st.submissions[t.id + '_' + u]); }).length;
        var baca = 0;
        Object.keys(st.readProgress || {}).forEach(function (k) {
            var r = st.readProgress[k];
            if (k.indexOf(u + '~') === 0 && r && r.done) baca++;
        });
        return { hadirPct: recorded ? Math.round(hadir / recorded * 100) : null, recorded: recorded, tugas: tugas.length, done: done, baca: baca };
    }

    function sProfile(c, board) {
        var me = board.filter(function (r) { return r.username === c.u; })[0];
        var rank = me ? board.indexOf(me) + 1 : 0;
        var x = sStats(c);
        var html = cardHead('id-card', 'Kartu profil');
        html += '<div class="bn-profile"><div class="bn-profile-top">' + avatarHtml(c) +
            '<div style="min-width:0"><div class="bn-name">' + esc(c.name) + '</div>' +
            '<div class="bn-sub">' + esc(c.cls.name || '-') + ' • @' + esc(c.u) + '</div>' +
            '<div style="margin-top:.3rem">' + chip(sBadge(c), 'bn-chip-live') + '</div></div></div>';
        html += '<div class="bn-stat-grid">';
        if (!c.xii) {
            html += '<div class="bn-stat is-gold"><div class="bn-stat-k">Total poin</div><div class="bn-stat-v">' + esc(me ? Math.round(me.total * 10) / 10 : 0) + '</div></div>';
            html += '<div class="bn-stat"><div class="bn-stat-k">Peringkat</div><div class="bn-stat-v">#' + esc(rank || '-') + ' <small>/ ' + esc(board.length) + '</small></div></div>';
        }
        html += '<div class="bn-stat"><div class="bn-stat-k">Kehadiran</div><div class="bn-stat-v">' + (x.hadirPct === null ? '-' : esc(x.hadirPct) + '<small>%</small>') + '</div></div>';
        if (!c.xii) html += '<div class="bn-stat"><div class="bn-stat-k">Tugas terkumpul</div><div class="bn-stat-v">' + esc(x.done) + '<small>/' + esc(x.tugas) + '</small></div></div>';
        html += '<div class="bn-stat"><div class="bn-stat-k">Bacaan selesai</div><div class="bn-stat-v">' + esc(x.baca) + '</div></div>';
        if (!c.xii && me) html += '<div class="bn-stat"><div class="bn-stat-k">Level game</div><div class="bn-stat-v">' + esc(me.passedLevel || 0) + '</div></div>';
        html += '</div>';
        if (!c.xii && me) {
            var br = [['Tugas', me.tugas], ['Hadir', me.hadir], ['Aktif', me.aktif], ['Login', me.login], ['Game', me.game], ['Bonus', me.bonus], ['Baca', me.baca]];
            html += '<div class="bn-breakdown">' + br.filter(function (b) { return num(b[1]) > 0; }).map(function (b) { return chip(b[0] + ' ' + Math.round(num(b[1]) * 10) / 10); }).join('') + '</div>';
        }
        html += '<div class="bn-actions">' + btn('Edit profil & badge', 'edit-profil', null, '', 'user-cog') + btn('Ubah akun', 'edit-akun', null, '', 'key-round') + '</div></div>';
        return '<div class="bn-card">' + html + '</div>';
    }

    // Slide tambahan untuk banner Beranda siswa (pengumuman aktif + tugas/kuis terdekat); dipakai app-17 (sjSlides)
    window.BerandaSlides = function () {
        var c = sCtx(), out = [];
        if (!c) return out;
        try {
            var anns = arr(c.st.announcements).filter(function (a) { return a && a.text && H.announceMatches(a, c.cid, c.u, c.name); });
            if (anns.length) {
                var a0 = anns[0];
                out.push({ cls: 'sj-k-info', icon: '\uD83D\uDCE2', chip: 'Pengumuman', head: 'Pesan dari Bapak guru', title: H.formatDateTime(a0.from || a0.ts), text: String(a0.text), year: '' });
            }
            if (!c.xii) {
                var now = Date.now();
                var tasks = arr(c.st.tugas).filter(function (t) { return H.tugasAppliesTo(t, c.cid) && !H.isSubmittedSub(c.st.submissions && c.st.submissions[t.id + '_' + c.u]); })
                    .map(function (t) { return { t: t, d: H.tugasDeadline(t, c.cid) }; })
                    .sort(function (x, y) {
                        var xo = x.d && x.d < now, yo = y.d && y.d < now;
                        if (!x.d !== !y.d) return x.d ? -1 : 1;
                        if (xo !== yo) return xo ? 1 : -1;
                        return (x.d || 0) - (y.d || 0);
                    });
                if (tasks.length) {
                    var o = tasks[0], u = o.d ? untilLabel(o.d) : null;
                    out.push({ cls: 'sj-k-tugas', icon: '\uD83D\uDCDD', chip: 'Tugas & kuis', head: tasks.length > 1 ? tasks.length + ' tugas menunggumu' : 'Satu tugas menunggumu', title: String(o.t.title || 'Tugas'), text: o.d ? 'Batas pengumpulan: ' + H.formatDateTime(o.d) + ' (' + u.t + ').' : 'Belum dikumpulkan dan tidak ada batas waktu.', year: '', go: 'tugas', goLabel: 'Buka tugas & kuis' });
                }
            }
        } catch (e) { /* abaikan: banner tetap tampil tanpa slide tambahan */ }
        return out;
    };

    function sAnnounce(c) {
        var list = arr(c.st.announcements).filter(function (a) { return H.announceMatches(a, c.cid, c.u, c.name); }).slice(0, 5);
        if (!list.length) return '';
        return '<div class="bn-card bn-flag">' + cardHead('megaphone', 'Pengumuman aktif', chip(list.length + ' aktif', 'bn-chip-warn')) +
            list.map(function (a) {
                return '<div class="bn-ann"><div class="bn-ann-meta">' + esc(H.formatDateTime(a.from || a.ts)) + (a.to ? ' • sampai ' + esc(H.formatDateTime(a.to)) : '') + '</div>' + esc(a.text) + '</div>';
            }).join('') + '</div>';
    }

    function sToday(c) {
        var html = cardHead('calendar-clock', 'Hari ini untukmu', '<span class="bn-sub">' + esc(dayName(new Date().getDay())) + '</span>');
        var day = new Date().getDay(), mins = nowMin();
        var all = H.scheduleOf(c.cid), list = H.sortSchedule(all.filter(function (x) { return Number(x.day) === day; }));
        html += '<div class="bn-sub" style="margin-bottom:.4rem">Jadwal pelajaran</div>';
        if (!list.length) {
            html += '<div class="bn-empty">' + (all.length ? 'Tidak ada pelajaran Sejarah hari ini.' : 'Jadwal belum diatur oleh guru.') + '</div>';
        } else {
            html += list.map(function (x) {
                var s = hhmm(x.start), e = hhmm(x.end), st = mins >= s && mins < e ? 'now' : mins >= e ? 'done' : 'next';
                return '<div class="bn-row ' + (st === 'now' ? 'is-now' : st === 'done' ? 'is-done' : '') + '"><div class="bn-row-main"><div class="bn-row-title">Sejarah' + (num(x.jp) ? ' • ' + esc(num(x.jp)) + ' JP' : '') + '</div>' +
                    (x.note ? '<div class="bn-row-sub">' + esc(x.note) + '</div>' : '') + '</div><div style="text-align:right"><div class="bn-time">' + esc(x.start) + '–' + esc(x.end) + '</div>' +
                    (st === 'now' ? chip('Berlangsung', 'bn-chip-live') : st === 'done' ? chip('Selesai') : chip('Nanti', 'bn-chip-ok')) + '</div></div>';
            }).join('');
        }
        if (!c.xii) {
            var tasks = arr(c.st.tugas).filter(function (t) { return H.tugasAppliesTo(t, c.cid) && !H.isSubmittedSub(c.st.submissions && c.st.submissions[t.id + '_' + c.u]); })
                .map(function (t) { return { t: t, d: H.tugasDeadline(t, c.cid) }; });
            var now = Date.now();
            tasks.sort(function (a, b) {
                var ao = a.d && a.d < now, bo = b.d && b.d < now;
                if (!a.d !== !b.d) return a.d ? -1 : 1;           // yang bertenggat dulu
                if (ao !== bo) return ao ? 1 : -1;                  // yang belum lewat dulu
                return (a.d || 0) - (b.d || 0);
            });
            html += '<div class="bn-sub" style="margin:.8rem 0 .4rem">Tugas & kuis terdekat</div>';
            if (!tasks.length) html += '<div class="bn-empty">Semua tugas sudah terkumpul. Mantap! 🎉</div>';
            else {
                html += tasks.slice(0, 3).map(function (o) {
                    var u = o.d ? untilLabel(o.d) : { t: 'Tanpa batas waktu', cls: '' };
                    return '<div class="bn-row"><div class="bn-row-main"><div class="bn-row-title">' + esc(o.t.title || 'Tugas') + '</div>' +
                        '<div class="bn-row-sub">' + (o.d ? 'Batas: ' + esc(H.formatDateTime(o.d)) : 'Belum dikumpulkan') + '</div></div>' + chip(u.t, u.cls) + '</div>';
                }).join('');
                if (tasks.length > 3) html += '<div class="bn-sub" style="margin-top:.4rem">+' + esc(tasks.length - 3) + ' tugas lainnya</div>';
            }
            html += '<div class="bn-actions" style="margin-top:.7rem">' + btn('Buka tugas & kuis', 'go-s', 'tugas', '', 'file-text') + '</div>';
        }
        return '<div class="bn-card">' + html + '</div>';
    }

    function lastKey(u) { return 'mys_last_open_' + u; }
    function saveLast(u, rec) { if (u) lsSet(lastKey(u), rec); }

    function sContinue(c) {
        var st = c.st, cands = [];
        // 1) bacaan perpustakaan terakhir
        var books = arr(st.books);
        Object.keys(st.readProgress || {}).forEach(function (k) {
            var r = st.readProgress[k], p = k.split('~');
            if (p.length !== 3 || p[0] !== c.u || !r) return;
            var book = books.filter(function (b) { return b && b.id === p[1]; })[0];
            if (!book) return;
            var chap = arr(book.chapters).filter(function (x) { return x && x.id === p[2]; })[0];
            cands.push({ type: 'baca', ts: num(r.last) || num(r.done) || 0, bid: p[1], cid: p[2], done: !!r.done, book: book, chap: chap, rec: r });
        });
        cands.sort(function (a, b) { return b.ts - a.ts; });
        var read = cands[0], readView = null;
        if (read && read.chap) {
            if (!read.done) readView = { ts: read.ts, ico: 'book-open-text', t: 'Lanjutkan membaca', title: (read.book.title || 'Buku') + ' • ' + (read.chap.title || 'Bab'), act: 'open-reader', arg: read.bid + '|' + read.cid, label: 'Lanjutkan membaca' };
            else {
                var chs = arr(read.book.chapters), next = chs.filter(function (x) { return x && !(st.readProgress[H.readKey(c.u, read.bid, x.id)] || {}).done; })[0];
                if (next) readView = { ts: read.ts, ico: 'book-open-text', t: 'Bab bacaan berikutnya', title: (read.book.title || 'Buku') + ' • ' + (next.title || 'Bab'), act: 'open-reader', arg: read.bid + '|' + next.id, label: 'Baca bab berikutnya' };
            }
        }
        // 2) materi / bab terakhir dibuka (dicatat di perangkat ini)
        var lm = lsGet(lastKey(c.u)), matView = null;
        if (lm && lm.bab) {
            matView = { ts: num(lm.ts), ico: 'scroll-text', t: lm.title ? 'Materi terakhir dibuka' : 'Bab terakhir dibuka', title: (lm.bab ? lm.bab + (lm.title ? ' • ' + lm.title : '') : lm.title) || 'Materi', act: 'open-bab', arg: lm.bab, label: 'Buka lagi' };
        }
        var views = [readView, matView].filter(Boolean).sort(function (a, b) { return b.ts - a.ts; });
        var html = cardHead('rocket', 'Lanjutkan belajar');
        if (!views.length) {
            html += '<div class="bn-continue"><div class="bn-continue-main"><span class="bn-ico-tile"><i data-lucide="sparkles"></i></span><div class="bn-row-main"><div class="bn-row-title">Mulai petualangan sejarahmu</div><div class="bn-row-sub">Belum ada materi yang dibuka. Mulai dari materi pertama.</div></div></div>' +
                btn('Buka Materi', 'go-s', 'materi', 'bn-btn-gold bn-btn-block', 'book-open') + '</div>';
        } else {
            var v = views[0];
            html += '<div class="bn-continue"><div class="bn-continue-main"><span class="bn-ico-tile"><i data-lucide="' + esc(v.ico) + '"></i></span><div class="bn-row-main"><div class="bn-sub">' + esc(v.t) + '</div><div class="bn-row-title">' + esc(v.title) + '</div>' +
                (v.ts ? '<div class="bn-row-sub">Terakhir: ' + esc(ago(v.ts)) + '</div>' : '') + '</div></div>' +
                btn(v.label, v.act, v.arg, 'bn-btn-gold bn-btn-block', 'play') + '</div>';
            if (views[1]) html += '<div class="bn-row" style="margin-top:.6rem"><div class="bn-row-main"><div class="bn-sub">' + esc(views[1].t) + '</div><div class="bn-row-title">' + esc(views[1].title) + '</div></div>' + btn('Buka', views[1].act, views[1].arg, 'bn-btn-xs') + '</div>';
        }
        return '<div class="bn-card">' + html + '</div>';
    }

    var ART = {
        materi: '<svg class="bn-short-art" viewBox="0 0 120 58" aria-hidden="true"><rect width="120" height="58" rx="10" style="fill:var(--bn-soft)"/><path d="M60 14c-9-5-22-5-32-1v32c10-4 23-4 32 1z" style="fill:var(--bn-navy)"/><path d="M60 14c9-5 22-5 32-1v32c-10-4-23-4-32 1z" style="fill:var(--bn-brown)"/><path d="M34 22h20M34 29h20M66 22h20M66 29h20" style="stroke:#fde68a;stroke-width:2.2;stroke-linecap:round"/><circle cx="96" cy="12" r="5" style="fill:var(--bn-gold)"/></svg>',
        tugas: '<svg class="bn-short-art" viewBox="0 0 120 58" aria-hidden="true"><rect width="120" height="58" rx="10" style="fill:var(--bn-soft)"/><rect x="36" y="8" width="48" height="44" rx="6" style="fill:var(--bn-navy)"/><rect x="50" y="5" width="20" height="8" rx="3" style="fill:var(--bn-gold)"/><path d="M44 24l4 4 7-8M44 38l4 4 7-8" style="fill:none;stroke:#fde68a;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round"/><path d="M60 25h16M60 39h16" style="stroke:#fff;stroke-width:2.4;stroke-linecap:round"/></svg>',
        game: '<svg class="bn-short-art" viewBox="0 0 120 58" aria-hidden="true"><rect width="120" height="58" rx="10" style="fill:var(--bn-soft)"/><path d="M42 10h36v14c0 10-8 17-18 17s-18-7-18-17z" style="fill:var(--bn-gold)"/><path d="M42 14H30c0 10 5 15 13 15M78 14h12c0 10-5 15-13 15" style="fill:none;stroke:var(--bn-brown);stroke-width:3"/><rect x="54" y="41" width="12" height="7" style="fill:var(--bn-brown)"/><rect x="46" y="47" width="28" height="5" rx="2" style="fill:var(--bn-navy)"/></svg>',
        perpus: '<svg class="bn-short-art" viewBox="0 0 120 58" aria-hidden="true"><rect width="120" height="58" rx="10" style="fill:var(--bn-soft)"/><rect x="22" y="10" width="76" height="4" rx="2" style="fill:var(--bn-brown)"/><rect x="22" y="31" width="76" height="4" rx="2" style="fill:var(--bn-brown)"/><rect x="28" y="16" width="9" height="15" style="fill:var(--bn-navy)"/><rect x="39" y="18" width="8" height="13" style="fill:var(--bn-gold)"/><rect x="49" y="15" width="10" height="16" style="fill:var(--bn-brown)"/><rect x="62" y="17" width="8" height="14" style="fill:var(--bn-navy)"/><rect x="73" y="16" width="10" height="15" style="fill:var(--bn-gold)"/><rect x="28" y="37" width="12" height="14" style="fill:var(--bn-gold)"/><rect x="42" y="39" width="9" height="12" style="fill:var(--bn-navy)"/><rect x="54" y="38" width="11" height="13" style="fill:var(--bn-brown)"/><rect x="68" y="40" width="9" height="11" style="fill:var(--bn-gold)"/></svg>'
    };

    function sShortcuts(c, pending) {
        var items = [
            { k: 'materi', t: 'Materi', d: 'Baca bab & unduh bahan ajar', x: true },
            { k: 'tugas', t: 'Tugas', d: 'Kerjakan tugas & kuis', x: false, badge: pending },
            { k: 'game', t: 'Game', d: 'Main, kumpulkan poin', x: true },
            { k: 'perpus', t: 'Perpustakaan', d: 'Video, novel, peta & atlas', x: true }
        ].filter(function (i) { return i.x || !c.xii; });
        return '<div class="bn-shortcuts">' + items.map(function (i) {
            return '<button type="button" class="bn-short" data-act="go-s" data-arg="' + esc(i.k) + '">' + (i.badge ? '<span class="bn-short-badge">' + esc(i.badge) + '</span>' : '') +
                ART[i.k] + '<span class="bn-short-t">' + esc(i.t) + '</span><span class="bn-short-d">' + esc(i.d) + '</span></button>';
        }).join('') + '</div>';
    }

    function sLibrary(c) {
        var vids = arr(c.st.libraryVideos).filter(function (v) {
            return v && v.status === 'published' && (v.src || v.yt) && (c.xii || !v.jen || v.jen === 'ALL' || v.jen === c.jen);
        }).sort(function (a, b) { return (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || num(b.u) - num(a.u); }).slice(0, 3);
        var html = cardHead('library', 'Video & bacaan terbaru', btn('Lihat semua', 'go-s', 'perpus', 'bn-btn-xs'));
        if (!vids.length) {
            var books = arr(c.st.books).filter(function (b) { return b && H.jenjangOkForBook(b, c.jen); }).slice(-3).reverse();
            if (!books.length) return '<div class="bn-card">' + html + '<div class="bn-empty">Belum ada koleksi baru.</div></div>';
            html += '<div class="bn-collect">' + books.map(function (b) {
                return '<button type="button" class="bn-item" data-act="go-s" data-arg="perpus"><span class="bn-ico-tile"><i data-lucide="book"></i></span><span class="bn-row-main"><span class="bn-row-title">' + esc(b.title || 'Bacaan') + '</span><span class="bn-row-sub">Novel & bacaan</span></span></button>';
            }).join('') + '</div>';
            return '<div class="bn-card">' + html + '</div>';
        }
        html += '<div class="bn-collect">' + vids.map(function (v) {
            return '<button type="button" class="bn-item" data-act="go-s" data-arg="perpus"><span class="bn-ico-tile"><i data-lucide="play-circle"></i></span><span class="bn-row-main"><span class="bn-row-title">' + esc(v.title || 'Video') + '</span><span class="bn-row-sub">Video Sejarah \u2022 ' + esc(ago(v.u)) + '</span></span></button>';
        }).join('') + '</div>';
        return '<div class="bn-card">' + html + '</div>';
    }

    function sClaim(c) {
        var html = cardHead('gift', 'Klaim poin harian');
        if (c.xii) return '<div class="bn-card">' + html + '<div class="bn-empty">Poin tidak berlaku untuk kelas XII.</div></div>';
        var now = new Date(), today = H.localDateStr(now), dc = c.st.dailyClaimed || {};
        var monday = new Date(now); monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
        var wk = num(dc[c.u + '_w_' + H.localDateStr(monday)]), claimed = !!dc[c.u + '_' + today], full = wk >= 3;
        var dots = '<div class="bn-dots" aria-label="Klaim minggu ini ' + wk + ' dari 3">' + [0, 1, 2].map(function (i) { return '<i class="' + (i < wk ? 'on' : '') + '"></i>'; }).join('') + '</div>';
        html += '<div class="bn-claim"><div class="bn-claim-big">+1</div><div class="bn-sub">Maksimal 3 poin per minggu • terpakai ' + esc(wk) + '/3</div>' + dots +
            '<button type="button" class="bn-btn bn-btn-gold bn-btn-block" data-act="claim"' + (claimed || full ? ' disabled' : '') + '><i data-lucide="sparkles"></i><span>' +
            (claimed ? 'Sudah diklaim hari ini' : full ? 'Batas minggu ini tercapai' : 'Klaim poin hari ini') + '</span></button></div>';
        return '<div class="bn-card">' + html + '</div>';
    }

    function sRank(c, board) {
        if (c.xii) return '';
        var scope = rankScope === 'kelas' ? 'kelas' : 'jenjang';
        var rows = scope === 'kelas' ? board.filter(function (r) { return r.cls === c.cls.name; }) : board;
        var top = rows.slice(0, 3), meIdx = -1;
        rows.forEach(function (r, i) { if (r.username === c.u) meIdx = i; });
        var toggle = '<span class="bn-actions" style="gap:.3rem">' +
            btn('Jenjang', 'rank-scope', 'jenjang', 'bn-btn-xs' + (scope === 'jenjang' ? ' bn-btn-gold' : '')) +
            btn('Kelasku', 'rank-scope', 'kelas', 'bn-btn-xs' + (scope === 'kelas' ? ' bn-btn-gold' : '')) + '</span>';
        var left = '<div class="bn-card">' + cardHead('trophy', 'Peringkat 3 besar ' + (scope === 'kelas' ? 'kelas' : 'kelas ' + c.jen), toggle);
        if (!top.length) left += '<div class="bn-empty">Belum ada data peringkat.</div>';
        else {
            left += top.map(function (r, i) {
                return '<div class="bn-rank ' + (r.username === c.u ? 'is-me' : '') + '"><span class="bn-medal bn-medal-' + (i + 1) + '">' + (i + 1) + '</span><div class="bn-row-main"><div class="bn-row-title">' + esc(titleCase(r.name)) + (r.username === c.u ? ' (kamu)' : '') + '</div><div class="bn-row-sub">' + esc(r.cls) + '</div></div><span class="bn-pts">' + esc(Math.round(r.total * 10) / 10) + ' poin</span></div>';
            }).join('');
            if (meIdx >= 3) left += '<div class="bn-rank is-me"><span class="bn-medal bn-medal-n">' + (meIdx + 1) + '</span><div class="bn-row-main"><div class="bn-row-title">Kamu</div></div><span class="bn-pts">' + esc(Math.round(rows[meIdx].total * 10) / 10) + ' poin</span></div>';
        }
        left += '</div>';
        // notifikasi nilai UTS/UAS yang sedang dipublikasikan
        var rec = (c.st.grades && c.st.grades[c.cid + '_' + c.u]) || {}, n = '';
        ['uts', 'uas'].forEach(function (k) {
            if (!H.pubActive(c.cid, k)) return;
            var v = H.numOrNull(rec[k]);
            n += '<div class="bn-row"><div class="bn-row-main"><div class="bn-row-title">Nilai ' + k.toUpperCase() + ' dipublikasikan</div><div class="bn-row-sub">Lihat rincian di tab Info Saya</div></div>' +
                (v === null ? chip('Belum ada nilai', 'bn-chip-warn') : chip(H.fmtNum(v), 'bn-chip-ok')) + '</div>';
        });
        if (!n) return left;
        var right = '<div class="bn-card bn-flag">' + cardHead('bell-ring', 'Info nilai', chip('Baru', 'bn-chip-warn')) + n +
            '<div class="bn-actions" style="margin-top:.7rem">' + btn('Lihat Info Saya', 'go-s', 'info', 'bn-btn-gold', 'clipboard-list') + '</div></div>';
        return '<div class="bn-grid-2">' + left + right + '</div>';
    }

    function sQuote() {
        var q = QUOTES[dayOfYear() % QUOTES.length];
        return '<div class="bn-quote"><q>' + esc(q.q) + '</q><cite>— ' + esc(q.a) + '</cite></div>';
    }

    function renderSiswa() {
        var root = ensureSiswaSkeleton(), c = sCtx();
        if (!root || !c) return;
        var board = sBoard(c);
        var pending = 0;
        if (!c.xii) pending = arr(c.st.tugas).filter(function (t) { return H.tugasAppliesTo(t, c.cid) && !H.isSubmittedSub(c.st.submissions && c.st.submissions[t.id + '_' + c.u]); }).length;
        function set(id, html) { var el = $(id); if (el) el.innerHTML = html; }
        set('bn-s-hero', sHero(c, board));
        set('bn-s-profile', sProfile(c, board));
        set('bn-s-announce', sAnnounce(c));
        set('bn-s-today', sToday(c));
        set('bn-s-continue', sContinue(c));
        set('bn-s-shortcuts', sShortcuts(c, pending));
        set('bn-s-library', sLibrary(c));
        set('bn-s-claim', sClaim(c));
        set('bn-s-rank', sRank(c, board));
        set('bn-s-quote', sQuote());
        renderStrip(c, board);
        icons();
    }

    /* Strip profil ringkas untuk tab selain Beranda */
    function renderStrip(c, board) {
        c = c || sCtx(); if (!c) return;
        board = board || sBoard(c);
        var panel = $('s-panel-beranda'); if (!panel || !panel.parentNode) return;
        var strip = $('bn-s-strip');
        if (!strip) {
            strip = document.createElement('button');
            strip.type = 'button'; strip.id = 'bn-s-strip'; strip.className = 'bn-strip'; strip.setAttribute('data-act', 'go-s'); strip.setAttribute('data-arg', 'beranda');
            strip.setAttribute('aria-label', 'Kembali ke Beranda');
            strip.style.display = 'none';
            panel.parentNode.insertBefore(strip, panel);
        }
        var me = board.filter(function (r) { return r.username === c.u; })[0], rank = me ? board.indexOf(me) + 1 : 0;
        var ann = arr(c.st.announcements).filter(function (a) { return H.announceMatches(a, c.cid, c.u, c.name); }).length;
        strip.innerHTML = avatarHtml(c, true) + '<span class="bn-strip-main"><span class="bn-strip-name" style="display:block">' + esc(titleCase(c.name)) + '</span><span class="bn-strip-sub" style="display:block">' + esc(c.cls.name || '') + ' • ' + esc(sBadge(c)) + '</span></span>' +
            '<span class="bn-strip-end">' + (c.xii ? '' : chip(Math.round((me ? me.total : 0) * 10) / 10 + ' poin', '', 'star') + chip('#' + (rank || '-'), '', 'trophy')) + (ann ? chip(ann, 'bn-chip-warn', 'megaphone') : '') + '</span>';
    }

    window.Beranda = window.Beranda || {};
    window.Beranda.onSiswaTab = function (tab) {
        var strip = $('bn-s-strip');
        if (tab === 'beranda') { renderSiswa(); if (strip) strip.style.display = 'none'; }
        else { renderStrip(); var s2 = $('bn-s-strip'); if (s2) s2.style.display = ''; }
    };

    /* =======================================================
       BERANDA GURU
       ======================================================= */
    var gToken = 0;

    function gClasses() { return arr(S().classes).filter(function (c) { return c && c.jenjang !== 'XII'; }); }
    function gStudents(cid) { return arr(S().students && S().students[cid]).filter(Boolean); }

    function gSubs() {
        var st = S(), byId = {}, out = [];
        arr(st.tugas).forEach(function (t) { if (t) byId[String(t.id)] = t; });
        Object.keys(st.submissions || {}).forEach(function (k) {
            var sub = st.submissions[k], i = k.indexOf('_');
            if (!sub || i < 1) return;
            var t = byId[k.slice(0, i)];
            if (t) out.push({ t: t, sub: sub, u: k.slice(i + 1) });
        });
        return out;
    }

    function gHero(classes) {
        var st = S(), day = new Date().getDay(), mins = nowMin(), items = [];
        classes.forEach(function (c) {
            H.scheduleOf(c.id).forEach(function (x) { if (Number(x.day) === day) items.push({ c: c, x: x }); });
        });
        items.sort(function (a, b) { return hhmm(a.x.start) - hhmm(b.x.start); });
        var totalSiswa = 0, reg = 0;
        classes.forEach(function (c) { var l = gStudents(c.id); totalSiswa += l.length; reg += l.filter(function (s) { return s.registered; }).length; });
        var nextIdx = -1;
        items.forEach(function (o, i) { if (nextIdx < 0 && mins < hhmm(o.x.end)) nextIdx = i; });
        var sch;
        if (!items.length) sch = '<div class="bn-empty" style="background:rgba(0,0,0,.25);color:#fff;border-color:rgba(255,255,255,.3)">Tidak ada jadwal mengajar hari ini.</div>';
        else sch = items.map(function (o, i) {
            var live = mins >= hhmm(o.x.start) && mins < hhmm(o.x.end), done = mins >= hhmm(o.x.end);
            return '<div class="bn-row ' + (live ? 'is-now' : done ? 'is-done' : '') + '" style="margin-top:.5rem"><div class="bn-row-main"><div class="bn-row-title">' + esc(o.c.name) + '</div><div class="bn-row-sub">' + (num(o.x.jp) ? esc(num(o.x.jp)) + ' JP' : 'Sejarah') + (o.x.note ? ' • ' + esc(o.x.note) : '') + '</div></div>' +
                '<div style="text-align:right"><div class="bn-time">' + esc(o.x.start) + '–' + esc(o.x.end) + '</div>' + (live ? chip('Berlangsung', 'bn-chip-live') : done ? chip('Selesai') : i === nextIdx ? chip('Berikutnya', 'bn-chip-warn') : chip('Nanti', 'bn-chip-ok')) + '</div></div>';
        }).join('');
        return '<section class="bn-hero bn-g-hero">' +
            '<p class="bn-hero-greet">' + esc(greetWord()) + ', Pak Arfan 👋</p>' +
            '<p class="bn-hero-note">' + esc(dayName(day) + ', ' + new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })) + ' • ' + (items.length ? 'Anda mengajar ' + items.length + ' sesi hari ini.' : 'Tidak ada sesi mengajar hari ini.') + '</p>' +
            '<div class="bn-sub" style="color:#fde68a;font-weight:900;letter-spacing:.06em;text-transform:uppercase;margin-bottom:.1rem">Jadwal mengajar hari ini</div>' + sch +
            '<div class="bn-kpis"><div class="bn-kpi"><div class="bn-kpi-k">Kelas aktif</div><div class="bn-kpi-v">' + esc(classes.length) + '</div></div><div class="bn-kpi"><div class="bn-kpi-k">Total siswa</div><div class="bn-kpi-v">' + esc(totalSiswa) + '</div></div>' +
            '<div class="bn-kpi"><div class="bn-kpi-k">Sudah daftar akun</div><div class="bn-kpi-v">' + esc(reg) + '</div></div><div class="bn-kpi"><div class="bn-kpi-k">Sesi hari ini</div><div class="bn-kpi-v">' + esc(items.length) + '</div></div></div></section>';
    }

    function gAttention() {
        var subs = gSubs(), pending = subs.filter(function (o) { return o.sub.status === 'pending'; });
        var fresh = subs.filter(function (o) { return num(o.sub.submittedAt) > Date.now() - 48 * 3600000; }).sort(function (a, b) { return num(b.sub.submittedAt) - num(a.sub.submittedAt); });
        var ib = B.inbox(), pesan = ib.unreadThreads, lupa = ib.unreadLupa;
        function item(ic, label, n, tab, sub) {
            return '<button type="button" class="bn-attn-item ' + (n > 0 ? 'has' : '') + '" data-act="go-g" data-arg="' + esc(tab) + '"><span class="bn-row-main"><span class="bn-row-title"><i data-lucide="' + esc(ic) + '" style="width:.9rem;height:.9rem;display:inline-block;vertical-align:-2px"></i> ' + esc(label) + '</span>' +
                (sub ? '<span class="bn-row-sub" style="display:block">' + esc(sub) + '</span>' : '') + '</span><span class="bn-count">' + esc(n) + '</span></button>';
        }
        var html = cardHead('alert-circle', 'Perlu perhatian');
        html += '<div class="bn-attn">' + item('mail', 'Pesan masuk belum dibaca', pesan, 'pesan', ib.ready ? '' : 'Memuat / tidak tersambung') +
            item('key-round', 'Permintaan lupa password', lupa, 'pesan', '') +
            item('pencil-line', 'Tugas menunggu koreksi', pending.length, 'tugas', 'Jawaban uraian belum dinilai') +
            item('inbox', 'Dikumpulkan 48 jam terakhir', fresh.length, 'tugas', '') + '</div>';
        if (fresh.length) {
            html += '<div class="bn-sub" style="margin:.8rem 0 .4rem">Pengumpulan terbaru</div>' + fresh.slice(0, 4).map(function (o) {
                return '<div class="bn-row"><div class="bn-row-main"><div class="bn-row-title">' + esc(titleCase(o.sub.name || o.u)) + '</div><div class="bn-row-sub">' + esc(o.t.title || 'Tugas') + ' • ' + esc(ago(o.sub.submittedAt)) + '</div></div>' +
                    (o.sub.status === 'pending' ? chip('Koreksi', 'bn-chip-warn') : chip('Selesai', 'bn-chip-ok')) + '</div>';
            }).join('');
        }
        return '<div class="bn-card">' + html + '</div>';
    }

    function gKelas(classes) {
        var st = S();
        var rows = classes.map(function (c) {
            var list = gStudents(c.id), vals = [];
            list.forEach(function (s) {
                var rec = (st.grades && st.grades[c.id + '_' + s.username]) || null;
                if (!rec) return;
                var r = H.gradeResult(c.id, rec);
                if (r.akhir > 0 || r.n > 0) vals.push(r.akhir);
            });
            var avg = vals.length ? Math.round(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length * 10) / 10 : null;
            var last = null;
            arr(st.meetings).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).some(function (m) {
                var h = 0, tot = 0;
                list.forEach(function (s) { var v = st.attendance && st.attendance[c.id + '_' + m.id + '_' + s.username]; if (v) { tot++; if (v === 'Hadir') h++; } });
                if (tot) { last = { date: m.date, h: h, tot: tot }; return true; }
                return false;
            });
            return '<tr><td><b>' + esc(c.name) + '</b></td><td>' + esc(list.length) + ' <span class="bn-muted">(' + esc(list.filter(function (s) { return s.registered; }).length) + ' akun)</span></td>' +
                '<td>' + (avg === null ? '-' : esc(avg)) + '</td><td>' + (last ? esc(last.date) + ' • ' + esc(last.h) + '/' + esc(last.tot) + ' hadir' : '<span class="bn-muted">Belum ada presensi</span>') + '</td></tr>';
        }).join('');
        return '<div class="bn-card">' + cardHead('layout-grid', 'Ringkasan kelas', btn('Nilai', 'go-g', 'penilaian', 'bn-btn-xs')) +
            (rows ? '<div class="bn-tbl-wrap"><table class="bn-tbl"><thead><tr><th>Kelas</th><th>Siswa</th><th>Rata-rata nilai</th><th>Presensi terakhir</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="bn-empty">Belum ada kelas aktif.</div>') + '</div>';
    }

    function gStatus(classes) {
        var st = S(), lines = '';
        classes.forEach(function (c) {
            var p = H.pubOf(c.id), parts = [];
            ['uts', 'uas'].forEach(function (k) {
                var o = p[k];
                if (!o || typeof o !== 'object') return;
                if (H.pubActive(c.id, k)) parts.push(chip(k.toUpperCase() + ' tampil' + (o.to ? ' s.d. ' + H.formatDateTime(o.to) : ''), 'bn-chip-ok'));
                else if (num(o.from) > Date.now()) parts.push(chip(k.toUpperCase() + ' terjadwal ' + H.formatDateTime(o.from), 'bn-chip-warn'));
            });
            if (parts.length) lines += '<div class="bn-row"><div class="bn-row-main"><div class="bn-row-title">' + esc(c.name) + '</div></div><div class="bn-names" style="justify-content:flex-end">' + parts.join('') + '</div></div>';
        });
        var anns = arr(st.announcements).filter(function (a) { return a && a.text && (!a.from || Date.now() >= num(a.from)) && (!a.to || Date.now() <= num(a.to)); });
        var drafts = arr(st.libraryVideos).filter(function (m) { return m && m.status !== 'published'; });
        var html = cardHead('radio', 'Status publikasi');
        html += '<div class="bn-sub" style="margin-bottom:.4rem">Nilai UTS/UAS</div>' + (lines || '<div class="bn-empty">Tidak ada nilai yang sedang dipublikasikan.</div>');
        html += '<div class="bn-row" style="margin-top:.7rem"><div class="bn-row-main"><div class="bn-row-title">Pengumuman aktif</div><div class="bn-row-sub">' + (anns.length ? esc(String(anns[0].text).slice(0, 70)) + (String(anns[0].text).length > 70 ? '…' : '') : 'Tidak ada pengumuman aktif') + '</div></div>' + chip(anns.length, anns.length ? 'bn-chip-warn' : '') + '</div>';
        html += '<div class="bn-row"><div class="bn-row-main"><div class="bn-row-title">Draf video perpustakaan</div><div class="bn-row-sub">' + (drafts.length ? esc(drafts.slice(0, 2).map(function (m) { return m.title || 'Tanpa judul'; }).join(', ')) + (drafts.length > 2 ? ' dst.' : '') : 'Semua konten sudah terbit') + '</div></div>' +
            chip(drafts.length, drafts.length ? 'bn-chip-warn' : 'bn-chip-ok') + '</div>';
        if (drafts.length) html += '<div class="bn-actions" style="margin-top:.6rem">' + btn('Kelola draf', 'go-g', 'bacaan', 'bn-btn-xs') + '</div>';
        return '<div class="bn-card">' + html + '</div>';
    }

    function gQuick() {
        return '<div class="bn-card">' + cardHead('zap', 'Aksi cepat') + '<div class="bn-quick">' +
            btn('Buat pengumuman', 'q-ann', null, 'bn-btn-gold', 'megaphone') + btn('Buka presensi', 'go-g', 'absensi', '', 'calendar-check') +
            btn('Input nilai', 'q-nilai', null, '', 'pencil-line') + btn('Tambah video', 'q-konten', null, '', 'sparkles') + '</div></div>';
    }

    function gReminder(classes) {
        var st = S(), now = Date.now(), html = cardHead('bell', 'Pengingat'), rows = '';
        classes.forEach(function (c) {
            var ups = arr(st.tugas).filter(function (t) { return t && H.tugasAppliesTo(t, c.id); }).map(function (t) { return { t: t, d: H.tugasDeadline(t, c.id) }; })
                .filter(function (o) { return o.d > now; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 2);
            ups.forEach(function (o) {
                var u = untilLabel(o.d);
                rows += '<div class="bn-row"><div class="bn-row-main"><div class="bn-row-title">' + esc(o.t.title || 'Tugas') + '</div><div class="bn-row-sub">' + esc(c.name) + ' • ' + esc(H.formatDateTime(o.d)) + '</div></div>' + chip(u.t, u.cls) + '</div>';
            });
        });
        html += '<div class="bn-sub" style="margin-bottom:.4rem">Batas tugas yang akan datang</div>' + (rows || '<div class="bn-empty">Tidak ada batas tugas dalam waktu dekat.</div>');
        var bk = lsGet('mys_last_backup'), days = bk ? Math.floor((now - num(bk)) / 86400000) : null;
        var warn = bk === null || days >= 7;
        html += '<div class="bn-row" style="margin-top:.7rem' + (warn ? ';border:2px solid var(--bn-gold)' : '') + '"><div class="bn-row-main"><div class="bn-row-title">Cadangkan data (JSON)</div><div class="bn-row-sub">' +
            (bk === null ? 'Belum ada catatan cadangan di perangkat ini.' : 'Terakhir diunduh ' + (days <= 0 ? 'hari ini' : days + ' hari lalu') + '.') + '</div></div>' + btn('Unduh', 'backup', null, 'bn-btn-xs' + (warn ? ' bn-btn-gold' : ''), 'download') + '</div>';
        return '<div class="bn-card">' + html + '</div>';
    }

    function gPresenceHtml(classes, pres, ok) {
        var online = [], inactive = [], now = Date.now(), WEEK = 7 * 86400000;
        classes.forEach(function (c) {
            gStudents(c.id).forEach(function (s) {
                if (!s.registered) return;
                var r = pres ? pres[c.id + '_' + s.username] : null;
                if (r && H.isOnlineRec(r)) online.push({ n: s.name, c: c.name });
                else if (!r || now - num(r.ts) > WEEK) inactive.push({ n: s.name, c: c.name, ts: r ? num(r.ts) : 0 });
            });
        });
        inactive.sort(function (a, b) { return a.ts - b.ts; });
        var html = cardHead('activity', 'Aktivitas siswa', btn('Detail', 'go-g', 'online', 'bn-btn-xs'));
        if (!ok) html += '<div class="bn-empty">Data online membutuhkan koneksi Firebase.</div>';
        html += '<div class="bn-sub" style="margin:.2rem 0 .4rem">Online sekarang (' + online.length + ')</div>' +
            (online.length ? '<div class="bn-names">' + online.slice(0, 10).map(function (o) { return chip(titleCase(firstName(o.n)) + ' • ' + o.c, 'bn-chip-ok'); }).join('') + (online.length > 10 ? chip('+' + (online.length - 10)) : '') + '</div>' : '<div class="bn-empty">Tidak ada siswa online saat ini.</div>');
        html += '<div class="bn-sub" style="margin:.8rem 0 .4rem">Lama tidak masuk &gt; 7 hari (' + inactive.length + ')</div>' +
            (inactive.length ? '<div class="bn-names">' + inactive.slice(0, 10).map(function (o) { return chip(titleCase(firstName(o.n)) + ' • ' + (o.ts ? ago(o.ts) : 'belum pernah'), 'bn-chip-warn'); }).join('') + (inactive.length > 10 ? chip('+' + (inactive.length - 10)) : '') + '</div>' : '<div class="bn-empty">Semua siswa terdaftar aktif minggu ini.</div>');
        return '<div class="bn-card">' + html + '</div>';
    }

    function renderGuru() {
        var root = $('bn-guru-root'); if (!root) return;
        var ss = S().activeSession; if (!ss || ss.role !== 'guru') return;
        var classes = gClasses(), token = ++gToken;
        root.innerHTML = gHero(classes) +
            '<div class="bn-grid-2"><div id="bn-g-attn">' + gAttention() + '</div><div id="bn-g-pres">' + gPresenceHtml(classes, B.presenceCached(), true) + '</div></div>' +
            gKelas(classes) +
            '<div class="bn-grid-2">' + gStatus(classes) + gReminder(classes) + '</div>' + gQuick();
        icons();
        // data online & inbox dimuat asinkron, lalu bagian terkait diperbarui
        Promise.all([B.presence(), B.refreshInbox()]).then(function (r) {
            if (token !== gToken) return;
            var p = $('bn-g-pres'), a = $('bn-g-attn');
            if (p) p.innerHTML = gPresenceHtml(classes, r[0], B.presenceOk());
            if (a) a.innerHTML = gAttention();
            icons();
        }).catch(function () { /* jaringan gagal: tampilkan data yang ada */ });
    }

    window.Beranda.onGuruTab = function (tab) {
        var v = $('view-guru'); if (v) v.classList.toggle('bn-compact', tab !== 'beranda');
        if (tab === 'beranda') renderGuru();
    };
    window.Beranda.refresh = function () {
        var ss = S().activeSession; if (!ss) return;
        if (ss.role === 'guru' && $('g-panel-beranda') && !$('g-panel-beranda').classList.contains('hidden')) renderGuru();
        if (ss.role === 'siswa' && $('s-panel-beranda') && !$('s-panel-beranda').classList.contains('hidden')) renderSiswa();
    };
    // segarkan otomatis tiap 60 detik saat tab Beranda terlihat
    setInterval(function () { if (!document.hidden) window.Beranda.refresh(); }, 60000);

    /* =======================================================
       MENU IKON (...) DI PENILAIAN & DIVERSI
       ======================================================= */
    var SUB_LABEL = { asli: 'Nilai Asli', akhir: 'Nilai Akhir (Katrol)', publish: 'Publikasi UTS/UAS' };
    function nlClose() {
        var m = $('nl-menu'), b = $('nl-menu-btn');
        if (m) m.classList.add('hidden');
        if (b) b.setAttribute('aria-expanded', 'false');
    }
    window.toggleNilaiMenu = function (ev) {
        if (ev) ev.stopPropagation();
        var m = $('nl-menu'), b = $('nl-menu-btn'); if (!m || !b) return;
        var open = m.classList.contains('hidden');
        m.classList.toggle('hidden', !open);
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) { var f = m.querySelector('button'); if (f) f.focus(); }
    };
    document.addEventListener('click', function (e) {
        var m = $('nl-menu');
        if (m && !m.classList.contains('hidden') && !e.target.closest('#nl-menu') && !e.target.closest('#nl-menu-btn')) nlClose();
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { var m = $('nl-menu'); if (m && !m.classList.contains('hidden')) { nlClose(); var b = $('nl-menu-btn'); if (b) b.focus(); } }
    });
    // bungkus switchNilaiSub: perbarui label, tutup menu, dan render panel UTS/UAS kosong
    if (typeof window.switchNilaiSub === 'function') {
        var origSub = window.switchNilaiSub;
        window.switchNilaiSub = function (tab) {
            var r = origSub.apply(this, arguments);
            var l = $('nl-now'); if (l) l.textContent = SUB_LABEL[tab] || SUB_LABEL.asli;
            nlClose();
            if (tab === 'publish') renderKosong();
            return r;
        };
    }

    /* =======================================================
       PANEL: UTS / UAS KOSONG ATAU BELUM MENGERJAKAN
       ======================================================= */
    var nkScope = 'ALL';
    var RE = { uts: /\b(uts|pts|ujian tengah)\b/i, uas: /\b(uas|pas|sas|ujian akhir)\b/i };

    function nkRelated(cid, kind) {
        return arr(S().tugas).filter(function (t) { return t && H.tugasAppliesTo(t, cid) && RE[kind].test(String(t.title || '') + ' ' + String(t.colName || '')); });
    }

    function nkCollect(kind, cids) {
        var st = S(), out = [];
        cids.forEach(function (cid) {
            var c = arr(st.classes).filter(function (x) { return x.id === cid; })[0]; if (!c) return;
            var rel = nkRelated(cid, kind);
            gStudents(cid).forEach(function (s) {
                var rec = (st.grades && st.grades[cid + '_' + s.username]) || {};
                if (H.numOrNull(rec[kind]) !== null) return;           // angka 0 dianggap sudah ada nilai
                var tags = [];
                if (!s.registered) tags.push(chip('Belum daftar akun', ''));
                if (!rel.length) tags.push(chip('Tidak ada kuis ' + kind.toUpperCase() + ' terkait', ''));
                rel.forEach(function (t) {
                    var sub = st.submissions && st.submissions[t.id + '_' + s.username];
                    var ttl = String(t.title || 'Kuis').slice(0, 28);
                    if (!H.isSubmittedSub(sub)) {
                        var d = H.tugasDeadline(t, cid);
                        tags.push(chip('Belum mengerjakan: ' + ttl + (d && d < Date.now() ? ' (tenggat lewat)' : ''), 'bn-chip-danger'));
                    } else if (sub.status === 'pending') tags.push(chip('Menunggu koreksi: ' + ttl, 'bn-chip-warn'));
                    else tags.push(chip('Sudah mengerjakan' + (typeof sub.score === 'number' ? ' (' + H.fmtNum(sub.score) + ')' : '') + ' • nilai belum diinput', 'bn-chip-warn'));
                });
                out.push({ cid: cid, cls: c.name, name: s.name, tags: tags.join('') });
            });
        });
        return out;
    }

    function renderKosong() {
        var pane = $('nl-pane-publish'); if (!pane) return;
        var host = $('nk-panel');
        if (!host) { host = document.createElement('div'); host.id = 'nk-panel'; pane.appendChild(host); }
        var classes = gClasses();
        if (nkScope !== 'ALL' && !classes.some(function (c) { return c.id === nkScope; })) nkScope = 'ALL';
        var cids = nkScope === 'ALL' ? classes.map(function (c) { return c.id; }) : [nkScope];
        var uts = nkCollect('uts', cids), uas = nkCollect('uas', cids);
        host.setAttribute('data-uts', JSON.stringify(uts.map(function (r) { return r.name + ' - ' + r.cls; })));
        host.setAttribute('data-uas', JSON.stringify(uas.map(function (r) { return r.name + ' - ' + r.cls; })));
        function col(kind, rows) {
            var b = '<div class="nk-col"><div class="nk-col-h"><span>Nilai ' + kind.toUpperCase() + ' kosong ' + chip(rows.length, rows.length ? 'bn-chip-danger' : 'bn-chip-ok') + '</span>' +
                (rows.length ? btn('Salin', 'nk-copy', kind, 'bn-btn-xs', 'copy') : '') + '</div>';
            if (!rows.length) return b + '<div class="nk-ok">✔ Semua siswa sudah memiliki nilai ' + kind.toUpperCase() + '.</div></div>';
            return b + '<div class="nk-scroll">' + rows.map(function (r) {
                return '<div class="nk-row"><div><div class="nk-name">' + esc(titleCase(r.name)) + '</div><div class="nk-meta">' + esc(r.cls) + '</div></div><div class="nk-tags">' + r.tags + '</div></div>';
            }).join('') + '</div></div>';
        }
        var opts = '<option value="ALL"' + (nkScope === 'ALL' ? ' selected' : '') + '>Semua kelas aktif</option>' + classes.map(function (c) {
            return '<option value="' + esc(c.id) + '"' + (nkScope === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
        }).join('');
        host.innerHTML = '<div class="nk-card" style="margin-top:1rem"><div class="nk-head"><div><div class="nk-title"><i data-lucide="user-search"></i>Deteksi nilai UTS / UAS kosong</div>' +
            '<div class="bn-sub">Nilai 0 dianggap sudah terisi. Kuis terkait dicari dari judul/kolom yang memuat "UTS" atau "UAS".</div></div>' +
            '<div class="nk-ctrl"><label class="bn-sub" for="nk-scope">Cakupan</label><select id="nk-scope" class="theme-input border rounded-2xl px-3 py-2 text-xs font-black">' + opts + '</select>' +
            btn('Buka tabel nilai', 'nk-open', null, 'bn-btn-xs', 'table') + '</div></div>' +
            '<div class="nk-cols">' + col('uts', uts) + col('uas', uas) + '</div></div>';
        icons();
    }
    window.Beranda.renderKosong = renderKosong;

    /* =======================================================
       Pelacak materi terakhir dibuka (untuk "Lanjutkan belajar")
       ======================================================= */
    document.addEventListener('click', function (e) {
        var ss = S().activeSession; if (!ss || ss.role !== 'siswa') return;
        var card = e.target.closest && e.target.closest('#siswa-materi-grid > div');
        if (!card) return;
        var h = card.querySelector('h4'), title = h ? h.textContent.trim() : '';
        var m = arr(S().materi).filter(function (x) { return x && String(x.title || '').trim() === title; })[0];
        if (m) saveLast(ss.username, { bab: m.bab || '', title: m.title || '', mid: m.id, ts: Date.now() });
    });
    if (typeof window.selectSiswaBab === 'function') {
        var origBab = window.selectSiswaBab;
        window.selectSiswaBab = function (bab) {
            var r = origBab.apply(this, arguments);
            var ss = S().activeSession;
            if (ss && ss.role === 'siswa' && bab) saveLast(ss.username, { bab: String(bab), title: '', ts: Date.now() });
            return r;
        };
    }
    // catat waktu cadangan JSON terakhir (untuk pengingat di Beranda Guru)
    if (typeof window.downloadBackupJson === 'function') {
        var origBackup = window.downloadBackupJson;
        window.downloadBackupJson = function () {
            var r = origBackup.apply(this, arguments);
            lsSet('mys_last_backup', Date.now());
            return r;
        };
    }

    /* =======================================================
       Delegasi event untuk semua aksi (data-act)
       ======================================================= */
    document.addEventListener('click', function (e) {
        var el = e.target.closest && e.target.closest('[data-act]');
        if (!el || el.disabled) return;
        var root = el.closest('#bn-siswa-root, #bn-guru-root, #nk-panel, #bn-s-strip');
        if (!root) return;
        var act = el.getAttribute('data-act'), arg = el.getAttribute('data-arg') || '';
        switch (act) {
            case 'go-s': go('s', arg); break;
            case 'go-g': go('g', arg); break;
            case 'edit-profil': if (window.openEditProfilModal) window.openEditProfilModal(); break;
            case 'edit-akun': if (window.openEditAkunModal) window.openEditAkunModal(); break;
            case 'open-reader': { var p = arg.split('|'); if (window.openReader && p.length === 2) window.openReader(p[0], p[1]); break; }
            case 'open-bab': go('s', 'materi'); if (window.selectSiswaBab && arg) window.selectSiswaBab(arg); break;
            case 'open-content': if (window.PerpusDigital && window.PerpusDigital.openContent) window.PerpusDigital.openContent(arg); break;
            case 'claim': if (window.claimDailyGamePoint) { window.claimDailyGamePoint(); renderSiswa(); } break;
            case 'rank-scope': rankScope = arg === 'kelas' ? 'kelas' : 'jenjang'; renderSiswa(); break;
            case 'q-ann': go('g', 'pesan'); setTimeout(function () { var t = $('ann-text'); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.focus(); } }, 150); break;
            case 'q-nilai': go('g', 'penilaian'); if (window.switchNilaiSub) window.switchNilaiSub('asli'); break;
            case 'q-konten': go('g', 'bacaan'); setTimeout(function () { if (window.PerpusVideo && window.PerpusVideo.openEditor) window.PerpusVideo.openEditor(null); }, 250); break;
            case 'backup': if (window.downloadBackupJson) { window.downloadBackupJson(); renderGuru(); } break;
            case 'nk-open': { var c = B.state().classes.filter(function (x) { return x.id === nkScope; })[0] || B.state().classes.filter(function (x) { return x.jenjang !== 'XII'; })[0]; if (c) { B.goClass(c); go('g', 'penilaian'); if (window.switchNilaiSub) window.switchNilaiSub('asli'); } break; }
            case 'nk-copy': {
                var host = $('nk-panel'), list = []; try { list = JSON.parse(host.getAttribute('data-' + arg) || '[]'); } catch (x) { list = []; }
                var text = 'Siswa dengan nilai ' + arg.toUpperCase() + ' kosong (' + list.length + '):\n' + list.map(function (r, i) { return (i + 1) + '. ' + r; }).join('\n');
                if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast('Daftar disalin.'); }, function () { toast('Gagal menyalin.'); });
                else toast('Peramban tidak mendukung salin otomatis.');
                break;
            }
            default: break;
        }
    });
    document.addEventListener('change', function (e) {
        if (e.target && e.target.id === 'nk-scope') { nkScope = e.target.value || 'ALL'; renderKosong(); }
    });
})();

/* ==========================================================
   TAMBAHAN: popover generik, bobot nilai tersembunyi
   ========================================================== */
(function () {
    'use strict';
    function $(id) { return document.getElementById(id); }

    /* Popover generik: tombol [data-pop="idMenu"] membuka/menutup menu .bn-pop-menu */
    function closePops(except) {
        document.querySelectorAll('.bn-pop-menu').forEach(function (m) {
            if (m === except) return;
            m.classList.add('hidden');
            var b = document.querySelector('[data-pop="' + m.id + '"]');
            if (b) b.setAttribute('aria-expanded', 'false');
        });
    }
    document.addEventListener('click', function (e) {
        var trg = e.target.closest && e.target.closest('[data-pop]');
        if (trg) {
            var m = $(trg.getAttribute('data-pop'));
            if (!m) return;
            var open = m.classList.contains('hidden');
            closePops(open ? m : null);
            m.classList.toggle('hidden', !open);
            trg.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (open) { var f = m.querySelector('button'); if (f) f.focus(); }
            return;
        }
        // klik di dalam menu (memilih item) atau di luar: tutup
        closePops(null);
    });
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        var opened = document.querySelector('.bn-pop-menu:not(.hidden)');
        if (!opened) return;
        var b = document.querySelector('[data-pop="' + opened.id + '"]');
        closePops(null);
        if (b) b.focus();
    });

    /* Bobot nilai: kartu disembunyikan, dibuka lewat tombol ikon % */
    function bwSummary() {
        var a = $('rk-w-tugas'), b = $('rk-w-uts'), c = $('rk-w-uas'), out = $('bw-summary');
        if (!out || !a || !b || !c) return;
        out.textContent = [a, b, c].map(function (x) { return (x.textContent || '').trim() || '-'; }).join(' / ');
    }
    window.toggleBobot = function () {
        var card = $('bw-card'), btn = $('bw-toggle');
        if (!card || !btn) return;
        var open = card.classList.contains('hidden');
        card.classList.toggle('hidden', !open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        bwSummary();
        if (open) { var i = $('bw-tugas'); if (i) i.focus(); }
    };
    ['rk-w-tugas', 'rk-w-uts', 'rk-w-uas'].forEach(function (id) {
        var el = $(id);
        if (el && window.MutationObserver) new MutationObserver(bwSummary).observe(el, { childList: true, characterData: true, subtree: true });
    });
    bwSummary();
})();

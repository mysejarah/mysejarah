/* ==========================================================
   PERPUSTAKAAN DIGITAL - VIDEO SEJARAH (feed ala media sosial)
   Siswa: geser ke atas untuk video berikutnya (video putar otomatis saat terlihat; ketuk ikon bunyi untuk suara).
   Guru : unggah video sendiri (file .mp4 di folder video/ pada repo, atau tautan YouTube/Shorts), lalu atur judul,
          keterangan, tagar, periode, kelas, dan status (Terbit/Draf) lewat pengelola Video di tab Bacaan.
   Data : state.libraryVideos (map id -> video), ikut sinkron Firebase seperti libraryEvents.
   ========================================================== */
(function () {
    'use strict';
    var PERIODS = [['', 'Umum'], ['praaksara', 'Masa Praaksara'], ['hindu-buddha', 'Hindu-Buddha'], ['islam', 'Islam di Indonesia'], ['rempah', 'Jalur Rempah'], ['kolonial', 'Kolonialisme'], ['pergerakan', 'Pergerakan Nasional'], ['jepang', 'Pendudukan Jepang'], ['kemerdekaan', 'Kemerdekaan Indonesia'], ['reformasi', 'Masa Reformasi']];
    var LIKE_KEY = 'mys_vlike';
    var S = { sound: false, cur: null, io: null, ctx: { jen: 'ALL', isXii: false } };

    function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
    function BR() { return window.PerpusBridge || null; }
    function toast(m) { var b = BR(); if (b && b.toast) b.toast(m); }
    function persist() { var b = BR(); if (b && b.persist) b.persist(); }
    function vmap() {
        var b = BR(), st = b ? b.state() : null;
        if (!st) return {};
        if (!st.libraryVideos || typeof st.libraryVideos !== 'object' || Array.isArray(st.libraryVideos)) st.libraryVideos = {};
        return st.libraryVideos;
    }
    function periodLabel(id) { for (var i = 0; i < PERIODS.length; i++) if (PERIODS[i][0] === id) return PERIODS[i][1]; return ''; }

    // ---------- validasi sumber ----------
    function srcOk(s) {
        s = String(s || '').trim();
        if (!s || s.indexOf('..') >= 0) return '';
        if (/^video\/[\w\-\.\/]+\.(mp4|webm|mov|m4v)$/i.test(s)) return s;
        if (/^https:\/\/[^\s]+\.(mp4|webm|mov|m4v)(\?[^\s]*)?$/i.test(s)) return s;
        return '';
    }
    function posterOk(s) {
        s = String(s || '').trim();
        if (!s || s.indexOf('..') >= 0) return '';
        if (/^video\/[\w\-\.\/]+\.(jpe?g|png|webp)$/i.test(s)) return s;
        if (/^https:\/\/[^\s]+\.(jpe?g|png|webp)(\?[^\s]*)?$/i.test(s)) return s;
        return '';
    }
    function ytId(u) {
        u = String(u || '').trim();
        var m = /(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(u);
        if (m) return m[1];
        return /^[A-Za-z0-9_-]{11}$/.test(u) ? u : '';
    }

    // ---------- data ----------
    function norm(v) {
        v = v || {};
        var tags = Array.isArray(v.tags) ? v.tags : (v.tags && typeof v.tags === 'object' ? Object.keys(v.tags).map(function (k) { return v.tags[k]; }) : []);
        return {
            id: String(v.id || ''), title: String(v.title || ''), cap: String(v.cap || ''),
            tags: tags.map(function (t) { return String(t).replace(/^#/, '').trim(); }).filter(Boolean).slice(0, 6),
            p: String(v.p || ''), jen: v.jen === 'X' || v.jen === 'XI' ? v.jen : 'ALL',
            src: srcOk(v.src), yt: ytId(v.yt), poster: posterOk(v.poster),
            status: v.status === 'published' ? 'published' : 'draft', pin: !!v.pin, u: Number(v.u) || 0
        };
    }
    function allVideos() {
        var m = vmap();
        return Object.keys(m).map(function (k) { return norm(m[k]); }).filter(function (v) { return v.id && (v.src || v.yt); })
            .sort(function (a, b) { return (b.pin - a.pin) || (b.u - a.u); });
    }
    function visibleVideos(ctx) {
        ctx = ctx || S.ctx;
        return allVideos().filter(function (v) { return v.status === 'published' && (ctx.isXii || v.jen === 'ALL' || v.jen === ctx.jen); });
    }
    function count() { return allVideos().filter(function (v) { return v.status === 'published'; }).length; }

    // ---------- suka (disimpan di perangkat siswa) ----------
    function likes() { try { return JSON.parse(localStorage.getItem(LIKE_KEY) || '[]') || []; } catch (e) { return []; } }
    function saveLikes(a) { try { localStorage.setItem(LIKE_KEY, JSON.stringify(a)); } catch (e) { /* abaikan */ } }

    // ---------- feed siswa ----------
    function cardHtml(v, liked) {
        var media = v.src
            ? '<video class="pv-media" playsinline loop muted preload="none" data-src="' + esc(v.src) + '"' + (v.poster ? ' poster="' + esc(v.poster) + '"' : '') + '></video>'
            : '<div class="pv-media pv-yt" data-yt="' + esc(v.yt) + '" style="background-image:url(https://i.ytimg.com/vi/' + esc(v.yt) + '/hqdefault.jpg)"><button type="button" class="pv-ytplay" aria-label="Putar video">\u25B6</button></div>';
        return '<article class="pv-card" data-pv-id="' + esc(v.id) + '">' + media + '<div class="pv-shade"></div>' +
            '<button type="button" class="pv-pp" hidden aria-label="Putar">\u25B6</button>' +
            '<div class="pv-info">' + (v.p ? '<span class="pv-per">' + esc(periodLabel(v.p)) + '</span>' : '') + '<h4>' + esc(v.title) + '</h4>' +
            (v.cap ? '<p class="pv-cap" data-pv-cap>' + esc(v.cap) + '</p>' : '') +
            (v.tags.length ? '<div class="pv-tags">' + v.tags.map(function (t) { return '<span>#' + esc(t) + '</span>'; }).join('') + '</div>' : '') + '</div>' +
            '<div class="pv-rail"><button type="button" class="pv-btn' + (liked ? ' on' : '') + '" data-pv-like aria-label="Suka">' + (liked ? '\u2764\uFE0F' : '\uD83E\uDD0D') + '<small>Suka</small></button>' +
            '<button type="button" class="pv-btn" data-pv-snd aria-label="Bunyi"><span data-pv-sico>' + (S.sound ? '\uD83D\uDD0A' : '\uD83D\uDD07') + '</span><small>Bunyi</small></button></div></article>';
    }
    function ensureSrc(card) {
        var v = card && card.querySelector('video');
        if (v && !v.getAttribute('src')) { v.setAttribute('src', v.getAttribute('data-src')); v.preload = 'metadata'; }
    }
    function stopYt(card) {
        var y = card && card.querySelector('.pv-yt');
        if (y) { var f = y.querySelector('iframe'); if (f) f.remove(); var b = y.querySelector('.pv-ytplay'); if (b) b.hidden = false; }
    }
    function deactivate(card) {
        if (!card) return;
        var v = card.querySelector('video'); if (v) { try { v.pause(); } catch (e) { /* abaikan */ } }
        stopYt(card);
        if (S.cur === card) S.cur = null;
    }
    function activate(card) {
        if (S.cur && S.cur !== card) deactivate(S.cur);
        S.cur = card;
        var v = card.querySelector('video');
        if (v) {
            ensureSrc(card);
            v.muted = !S.sound;
            var pp = card.querySelector('.pv-pp'); if (pp) pp.hidden = true;
            var p = v.play();
            if (p && p.catch) p.catch(function () { if (pp) pp.hidden = false; });
        }
        var nx = card.nextElementSibling; if (nx) ensureSrc(nx);
    }
    function setupFeed(feed) {
        if (S.io) { try { S.io.disconnect(); } catch (e) { /* abaikan */ } }
        if (typeof IntersectionObserver === 'undefined') { var f = feed.querySelector('.pv-card'); if (f) activate(f); return; }
        S.io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting && en.intersectionRatio >= 0.6) activate(en.target);
                else if (!en.isIntersecting || en.intersectionRatio < 0.25) deactivate(en.target);
            });
        }, { root: feed, threshold: [0, 0.25, 0.6, 0.9] });
        feed.querySelectorAll('.pv-card').forEach(function (c) { S.io.observe(c); });
    }
    function applySound(feed) {
        feed.querySelectorAll('[data-pv-sico]').forEach(function (e) { e.textContent = S.sound ? '\uD83D\uDD0A' : '\uD83D\uDD07'; });
        if (S.cur) { var v = S.cur.querySelector('video'); if (v) { v.muted = !S.sound; if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () { /* abaikan */ }); } } }
    }
    function renderStudent(box, ctx) {
        if (ctx) S.ctx = ctx;
        var vids = visibleVideos();
        var sig = vids.map(function (v) { return v.id + ':' + v.u; }).join(',') + '|' + S.ctx.jen;
        if (box.getAttribute('data-pv-sig') === sig && box.querySelector('.pv-feed')) { var cf = box.querySelector('.pv-feed'); if (cf && S.cur) activate(S.cur); return; }
        box.setAttribute('data-pv-sig', sig);
        if (!vids.length) {
            box.innerHTML = '<div class="pv-wrap"><div class="pd-empty"><b>Belum ada video</b>Bapak/Ibu guru sedang menyiapkan video sejarah. Cek lagi nanti ya!</div></div>';
            return;
        }
        var lk = likes();
        box.innerHTML = '<div class="pv-wrap"><div class="pv-top"><b>\uD83C\uDFAC Video Sejarah</b><span>Geser ke atas untuk video berikutnya</span></div>' +
            '<div class="pv-feed" data-pv-feed>' + vids.map(function (v) { return cardHtml(v, lk.indexOf(v.id) >= 0); }).join('') + '</div>' +
            (S.sound ? '' : '<div class="pv-hint">\uD83D\uDD07 Ketuk ikon bunyi di kanan video untuk menyalakan suara</div>') + '</div>';
        var feed = box.querySelector('[data-pv-feed]');
        feed.addEventListener('click', function (e) {
            var card = e.target.closest('.pv-card'); if (!card) return;
            if (e.target.closest('[data-pv-like]')) {
                var id = card.getAttribute('data-pv-id'), a = likes(), i = a.indexOf(id);
                if (i >= 0) a.splice(i, 1); else a.push(id);
                saveLikes(a);
                var b = e.target.closest('[data-pv-like]'); b.classList.toggle('on', i < 0); b.firstChild.textContent = i < 0 ? '\u2764\uFE0F' : '\uD83E\uDD0D';
                return;
            }
            if (e.target.closest('[data-pv-snd]')) { S.sound = !S.sound; applySound(feed); var h = box.querySelector('.pv-hint'); if (h) h.remove(); return; }
            var cap = e.target.closest('[data-pv-cap]'); if (cap) { cap.classList.toggle('open'); return; }
            var yt = card.querySelector('.pv-yt');
            if (yt && (e.target.closest('.pv-yt'))) {
                if (!yt.querySelector('iframe')) {
                    var f = document.createElement('iframe');
                    f.src = 'https://www.youtube.com/embed/' + yt.getAttribute('data-yt') + '?autoplay=1&playsinline=1&rel=0&modestbranding=1';
                    f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.setAttribute('allowfullscreen', ''); f.className = 'pv-iframe';
                    yt.appendChild(f); var pb = yt.querySelector('.pv-ytplay'); if (pb) pb.hidden = true;
                }
                return;
            }
            var v = card.querySelector('video');
            if (v) {
                if (v.paused) { v.muted = !S.sound; var p = v.play(); if (p && p.catch) p.catch(function () { /* abaikan */ }); var pp = card.querySelector('.pv-pp'); if (pp) pp.hidden = true; }
                else { v.pause(); var pp2 = card.querySelector('.pv-pp'); if (pp2) pp2.hidden = false; }
            }
        });
        setupFeed(feed);
    }
    function pause() {
        if (S.cur) deactivate(S.cur);
        document.querySelectorAll('.pv-card video').forEach(function (v) { try { v.pause(); } catch (e) { /* abaikan */ } });
    }

    // ---------- guru: pengelola ----------
    var mgrFilter = 'ALL';
    function mountTeacher(root) {
        if (!root || root.querySelector('[data-pv-mgr]')) return;
        var sec = document.createElement('div');
        sec.className = 'pd-mgr pv-mgr'; sec.setAttribute('data-pv-mgr', '1');
        sec.innerHTML = '<div class="pd-mgr-head"><h3>\uD83C\uDFAC Video Sejarah (ala media sosial)</h3><div class="pd-mgr-actions"><button type="button" class="pd-btn-sm" data-pv-new>+ Video</button></div></div>' +
            '<p class="pd-note">Siswa menonton dengan menggeser seperti di media sosial. Video putar otomatis dan bisa bersuara. <b>Cara memasang video:</b> (1) simpan file .mp4 (vertikal 9:16, sebaiknya di bawah 25 MB) ke folder <b>video</b> di repo GitHub, lalu isi \u201Cvideo/namafile.mp4\u201D; atau (2) tempel tautan YouTube/Shorts. Pastikan musik/gambar yang dipakai boleh digunakan.</p>' +
            '<div class="pd-chips" data-pv-chips></div><div data-pv-list></div>';
        var studio = root.querySelector('.pd-studio');
        if (studio) root.insertBefore(sec, studio); else root.appendChild(sec);
        sec.querySelector('[data-pv-new]').addEventListener('click', function () { openEditor(null); });
        refreshTeacher();
    }
    function refreshTeacher() {
        var box = document.querySelector('[data-pv-list]'); if (!box) return;
        var all = allVideos();
        var cnt = function (s) { return s === 'ALL' ? all.length : all.filter(function (v) { return v.status === s; }).length; };
        var chips = document.querySelector('[data-pv-chips]');
        if (chips) {
            chips.innerHTML = [['ALL', 'Semua'], ['published', 'Terbit'], ['draft', 'Draf']].map(function (x) { return '<button type="button" class="pd-chip' + (mgrFilter === x[0] ? ' on' : '') + '" data-pv-mf="' + x[0] + '">' + x[1] + '<small>' + cnt(x[0]) + '</small></button>'; }).join('');
            chips.querySelectorAll('[data-pv-mf]').forEach(function (b) { b.addEventListener('click', function () { mgrFilter = b.getAttribute('data-pv-mf'); refreshTeacher(); }); });
        }
        var rows = all.filter(function (v) { return mgrFilter === 'ALL' || v.status === mgrFilter; });
        box.innerHTML = rows.map(function (v) {
            return '<div class="pd-row"><div class="pd-row-main"><b>' + (v.pin ? '\uD83D\uDCCC ' : '') + esc(v.title) + '</b><small>' + (v.yt ? 'YouTube' : esc(v.src)) + ' \u2022 ' + esc(periodLabel(v.p) || 'Umum') + ' \u2022 ' + (v.jen === 'ALL' ? 'Kelas X & XI' : 'Kelas ' + v.jen) + '</small></div>' +
                (v.status === 'published' ? '<span class="pd-status st-pub">Terbit</span>' : '<span class="pd-status st-draft">Draf</span>') +
                '<div class="pd-row-btns"><button type="button" data-pv-act="edit" data-id="' + esc(v.id) + '">Edit</button>' +
                (v.status === 'published' ? '<button type="button" data-pv-act="draft" data-id="' + esc(v.id) + '">Jadikan Draf</button>' : '<button type="button" class="pd-go" data-pv-act="publish" data-id="' + esc(v.id) + '">Terbitkan</button>') +
                '<button type="button" data-pv-act="pin" data-id="' + esc(v.id) + '">' + (v.pin ? 'Lepas sematan' : 'Sematkan di atas') + '</button>' +
                '<button type="button" data-pv-act="del" data-id="' + esc(v.id) + '">Hapus</button></div></div>';
        }).join('') || '<div class="pd-empty"><b>Belum ada video</b>Klik + Video untuk menambah.</div>';
        box.querySelectorAll('[data-pv-act]').forEach(function (b) { b.addEventListener('click', function () { mgrAct(b.getAttribute('data-pv-act'), b.getAttribute('data-id')); }); });
    }
    function afterChange() { persist(); refreshTeacher(); document.querySelectorAll('[data-pv-sig]').forEach(function (n) { n.removeAttribute('data-pv-sig'); }); }
    function mgrAct(act, id) {
        var m = vmap(), v = m[id]; if (!v) return;
        if (act === 'edit') return openEditor(id);
        if (act === 'del') { if (!window.confirm('Hapus video ini dari daftar? (File video di GitHub tidak ikut terhapus.)')) return; delete m[id]; afterChange(); return toast('Video dihapus dari daftar.'); }
        if (act === 'publish') { v.status = 'published'; v.u = Date.now(); }
        else if (act === 'draft') { v.status = 'draft'; v.u = Date.now(); }
        else if (act === 'pin') { v.pin = !v.pin; }
        afterChange();
        toast(act === 'publish' ? 'Video diterbitkan.' : act === 'draft' ? 'Video disembunyikan dari siswa.' : v.pin ? 'Video disematkan di atas.' : 'Sematan dilepas.');
    }

    // ---------- guru: editor ----------
    function opt(list, cur) { return list.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(cur) === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); }
    function fld(label, inner, help) { return '<div class="pd-f"><label>' + label + '</label>' + inner + (help ? '<small>' + help + '</small>' : '') + '</div>'; }
    function ensureModal() {
        var m = document.getElementById('pv-editor'); if (m) return m;
        m = document.createElement('div'); m.id = 'pv-editor'; m.className = 'pd-modal pd-ed-modal'; m.hidden = true;
        m.innerHTML = '<div class="pd-modal-box pd pd-ed-box" role="dialog" aria-modal="true"><div data-pv-ebody></div></div>';
        document.body.appendChild(m); return m;
    }
    function closeEditor() { var m = document.getElementById('pv-editor'); if (m) { m.hidden = true; var pr = m.querySelector('[data-pv-prev]'); if (pr) pr.innerHTML = ''; } document.body.classList.remove('pd-lock'); }
    function openEditor(id) {
        var m = ensureModal();
        var raw = id ? vmap()[id] : null;
        var v = raw ? norm(raw) : { id: '', title: '', cap: '', tags: [], p: '', jen: 'ALL', src: '', yt: '', poster: '', status: 'draft', pin: false };
        var body = m.querySelector('[data-pv-ebody]');
        body.innerHTML = '<button type="button" class="pd-x" data-pv-x aria-label="Tutup">\u00D7</button><div class="pd-ed-head"><h3>' + (id ? 'Edit Video' : 'Video Baru') + '</h3></div>' +
            '<div class="pd-ed-errs" data-pv-errs hidden></div>' +
            fld('Judul *', '<input type="text" id="pv-title" maxlength="80" value="' + esc(v.title) + '" autocomplete="off">') +
            fld('Keterangan (caption)', '<textarea id="pv-cap" rows="3" maxlength="300">' + esc(v.cap) + '</textarea>') +
            fld('Tagar (pisahkan dengan koma)', '<input type="text" id="pv-tags" value="' + esc(v.tags.join(', ')) + '" placeholder="sejarah, proklamasi, 1945" autocomplete="off">') +
            '<div class="pv-g2">' + fld('Periode', '<select id="pv-p">' + opt(PERIODS, v.p) + '</select>') + fld('Untuk kelas', '<select id="pv-jen">' + opt([['ALL', 'Kelas X & XI'], ['X', 'Kelas X'], ['XI', 'Kelas XI']], v.jen) + '</select>') + '</div>' +
            '<div class="pv-box"><b>Sumber video (isi salah satu)</b>' +
            fld('File video di repo / tautan langsung', '<input type="text" id="pv-src" value="' + esc(v.src) + '" placeholder="video/proklamasi.mp4" autocomplete="off">', 'Contoh: video/proklamasi.mp4 (file ada di folder video pada repo GitHub). Boleh juga tautan https langsung ke file .mp4.') +
            fld('Atau tautan YouTube / Shorts', '<input type="text" id="pv-yt" value="' + (v.yt ? esc('https://www.youtube.com/watch?v=' + v.yt) : '') + '" placeholder="https://www.youtube.com/shorts/..." autocomplete="off">') +
            fld('Gambar sampul (opsional)', '<input type="text" id="pv-poster" value="' + esc(v.poster) + '" placeholder="video/proklamasi.jpg" autocomplete="off">') +
            '<button type="button" class="pd-btn-sm" data-pv-try>\u25B6 Coba putar di sini</button><div data-pv-prev class="pv-prev"></div></div>' +
            '<div class="pd-ed-btns"><button type="button" class="pd-go" data-pv-save="published">Simpan &amp; Terbitkan</button><button type="button" data-pv-save="draft">Simpan sebagai Draf</button><button type="button" data-pv-cancel>Batal</button></div>';
        m.hidden = false; document.body.classList.add('pd-lock');
        body.querySelector('[data-pv-x]').addEventListener('click', closeEditor);
        body.querySelector('[data-pv-cancel]').addEventListener('click', closeEditor);
        body.querySelector('[data-pv-try]').addEventListener('click', tryPlay);
        body.querySelectorAll('[data-pv-save]').forEach(function (b) { b.addEventListener('click', function () { saveEditor(id, b.getAttribute('data-pv-save')); }); });
    }
    function val(id) { var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; }
    function tryPlay() {
        var pr = document.querySelector('[data-pv-prev]'); if (!pr) return;
        var s = srcOk(val('pv-src')), y = ytId(val('pv-yt'));
        if (s) pr.innerHTML = '<video controls playsinline preload="metadata" src="' + esc(s) + '"' + (posterOk(val('pv-poster')) ? ' poster="' + esc(posterOk(val('pv-poster'))) + '"' : '') + '></video><small>Jika tidak tampil, periksa nama file dan pastikan sudah diunggah ke GitHub (butuh 1\u20132 menit).</small>';
        else if (y) pr.innerHTML = '<iframe src="https://www.youtube.com/embed/' + esc(y) + '?playsinline=1&rel=0" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>';
        else pr.innerHTML = '<small class="pv-bad">Isi dulu file video atau tautan YouTube yang valid.</small>';
    }
    function saveEditor(id, status) {
        var errs = [];
        var title = val('pv-title'); if (title.length < 3) errs.push('Judul wajib diisi (minimal 3 huruf).');
        var srcRaw = val('pv-src'), ytRaw = val('pv-yt');
        var src = srcOk(srcRaw), yt = ytId(ytRaw);
        if (srcRaw && !src) errs.push('File video harus berbentuk video/nama.mp4 (mp4, webm, mov, m4v) atau tautan https langsung ke file video.');
        if (ytRaw && !yt) errs.push('Tautan YouTube tidak dikenali.');
        if (!src && !yt) errs.push('Isi file video atau tautan YouTube.');
        var posRaw = val('pv-poster'), poster = posterOk(posRaw); if (posRaw && !poster) errs.push('Gambar sampul harus berbentuk video/nama.jpg atau tautan https gambar.');
        var box = document.querySelector('[data-pv-errs]');
        if (errs.length) { if (box) { box.hidden = false; box.innerHTML = errs.map(function (x) { return '<div>\u2022 ' + esc(x) + '</div>'; }).join(''); } return; }
        var old = id ? vmap()[id] : null;
        var obj = {
            id: id || ('vd_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)),
            title: title, cap: val('pv-cap'), tags: val('pv-tags').split(',').map(function (t) { return t.replace(/^#/, '').trim(); }).filter(Boolean).slice(0, 6),
            p: val('pv-p'), jen: val('pv-jen'), src: src, yt: yt, poster: poster, status: status, pin: !!(old && old.pin), u: Date.now()
        };
        vmap()[obj.id] = obj; closeEditor(); afterChange();
        toast(status === 'published' ? 'Video disimpan dan diterbitkan.' : 'Video disimpan sebagai draf.');
    }

    window.PerpusVideo = { count: count, renderStudent: renderStudent, pause: pause, mountTeacher: mountTeacher, refreshTeacher: refreshTeacher, openEditor: openEditor, _all: allVideos };
})();

/* ==========================================================
   PERPUSTAKAAN DIGITAL - KAMUS SEJARAH
   Dipanggil oleh perpustakaan-timeline.js (dispatcher kategori 'kamus') lewat window.PerpusKamus.
   Data : kamus-data.js (bawaan, read-only) + perubahan/tambahan guru di state.libraryTerms (sinkron Firebase).
   Siswa: kotak cari SENDIRI (terpisah dari pencarian lain), deret huruf A-Z, filter kategori, Istilah hari ini,
          daftar yang bisa dibuka, tautan "Lihat juga", dan kuis tebak arti.
   Guru : pengelola istilah (tambah, ubah, sembunyikan, kembalikan ke bawaan, hapus buatan sendiri).
   ========================================================== */
(function () {
    'use strict';
    var SEED = window.KAMUS_SEED || { cats: [], terms: [] };
    var PERIODS = [['', 'Umum'], ['praaksara', 'Praaksara'], ['hindu-buddha', 'Hindu-Buddha'], ['islam', 'Islam'], ['rempah', 'Jalur rempah'], ['kolonial', 'Kolonial'], ['pergerakan', 'Pergerakan nasional'], ['jepang', 'Pendudukan Jepang'], ['kemerdekaan', 'Kemerdekaan'], ['reformasi', 'Reformasi']];
    var S = { q: '', cat: 'ALL', letter: '', mode: 'kamus', open: {}, quiz: null, root: null };

    function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
    function BR() { return window.PerpusBridge || null; }
    function toast(m) { var b = BR(); if (b && b.toast) b.toast(m); }
    function persist() { var b = BR(); if (b && b.persist) b.persist(); }
    function tmap() { var b = BR(), st = b ? b.state() : null; if (!st) return {}; if (!st.libraryTerms || typeof st.libraryTerms !== 'object' || Array.isArray(st.libraryTerms)) st.libraryTerms = {}; return st.libraryTerms; }
    function fold(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
    function cmp(a, b) { return String(a).localeCompare(String(b), 'id', { sensitivity: 'base', numeric: true }); }
    function catLabel(id) { for (var i = 0; i < SEED.cats.length; i++) if (SEED.cats[i][0] === id) return SEED.cats[i][1]; return ''; }
    function asArr(v) { return Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.keys(v).map(function (k) { return v[k]; }) : []); }

    // ---------- data ----------
    function norm(e, seed, ov) {
        return { id: String(e.id), t: String(e.t || ''), cat: String(e.cat || 'konsep'), per: String(e.per || ''), a: String(e.a || ''), p: String(e.p || ''), c: String(e.c || ''),
            see: asArr(e.see).map(String), alias: asArr(e.alias).map(String).filter(Boolean), hide: !!e.hide, seed: !!seed, ov: !!ov, u: Number(e.u) || 0 };
    }
    function allTerms() {
        var m = tmap(), out = [], seen = {};
        (SEED.terms || []).forEach(function (s) { var o = m[s.id]; var n = o && typeof o === 'object' ? norm(o, true, true) : norm(s, true, false); out.push(n); seen[s.id] = 1; });
        Object.keys(m).forEach(function (k) { var o = m[k]; if (seen[k] || !o || typeof o !== 'object' || !o.id || !o.t) return; out.push(norm(o, false, false)); });
        out.sort(function (a, b) { return cmp(a.t, b.t); });
        return out;
    }
    function visible() { return allTerms().filter(function (e) { return !e.hide && e.t && e.a; }); }
    function byId(list) { var o = {}; list.forEach(function (e) { o[e.id] = e; }); return o; }
    function count() { return visible().length; }
    function letterOf(t) { var c = fold(t).charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; }

    // ---------- pencarian ----------
    function score(e, toks) {
        var t = fold(e.t), al = fold(e.alias.join(' ')), a = fold(e.a), rest = fold(e.p + ' ' + e.c), best = 0;
        for (var i = 0; i < toks.length; i++) {
            var k = toks[i], s = 0;
            if (t === k) s = 120; else if (t.indexOf(k) === 0) s = 100; else if (t.indexOf(k) >= 0) s = 80;
            else if (al.indexOf(k) >= 0) s = 70; else if (a.indexOf(k) >= 0) s = 40; else if (rest.indexOf(k) >= 0) s = 15;
            if (!s) return 0;
            best += s;
        }
        return best;
    }
    function filtered() {
        var list = visible();
        if (S.cat !== 'ALL') list = list.filter(function (e) { return e.cat === S.cat; });
        var toks = fold(S.q).split(' ').filter(Boolean);
        if (toks.length) {
            return list.map(function (e) { return { e: e, s: score(e, toks) }; }).filter(function (x) { return x.s > 0; })
                .sort(function (a, b) { return (b.s - a.s) || cmp(a.e.t, b.e.t); }).map(function (x) { return x.e; });
        }
        if (S.letter) list = list.filter(function (e) { return letterOf(e.t) === S.letter; });
        return list;
    }

    // ---------- tampilan siswa ----------
    function itemHtml(e, map) {
        var open = !!S.open[e.id];
        var see = e.see.map(function (id) { return map[id]; }).filter(Boolean).map(function (x) { return '<button type="button" class="pk-see" data-pk-go="' + esc(x.id) + '">' + esc(x.t) + '</button>'; }).join('');
        return '<article class="pk-item' + (open ? ' open' : '') + '" id="pk-' + esc(e.id) + '">' +
            '<button type="button" class="pk-q" data-pk-toggle="' + esc(e.id) + '" aria-expanded="' + (open ? 'true' : 'false') + '"><span class="pk-row"><span class="pk-term">' + esc(e.t) + '</span><span class="pk-cat">' + esc(catLabel(e.cat)) + '</span></span><span class="pk-brief">' + esc(e.a) + '</span></button>' +
            '<div class="pk-more"' + (open ? '' : ' hidden') + '>' + (e.p ? '<p>' + esc(e.p) + '</p>' : '') + (e.c ? '<p class="pk-ex"><b>Contoh:</b> ' + esc(e.c) + '</p>' : '') +
            (e.alias.length ? '<p class="pk-al">Disebut juga: ' + esc(e.alias.join(', ')) + '</p>' : '') + (see ? '<div class="pk-seebox"><span>Lihat juga:</span>' + see + '</div>' : '') + '</div></article>';
    }
    function azHtml(all) {
        var have = {}; all.forEach(function (e) { have[letterOf(e.t)] = 1; });
        var h = '', L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
        L.forEach(function (c) { h += '<button type="button" class="pk-l' + (S.letter === c ? ' on' : '') + '" data-pk-letter="' + c + '"' + (have[c] ? '' : ' disabled') + ' aria-label="Huruf ' + c + '">' + c + '</button>'; });
        return h;
    }
    function drawList() {
        var r = S.root; if (!r) return;
        var all = visible(), map = byId(all), list = filtered();
        var inCat = S.cat === 'ALL' ? all : all.filter(function (e) { return e.cat === S.cat; });
        r.querySelector('[data-pk-az]').innerHTML = azHtml(inCat);
        r.querySelector('[data-pk-cnt]').textContent = list.length + ' istilah' + (S.q ? ' untuk \u201C' + S.q + '\u201D' : '');
        var box = r.querySelector('[data-pk-list]');
        if (!list.length) { box.innerHTML = '<div class="pd-empty"><b>Istilah tidak ditemukan</b>Coba kata lain, atau hapus pilihan huruf dan kategori.</div>'; return; }
        var h = '', last = '';
        list.forEach(function (e) {
            if (!S.q) { var L = letterOf(e.t); if (L !== last) { last = L; h += '<div class="pk-lh">' + L + '</div>'; } }
            h += itemHtml(e, map);
        });
        box.innerHTML = h;
    }
    function todayTerm(all) {
        if (!all.length) return null;
        var d = new Date(), start = new Date(d.getFullYear(), 0, 0), day = Math.floor((d - start) / 86400000);
        return all[day % all.length];
    }
    function openTerm(id) {
        S.q = ''; S.cat = 'ALL'; S.letter = ''; S.open[id] = true; S.mode = 'kamus';
        var r = S.root; if (!r) return;
        showMode();
        var q = r.querySelector('[data-pk-q]'); if (q) q.value = '';
        r.querySelectorAll('[data-pk-cat]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-pk-cat') === 'ALL'); });
        drawList();
        var el = r.querySelector('#pk-' + id);
        if (el) { el.classList.add('hit'); setTimeout(function () { try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (x) { /* abaikan */ } }, 60); setTimeout(function () { el.classList.remove('hit'); }, 2200); }
    }
    function showMode() {
        var r = S.root; if (!r) return;
        r.querySelectorAll('[data-pk-mode]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-pk-mode') === S.mode); });
        r.querySelector('[data-pk-dict]').hidden = S.mode !== 'kamus';
        r.querySelector('[data-pk-quiz]').hidden = S.mode !== 'kuis';
        if (S.mode === 'kuis') { if (!S.quiz) S.quiz = makeQuiz(); drawQuiz(); }
    }
    function renderStudent(box) {
        if (box.querySelector('[data-pk-root]')) { S.root = box.querySelector('[data-pk-root]'); return; }
        var all = visible();
        var cats = [['ALL', 'Semua', all.length]].concat((SEED.cats || []).map(function (c) { return [c[0], c[1], all.filter(function (e) { return e.cat === c[0]; }).length]; }).filter(function (c) { return c[2] > 0; }));
        var td = todayTerm(all);
        box.innerHTML = '<div class="pk-wrap" data-pk-root>' +
            '<div class="pk-head"><div><h3>Kamus Sejarah</h3><p>Cari arti istilah sejarah dengan mudah.</p></div><div class="pk-tabs"><button type="button" class="pk-tab on" data-pk-mode="kamus">\uD83D\uDCD6 Kamus</button><button type="button" class="pk-tab" data-pk-mode="kuis">\uD83C\uDFAF Kuis</button></div></div>' +
            '<div data-pk-dict>' +
            '<div class="pk-search"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><input type="search" data-pk-q placeholder="Cari istilah, misalnya: monopoli" autocomplete="off" aria-label="Cari istilah di Kamus Sejarah"></div>' +
            (td ? '<div class="pk-today"><span class="pk-tl">\u2728 Istilah hari ini</span><b>' + esc(td.t) + '</b><p>' + esc(td.a) + '</p><button type="button" class="pk-link" data-pk-go="' + esc(td.id) + '">Lihat penjelasan</button></div>' : '') +
            '<div class="pk-az" data-pk-az></div>' +
            '<div class="pd-chips pk-cats">' + cats.map(function (c) { return '<button type="button" class="pd-chip' + (c[0] === 'ALL' ? ' on' : '') + '" data-pk-cat="' + esc(c[0]) + '">' + esc(c[1]) + '<small>' + c[2] + '</small></button>'; }).join('') + '</div>' +
            '<div class="pk-cnt" data-pk-cnt></div><div data-pk-list></div></div>' +
            '<div data-pk-quiz hidden></div></div>';
        var r = box.querySelector('[data-pk-root]'); S.root = r;
        r.querySelector('[data-pk-q]').addEventListener('input', function (e) { S.q = e.target.value; S.letter = ''; drawList(); });
        r.addEventListener('click', function (e) {
            var t;
            if ((t = e.target.closest('[data-pk-toggle]'))) { var id = t.getAttribute('data-pk-toggle'); S.open[id] = !S.open[id]; var it = t.closest('.pk-item'); it.classList.toggle('open', !!S.open[id]); t.setAttribute('aria-expanded', S.open[id] ? 'true' : 'false'); it.querySelector('.pk-more').hidden = !S.open[id]; return; }
            if ((t = e.target.closest('[data-pk-go]'))) return openTerm(t.getAttribute('data-pk-go'));
            if ((t = e.target.closest('[data-pk-letter]'))) { var L = t.getAttribute('data-pk-letter'); S.letter = S.letter === L ? '' : L; S.q = ''; r.querySelector('[data-pk-q]').value = ''; return drawList(); }
            if ((t = e.target.closest('[data-pk-cat]'))) { S.cat = t.getAttribute('data-pk-cat'); S.letter = ''; r.querySelectorAll('[data-pk-cat]').forEach(function (b) { b.classList.toggle('on', b === t); }); return drawList(); }
            if ((t = e.target.closest('[data-pk-mode]'))) { S.mode = t.getAttribute('data-pk-mode'); if (S.mode === 'kuis') S.quiz = null; return showMode(); }
        });
        S.mode = 'kamus'; S.q = ''; S.cat = 'ALL'; S.letter = '';
        drawList();
    }

    // ---------- kuis ----------
    function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function makeQuiz() {
        var all = visible().filter(function (e) { return e.a.length >= 15; }), qs = [];
        if (all.length < 4) return { list: [], i: 0, score: 0, done: true };
        var pickN = shuffle(all).slice(0, Math.min(8, all.length));
        pickN.forEach(function (e, k) {
            var same = shuffle(all.filter(function (x) { return x.id !== e.id && x.cat === e.cat; }));
            var other = shuffle(all.filter(function (x) { return x.id !== e.id && x.cat !== e.cat; }));
            var d = same.concat(other).slice(0, 3);
            var type = k % 2 === 0 ? 'arti' : 'istilah';
            qs.push({ type: type, e: e, opts: shuffle([e].concat(d)) });
        });
        return { list: qs, i: 0, score: 0, done: false, answered: false };
    }
    function drawQuiz() {
        var r = S.root, Q = S.quiz, box = r && r.querySelector('[data-pk-quiz]'); if (!box) return;
        if (!Q || !Q.list.length) { box.innerHTML = '<div class="pd-empty"><b>Belum cukup istilah</b>Tambahkan istilah agar kuis bisa dimainkan.</div>'; return; }
        if (Q.done) {
            var pct = Math.round(Q.score / Q.list.length * 100);
            box.innerHTML = '<div class="pk-qcard pk-qend"><h4>Selesai!</h4><div class="pk-score">' + Q.score + ' / ' + Q.list.length + '</div><p>' + (pct >= 80 ? 'Keren! Kamu paham banyak istilah sejarah.' : pct >= 50 ? 'Lumayan! Baca lagi kamusnya lalu coba lagi.' : 'Tidak apa-apa. Pelajari kamusnya dulu, lalu ulangi kuisnya.') + '</p><button type="button" class="pk-go" data-pk-again>Main lagi</button></div>';
            box.querySelector('[data-pk-again]').addEventListener('click', function () { S.quiz = makeQuiz(); drawQuiz(); });
            return;
        }
        var q = Q.list[Q.i];
        var title = q.type === 'arti' ? 'Apa arti <b>' + esc(q.e.t) + '</b>?' : 'Istilah apa yang artinya: <b>\u201C' + esc(q.e.a) + '\u201D</b>';
        box.innerHTML = '<div class="pk-qcard"><div class="pk-qn">Soal ' + (Q.i + 1) + ' dari ' + Q.list.length + ' \u2022 Skor ' + Q.score + '</div><p class="pk-qt">' + title + '</p>' +
            '<div class="pk-opts">' + q.opts.map(function (o) { return '<button type="button" class="pk-opt" data-pk-ans="' + esc(o.id) + '">' + esc(q.type === 'arti' ? o.a : o.t) + '</button>'; }).join('') + '</div><div class="pk-fb" data-pk-fb hidden></div></div>';
        box.querySelectorAll('[data-pk-ans]').forEach(function (b) {
            b.addEventListener('click', function () {
                if (Q.answered) return; Q.answered = true;
                var ok = b.getAttribute('data-pk-ans') === q.e.id; if (ok) Q.score++;
                box.querySelectorAll('[data-pk-ans]').forEach(function (x) { x.disabled = true; if (x.getAttribute('data-pk-ans') === q.e.id) x.classList.add('good'); else if (x === b) x.classList.add('bad'); });
                var fb = box.querySelector('[data-pk-fb]'); fb.hidden = false;
                fb.innerHTML = '<b>' + (ok ? '\u2705 Benar!' : '\u274C Belum tepat.') + '</b> <b>' + esc(q.e.t) + '</b>: ' + esc(q.e.a) + (q.e.p ? ' ' + esc(q.e.p) : '') + '<div><button type="button" class="pk-go" data-pk-next>' + (Q.i + 1 >= Q.list.length ? 'Lihat skor' : 'Soal berikutnya') + '</button></div>';
                fb.querySelector('[data-pk-next]').addEventListener('click', function () { Q.answered = false; Q.i++; if (Q.i >= Q.list.length) Q.done = true; drawQuiz(); });
            });
        });
    }

    // ---------- guru: pengelola ----------
    var mf = { q: '' };
    function mountTeacher(root) {
        if (!root || root.querySelector('[data-pk-mgr]')) return;
        var sec = document.createElement('div');
        sec.className = 'pd-mgr pk-mgr'; sec.setAttribute('data-pk-mgr', '1');
        sec.innerHTML = '<div class="pd-mgr-head"><h3>\uD83D\uDCD6 Kamus Sejarah</h3><div class="pd-mgr-actions"><button type="button" class="pd-btn-sm" data-pk-new>+ Istilah</button></div></div>' +
            '<p class="pd-note">Sudah terisi ' + (SEED.terms || []).length + ' istilah awal. Bapak bisa menambah, mengubah, menyembunyikan, atau mengembalikan istilah ke isi bawaan.</p>' +
            '<input type="search" class="pk-mq" data-pk-mq placeholder="Cari istilah di pengelola..." autocomplete="off" aria-label="Cari istilah di pengelola Kamus"><div data-pk-mlist></div>';
        var studio = root.querySelector('.pd-studio');
        if (studio) root.insertBefore(sec, studio); else root.appendChild(sec);
        sec.querySelector('[data-pk-new]').addEventListener('click', function () { openEditor(null); });
        sec.querySelector('[data-pk-mq]').addEventListener('input', function (e) { mf.q = e.target.value; refreshTeacher(); });
        refreshTeacher();
    }
    function refreshTeacher() {
        var box = document.querySelector('[data-pk-mlist]'); if (!box) return;
        var toks = fold(mf.q).split(' ').filter(Boolean);
        var rows = allTerms().filter(function (e) { return !toks.length || score(e, toks) > 0; });
        var shown = rows.slice(0, 60);
        box.innerHTML = shown.map(function (e) {
            return '<div class="pd-row"><div class="pd-row-main"><b>' + esc(e.t) + '</b><small>' + esc(catLabel(e.cat)) + ' \u2022 ' + (e.seed ? (e.ov ? 'bawaan (sudah diubah)' : 'bawaan') : 'buatan Bapak') + (e.hide ? ' \u2022 disembunyikan' : '') + '</small></div>' +
                (e.hide ? '<span class="pd-status st-draft">Sembunyi</span>' : '<span class="pd-status st-pub">Tampil</span>') +
                '<div class="pd-row-btns"><button type="button" data-pk-act="edit" data-id="' + esc(e.id) + '">Edit</button>' +
                '<button type="button" data-pk-act="' + (e.hide ? 'show' : 'hide') + '" data-id="' + esc(e.id) + '">' + (e.hide ? 'Tampilkan' : 'Sembunyikan') + '</button>' +
                (e.seed && e.ov ? '<button type="button" data-pk-act="reset" data-id="' + esc(e.id) + '">Kembalikan ke bawaan</button>' : '') +
                (!e.seed ? '<button type="button" data-pk-act="del" data-id="' + esc(e.id) + '">Hapus</button>' : '') + '</div></div>';
        }).join('') + (rows.length > shown.length ? '<div class="pd-note">Menampilkan 60 dari ' + rows.length + ' istilah. Gunakan kotak cari untuk mempersempit.</div>' : '') || '<div class="pd-empty"><b>Tidak ada istilah</b></div>';
        box.querySelectorAll('[data-pk-act]').forEach(function (b) { b.addEventListener('click', function () { act(b.getAttribute('data-pk-act'), b.getAttribute('data-id')); }); });
    }
    function rawOf(id) {
        var m = tmap(); if (m[id] && typeof m[id] === 'object') return JSON.parse(JSON.stringify(m[id]));
        for (var i = 0; i < SEED.terms.length; i++) if (SEED.terms[i].id === id) return JSON.parse(JSON.stringify(SEED.terms[i]));
        return null;
    }
    function changed() {
        persist(); refreshTeacher();
        // paksa tampilan siswa dibuat ulang pada pembukaan berikutnya (data berubah)
        var b = document.querySelector('[data-pk-root]'); if (b && b.parentNode) b.parentNode.innerHTML = '';
        S.root = null;
    }
    function act(a, id) {
        var m = tmap();
        if (a === 'edit') return openEditor(id);
        if (a === 'reset') { delete m[id]; changed(); return toast('Istilah dikembalikan ke isi bawaan.'); }
        if (a === 'del') { if (!window.confirm('Hapus istilah ini secara permanen?')) return; delete m[id]; changed(); return toast('Istilah dihapus.'); }
        var r = rawOf(id); if (!r) return;
        r.hide = a === 'hide'; r.u = Date.now(); m[id] = r; changed();
        toast(a === 'hide' ? 'Istilah disembunyikan dari siswa.' : 'Istilah ditampilkan kembali.');
    }
    function opt(list, cur) { return list.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(cur) === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); }
    function fld(label, inner, help) { return '<div class="pd-f"><label>' + label + '</label>' + inner + (help ? '<small>' + help + '</small>' : '') + '</div>'; }
    function ensureModal() {
        var m = document.getElementById('pk-editor'); if (m) return m;
        m = document.createElement('div'); m.id = 'pk-editor'; m.className = 'pd-modal pd-ed-modal'; m.hidden = true;
        m.innerHTML = '<div class="pd-modal-box pd pd-ed-box" role="dialog" aria-modal="true"><div data-pk-ebody></div></div>';
        document.body.appendChild(m); return m;
    }
    function closeEditor() { var m = document.getElementById('pk-editor'); if (m) m.hidden = true; document.body.classList.remove('pd-lock'); }
    function openEditor(id) {
        var m = ensureModal(), raw = id ? rawOf(id) : null, e = raw ? norm(raw, false, false) : { t: '', cat: 'konsep', per: '', a: '', p: '', c: '', see: [], alias: [] };
        var map = byId(allTerms());
        var body = m.querySelector('[data-pk-ebody]');
        body.innerHTML = '<button type="button" class="pd-x" data-pk-x aria-label="Tutup">\u00D7</button><div class="pd-ed-head"><h3>' + (id ? 'Edit Istilah' : 'Istilah Baru') + '</h3></div><div class="pd-ed-errs" data-pk-errs hidden></div>' +
            fld('Istilah *', '<input type="text" id="pk-t" maxlength="60" value="' + esc(e.t) + '" autocomplete="off">') +
            fld('Arti singkat * (satu kalimat)', '<textarea id="pk-a" rows="2" maxlength="220">' + esc(e.a) + '</textarea>') +
            fld('Penjelasan (opsional)', '<textarea id="pk-p" rows="3" maxlength="500">' + esc(e.p) + '</textarea>') +
            fld('Contoh (opsional)', '<textarea id="pk-c" rows="2" maxlength="300">' + esc(e.c) + '</textarea>') +
            '<div class="pk-g2">' + fld('Kategori', '<select id="pk-cat">' + opt(SEED.cats, e.cat) + '</select>') + fld('Periode', '<select id="pk-per">' + opt(PERIODS, e.per) + '</select>') + '</div>' +
            fld('Lihat juga (nama istilah, pisahkan dengan koma)', '<input type="text" id="pk-see" value="' + esc(e.see.map(function (x) { return map[x] ? map[x].t : ''; }).filter(Boolean).join(', ')) + '" autocomplete="off">') +
            fld('Disebut juga / kata kunci (pisahkan dengan koma)', '<input type="text" id="pk-al" value="' + esc(e.alias.join(', ')) + '" autocomplete="off">') +
            '<div class="pd-ed-btns"><button type="button" class="pd-go" data-pk-save>Simpan</button><button type="button" data-pk-cancel>Batal</button></div>';
        m.hidden = false; document.body.classList.add('pd-lock');
        body.querySelector('[data-pk-x]').addEventListener('click', closeEditor);
        body.querySelector('[data-pk-cancel]').addEventListener('click', closeEditor);
        body.querySelector('[data-pk-save]').addEventListener('click', function () { saveEditor(id); });
    }
    function val(id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }
    function saveEditor(id) {
        var errs = [], t = val('pk-t'), a = val('pk-a'), all = allTerms();
        if (t.length < 2) errs.push('Istilah wajib diisi.');
        if (a.length < 5) errs.push('Arti singkat wajib diisi.');
        if (all.some(function (x) { return x.id !== id && fold(x.t) === fold(t); })) errs.push('Istilah ini sudah ada di kamus.');
        var box = document.querySelector('[data-pk-errs]');
        if (errs.length) { if (box) { box.hidden = false; box.innerHTML = errs.map(function (x) { return '<div>\u2022 ' + esc(x) + '</div>'; }).join(''); } return; }
        var nameToId = {}; all.forEach(function (x) { nameToId[fold(x.t)] = x.id; });
        var see = val('pk-see').split(',').map(function (x) { return nameToId[fold(x)]; }).filter(Boolean);
        var old = id ? rawOf(id) : null;
        var obj = { id: id || ('kt_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)), t: t, a: a, p: val('pk-p'), c: val('pk-c'), cat: val('pk-cat'), per: val('pk-per'), see: see,
            alias: val('pk-al').split(',').map(function (x) { return x.trim(); }).filter(Boolean), hide: !!(old && old.hide), u: Date.now() };
        tmap()[obj.id] = obj; closeEditor(); changed();
        toast('Istilah disimpan.');
    }

    window.PerpusKamus = { count: count, renderStudent: renderStudent, mountTeacher: mountTeacher, refreshTeacher: refreshTeacher, _all: allTerms };
})();

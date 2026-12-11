/* ==========================================================
   PERPUSTAKAAN DIGITAL - Tahap E: AI CONTENT STUDIO (khusus guru)
   Modul terpisah. Dipanggil perpustakaan.js lewat window.PerpusStudio.mount(root).
   Alur: Buat -> Pratinjau -> Edit -> Buat ulang bagian -> Simpan Draf -> (editor biasa) -> Terbitkan.
   Keamanan: kunci Gemini TIDAK ada di website; website hanya memanggil perantara Google Apps Script
   (studio-perantara.gs) memakai URL + token yang disimpan di localStorage perangkat guru ini saja
   (tidak ikut sinkron ke Firebase). Hasil AI selalu disimpan sebagai DRAF; tidak ada yang terbit otomatis.
   ========================================================== */
(function () {
    'use strict';
    var CFG_KEY = 'mys_studio_cfg';
    var ART = [['arca', 'Arca / patung'], ['candi', 'Candi'], ['prasasti', 'Prasasti'], ['kapak', 'Kapak batu'], ['gerabah', 'Gerabah'], ['keris', 'Keris'], ['naskah', 'Naskah / gulungan'], ['kapal', 'Kapal layar'], ['meriam', 'Meriam'], ['koin', 'Koin / mata uang'], ['bendera', 'Bendera'], ['radio', 'Radio kuno']];
    var PERIODS = [['praaksara', 'Masa Praaksara'], ['hindu-buddha', 'Hindu-Buddha'], ['islam', 'Islam di Indonesia'], ['rempah', 'Jalur Rempah'], ['kolonial', 'Kolonialisme'], ['pergerakan', 'Pergerakan Nasional'], ['jepang', 'Pendudukan Jepang'], ['kemerdekaan', 'Kemerdekaan Indonesia'], ['reformasi', 'Masa Reformasi']];
    var TL_PERIODS = [['rempah', 'Jalur Rempah'], ['kolonial', 'Kolonialisme'], ['pergerakan', 'Pergerakan Nasional'], ['jepang', 'Pendudukan Jepang'], ['kemerdekaan', 'Kemerdekaan']];
    var SCENES = [['naskah', 'Naskah'], ['kapal', 'Kapal'], ['benteng', 'Benteng'], ['bendera', 'Bendera'], ['rempah', 'Rempah'], ['keris', 'Keris'], ['gedung', 'Gedung'], ['api', 'Api'], ['matahari', 'Matahari'], ['padi', 'Pertanian'], ['jalan', 'Jalan']];
    var TYPES = [
        { id: 'artikel', label: '\uD83D\uDCF0 Artikel', kind: 'text' },
        { id: 'rangkuman', label: '\uD83D\uDCDD Rangkuman', kind: 'text' },
        { id: 'audio', label: '\uD83C\uDFA7 Audio narasi', kind: 'text' },
        { id: 'podcast', label: '\uD83C\uDF99\uFE0F Podcast', kind: 'text' },
        { id: 'museum', label: '\uD83C\uDFDB\uFE0F Museum virtual', kind: 'museum' },
        { id: 'timeline', label: '\uD83D\uDDFA\uFE0F Timeline & Peta', kind: 'timeline' },
        { id: 'kuis', label: '\u2753 Kuis pilihan ganda', kind: 'kuis' }
    ];
    var AUTHOR = 'MY SEJARAH (dibantu AI, ditinjau guru)';

    function esc(s) {
        return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function opts(list, cur) { return list.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(cur) === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); }
    function inList(list, v, d) { for (var i = 0; i < list.length; i++) if (list[i][0] === v) return v; return d; }
    function PD() { return window.PerpusDigital || null; }
    function BR() { return window.PerpusBridge || null; }
    function toast(m) { var b = BR(); if (b && b.toast) b.toast(m); }

    // ---------- pengaturan (hanya di perangkat ini) ----------
    function loadCfg() { try { return JSON.parse(localStorage.getItem(CFG_KEY) || '{}') || {}; } catch (e) { return {}; } }
    function saveCfg(c) { try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); return true; } catch (e) { return false; } }

    var S = { cfg: loadCfg(), type: 'artikel', req: null, data: null, busy: false, savedId: '', savedKind: '', msg: '', msgErr: false };
    var root = null, panel = null;

    // ---------- panggil perantara ----------
    function friendly(err) {
        var m = String(err || '');
        if (m === 'TOKEN_SALAH') return 'Token salah. Samakan dengan STUDIO_TOKEN di Script Properties.';
        if (m === 'KUNCI_BELUM_DIISI') return 'GEMINI_API_KEY belum diisi di Script Properties.';
        if (m === 'BATAS_HARIAN') return 'Batas pemakaian harian tercapai. Coba lagi besok atau naikkan MAX_PER_DAY.';
        if (m === 'PERMINTAAN_TIDAK_VALID') return 'Topik terlalu pendek. Tulis topik yang lebih jelas.';
        if (m === 'NETWORK') return 'Tidak bisa terhubung ke perantara. Periksa internet, URL (/exec), dan pengaturan akses deployment: Who has access = Anyone.';
        if (m === 'TIMEOUT') return 'AI terlalu lama menjawab. Coba lagi, atau pilih panjang yang lebih singkat.';
        if (m === 'BAD_JSON') return 'Jawaban dari perantara tidak terbaca. Pastikan memakai URL /exec dan deployment versi terbaru.';
        return m.replace(/^GAGAL:\s*/, '') || 'Terjadi kesalahan.';
    }
    function call(payload) {
        if (!S.cfg.url || !S.cfg.token) return Promise.reject(new Error('Isi dulu URL perantara dan token di Pengaturan.'));
        var body = JSON.stringify(Object.assign({ token: S.cfg.token }, payload));
        var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var timer = ctl ? setTimeout(function () { ctl.abort(); }, 150000) : null;
        return fetch(S.cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, signal: ctl ? ctl.signal : undefined, redirect: 'follow' })
            .then(function (r) { return r.text(); })
            .then(function (t) {
                if (timer) clearTimeout(timer);
                var j; try { j = JSON.parse(t); } catch (e) { throw new Error('BAD_JSON'); }
                if (!j.ok) throw new Error(j.error || 'GAGAL');
                return j;
            })
            .catch(function (e) {
                if (timer) clearTimeout(timer);
                if (e && e.name === 'AbortError') throw new Error('TIMEOUT');
                if (e && /^(BAD_JSON|TOKEN_SALAH|KUNCI_BELUM_DIISI|BATAS_HARIAN|PERMINTAAN_TIDAK_VALID|GAGAL|TIMEOUT)/.test(e.message || '')) throw e;
                if (e instanceof TypeError) throw new Error('NETWORK');
                throw e;
            });
    }

    // ---------- normalisasi hasil AI (tidak percaya begitu saja) ----------
    function str(v, n) { return String(v === null || v === undefined ? '' : v).replace(/\r/g, '').trim().slice(0, n || 8000); }
    function arr(v) { return Array.isArray(v) ? v : []; }
    function normText(d) {
        d = d || {};
        return { title: str(d.title, 120), desc: str(d.desc, 220), text: str(d.text, 12000), script: str(d.script, 9000), minutes: Math.max(1, Math.min(60, Math.round(Number(d.minutes)) || 5)), refs: arr(d.refs).map(function (x) { return str(x, 200); }).filter(Boolean).slice(0, 6) };
    }
    function normItem(it, dp) {
        it = it || {};
        return { name: str(it.name, 100), art: inList(ART, it.art, 'arca'), period: inList(PERIODS, it.period, dp || 'kolonial'), origin: str(it.origin, 120), desc: str(it.desc, 900), func: str(it.func, 400), value: str(it.value, 400) };
    }
    function normMuseum(d, dp) {
        d = d || {};
        return { title: str(d.title, 120), desc: str(d.desc, 220), intro: str(d.intro, 900), items: arr(d.items).slice(0, 8).map(function (x) { return normItem(x, dp); }) };
    }
    function normEvent(e) {
        e = e || {};
        var y = parseInt(e.y, 10), ye = e.ye === null || e.ye === undefined || e.ye === '' ? null : parseInt(e.ye, 10);
        return { y: isFinite(y) ? y : 0, ye: isFinite(ye) ? ye : null, d: str(e.d, 80), t: str(e.t, 140), s: str(e.s, 900), p: inList(TL_PERIODS, e.p, 'kolonial'), who: arr(e.who).map(function (x) { return str(x, 80); }).filter(Boolean).slice(0, 8), placeName: str(e.placeName, 120), sc: inList(SCENES, e.sc, 'naskah') };
    }
    function normQ(q) {
        q = q || {};
        var o = arr(q.opts).map(function (x) { return str(x, 220); });
        // buang awalan "A. / B) ..." hanya bila SEMUA pilihan berawalan huruf berurutan (agar inisial nama seperti "C. Simanjuntak" aman)
        if (o.length >= 4 && o.slice(0, 4).every(function (x, i) { return new RegExp('^' + 'ABCD'.charAt(i) + '[\\)\\.]\\s+', 'i').test(x); })) o = o.map(function (x) { return x.replace(/^[A-Da-d][\)\.]\s+/, ''); });
        while (o.length < 4) o.push('');
        var a = String(q.answer || 'A').toUpperCase().charAt(0);
        return { q: str(q.q, 500), opts: o.slice(0, 4), answer: 'ABCD'.indexOf(a) >= 0 ? a : 'A', explanation: str(q.explanation, 500) };
    }
    function normalize(type, d, period) {
        var k = kindOf(type);
        if (k === 'text') return normText(d);
        if (k === 'museum') return normMuseum(d, period);
        if (k === 'timeline') return { events: arr(d && d.events).slice(0, 10).map(normEvent).sort(function (a, b) { return a.y - b.y; }) };
        return { title: str(d && d.title, 120), questions: arr(d && d.questions).slice(0, 15).map(normQ) };
    }
    function kindOf(id) { for (var i = 0; i < TYPES.length; i++) if (TYPES[i].id === id) return TYPES[i].kind; return 'text'; }

    // ---------- tampilan ----------
    function fld(label, inner, cls) { return '<div class="ps-f ' + (cls || '') + '"><label>' + label + '</label>' + inner + '</div>'; }
    function inp(path, v, extra) { return '<input type="text" data-k="' + path + '" value="' + esc(v) + '"' + (extra || '') + '>'; }
    function ta(path, v, rows) { return '<textarea data-k="' + path + '" rows="' + (rows || 3) + '">' + esc(v) + '</textarea>'; }
    function sel(path, list, cur) { return '<select data-k="' + path + '">' + opts(list, cur) + '</select>'; }
    function regenBtn(sec, label) { return '<button type="button" class="ps-mini" data-ps-regen="' + sec + '">\u21BB ' + label + '</button>'; }

    function formHtml() {
        var k = kindOf(S.type), f = S.req || {};
        var so = function (list, cur) { return list.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(cur) === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); };
        return '<div class="ps-card"><h4>1. Apa yang ingin dibuat?</h4>' +
            '<div class="ps-types">' + TYPES.map(function (t) { return '<button type="button" class="ps-type' + (S.type === t.id ? ' on' : '') + '" data-ps-type="' + t.id + '">' + t.label + '</button>'; }).join('') + '</div>' +
            fld('Topik *', '<input type="text" id="ps-topic" value="' + esc(f.topic || '') + '" placeholder="Contoh: Perjanjian Giyanti, Sumpah Pemuda, Jalur Rempah..." maxlength="200" autocomplete="off">') +
            '<div class="ps-g3">' +
            fld('Kelas', '<select id="ps-kelas">' + so([['ALL', 'Kelas X & XI'], ['X', 'Kelas X'], ['XI', 'Kelas XI']], f.kelas || 'ALL') + '</select>') +
            fld('Periode', '<select id="ps-period">' + so([['', 'Otomatis']].concat(PERIODS), f.period || '') + '</select>') +
            (k === 'text' ? fld('Panjang', '<select id="ps-len">' + so([['singkat', 'Singkat'], ['sedang', 'Sedang'], ['panjang', 'Panjang']], f.panjang || 'sedang') + '</select>') : '') +
            (k === 'kuis' ? fld('Jumlah soal', '<select id="ps-count">' + so([['5', '5'], ['6', '6'], ['8', '8'], ['10', '10']], String(f.count || 6)) + '</select>') : '') +
            '</div>' +
            fld('Catatan untuk AI (opsional)', '<textarea id="ps-note" rows="2" placeholder="Misal: fokus pada tokoh, pakai contoh dekat dengan kehidupan siswa SMK...">' + esc(f.note || '') + '</textarea>') +
            '<button type="button" class="ps-go" data-ps-do="make"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? '\u23F3 AI sedang menulis (10\u201340 detik)...' : '\u2728 Buat dengan AI') + '</button></div>';
    }
    function settingsHtml() {
        var ok = S.cfg.url && S.cfg.token;
        return '<details class="ps-card ps-set"' + (ok ? '' : ' open') + '><summary>\u2699\uFE0F Pengaturan perantara ' + (ok ? '<em>(sudah diisi)</em>' : '<em class="ps-warn">(belum diisi)</em>') + '</summary>' +
            '<p class="ps-help">Isi sekali. Data ini hanya disimpan di perangkat ini, tidak dikirim ke Firebase. Cara pemasangan ada di file PANDUAN-AI-STUDIO.md.</p>' +
            fld('URL Web App (berakhiran /exec)', '<input type="url" id="ps-url" value="' + esc(S.cfg.url || '') + '" placeholder="https://script.google.com/macros/s/.../exec" autocomplete="off">') +
            fld('Token (sama dengan STUDIO_TOKEN)', '<input type="password" id="ps-token" value="' + esc(S.cfg.token || '') + '" autocomplete="off">') +
            '<div class="ps-row"><button type="button" class="ps-btn" data-ps-do="savecfg">Simpan</button><button type="button" class="ps-btn" data-ps-do="ping">Tes koneksi</button><span class="ps-pingmsg" data-ps-ping></span></div></details>';
    }
    function resultHtml() {
        if (!S.data) return '';
        var d = S.data, k = kindOf(S.type), h = '<div class="ps-card"><h4>2. Periksa dan edit hasilnya</h4><div class="ps-banner">Dibuat dengan bantuan AI. Mohon periksa fakta (tahun, nama, istilah) sebelum diterbitkan. Semua hasil disimpan sebagai <b>draf</b>.</div>' +
            '<div class="ps-row ps-instr"><input type="text" id="ps-instr" placeholder="Perintah perbaikan untuk tombol Buat ulang (opsional), mis. lebih singkat / lebih mudah"></div>';
        if (k === 'text') {
            h += '<div class="ps-sec"><div class="ps-sec-h"><b>Judul &amp; deskripsi</b>' + regenBtn('meta', 'Buat ulang') + '</div>' + fld('Judul', inp('title', d.title)) + fld('Deskripsi singkat', ta('desc', d.desc, 2)) + '</div>' +
                '<div class="ps-sec"><div class="ps-sec-h"><b>Isi materi</b>' + regenBtn('text', 'Buat ulang') + '</div>' + ta('text', d.text, 12) + '<small>Format: ## Judul bagian, - poin, **tebal**.</small></div>';
            if (S.type === 'audio' || S.type === 'podcast') h += '<div class="ps-sec"><div class="ps-sec-h"><b>Naskah untuk suara</b>' + regenBtn('script', 'Buat ulang') + '</div>' + ta('script', d.script, 8) + '<small>Ditulis tanpa simbol dan angka dengan huruf, agar suara komputer jelas.</small></div>';
            h += '<div class="ps-sec"><div class="ps-sec-h"><b>Rujukan</b>' + regenBtn('refs', 'Buat ulang') + '</div>' + ta('refsText', d.refs.join('\n'), 3) + '<small>Satu rujukan per baris. Hapus yang Bapak ragukan.</small></div>';
        } else if (k === 'museum') {
            h += '<div class="ps-sec"><div class="ps-sec-h"><b>Judul, deskripsi &amp; sambutan</b>' + regenBtn('intro', 'Buat ulang') + '</div>' + fld('Judul museum', inp('title', d.title)) + fld('Deskripsi', ta('desc', d.desc, 2)) + fld('Sambutan', ta('intro', d.intro, 3)) + '</div>';
            d.items.forEach(function (it, i) {
                h += '<div class="ps-sec"><div class="ps-sec-h"><b>Koleksi ' + (i + 1) + '</b><span>' + regenBtn('item:' + i, 'Buat ulang') + '<button type="button" class="ps-mini" data-ps-del="' + i + '">\u2715 Hapus</button></span></div>' +
                    fld('Nama benda', inp('items.' + i + '.name', it.name)) + '<div class="ps-g2">' + fld('Bentuk ilustrasi', sel('items.' + i + '.art', ART, it.art)) + fld('Periode', sel('items.' + i + '.period', PERIODS, it.period)) + '</div>' +
                    fld('Asal / tempat', inp('items.' + i + '.origin', it.origin)) + fld('Deskripsi', ta('items.' + i + '.desc', it.desc, 3)) + fld('Fungsi', ta('items.' + i + '.func', it.func, 2)) + fld('Nilai sejarah', ta('items.' + i + '.value', it.value, 2)) + '</div>';
            });
            h += '<small>Foto asli bisa ditambahkan nanti lewat editor (butuh sumber dan kredit).</small>';
        } else if (k === 'timeline') {
            d.events.forEach(function (e, i) {
                h += '<div class="ps-sec"><div class="ps-sec-h"><b>Peristiwa ' + (i + 1) + '</b><span>' + regenBtn('item:' + i, 'Buat ulang') + '<button type="button" class="ps-mini" data-ps-del="' + i + '">\u2715 Hapus</button></span></div>' +
                    '<div class="ps-g3">' + fld('Tahun', inp('events.' + i + '.y', e.y, ' inputmode="numeric"')) + fld('Tahun akhir', inp('events.' + i + '.ye', e.ye === null ? '' : e.ye, ' inputmode="numeric"')) + fld('Tanggal / waktu', inp('events.' + i + '.d', e.d)) + '</div>' +
                    fld('Judul', inp('events.' + i + '.t', e.t)) + fld('Ringkasan', ta('events.' + i + '.s', e.s, 3)) +
                    '<div class="ps-g3">' + fld('Periode', sel('events.' + i + '.p', TL_PERIODS, e.p)) + fld('Ilustrasi', sel('events.' + i + '.sc', SCENES, e.sc)) + fld('Nama tempat', inp('events.' + i + '.placeName', e.placeName)) + '</div>' +
                    fld('Tokoh (pisahkan dengan koma)', inp('events.' + i + '.whoText', e.who.join(', '))) + '</div>';
            });
            h += '<small>Koordinat peta tidak dibuat AI. Tempat akan tampil sebagai \u201Cbelum diverifikasi\u201D sampai Bapak mengisi dan memverifikasi koordinatnya di pengelola peristiwa.</small>';
        } else {
            d.questions.forEach(function (q, i) {
                h += '<div class="ps-sec"><div class="ps-sec-h"><b>Soal ' + (i + 1) + '</b><span>' + regenBtn('item:' + i, 'Buat ulang') + '<button type="button" class="ps-mini" data-ps-del="' + i + '">\u2715 Hapus</button></span></div>' +
                    fld('Pertanyaan', ta('questions.' + i + '.q', q.q, 2)) +
                    ['A', 'B', 'C', 'D'].map(function (L, j) { return fld('Pilihan ' + L, inp('questions.' + i + '.opts.' + j, q.opts[j])); }).join('') +
                    '<div class="ps-g2">' + fld('Jawaban benar', sel('questions.' + i + '.answer', [['A', 'A'], ['B', 'B'], ['C', 'C'], ['D', 'D']], q.answer)) + '</div>' +
                    fld('Pembahasan', ta('questions.' + i + '.explanation', q.explanation, 2)) + '</div>';
            });
        }
        h += '<div class="ps-row ps-save">';
        if (k === 'kuis') h += '<button type="button" class="ps-go" data-ps-do="copyquiz">\uD83D\uDCCB Salin untuk Impor Soal</button><span class="ps-help">Tempel di Tugas &gt; Impor Soal.</span>';
        else h += '<button type="button" class="ps-go" data-ps-do="savedraft">\uD83D\uDCBE Simpan sebagai Draf</button>';
        h += '<button type="button" class="ps-btn" data-ps-do="discard">Buang</button></div>';
        if (S.savedId) h += '<div class="ps-ok">Tersimpan sebagai draf. ' + (S.savedKind === 'content' ? '<button type="button" class="ps-mini" data-ps-do="openeditor">Buka di editor untuk menyempurnakan &amp; menerbitkan</button>' : 'Lihat di pengelola \u201CTimeline &amp; Peta\u201D di atas untuk memeriksa lalu menerbitkan.') + '</div>';
        return h + '</div>';
    }
    function render() {
        if (!panel) return;
        var keep = panel.querySelector('details.ps-set');
        var setOpen = keep ? keep.open : null;
        panel.innerHTML = '<div class="ps-head"><h3>\u2728 AI Content Studio</h3><button type="button" class="ps-mini" data-ps-do="close">Tutup</button></div>' +
            '<div class="ps-msg' + (S.msgErr ? ' err' : '') + '" data-ps-msg' + (S.msg ? '' : ' hidden') + '>' + esc(S.msg) + '</div>' +
            settingsHtml() + formHtml() + resultHtml();
        var set = panel.querySelector('details.ps-set');
        if (set && setOpen !== null) set.open = setOpen;
    }
    function say(m, err) { S.msg = m || ''; S.msgErr = !!err; var el = panel && panel.querySelector('[data-ps-msg]'); if (el) { el.hidden = !m; el.textContent = m || ''; el.classList.toggle('err', !!err); } }

    // ---------- data editing ----------
    function setPath(obj, path, val) {
        var p = path.split('.'), o = obj;
        for (var i = 0; i < p.length - 1; i++) { o = o[p[i]]; if (o === undefined) return; }
        var last = p[p.length - 1];
        if (last === 'refsText') { obj.refs = String(val).split('\n').map(function (x) { return x.trim(); }).filter(Boolean); return; }
        if (last === 'whoText') { o.who = String(val).split(',').map(function (x) { return x.trim(); }).filter(Boolean); return; }
        if (last === 'y') { o.y = parseInt(val, 10) || 0; return; }
        if (last === 'ye') { var n = parseInt(val, 10); o.ye = isFinite(n) ? n : null; return; }
        o[last] = val;
    }

    // ---------- aksi ----------
    function readForm() {
        var v = function (id) { var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
        return { type: S.type, topic: v('ps-topic'), kelas: v('ps-kelas') || 'ALL', period: v('ps-period'), panjang: v('ps-len') || 'sedang', note: v('ps-note'), count: Number(v('ps-count')) || 6 };
    }
    function doMake() {
        var r = readForm();
        if (r.topic.length < 3) return say('Tulis topik dulu (minimal 3 huruf).', true);
        S.busy = true; S.savedId = ''; say(''); S.req = r; render();
        call(Object.assign({ action: 'generate' }, r)).then(function (j) {
            S.data = normalize(r.type, j.data, r.period);
            S.busy = false;
            var empty = (kindOf(r.type) === 'museum' && !S.data.items.length) || (kindOf(r.type) === 'timeline' && !S.data.events.length) || (kindOf(r.type) === 'kuis' && !S.data.questions.length) || (kindOf(r.type) === 'text' && !S.data.text);
            if (empty) { S.data = null; render(); return say('AI tidak menghasilkan isi yang bisa dipakai. Coba ubah topik atau buat lagi.', true); }
            render(); say('Berhasil. Periksa dan edit hasilnya di bawah.');
            var res = panel.querySelector('.ps-banner'); if (res && res.scrollIntoView) res.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }).catch(function (e) { S.busy = false; render(); say(friendly(e.message), true); });
    }
    function doRegen(section) {
        if (!S.data || !S.req) return;
        var instr = (document.getElementById('ps-instr') || {}).value || '';
        var idx = 0, sec = section;
        if (section.indexOf('item:') === 0) { idx = Number(section.slice(5)); sec = 'item'; }
        var btns = panel.querySelectorAll('[data-ps-regen]'); btns.forEach(function (b) { b.disabled = true; });
        say('AI sedang menulis ulang bagian itu...');
        call(Object.assign({ action: 'regenerate', section: sec, index: idx, instruction: String(instr).trim(), current: S.data }, S.req)).then(function (j) {
            var d = j.data || {}, k = kindOf(S.type), t = S.type;
            if (k === 'text') {
                var n = normText(Object.assign({}, S.data, d));
                if (sec === 'meta') { S.data.title = n.title || S.data.title; S.data.desc = n.desc || S.data.desc; }
                else if (sec === 'text') { S.data.text = n.text || S.data.text; S.data.minutes = n.minutes; }
                else if (sec === 'script') S.data.script = n.script || S.data.script;
                else if (sec === 'refs') S.data.refs = arr(d.refs).map(function (x) { return str(x, 200); }).filter(Boolean).slice(0, 6);
            } else if (k === 'museum') {
                if (sec === 'intro') { S.data.intro = str(d.intro, 900) || S.data.intro; S.data.desc = str(d.desc, 220) || S.data.desc; }
                else if (d.item) S.data.items[idx] = normItem(d.item, S.req.period);
            } else if (k === 'timeline') { if (d.event) S.data.events[idx] = normEvent(d.event); }
            else if (d.question) S.data.questions[idx] = normQ(d.question);
            render(); say('Bagian diperbarui. Periksa kembali.');
        }).catch(function (e) { btns.forEach(function (b) { b.disabled = false; }); say(friendly(e.message), true); });
    }
    function doDelete(i) {
        var k = kindOf(S.type), list = k === 'museum' ? S.data.items : k === 'timeline' ? S.data.events : S.data.questions;
        if (list.length <= 1) return say('Sisakan minimal satu.', true);
        list.splice(i, 1); render();
    }
    function quizText() {
        return S.data.questions.map(function (q, i) {
            return (i + 1) + '. ' + q.q + '\n' + ['A', 'B', 'C', 'D'].map(function (L, j) { return L + '. ' + q.opts[j]; }).join('\n') + '\nJawaban: ' + q.answer + (q.explanation ? '\nPembahasan: ' + q.explanation : '');
        }).join('\n\n');
    }
    function doCopyQuiz() {
        var bad = S.data.questions.some(function (q) { return !q.q || q.opts.some(function (o) { return !o; }); });
        if (bad) return say('Ada soal atau pilihan yang masih kosong. Lengkapi dulu.', true);
        var t = quizText();
        var done = function () { say('Soal disalin. Buka Tugas > Impor Soal, lalu tempel (Ctrl+V).'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { fallbackCopy(t, done); });
        else fallbackCopy(t, done);
    }
    function fallbackCopy(t, done) {
        var x = document.createElement('textarea'); x.value = t; x.style.position = 'fixed'; x.style.opacity = '0'; document.body.appendChild(x); x.select();
        try { document.execCommand('copy'); done(); } catch (e) { say('Gagal menyalin otomatis. Tekan lama pada kotak lalu salin manual.', true); }
        document.body.removeChild(x);
    }
    function doSaveDraft() {
        var k = kindOf(S.type), d = S.data, pd = PD(), br = BR();
        var jen = S.req && (S.req.kelas === 'X' || S.req.kelas === 'XI') ? S.req.kelas : 'ALL';
        var per = (S.req && S.req.period) || '';
        if (k === 'timeline') {
            var st = br && br.state ? br.state() : null;
            if (!st) return say('Aplikasi belum siap. Muat ulang halaman.', true);
            var bad = d.events.filter(function (e) { return !(e.y >= 1 && e.y <= 2100) || !e.t || e.s.length < 20; });
            if (bad.length) return say('Lengkapi tahun, judul, dan ringkasan (min. 20 huruf) pada semua peristiwa.', true);
            if (!st.libraryEvents || typeof st.libraryEvents !== 'object') st.libraryEvents = {};
            var now = Date.now(), n = 0;
            d.events.forEach(function (e, i) {
                var id = 'ev_ai' + now.toString(36) + i + Math.random().toString(36).slice(2, 4);
                st.libraryEvents[id] = { id: id, y: e.y, ye: e.ye, d: e.d, t: e.t, s: e.s, p: e.p, who: e.who, sc: e.sc, img: '', cap: '', pl: e.placeName ? { n: e.placeName } : null, status: 'draft', u: now + i };
                n++;
            });
            if (br.persist) br.persist();
            if (window.PerpusTahapC && window.PerpusTahapC.refreshTeacher) window.PerpusTahapC.refreshTeacher();
            S.savedId = 'tl'; S.savedKind = 'timeline'; render();
            return toast(n + ' peristiwa disimpan sebagai draf.');
        }
        if (!pd || !pd.saveDraft) return say('Fitur simpan belum tersedia. Pastikan file perpustakaan.js terbaru sudah diunggah.', true);
        var meta, body;
        if (k === 'text') {
            if (!d.title || d.title.length < 3) return say('Judul wajib diisi.', true);
            if ((S.type === 'audio' || S.type === 'podcast') && !d.script) return say('Naskah suara masih kosong. Klik Buat ulang pada bagian Naskah.', true);
            meta = { section: 'multimedia', type: S.type, title: d.title, desc: d.desc, period: per || 'praaksara', jenjang: jen, author: AUTHOR, minutes: d.minutes };
            body = { text: d.text, video: '', script: d.script, media: [], refs: d.refs };
        } else {
            if (!d.title || d.title.length < 3) return say('Judul museum wajib diisi.', true);
            var items = d.items.filter(function (x) { return x.name; });
            if (!items.length) return say('Isi minimal satu koleksi dengan nama benda.', true);
            meta = { section: 'museum', type: 'museum', title: d.title, desc: d.desc, period: per || items[0].period || 'kolonial', jenjang: jen, author: AUTHOR, minutes: 0, count: items.length };
            body = { intro: d.intro, items: items.map(function (x) { return { name: x.name, art: x.art, imageUrl: '', imageLabel: '', imageCredit: '', period: x.period, origin: x.origin, desc: x.desc, func: x.func, value: x.value, narration: '', video: '' }; }), refs: [] };
        }
        say('Menyimpan draf...');
        pd.saveDraft(meta, body).then(function (r) {
            if (!r || !r.ok) return say('Gagal menyimpan ke Firebase. Pastikan internet aktif dan URL Firebase sudah diatur.', true);
            S.savedId = r.id; S.savedKind = 'content'; S.savedSection = meta.section; render(); say('Draf tersimpan. Siswa belum bisa melihatnya.');
            toast('Draf tersimpan di Konten Digital.');
        });
    }

    // ---------- pasang ke panel guru ----------
    function onClick(e) {
        var t = e.target.closest('[data-ps-do],[data-ps-type],[data-ps-regen],[data-ps-del]');
        if (!t || !panel || !panel.contains(t)) return;
        if (t.hasAttribute('data-ps-type')) { S.type = t.getAttribute('data-ps-type'); S.data = null; S.savedId = ''; say(''); return render(); }
        if (t.hasAttribute('data-ps-regen')) return doRegen(t.getAttribute('data-ps-regen'));
        if (t.hasAttribute('data-ps-del')) return doDelete(Number(t.getAttribute('data-ps-del')));
        var a = t.getAttribute('data-ps-do');
        if (a === 'close') { panel.hidden = true; return; }
        if (a === 'make') return doMake();
        if (a === 'savedraft') return doSaveDraft();
        if (a === 'copyquiz') return doCopyQuiz();
        if (a === 'discard') { S.data = null; S.savedId = ''; say(''); return render(); }
        if (a === 'openeditor') { var pd = PD(); if (pd && pd.openEditor) pd.openEditor(S.savedSection || 'multimedia', S.savedId); return; }
        if (a === 'savecfg' || a === 'ping') {
            var url = String((document.getElementById('ps-url') || {}).value || '').trim(), tok = String((document.getElementById('ps-token') || {}).value || '').trim();
            if (!/^https:\/\/script\.google\.com\/.+\/exec$/i.test(url) && !/^https:\/\/script\.googleusercontent\.com\//i.test(url)) return say('URL harus berupa alamat Web App Apps Script yang berakhiran /exec.', true);
            if (tok.length < 8) return say('Token minimal 8 karakter.', true);
            S.cfg = { url: url, token: tok };
            if (!saveCfg(S.cfg)) say('Penyimpanan di perangkat ini diblokir browser. Pengaturan hanya berlaku selama halaman terbuka.', true);
            if (a === 'savecfg') { say('Pengaturan disimpan di perangkat ini.'); return; }
            var pm = panel.querySelector('[data-ps-ping]'); if (pm) pm.textContent = 'Menghubungi...';
            call({ action: 'ping' }).then(function (j) { var m = panel.querySelector('[data-ps-ping]'); if (m) m.textContent = '\u2705 Terhubung. Model: ' + (j.model || '?') + '. Sisa hari ini: ' + (j.sisaHariIni === undefined ? '?' : j.sisaHariIni); })
                .catch(function (er) { var m = panel.querySelector('[data-ps-ping]'); if (m) m.textContent = '\u274C ' + friendly(er.message); });
        }
    }
    function onInput(e) {
        var k = e.target && e.target.getAttribute && e.target.getAttribute('data-k');
        if (!k || !S.data) return;
        setPath(S.data, k, e.target.value);
    }
    function mount(r) {
        if (!r) return;
        var card = r.querySelector('.pd-studio');
        if (!card || card.getAttribute('data-ps-mounted')) return;
        card.setAttribute('data-ps-mounted', '1');
        root = r;
        var tag = card.querySelector('.tag');
        if (tag) { tag.textContent = 'Buka Studio'; tag.classList.add('ps-open'); }
        card.style.cursor = 'pointer';
        card.setAttribute('role', 'button'); card.setAttribute('tabindex', '0');
        var p = card.querySelector('p'); if (p) p.textContent = 'Buat materi, museum, timeline & peta, dan kuis dengan bantuan AI. Hasilnya selalu berupa draf yang Bapak periksa dulu.';
        panel = document.createElement('div');
        panel.className = 'ps-panel pd'; panel.setAttribute('data-ps', '1'); panel.hidden = true;
        card.parentNode.insertBefore(panel, card.nextSibling);
        var toggle = function () { panel.hidden = !panel.hidden; if (!panel.hidden) { render(); if (panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
        card.addEventListener('click', toggle);
        card.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(); } });
        panel.addEventListener('click', onClick);
        panel.addEventListener('input', onInput);
        panel.addEventListener('change', onInput);
    }

    window.PerpusStudio = { mount: mount, _normalize: normalize, _quizText: function () { return S.data ? quizText() : ''; } };
})();

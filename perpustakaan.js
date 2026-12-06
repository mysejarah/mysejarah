/* ==========================================================
   PERPUSTAKAAN DIGITAL - MY SEJARAH  (Tahap A: tampilan & navigasi)
   Modul ini TIDAK mengubah sistem bacaan lama. Ia hanya:
   - membungkus daftar bacaan lama (#perpus-list) dengan tampilan baru
   - dipanggil oleh index.html lewat window.PerpusDigital setelah render
   Jika file ini gagal dimuat, perpustakaan lama tetap berjalan normal.
   ========================================================== */
(function () {
    'use strict';

    function esc(s) {
        return String(s === null || s === undefined ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // ---------------------------------------------------------------
    // Ilustrasi SVG (semua berupa ilustrasi buatan, bukan foto asli)
    // ---------------------------------------------------------------
    // Setiap SVG diberi ID gradien yang unik. Tanpa ini, dua SVG dengan ID sama (misal salah satunya tersembunyi)
    // membuat gradien tidak tampil di browser.
    let uidCounter = 0;
    function uniq(svg) {
        const n = ++uidCounter;
        return String(svg)
            .replace(/id="((?:pd|cv)[A-Za-z0-9]+)"/g, 'id="$1_' + n + '"')
            .replace(/url\(#((?:pd|cv)[A-Za-z0-9]+)\)/g, 'url(#$1_' + n + ')');
    }
    function stupa(x, y, k) {
        k = k || 1;
        const w = 9 * k, h = 18 * k;
        return '<path d="M' + (x - w) + ',' + y + ' Q' + (x - w) + ',' + (y - h) + ' ' + x + ',' + (y - h) + ' Q' + (x + w) + ',' + (y - h) + ' ' + (x + w) + ',' + y + ' Z"/>' +
            '<rect x="' + (x - 1.2 * k) + '" y="' + (y - h - 9 * k) + '" width="' + (2.4 * k) + '" height="' + (9 * k) + '"/>';
    }
    function stupaRow(cx, y, n, gap, k) {
        let s = '';
        const start = cx - ((n - 1) * gap) / 2;
        for (let i = 0; i < n; i++) s += stupa(start + i * gap, y, k);
        return s;
    }

    function sceneCandi() {
        const cx = 840;
        let tiers = '';
        const defs = [[352, 600, 30], [324, 520, 28], [298, 440, 26], [274, 360, 24]];
        defs.forEach((d) => { tiers += '<rect x="' + (cx - d[1] / 2) + '" y="' + d[0] + '" width="' + d[1] + '" height="' + d[2] + '" rx="3"/>'; });
        let stupas = stupaRow(cx, 270, 15, 22, 1) + stupaRow(cx, 246, 11, 22, 1) + stupaRow(cx, 224, 7, 22, 1);
        const big = '<path d="M' + (cx - 34) + ',204 Q' + (cx - 34) + ',150 ' + cx + ',150 Q' + (cx + 34) + ',150 ' + (cx + 34) + ',204 Z"/><rect x="' + (cx - 3) + '" y="118" width="6" height="34"/><rect x="' + (cx - 14) + '" y="204" width="28" height="12"/>';
        return '<svg class="pd-art" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustrasi siluet candi bertingkat saat matahari terbenam">' +
            '<defs><linearGradient id="pdSky1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14284b"/><stop offset=".3" stop-color="#4b3a78"/><stop offset=".48" stop-color="#b4496b"/><stop offset=".62" stop-color="#ee8a3c"/><stop offset=".78" stop-color="#f7cb70"/><stop offset="1" stop-color="#f6c76b"/></linearGradient>' +
            '<radialGradient id="pdSun1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#ffd166" stop-opacity=".85"/><stop offset="1" stop-color="#ff9f43" stop-opacity="0"/></radialGradient></defs>' +
            '<rect width="1200" height="400" fill="url(#pdSky1)"/>' +
            '<circle cx="' + cx + '" cy="236" r="150" fill="url(#pdSun1)"/><circle cx="' + cx + '" cy="236" r="52" fill="#fff0b8"/>' +
            '<g fill="#5b3a63" opacity=".75"><path d="M0,330 L120,250 L210,300 L330,220 L450,310 L560,260 L700,340 L700,400 L0,400Z"/></g>' +
            '<g fill="#3d2347" opacity=".85"><path d="M520,360 L690,270 L800,320 L980,240 L1100,300 L1200,270 L1200,400 L520,400Z"/></g>' +
            '<g fill="#2a1409">' + tiers + stupas + big + '<rect x="0" y="372" width="1200" height="28"/></g>' +
            '<g fill="#1d0e06"><path d="M60,400 L60,330 Q40,320 20,335 Q55,320 62,300 Q70,322 102,330 Q74,325 66,335 L66,400Z"/><path d="M1130,400 L1132,320 Q1110,312 1090,326 Q1126,310 1134,288 Q1142,312 1176,322 Q1146,316 1138,328 L1138,400Z"/></g>' +
            '<g fill="none" stroke="#2a1409" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M950,120 q8,-8 16,0 q8,-8 16,0"/><path d="M1010,150 q6,-6 12,0 q6,-6 12,0"/></g></svg>';
    }

    function sceneKapal() {
        return '<svg class="pd-art" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustrasi kapal layar Nusantara di laut saat fajar">' +
            '<defs><linearGradient id="pdSky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f2a4d"/><stop offset=".5" stop-color="#2d6a8f"/><stop offset=".78" stop-color="#f2a65a"/><stop offset="1" stop-color="#fbd38d"/></linearGradient>' +
            '<linearGradient id="pdSea2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b5a7a"/><stop offset="1" stop-color="#0b2c47"/></linearGradient></defs>' +
            '<rect width="1200" height="400" fill="url(#pdSky2)"/><circle cx="640" cy="262" r="46" fill="#fff0c2" opacity=".95"/>' +
            '<g fill="#14405c" opacity=".8"><path d="M300,282 q60,-40 130,0 z"/><path d="M980,282 q50,-34 110,0 z"/></g>' +
            '<rect y="280" width="1200" height="120" fill="url(#pdSea2)"/>' +
            '<g fill="none" stroke="#9fd3e6" stroke-width="2" opacity=".55"><path d="M0,300 q30,-8 60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0"/><path d="M0,336 q40,-10 80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0 t80,0"/></g>' +
            '<g transform="translate(780,0)"><path d="M0,300 L240,300 Q226,336 190,342 L50,342 Q14,336 0,300 Z" fill="#4a2410"/><rect x="0" y="296" width="240" height="8" fill="#7c2d12"/>' +
            '<rect x="118" y="116" width="6" height="184" fill="#3b1c0c"/><path d="M124,126 L226,290 L124,290 Z" fill="#f5e6c8"/><path d="M118,150 L40,290 L118,290 Z" fill="#ead3a2"/>' +
            '<path d="M124,116 L158,128 L124,138 Z" fill="#b91c1c"/><circle cx="60" cy="318" r="4" fill="#e7b04a"/><circle cx="120" cy="318" r="4" fill="#e7b04a"/><circle cx="180" cy="318" r="4" fill="#e7b04a"/></g>' +
            '<g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"><path d="M900,90 q8,-8 16,0 q8,-8 16,0"/><path d="M960,120 q6,-6 12,0 q6,-6 12,0"/></g></svg>';
    }

    function scenePrasasti() {
        let stars = '';
        [[80, 40], [180, 90], [300, 30], [420, 80], [520, 36], [640, 70], [760, 28], [880, 74], [990, 34], [1100, 66], [1160, 110], [240, 140], [700, 120]].forEach((p) => { stars += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.8"/>'; });
        let lines = '';
        for (let i = 0; i < 7; i++) {
            let seg = '';
            let x = 800;
            while (x < 880) { const w = 6 + ((i * 7 + x) % 11); seg += '<rect x="' + x + '" y="' + (176 + i * 17) + '" width="' + w + '" height="5" rx="2"/>'; x += w + 5; }
            lines += seg;
        }
        return '<svg class="pd-art" viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustrasi prasasti batu dengan ukiran aksara kuno di bawah langit senja">' +
            '<defs><linearGradient id="pdSky3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1442"/><stop offset=".55" stop-color="#5a3a7a"/><stop offset="1" stop-color="#e59a62"/></linearGradient></defs>' +
            '<rect width="1200" height="400" fill="url(#pdSky3)"/><g fill="#fff" opacity=".85">' + stars + '</g>' +
            '<path d="M1010,60 a34,34 0 1,0 30,52 a28,28 0 1,1 -30,-52z" fill="#fde9a7"/>' +
            '<g fill="#3a2350" opacity=".85"><path d="M0,320 L150,230 L260,290 L400,200 L560,300 L700,330 L700,400 L0,400Z"/><path d="M640,340 L860,250 L1000,310 L1200,240 L1200,400 L640,400Z"/></g>' +
            '<path d="M740,360 L740,200 Q740,150 840,150 Q940,150 940,200 L940,360 Z" fill="#8c8479"/><path d="M752,360 L752,204 Q752,162 840,162 Q928,162 928,204 L928,360 Z" fill="#a39b8d"/>' +
            '<g fill="#5b5448">' + lines + '</g><path d="M780,196 q60,-22 120,0" fill="none" stroke="#5b5448" stroke-width="3"/>' +
            '<rect y="356" width="1200" height="44" fill="#1f1a2e"/><g fill="#2c4a2a"><path d="M690,360 q10,-30 20,0z"/><path d="M960,360 q8,-24 16,0z"/><path d="M980,360 q10,-34 22,0z"/></g></svg>';
    }

    const SCENES = [
        { art: sceneCandi, title: 'Jelajahi Masa Lalu', sub: 'Baca \u2022 Tonton \u2022 Dengarkan \u2022 Eksplorasi', ilus: 'Ilustrasi siluet candi, bukan foto asli' },
        { art: sceneKapal, title: 'Jejak Jalur Rempah', sub: 'Dari pelabuhan Nusantara ke seluruh dunia', ilus: 'Ilustrasi kapal layar, bukan foto asli' },
        { art: scenePrasasti, title: 'Suara dari Prasasti', sub: 'Temukan kisah dari peninggalan masa lalu', ilus: 'Ilustrasi prasasti, bukan foto asli' }
    ];

    // Sampul kartu koleksi (ilustrasi kecil)
    function cover(kind) {
        const base = '<svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
        if (kind === 0) { // candi
            return base + '<defs><linearGradient id="cv0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset=".6" stop-color="#c2652b"/><stop offset="1" stop-color="#f6c76b"/></linearGradient></defs><rect width="400" height="160" fill="url(#cv0)"/><circle cx="300" cy="100" r="30" fill="#fff0b8" opacity=".9"/>' +
                '<g fill="#2a1409"><rect x="110" y="128" width="180" height="22"/><rect x="130" y="108" width="140" height="20"/><rect x="150" y="90" width="100" height="18"/><rect x="170" y="74" width="60" height="16"/><path d="M180,74 Q180,40 200,40 Q220,40 220,74Z"/><rect x="198" y="22" width="4" height="20"/><rect y="148" width="400" height="12"/></g></svg>';
        }
        if (kind === 1) { // kapal
            return base + '<defs><linearGradient id="cv1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17476b"/><stop offset=".6" stop-color="#e9a15c"/><stop offset="1" stop-color="#fbd38d"/></linearGradient></defs><rect width="400" height="160" fill="url(#cv1)"/><rect y="112" width="400" height="48" fill="#0f3a58"/>' +
                '<path d="M120,118 L290,118 Q278,142 250,146 L160,146 Q132,142 120,118Z" fill="#4a2410"/><rect x="202" y="40" width="4" height="78" fill="#3b1c0c"/><path d="M206,46 L270,114 L206,114Z" fill="#f5e6c8"/><path d="M202,60 L150,114 L202,114Z" fill="#ead3a2"/></svg>';
        }
        if (kind === 2) { // rempah
            return base + '<rect width="400" height="160" fill="#7a4a24"/><rect y="100" width="400" height="60" fill="#5c3517"/>' +
                '<g fill="#2b1409"><circle cx="150" cy="96" r="22"/><circle cx="196" cy="108" r="18"/><circle cx="240" cy="94" r="24"/><circle cx="290" cy="110" r="16"/></g>' +
                '<g fill="#e8c27a"><circle cx="150" cy="92" r="8"/><circle cx="240" cy="90" r="9"/></g><path d="M80,70 Q120,20 170,52 Q130,86 80,70Z" fill="#3f7a3a"/><path d="M300,60 Q340,14 372,50 Q340,80 300,60Z" fill="#2f6b34"/></svg>';
        }
        if (kind === 3) { // prasasti
            return base + '<defs><linearGradient id="cv3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1b4d"/><stop offset="1" stop-color="#d9946a"/></linearGradient></defs><rect width="400" height="160" fill="url(#cv3)"/>' +
                '<path d="M160,160 L160,50 Q160,22 200,22 Q240,22 240,50 L240,160Z" fill="#9a9285"/><g fill="#5b5448"><rect x="174" y="52" width="52" height="5" rx="2"/><rect x="174" y="66" width="40" height="5" rx="2"/><rect x="174" y="80" width="52" height="5" rx="2"/><rect x="174" y="94" width="34" height="5" rx="2"/><rect x="174" y="108" width="48" height="5" rx="2"/></g><rect y="148" width="400" height="12" fill="#1f1a2e"/></svg>';
        }
        // naskah / gulungan
        return base + '<rect width="400" height="160" fill="#c9a46a"/><rect x="90" y="30" width="220" height="100" rx="8" fill="#f4e4bd" stroke="#8a5a2b" stroke-width="4"/><g fill="#8a5a2b"><rect x="114" y="54" width="170" height="5" rx="2"/><rect x="114" y="70" width="140" height="5" rx="2"/><rect x="114" y="86" width="160" height="5" rx="2"/><rect x="114" y="102" width="110" height="5" rx="2"/></g><rect x="80" y="26" width="16" height="108" rx="8" fill="#8a5a2b"/><rect x="304" y="26" width="16" height="108" rx="8" fill="#8a5a2b"/></svg>';
    }
    function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
    // Pilih sampul yang relevan dengan topik (kata kunci), jika tidak ada yang cocok pakai pilihan tetap berdasarkan judul
    function pickCover(it) {
        const t = (it.title + ' ' + it.desc).toLowerCase();
        const has = (arr) => arr.some((w) => t.includes(w));
        if (has(['rempah', 'cengkeh', 'pala ', 'lada', 'komoditas'])) return 2;
        if (has(['kapal', 'pelayaran', 'maritim', 'pelaut', 'laut', 'dagang', 'perdagangan', 'pelabuhan', 'samudra', 'bahari'])) return 1;
        if (has(['prasasti', 'aksara', 'yupa', 'inskripsi', 'batu bertulis'])) return 3;
        if (has(['candi', 'borobudur', 'prambanan', 'hindu', 'buddha', 'budha', 'majapahit', 'sriwijaya', 'mataram', 'kerajaan', 'kutai', 'tarumanegara'])) return 0;
        if (has(['naskah', 'kitab', 'serat', 'babad', 'manuskrip', 'dokumen', 'arsip', 'piagam', 'proklamasi'])) return 4;
        return hashStr(it.title + it.id) % 5;
    }

    // Ikon kategori
    const ICONS = {
        multimedia: '<svg class="pd-cat-ico" viewBox="0 0 64 64" aria-hidden="true"><path d="M6 14 Q20 8 32 16 L32 54 Q20 46 6 52Z" fill="#9a3412"/><path d="M58 14 Q44 8 32 16 L32 54 Q44 46 58 52Z" fill="#c2652b"/><path d="M10 16 Q20 12 30 18 L30 50 Q20 44 10 48Z" fill="#fdf1d6"/><path d="M54 16 Q44 12 34 18 L34 50 Q44 44 54 48Z" fill="#fbe7b6"/><g stroke="#b78a3c" stroke-width="1.6" stroke-linecap="round"><path d="M14 24 Q20 22 26 25"/><path d="M14 31 Q20 29 26 32"/><path d="M38 25 Q44 22 50 24"/><path d="M38 32 Q44 29 50 31"/></g></svg>',
        museum: '<svg class="pd-cat-ico" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6 L58 22 L6 22Z" fill="#9a3412"/><rect x="6" y="22" width="52" height="5" fill="#c9962b"/><g fill="#e9d3a4"><rect x="11" y="30" width="7" height="20"/><rect x="23" y="30" width="7" height="20"/><rect x="34" y="30" width="7" height="20"/><rect x="46" y="30" width="7" height="20"/></g><rect x="6" y="50" width="52" height="6" fill="#7c2d12"/><circle cx="32" cy="15" r="3" fill="#fde9a7"/></svg>',
        timeline: '<svg class="pd-cat-ico" viewBox="0 0 64 64" aria-hidden="true"><rect x="14" y="6" width="36" height="5" rx="2" fill="#7c2d12"/><rect x="14" y="53" width="36" height="5" rx="2" fill="#7c2d12"/><path d="M17 11 L47 11 Q47 26 34 32 Q47 38 47 53 L17 53 Q17 38 30 32 Q17 26 17 11Z" fill="#fdf1d6" stroke="#b78a3c" stroke-width="1.5"/><path d="M22 14 L42 14 Q41 22 32 28 Q23 22 22 14Z" fill="#c9962b" opacity=".35"/><path d="M24 50 Q32 40 40 50Z" fill="#c9962b"/><circle cx="32" cy="34" r="1.6" fill="#c9962b"/></svg>',
        peta: '<svg class="pd-cat-ico" viewBox="0 0 64 64" aria-hidden="true"><rect x="9" y="12" width="46" height="40" rx="5" fill="#f4e4bd" stroke="#8a5a2b" stroke-width="2.5"/><rect x="5" y="9" width="8" height="46" rx="4" fill="#9a3412"/><rect x="51" y="9" width="8" height="46" rx="4" fill="#9a3412"/><path d="M20 38 q6,-12 12,-2 t12,-10" fill="none" stroke="#1e3a8a" stroke-width="2" stroke-dasharray="3 3"/><path d="M40 20 a6 6 0 1 1 0.01 0z" fill="#b91c1c"/><circle cx="40" cy="19" r="2" fill="#fff"/></svg>'
    };
    const BOOK_LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 10 Q15 6 24 12 L24 42 Q15 36 4 40Z" fill="#7c2d12"/><path d="M44 10 Q33 6 24 12 L24 42 Q33 36 44 40Z" fill="#9a3412"/><path d="M7 12 Q15 9 22 14 L22 38 Q15 34 7 37Z" fill="#fdf1d6"/><path d="M41 12 Q33 9 26 14 L26 38 Q33 34 41 37Z" fill="#fbe7b6"/></svg>';
    const MUSEUM_SMALL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 L22 8 L2 8Z" fill="#7c2d12"/><g fill="#c9962b"><rect x="4" y="10" width="3" height="8"/><rect x="10.5" y="10" width="3" height="8"/><rect x="17" y="10" width="3" height="8"/></g><rect x="2" y="19" width="20" height="3" fill="#7c2d12"/></svg>';
    const SEARCH_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20 L16.5 16.5"/></svg>';
    const STUDIO_ICO = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M13 3 L15 11 L23 13 L15 15 L13 23 L11 15 L3 13 L11 11Z" fill="#c9962b"/><path d="M25 17 L26 21 L30 22 L26 23 L25 27 L24 23 L20 22 L24 21Z" fill="#e0a526"/></svg>';

    const CATS = [
        { id: 'multimedia', title: 'Multimedia Library', desc: 'Bacaan, audio, video, dan infografis.', live: true },
        { id: 'museum', title: 'Virtual History Museum', desc: 'Koleksi artefak bersejarah.', live: false, soon: 'Virtual History Museum akan dibuka pada tahap berikutnya. Nantikan koleksi artefak, narasi audio, dan kuis museum dari Bapak guru.' },
        { id: 'timeline', title: 'Timeline Sejarah', desc: 'Perjalanan peristiwa dari masa ke masa.', live: false, soon: 'History Timeline akan dibuka pada tahap berikutnya. Kamu bisa menelusuri peristiwa sejarah secara berurutan.' },
        { id: 'peta', title: 'Peta Interaktif', desc: 'Jelajahi kerajaan dan jalur rempah.', live: false, soon: 'Peta Interaktif akan dibuka pada tahap berikutnya. Kamu bisa menjelajahi lokasi bersejarah langsung di peta.' }
    ];
    const CAT_CHIPS = [{ id: 'ALL', label: 'Semua' }, { id: 'multimedia', label: 'Multimedia' }, { id: 'museum', label: 'Museum' }, { id: 'timeline', label: 'Timeline' }, { id: 'peta', label: 'Peta' }];

    // ---------------------------------------------------------------
    // Status
    // ---------------------------------------------------------------
    const F = { q: '', kelas: 'ALL', cat: 'ALL' };
    const expanded = new Set();
    let items = [];
    let ctxInfo = { jen: 'XI', isXii: false };
    let heroIdx = 0;
    let heroTimer = null;

    function heroHtml(opts) {
        opts = opts || {};
        const slides = SCENES.map((s, i) =>
            '<div class="pd-slide' + (i === 0 ? ' on' : '') + '">' + uniq(s.art()) +
            '<div class="pd-hero-text"><h3>' + esc(s.title) + '</h3><p>' + esc(s.sub) + '</p>' +
            (opts.button ? '<button type="button" class="pd-btn-hero" data-pd="start">Mulai Menjelajah <span aria-hidden="true">\u203A</span></button>' : '') +
            '</div></div>').join('');
        const dots = SCENES.map((_, i) => '<button type="button" class="pd-dot' + (i === 0 ? ' on' : '') + '" data-pd-dot="' + i + '" aria-label="Tampilan ' + (i + 1) + '"></button>').join('');
        return '<div class="pd-hero" data-pd-hero>' + slides + '<div class="pd-dots">' + dots + '</div><span class="pd-ilus" data-pd-ilus>' + esc(SCENES[0].ilus) + '</span></div>';
    }
    function setHero(root, i) {
        const slides = root.querySelectorAll('.pd-hero .pd-slide');
        if (!slides.length) return;
        heroIdx = (i + slides.length) % slides.length;
        slides.forEach((s, k) => s.classList.toggle('on', k === heroIdx));
        root.querySelectorAll('.pd-dot').forEach((d, k) => d.classList.toggle('on', k === heroIdx));
        const il = root.querySelector('[data-pd-ilus]');
        if (il) il.textContent = SCENES[heroIdx].ilus;
    }
    function startHeroTimer() {
        if (heroTimer) clearInterval(heroTimer);
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        heroTimer = setInterval(() => {
            const roots = document.querySelectorAll('.pd[data-pd-root]');
            roots.forEach((r) => { if (r.offsetParent !== null) setHero(r, heroIdx + 1); });
        }, 7000);
    }
    function bindHero(root) {
        root.querySelectorAll('[data-pd-dot]').forEach((d) => d.addEventListener('click', () => { setHero(root, Number(d.getAttribute('data-pd-dot'))); startHeroTimer(); }));
        const hero = root.querySelector('[data-pd-hero]');
        if (hero) {
            hero.addEventListener('mouseenter', () => { if (heroTimer) { clearInterval(heroTimer); heroTimer = null; } });
            hero.addEventListener('mouseleave', startHeroTimer);
        }
        startHeroTimer();
    }

    // ---------------------------------------------------------------
    // Tampilan siswa
    // ---------------------------------------------------------------
    function countFor(cat) { return cat === 'multimedia' ? items.length : 0; }

    function mountStudent() {
        const panel = document.getElementById('s-panel-perpus');
        const list = document.getElementById('perpus-list');
        if (!panel || !list) return null;
        let root = panel.querySelector('[data-pd-root]');
        if (root) return root;

        const summary = document.getElementById('perpus-summary');
        const oldHeader = summary ? summary.closest('.theme-card') : null;
        let noteText = 'Baca sampai waktu minimal terpenuhi, gulir sampai bagian bawah, lalu tekan Selesai untuk mendapat poin. Waktu hanya berjalan saat kamu aktif membaca.';
        if (oldHeader) {
            const p = oldHeader.querySelector('p');
            if (p && p.textContent.trim()) noteText = p.textContent.trim();
        }

        root = document.createElement('div');
        root.className = 'pd';
        root.setAttribute('data-pd-root', '1');
        root.innerHTML =
            '<div class="pd-titlebar"><div class="pd-title">' + BOOK_LOGO + '<h2>PERPUSTAKAAN DIGITAL</h2></div>' +
            '<span class="pd-tagline"><i>\u2605</i> Belajar Sejarah, Menyongsong Masa Depan</span></div>' +
            heroHtml({ button: true }) +
            '<div class="pd-cats" data-pd-cats></div>' +
            '<div class="pd-sec-head" id="pd-koleksi"><h3>' + MUSEUM_SMALL + ' Jelajahi Koleksi</h3><span class="pd-sec-line"></span><span class="pd-summary-slot" data-pd-summary></span></div>' +
            '<div class="pd-toolbar"><div class="pd-search">' + SEARCH_ICO + '<input type="search" data-pd-q placeholder="Cari judul, penulis, atau topik..." autocomplete="off" aria-label="Cari di Perpustakaan Digital"></div>' +
            '<div class="pd-chips" data-pd-kelas></div><div class="pd-chips" data-pd-catchips></div></div>' +
            '<div class="pd-note">' + esc(noteText) + '</div>' +
            '<div data-pd-slot></div>' +
            '<div class="pd-empty" data-pd-soon hidden></div>' +
            '<div class="pd-quote">\u201CSejarah adalah jendela untuk memahami dunia\u201D</div>';
        panel.insertBefore(root, panel.firstChild);

        // pindahkan elemen lama ke tata letak baru (id tetap sama, sehingga render lama tetap bekerja)
        if (summary) { summary.className = 'text-xs font-black theme-muted'; root.querySelector('[data-pd-summary]').appendChild(summary); }
        list.classList.remove('space-y-4');
        list.classList.add('pd-grid');
        root.querySelector('[data-pd-slot]').appendChild(list);
        if (oldHeader) oldHeader.style.display = 'none';

        bindHero(root);
        root.querySelectorAll('[data-pd="start"]').forEach((b) => b.addEventListener('click', () => scrollToCollection(root)));
        root.querySelector('[data-pd-q]').addEventListener('input', (e) => { F.q = e.target.value; applyFilters(root); });
        return root;
    }
    function scrollToCollection(root) {
        const el = root.querySelector('#pd-koleksi');
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function renderCats(root) {
        const box = root.querySelector('[data-pd-cats]');
        box.innerHTML = CATS.map((c) =>
            '<button type="button" class="pd-cat' + (F.cat === c.id ? ' on' : '') + '" data-pd-cat="' + c.id + '">' + ICONS[c.id] +
            '<div class="pd-cat-body"><div class="pd-cat-title">' + esc(c.title) + '</div><div class="pd-cat-desc">' + esc(c.desc) + '</div>' +
            '<span class="pd-cat-state' + (c.live ? '' : ' soon') + '">' + (c.live ? countFor(c.id) + ' konten' : 'Segera') + '</span></div>' +
            '<span class="pd-cat-go" aria-hidden="true">\u203A</span></button>').join('');
        box.querySelectorAll('[data-pd-cat]').forEach((b) => b.addEventListener('click', () => {
            F.cat = F.cat === b.getAttribute('data-pd-cat') ? 'ALL' : b.getAttribute('data-pd-cat');
            renderChips(root); renderCats(root); applyFilters(root); scrollToCollection(root);
        }));
    }
    function renderChips(root) {
        const k = root.querySelector('[data-pd-kelas]');
        k.innerHTML = '<span class="pd-chip-label">Kelas</span>' + [['ALL', 'Semua'], ['X', 'Kelas X'], ['XI', 'Kelas XI']].map((x) =>
            '<button type="button" class="pd-chip' + (F.kelas === x[0] ? ' on' : '') + '" data-pd-k="' + x[0] + '">' + x[1] + '</button>').join('');
        k.querySelectorAll('[data-pd-k]').forEach((b) => b.addEventListener('click', () => { F.kelas = b.getAttribute('data-pd-k'); renderChips(root); applyFilters(root); }));
        const c = root.querySelector('[data-pd-catchips]');
        c.innerHTML = '<span class="pd-chip-label">Kategori</span>' + CAT_CHIPS.map((x) =>
            '<button type="button" class="pd-chip' + (F.cat === x.id ? ' on' : '') + '" data-pd-c="' + x.id + '">' + x.label +
            (x.id === 'ALL' ? '' : '<small>' + countFor(x.id) + '</small>') + '</button>').join('');
        c.querySelectorAll('[data-pd-c]').forEach((b) => b.addEventListener('click', () => { F.cat = b.getAttribute('data-pd-c'); renderChips(root); renderCats(root); applyFilters(root); }));
    }

    function decorateCards(root) {
        const list = document.getElementById('perpus-list');
        if (!list) return;
        const byId = new Map(items.map((it) => [it.id, it]));
        list.querySelectorAll(':scope > [data-book-id]').forEach((card) => {
            if (card.getAttribute('data-pd-done') === '1') return;
            const it = byId.get(card.getAttribute('data-book-id'));
            if (!it) return;
            card.setAttribute('data-pd-done', '1');
            card.classList.add('pd-bcard');
            const head = card.children[0];
            const chapters = card.children[1];
            const jenLabel = it.jenjang === 'ALL' ? 'Kelas X \u2022 XI' : 'Kelas ' + it.jenjang;
            const cv = document.createElement('div');
            cv.className = 'pd-cover';
            cv.innerHTML = uniq(cover(pickCover(it))) + '<span class="pd-badge">Bacaan</span><span class="pd-jen">' + esc(jenLabel) + '</span><span class="pd-ilus">Ilustrasi</span>';
            card.insertBefore(cv, card.firstChild);
            const pct = it.chapters ? Math.round((it.done / it.chapters) * 100) : 0;
            const meta = document.createElement('div');
            meta.className = 'space-y-1.5';
            meta.innerHTML = '<div class="pd-meta"><span>' + it.chapters + ' bab</span><span>\u2248 ' + Math.max(1, Math.round(it.minutes)) + ' menit baca</span><span>' + it.done + '/' + it.chapters + ' selesai</span></div>' +
                '<div class="pd-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><div style="width:' + pct + '%"></div></div>';
            if (head && head.nextSibling) card.insertBefore(meta, head.nextSibling); else card.appendChild(meta);
            if (chapters) {
                chapters.classList.add('pd-chapters');
                const open = expanded.has(it.id);
                chapters.hidden = !open;
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'pd-toggle';
                btn.setAttribute('aria-expanded', open ? 'true' : 'false');
                btn.textContent = open ? 'Sembunyikan bab' : 'Lihat bab (' + it.chapters + ')';
                btn.addEventListener('click', () => {
                    const nowOpen = chapters.hidden;
                    chapters.hidden = !nowOpen;
                    if (nowOpen) expanded.add(it.id); else expanded.delete(it.id);
                    btn.setAttribute('aria-expanded', nowOpen ? 'true' : 'false');
                    btn.textContent = nowOpen ? 'Sembunyikan bab' : 'Lihat bab (' + it.chapters + ')';
                });
                card.insertBefore(btn, chapters);
            }
        });
    }

    function applyFilters(root) {
        const list = document.getElementById('perpus-list');
        const soon = root.querySelector('[data-pd-soon]');
        if (!list || !soon) return;
        const q = F.q.trim().toLowerCase();
        const words = q.split(/\s+/).filter(Boolean);
        const byId = new Map(items.map((it) => [it.id, it]));
        const catActive = CATS.find((c) => c.id === F.cat);
        const showBooks = F.cat === 'ALL' || F.cat === 'multimedia';
        let shown = 0;
        list.querySelectorAll(':scope > [data-book-id]').forEach((card) => {
            const it = byId.get(card.getAttribute('data-book-id'));
            let ok = showBooks && !!it;
            if (ok && F.kelas !== 'ALL') ok = it.jenjang === 'ALL' || it.jenjang === F.kelas;
            if (ok && words.length) { const hay = (it.title + ' ' + it.author + ' ' + it.desc).toLowerCase(); ok = words.every((w) => hay.includes(w)); }
            card.style.display = ok ? '' : 'none';
            if (ok) shown++;
        });
        list.style.display = showBooks ? '' : 'none';
        // pesan kosong
        let msg = '';
        if (!showBooks && catActive) msg = '<b>' + esc(catActive.title) + '</b>' + esc(catActive.soon || '');
        else if (items.length === 0) msg = '';   // pesan bawaan perpustakaan lama ("Belum ada bacaan") sudah tampil
        else if (shown === 0) msg = '<b>Tidak ada yang cocok</b>Coba kata kunci lain, atau ubah filter kelas dan kategori.';
        soon.hidden = !msg;
        soon.innerHTML = msg;
    }

    function afterStudentRender(ctx) {
        try {
            items = Array.isArray(ctx && ctx.books) ? ctx.books : [];
            ctxInfo = { jen: ctx && ctx.jen, isXii: !!(ctx && ctx.isXii) };
            const root = mountStudent();
            if (!root) return;
            renderChips(root);
            renderCats(root);
            decorateCards(root);
            applyFilters(root);
        } catch (e) { if (window.console) console.warn('PerpusDigital:', e); }
    }

    // ---------------------------------------------------------------
    // Tampilan guru (kepala halaman di tab Perpustakaan Digital)
    // ---------------------------------------------------------------
    function afterTeacherRender(ctx) {
        try {
            const panel = document.getElementById('g-panel-bacaan');
            if (!panel) return;
            let root = panel.querySelector('[data-pd-teacher]');
            const total = ctx && Number(ctx.total) || 0;
            if (!root) {
                root = document.createElement('div');
                root.className = 'pd pd-teacher';
                root.setAttribute('data-pd-teacher', '1');
                root.setAttribute('data-pd-root', '1');
                root.innerHTML =
                    '<div class="pd-titlebar"><div class="pd-title">' + BOOK_LOGO + '<h2>PERPUSTAKAAN DIGITAL</h2></div><span class="pd-tagline"><i>\u2605</i> Tampilan guru</span></div>' +
                    heroHtml({ button: false }) +
                    '<div class="pd-cats" data-pd-tcats></div>' +
                    '<div class="pd-studio">' + STUDIO_ICO + '<div><b>AI CONTENT STUDIO</b><p>Buat materi, museum, timeline, peta, dan kuis dengan bantuan AI. Khusus guru.</p></div><span class="tag">Segera hadir</span></div>' +
                    '<p class="pd-note" style="margin-top:.75rem">Tahap ini mengubah tampilan dan navigasi saja. Pengelolaan bacaan di bawah ini tetap sama seperti sebelumnya, dan siswa melihat bacaan Bapak lewat tampilan Perpustakaan Digital yang baru.</p>';
                panel.insertBefore(root, panel.firstChild);
                bindHero(root);
            }
            const cats = root.querySelector('[data-pd-tcats]');
            cats.innerHTML = CATS.map((c) =>
                '<div class="pd-cat" style="cursor:default">' + ICONS[c.id] + '<div class="pd-cat-body"><div class="pd-cat-title">' + esc(c.title) + '</div><div class="pd-cat-desc">' + esc(c.desc) + '</div>' +
                '<span class="pd-cat-state' + (c.live ? '' : ' soon') + '">' + (c.live ? total + ' bacaan' : 'Segera') + '</span></div></div>').join('');
        } catch (e) { if (window.console) console.warn('PerpusDigital:', e); }
    }

    window.PerpusDigital = { afterStudentRender: afterStudentRender, afterTeacherRender: afterTeacherRender, version: 'A1' };
})();

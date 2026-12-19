/* ==========================================================
   PERPUSTAKAAN DIGITAL - MY SEJARAH
   Tahap A: tampilan & navigasi
   Tahap B: Multimedia Library + Virtual History Museum + editor manual guru
   Tahap C: Timeline + Peta (modul terpisah: perpustakaan-timeline.js/.css/-data.js)
   Tahap D: konten awal bawaan (perpustakaan-konten.js): 12 materi + 3 museum, terbit otomatis
   Tahap E: AI Content Studio (perpustakaan-studio.js + studio-perantara.gs), hasil selalu draf
   Modul ini TIDAK mengubah sistem bacaan lama (state.books, readProgress, pembaca bab, poin).
   Jika file ini gagal dimuat, perpustakaan lama tetap berjalan normal.
   Data baru: state.libraryContent (data ringkas, ikut sinkronisasi lama)
              libraryBody/{id}      (isi besar, dimuat saat dibuka)
              libraryProgress/{username}/{id} (tanda sudah dilihat)
   ========================================================== */
(function () {
    'use strict';

    function esc(s) {
        return String(s === null || s === undefined ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function asArr(v) {
        if (Array.isArray(v)) return v.filter((x) => x !== null && x !== undefined);
        if (v && typeof v === 'object') return Object.keys(v).sort((a, b) => Number(a) - Number(b)).map((k) => v[k]).filter((x) => x !== null && x !== undefined);
        return [];
    }
    function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
    // ID gradien SVG dibuat unik agar tidak bentrok antar-SVG (gradien gagal tampil jika ID kembar dan salah satunya tersembunyi)
    let uidCounter = 0;
    function uniq(svg) {
        const n = ++uidCounter;
        return String(svg)
            .replace(/id="((?:pd|cv)[A-Za-z0-9]+)"/g, 'id="$1_' + n + '"')
            .replace(/url\(#((?:pd|cv)[A-Za-z0-9]+)\)/g, 'url(#$1_' + n + ')');
    }
    function safeUrl(u) {
        try { const x = new URL(String(u || '').trim()); return x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; }
    }
    function ytId(url) {
        const u = String(url || '').trim();
        if (!u) return '';
        const m = u.match(/^https:\/\/(?:www\.|m\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([A-Za-z0-9_-]{11})/) ||
            u.match(/^https:\/\/youtu\.be\/([A-Za-z0-9_-]{11})/) ||
            u.match(/^https:\/\/(?:www\.)?youtube\.com\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
        return m ? m[1] : '';
    }
    function inline(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
    // Teks biasa -> HTML aman (paragraf, "## subjudul", daftar "- ", **tebal**). Semua teks di-escape dulu.
    function rich(text) {
        const lines = String(text || '').replace(/\r/g, '').split('\n');
        let html = '';
        let para = [];
        let list = [];
        const flushP = () => { if (para.length) { html += '<p>' + inline(para.join(' ')) + '</p>'; para = []; } };
        const flushL = () => { if (list.length) { html += '<ul>' + list.map((x) => '<li>' + inline(x) + '</li>').join('') + '</ul>'; list = []; } };
        lines.forEach((raw) => {
            const l = raw.trim();
            if (!l) { flushP(); flushL(); return; }
            if (l.indexOf('## ') === 0) { flushP(); flushL(); html += '<h4>' + inline(l.slice(3)) + '</h4>'; return; }
            if (/^[-*] /.test(l)) { flushP(); list.push(l.slice(2)); return; }
            flushL();
            para.push(l);
        });
        flushP(); flushL();
        return html;
    }
    function fmtDate(ms) {
        if (!ms) return '';
        const d = new Date(Number(ms));
        if (Number.isNaN(d.getTime())) return '';
        return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][d.getMonth()] + ' ' + d.getFullYear();
    }

    // ---------------------------------------------------------------
    // Data tetap
    // ---------------------------------------------------------------
    const PERIODS = [
        { id: 'praaksara', label: 'Masa Praaksara' },
        { id: 'hindu-buddha', label: 'Hindu-Buddha' },
        { id: 'islam', label: 'Islam di Indonesia' },
        { id: 'rempah', label: 'Jalur Rempah' },
        { id: 'kolonial', label: 'Kolonialisme' },
        { id: 'pergerakan', label: 'Pergerakan Nasional' },
        { id: 'jepang', label: 'Pendudukan Jepang' },
        { id: 'kemerdekaan', label: 'Kemerdekaan Indonesia' },
        { id: 'reformasi', label: 'Masa Reformasi' }
    ];
    const MM_TYPES = [
        { id: 'artikel', label: 'Artikel', ico: '\uD83D\uDCF0' },
        { id: 'video', label: 'Video', ico: '\uD83C\uDFAC' },
        { id: 'dokumenter', label: 'Dokumenter', ico: '\uD83C\uDF9E\uFE0F' },
        { id: 'audio', label: 'Audio', ico: '\uD83C\uDFA7' },
        { id: 'podcast', label: 'Podcast', ico: '\uD83C\uDF99\uFE0F' },
        { id: 'infografis', label: 'Infografis', ico: '\uD83D\uDCCA' },
        { id: 'rangkuman', label: 'Rangkuman', ico: '\uD83D\uDCDD' }
    ];
    const TYPE_GROUPS = { audio: ['audio', 'podcast'], video: ['video', 'dokumenter'] };
    function periodLabel(id) { const p = PERIODS.find((x) => x.id === id); return p ? p.label : ''; }
    function typeInfo(m) {
        if (m.section === 'museum') return { label: 'Museum', ico: '\uD83C\uDFDB\uFE0F' };
        const t = MM_TYPES.find((x) => x.id === m.type);
        return t || { label: 'Konten', ico: '\uD83D\uDCDA' };
    }

    // ---------------------------------------------------------------
    // Ilustrasi SVG (semua berupa ilustrasi buatan, bukan foto asli)
    // ---------------------------------------------------------------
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
        [[352, 600, 30], [324, 520, 28], [298, 440, 26], [274, 360, 24]].forEach((d) => { tiers += '<rect x="' + (cx - d[1] / 2) + '" y="' + d[0] + '" width="' + d[1] + '" height="' + d[2] + '" rx="3"/>'; });
        const stupas = stupaRow(cx, 270, 15, 22, 1) + stupaRow(cx, 246, 11, 22, 1) + stupaRow(cx, 224, 7, 22, 1);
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
        if (kind === 0) {
            return base + '<defs><linearGradient id="cv0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset=".6" stop-color="#c2652b"/><stop offset="1" stop-color="#f6c76b"/></linearGradient></defs><rect width="400" height="160" fill="url(#cv0)"/><circle cx="300" cy="100" r="30" fill="#fff0b8" opacity=".9"/>' +
                '<g fill="#2a1409"><rect x="110" y="128" width="180" height="22"/><rect x="130" y="108" width="140" height="20"/><rect x="150" y="90" width="100" height="18"/><rect x="170" y="74" width="60" height="16"/><path d="M180,74 Q180,40 200,40 Q220,40 220,74Z"/><rect x="198" y="22" width="4" height="20"/><rect y="148" width="400" height="12"/></g></svg>';
        }
        if (kind === 1) {
            return base + '<defs><linearGradient id="cv1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17476b"/><stop offset=".6" stop-color="#e9a15c"/><stop offset="1" stop-color="#fbd38d"/></linearGradient></defs><rect width="400" height="160" fill="url(#cv1)"/><rect y="112" width="400" height="48" fill="#0f3a58"/>' +
                '<path d="M120,118 L290,118 Q278,142 250,146 L160,146 Q132,142 120,118Z" fill="#4a2410"/><rect x="202" y="40" width="4" height="78" fill="#3b1c0c"/><path d="M206,46 L270,114 L206,114Z" fill="#f5e6c8"/><path d="M202,60 L150,114 L202,114Z" fill="#ead3a2"/></svg>';
        }
        if (kind === 2) {
            return base + '<rect width="400" height="160" fill="#7a4a24"/><rect y="100" width="400" height="60" fill="#5c3517"/>' +
                '<g fill="#2b1409"><circle cx="150" cy="96" r="22"/><circle cx="196" cy="108" r="18"/><circle cx="240" cy="94" r="24"/><circle cx="290" cy="110" r="16"/></g>' +
                '<g fill="#e8c27a"><circle cx="150" cy="92" r="8"/><circle cx="240" cy="90" r="9"/></g><path d="M80,70 Q120,20 170,52 Q130,86 80,70Z" fill="#3f7a3a"/><path d="M300,60 Q340,14 372,50 Q340,80 300,60Z" fill="#2f6b34"/></svg>';
        }
        if (kind === 3) {
            return base + '<defs><linearGradient id="cv3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1b4d"/><stop offset="1" stop-color="#d9946a"/></linearGradient></defs><rect width="400" height="160" fill="url(#cv3)"/>' +
                '<path d="M160,160 L160,50 Q160,22 200,22 Q240,22 240,50 L240,160Z" fill="#9a9285"/><g fill="#5b5448"><rect x="174" y="52" width="52" height="5" rx="2"/><rect x="174" y="66" width="40" height="5" rx="2"/><rect x="174" y="80" width="52" height="5" rx="2"/><rect x="174" y="94" width="34" height="5" rx="2"/><rect x="174" y="108" width="48" height="5" rx="2"/></g><rect y="148" width="400" height="12" fill="#1f1a2e"/></svg>';
        }
        return base + '<rect width="400" height="160" fill="#c9a46a"/><rect x="90" y="30" width="220" height="100" rx="8" fill="#f4e4bd" stroke="#8a5a2b" stroke-width="4"/><g fill="#8a5a2b"><rect x="114" y="54" width="170" height="5" rx="2"/><rect x="114" y="70" width="140" height="5" rx="2"/><rect x="114" y="86" width="160" height="5" rx="2"/><rect x="114" y="102" width="110" height="5" rx="2"/></g><rect x="80" y="26" width="16" height="108" rx="8" fill="#8a5a2b"/><rect x="304" y="26" width="16" height="108" rx="8" fill="#8a5a2b"/></svg>';
    }
    function pickCover(it) {
        const t = ((it.title || '') + ' ' + (it.desc || '')).toLowerCase();
        const has = (arr) => arr.some((w) => t.includes(w));
        if (has(['rempah', 'cengkeh', 'pala ', 'lada', 'komoditas'])) return 2;
        if (has(['kapal', 'pelayaran', 'maritim', 'pelaut', 'laut', 'dagang', 'perdagangan', 'pelabuhan', 'samudra', 'bahari'])) return 1;
        if (has(['prasasti', 'aksara', 'yupa', 'inskripsi', 'batu bertulis'])) return 3;
        if (has(['candi', 'borobudur', 'prambanan', 'hindu', 'buddha', 'budha', 'majapahit', 'sriwijaya', 'mataram', 'kerajaan', 'kutai', 'tarumanegara'])) return 0;
        if (has(['naskah', 'kitab', 'serat', 'babad', 'manuskrip', 'dokumen', 'arsip', 'piagam', 'proklamasi'])) return 4;
        return hashStr((it.title || '') + (it.id || '')) % 5;
    }

    // Ilustrasi benda/artefak untuk koleksi museum (ilustrasi buatan, bukan foto asli)
    const ART = {
        arca: { label: 'Arca / patung', svg: '<g><rect x="50" y="160" width="100" height="18" rx="3" fill="#6b5b4a"/><path d="M62,160 L72,100 Q100,86 128,100 L138,160Z" fill="#8c7b66"/><circle cx="100" cy="78" r="20" fill="#9a8873"/><path d="M82,62 L100,30 L118,62Z" fill="#7a6a56"/><circle cx="100" cy="78" r="30" fill="none" stroke="#c9962b" stroke-width="3" opacity=".7"/><path d="M62,118 q-18,10 -10,30 M138,118 q18,10 10,30" stroke="#7a6a56" stroke-width="8" fill="none" stroke-linecap="round"/></g>' },
        candi: { label: 'Candi', svg: '<g fill="#7d6b57"><rect x="38" y="156" width="124" height="20"/><rect x="52" y="136" width="96" height="20"/><rect x="66" y="118" width="68" height="18"/><rect x="80" y="102" width="40" height="16"/><path d="M84,102 Q84,70 100,70 Q116,70 116,102Z" fill="#8c7a64"/><rect x="98" y="52" width="4" height="20"/></g>' },
        prasasti: { label: 'Prasasti', svg: '<g><path d="M62,176 L62,60 Q62,28 100,28 Q138,28 138,60 L138,176Z" fill="#8c8479"/><g fill="#4f493f"><rect x="74" y="58" width="52" height="5" rx="2"/><rect x="74" y="72" width="40" height="5" rx="2"/><rect x="74" y="86" width="52" height="5" rx="2"/><rect x="74" y="100" width="34" height="5" rx="2"/><rect x="74" y="114" width="46" height="5" rx="2"/><rect x="74" y="128" width="30" height="5" rx="2"/></g></g>' },
        kapak: { label: 'Kapak batu', svg: '<g><rect x="96" y="40" width="10" height="130" rx="4" transform="rotate(25 100 100)" fill="#7a4a24"/><path d="M60,70 L112,52 L124,96 L72,112Z" fill="#8c8479" stroke="#5b5448" stroke-width="3"/><path d="M72,112 L124,96" stroke="#d9d2c4" stroke-width="3"/></g>' },
        gerabah: { label: 'Gerabah', svg: '<g><path d="M70,62 Q58,90 62,128 Q66,168 100,170 Q134,168 138,128 Q142,90 130,62Z" fill="#b5653a"/><rect x="74" y="50" width="52" height="14" rx="5" fill="#a0552e"/><path d="M62,112 q38,16 76,0" stroke="#f1d29a" stroke-width="4" fill="none"/><path d="M64,132 q36,14 72,0" stroke="#f1d29a" stroke-width="3" fill="none"/></g>' },
        keris: { label: 'Keris', svg: '<g><path d="M100,26 q10,14 0,26 q-10,14 0,26 q10,14 0,26 q-10,14 0,26 q10,12 0,22 L100,160 L94,128 q-8,-12 0,-24 q8,-12 0,-24 q-8,-12 0,-24 q8,-12 0,-24Z" fill="#b9bcc2" stroke="#6b6f78" stroke-width="2"/><rect x="82" y="158" width="36" height="10" rx="3" fill="#c9962b"/><rect x="92" y="166" width="16" height="22" rx="5" fill="#5c3a1c"/></g>' },
        naskah: { label: 'Naskah / gulungan', svg: '<g><rect x="46" y="54" width="108" height="100" rx="6" fill="#f2e2ba" stroke="#8a5a2b" stroke-width="4"/><g fill="#8a5a2b"><rect x="60" y="76" width="80" height="5" rx="2"/><rect x="60" y="92" width="66" height="5" rx="2"/><rect x="60" y="108" width="78" height="5" rx="2"/><rect x="60" y="124" width="52" height="5" rx="2"/></g><rect x="38" y="48" width="12" height="112" rx="6" fill="#8a5a2b"/><rect x="150" y="48" width="12" height="112" rx="6" fill="#8a5a2b"/></g>' },
        kapal: { label: 'Kapal layar', svg: '<g><path d="M40,138 L160,138 Q152,162 130,166 L70,166 Q48,162 40,138Z" fill="#5b3318"/><rect x="98" y="36" width="4" height="102" fill="#3b1c0c"/><path d="M102,42 L150,132 L102,132Z" fill="#f1e1bd"/><path d="M98,58 L58,132 L98,132Z" fill="#e3cd9b"/><path d="M102,36 L124,44 L102,52Z" fill="#b91c1c"/><path d="M30,176 q20,-8 40,0 t40,0 t40,0 t40,0" stroke="#2d6a8f" stroke-width="4" fill="none"/></g>' },
        meriam: { label: 'Meriam', svg: '<g><path d="M44,96 L132,84 L140,112 L48,124Z" fill="#4a4d55"/><rect x="126" y="82" width="22" height="34" rx="6" fill="#3a3c43"/><circle cx="90" cy="144" r="24" fill="#7a4a24" stroke="#3b1c0c" stroke-width="5"/><circle cx="90" cy="144" r="6" fill="#3b1c0c"/><path d="M90,120 L90,168 M66,144 L114,144" stroke="#3b1c0c" stroke-width="3"/><rect x="60" y="120" width="60" height="10" fill="#5b3318"/></g>' },
        koin: { label: 'Koin / mata uang', svg: '<g><circle cx="100" cy="100" r="58" fill="#c9962b" stroke="#8a6414" stroke-width="5"/><circle cx="100" cy="100" r="44" fill="none" stroke="#8a6414" stroke-width="3"/><rect x="86" y="86" width="28" height="28" fill="#f5e6c8" stroke="#8a6414" stroke-width="3"/><g fill="#8a6414"><rect x="94" y="46" width="12" height="8" rx="2"/><rect x="94" y="146" width="12" height="8" rx="2"/><rect x="46" y="94" width="8" height="12" rx="2"/><rect x="146" y="94" width="8" height="12" rx="2"/></g></g>' },
        bendera: { label: 'Bendera', svg: '<g><rect x="52" y="26" width="8" height="152" rx="3" fill="#6b5b4a"/><circle cx="56" cy="24" r="8" fill="#c9962b"/><path d="M60,38 q36,-14 72,0 t40,0 L172,86 q-36,12 -72,0 t-40,0Z" fill="#dc2626"/><path d="M60,86 q36,-12 72,0 t40,0 L172,134 q-36,12 -72,0 t-40,0Z" fill="#f8fafc" stroke="#d6dbe3" stroke-width="2"/></g>' },
        radio: { label: 'Radio kuno', svg: '<g><rect x="40" y="76" width="120" height="86" rx="12" fill="#6b3f1f"/><rect x="50" y="86" width="62" height="54" rx="6" fill="#d9b26a"/><g stroke="#6b3f1f" stroke-width="2"><path d="M58,98 h46 M58,108 h46 M58,118 h46 M58,128 h46"/></g><circle cx="132" cy="104" r="12" fill="#c9962b" stroke="#3b1c0c" stroke-width="3"/><circle cx="132" cy="136" r="9" fill="#c9962b" stroke="#3b1c0c" stroke-width="3"/><path d="M70,76 L58,34 M130,76 L146,38" stroke="#3b3b3b" stroke-width="4" stroke-linecap="round"/></g>' }
    };
    function artSvg(kind) {
        const a = ART[kind] || ART.arca;
        return '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustrasi ' + esc(a.label) + '">' + a.svg + '</svg>';
    }

    const ICONS = {
        kamus: '<svg class="pd-cat-ico" viewBox="0 0 64 64" aria-hidden="true"><rect x="12" y="6" width="40" height="52" rx="5" fill="#7c2d12"/><rect x="17" y="6" width="31" height="48" rx="3" fill="#f3dfa8"/><text x="32" y="37" text-anchor="middle" font-family="Georgia,serif" font-weight="800" font-size="22" fill="#7c2d12">Aa</text></svg>',
        video: '<svg class="pd-cat-ico" viewBox="0 0 64 64" aria-hidden="true"><rect x="18" y="4" width="28" height="56" rx="6" fill="#7c2d12"/><rect x="22" y="10" width="20" height="40" rx="2" fill="#f3dfa8"/><path d="M29 22 L29 38 L41 30Z" fill="#9a3412"/><circle cx="32" cy="55" r="2" fill="#f3dfa8"/></svg>',
        atlas: '<svg class="pd-cat-ico" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="24" fill="#f3dfa8" stroke="#7c2d12" stroke-width="3"/><path d="M8 32H56M32 8C22 20 22 44 32 56M32 8C42 20 42 44 32 56" stroke="#7c2d12" stroke-width="2.5" fill="none"/><circle cx="43" cy="24" r="4.5" fill="#c8102e"/></svg>',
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
        { id: 'video', title: 'Video Sejarah', desc: 'Tonton video singkat, geser seperti di media sosial.', live: false, ext: true, soon: 'Video Sejarah akan segera hadir.' },
        { id: 'multimedia', title: 'Novel & Bacaan', desc: 'Novel dan buku bab, dapat poin membaca.', live: true },
        { id: 'kamus', title: 'Kamus Sejarah', desc: 'Cari arti istilah sejarah.', live: false, ext: true, soon: 'Kamus Sejarah akan segera hadir.' },
        { id: 'timeline', title: 'Garis Waktu', desc: 'Peristiwa berurutan dari masa ke masa.', live: false, ext: true, soon: 'Garis Waktu akan segera hadir.' },
        { id: 'peta', title: 'Peta', desc: 'Cari tempat terjadinya peristiwa.', live: false, ext: true, soon: 'Peta akan segera hadir.' },
        { id: 'atlas', title: 'Atlas Sejarah', desc: 'Geser tahun, lihat kerajaan pada masanya.', live: false, ext: true, soon: 'Atlas Sejarah akan segera hadir.' }
    ];

    // Tahap C: kartu Timeline & Peta aktif bila modul perpustakaan-timeline.js termuat
    function isLive(c) { return !!(c.live || (c.ext && window.PerpusTahapC)); }
    function countLabel(c) {
        if (c.ext && window.PerpusTahapC) return window.PerpusTahapC.count(c.id) + ({ peta: ' lokasi', video: ' video', atlas: ' kerajaan', kamus: ' istilah' }[c.id] || ' peristiwa');
        return countFor(c.id) + ' konten';
    }

    // ---------------------------------------------------------------
    // Jembatan ke index.html (data & penyimpanan) + REST Firebase
    // ---------------------------------------------------------------
    function BR() { return window.PerpusBridge || null; }
    function appState() { const b = BR(); return b ? b.state() : null; }
    function toast(m) { const b = BR(); if (b && b.toast) b.toast(m); }
    // Tahap D: konten awal bawaan (perpustakaan-konten.js). Data ringkas disuntikkan bila belum ada;
    // isi lengkap dibaca dari file bawaan bila belum ada di Firebase.
    const seededMaps = new WeakSet();
    function seedList() { const s = window.PerpusSeedContent; return s && Array.isArray(s.items) ? s.items : []; }
    function seedBody(id) { const it = seedList().find((x) => x.meta && x.meta.id === id); return it ? it.body : null; }
    function contentMap() {
        const st = appState();
        if (!st) return {};
        if (!st.libraryContent || typeof st.libraryContent !== 'object') st.libraryContent = {};
        const map = st.libraryContent;
        if (!seededMaps.has(map)) {
            seededMaps.add(map);
            seedList().forEach((it) => { if (it.meta && !map[it.meta.id]) map[it.meta.id] = Object.assign({}, it.meta); });
        }
        return map;
    }
    function contentList() {
        const m = contentMap();
        return Object.keys(m).map((k) => m[k]).filter((x) => x && typeof x === 'object' && x.id);
    }
    function sessionInfo() { const b = BR(); return b ? b.session() : null; }
    function restBase() { const b = BR(); return b && b.restBase ? b.restBase() : ''; }
    async function rest(method, path, body) {
        const base = restBase();
        if (!base) throw new Error('nocloud');
        const res = await fetch(base + '/' + path + '.json', {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: body === undefined ? undefined : JSON.stringify(body),
            cache: 'no-store'
        });
        if (!res.ok) throw new Error('http');
        return method === 'GET' ? res.json() : null;
    }
    const bodyCache = new Map();
    function normBody(b) {
        b = b && typeof b === 'object' ? b : {};
        return {
            intro: b.intro || '', text: b.text || '', video: b.video || '', script: b.script || '',
            media: asArr(b.media).filter((x) => x && typeof x === 'object'),
            refs: asArr(b.refs).map((x) => String(x)),
            items: asArr(b.items).filter((x) => x && typeof x === 'object').map((it) => Object.assign({}, it, { refs: asArr(it.refs).map((x) => String(x)) }))
        };
    }
    async function loadBody(id, force) {
        if (!force && bodyCache.has(id)) return bodyCache.get(id);
        let d = null;
        try { d = await rest('GET', 'libraryBody/' + encodeURIComponent(id)); }
        catch (e) { if (!seedBody(id)) throw e; }
        if ((d === null || typeof d !== 'object') && seedBody(id)) d = seedBody(id);
        const b = normBody(d);
        bodyCache.set(id, b);
        return b;
    }
    // tanda "sudah dilihat" siswa (libraryProgress/{username}/{id})
    let seenSet = null;
    let seenUser = '';
    async function loadSeen() {
        const s = sessionInfo();
        if (!s || s.role !== 'siswa' || !restBase()) return;
        if (seenSet && seenUser === s.username) return;
        seenSet = new Set();
        seenUser = s.username;
        try {
            const d = await rest('GET', 'libraryProgress/' + encodeURIComponent(s.username));
            if (d && typeof d === 'object') Object.keys(d).forEach((k) => seenSet.add(k));
        } catch (e) { /* abaikan */ }
    }
    async function markSeen(id) {
        const s = sessionInfo();
        if (!s || s.role !== 'siswa' || !restBase()) return;
        if (!seenSet || seenUser !== s.username) { seenSet = new Set(); seenUser = s.username; }
        if (seenSet.has(id)) return;
        seenSet.add(id);
        try { await rest('PATCH', 'libraryProgress/' + encodeURIComponent(s.username), { [id]: Date.now() }); } catch (e) { /* abaikan */ }
        if (typeof refreshStudentCards === 'function') refreshStudentCards();
    }

    // ---------------------------------------------------------------
    // Audio narasi (Web Speech API / SpeechSynthesis, gratis, tanpa API key)
    // ---------------------------------------------------------------
    const Speech = (function () {
        let chunks = [];
        let idx = 0;
        let st = 'stop';
        let rate = 0.9;          // sedikit pelan supaya jelas untuk anak
        let token = 0;
        let onChange = null;
        let voiceName = '';
        let issue = '';
        function supported() { return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window; }
        function allVoices() { try { return window.speechSynthesis.getVoices() || []; } catch (e) { return []; } }
        function idVoices() { return allVoices().filter((v) => /^id([-_]|$)/i.test(v.lang || '') || /indonesia/i.test(v.name || '')); }
        // Skor suara: utamakan suara Indonesia yang natural/online dan lembut
        function score(v) {
            const n = String(v.name || '').toLowerCase();
            let s = 0;
            if (/natural|online/.test(n)) s += 50;
            if (/google/.test(n)) s += 40;
            if (/gadis|damayanti|female|perempuan|wanita/.test(n)) s += 20;
            if (/ardi|andika|male/.test(n)) s += 5;
            if (v.localService) s += 3;
            if (/^id[-_]id$/i.test(v.lang || '')) s += 2;
            return s;
        }
        function sorted() { return idVoices().sort((a, b) => score(b) - score(a)); }
        function pick() {
            const l = sorted();
            if (voiceName) { const f = l.find((v) => v.name === voiceName); if (f) return f; }
            return l[0] || null;
        }
        function whenReady(cb) {
            if (!supported() || allVoices().length) { cb(); return; }
            let done = false;
            const fin = () => { if (!done) { done = true; cb(); } };
            try { window.speechSynthesis.addEventListener('voiceschanged', fin, { once: true }); } catch (e) { /* abaikan */ }
            setTimeout(fin, 1500);
        }
        // Bersihkan tanda penulisan agar tidak ikut dibacakan
        function clean(t) {
            return String(t || '').replace(/\r/g, '')
                .replace(/^#{1,6}\s*(.+)$/gm, '$1.')
                .replace(/^\s*[-*\u2022]\s+/gm, '')
                .replace(/\*\*|__|`/g, '')
                .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
                .replace(/https?:\/\/\S+/g, '')
                .replace(/\bdr\.\s/gi, 'dokter ').replace(/\bIr\.\s/g, 'Insinyur ').replace(/\bK\.H\.\s/g, 'Kiai Haji ')
                .replace(/\bW\.R\.\s/g, 'W R ').replace(/\bH\.O\.S\.\s/g, 'H O S ').replace(/\bA\.H\.\s/g, 'A H ').replace(/\bC\.Th\.\s/g, 'C Th ')
                .replace(/(\d)\s*[\u2013\u2014-]\s*(\d)/g, '$1 sampai $2')
                .replace(/\s*\n+\s*/g, '. ')
                .replace(/\.\s*\.+/g, '.')
                .replace(/\s+/g, ' ').trim();
        }
        function split(text) {
            const c = clean(text);
            if (!c) return [];
            const parts = c.match(/[^.!?;:]+[.!?;:]*/g) || [c];
            const out = [];
            let cur = '';
            parts.forEach((p) => {
                if ((cur + p).length > 160 && cur) { out.push(cur.trim()); cur = p; } else cur += p;
            });
            if (cur.trim()) out.push(cur.trim());
            const fin = [];
            out.forEach((o) => { if (o.length <= 200) fin.push(o); else { for (let i = 0; i < o.length; i += 180) fin.push(o.slice(i, i + 180)); } });
            return fin;
        }
        function notify() { if (onChange) onChange(st); }
        function next(my) {
            if (my !== token) return;
            if (idx >= chunks.length) { st = 'stop'; notify(); return; }
            const v = pick();
            if (!v) { issue = 'novoice'; st = 'stop'; notify(); return; }
            const u = new window.SpeechSynthesisUtterance(chunks[idx]);
            u.voice = v;
            u.lang = v.lang || 'id-ID';
            u.rate = rate;
            u.pitch = 1.05;
            u.volume = 1;
            u.onend = () => { if (my === token && st === 'play') { idx++; next(my); } };
            u.onerror = () => { if (my === token && st === 'play') { idx++; next(my); } };
            window.speechSynthesis.speak(u);
        }
        return {
            supported: supported,
            state: () => st,
            issue: () => issue,
            voices: () => sorted(),
            hasId: () => idVoices().length > 0,
            ready: whenReady,
            setVoice: function (n) { voiceName = n || ''; if (supported() && st === 'play') { const my = ++token; window.speechSynthesis.cancel(); next(my); } },
            bind: (fn) => { onChange = fn; },
            play: function (text) {
                if (!supported()) return false;
                this.stop();
                chunks = split(text);
                if (!chunks.length) return false;
                issue = '';
                const my = ++token;
                whenReady(() => {
                    if (my !== token) return;
                    if (!pick()) { issue = 'novoice'; st = 'stop'; notify(); return; }
                    idx = 0; st = 'play'; next(my); notify();
                });
                return true;
            },
            pause: function () { if (supported() && st === 'play') { window.speechSynthesis.pause(); st = 'pause'; notify(); } },
            resume: function () { if (supported() && st === 'pause') { window.speechSynthesis.resume(); st = 'play'; notify(); } },
            stop: function () { token++; st = 'stop'; idx = 0; if (supported()) { try { window.speechSynthesis.cancel(); } catch (e) { /* abaikan */ } } notify(); },
            setRate: function (r) {
                rate = Number(r) || 0.9;
                if (supported() && st === 'play') { const my = ++token; window.speechSynthesis.cancel(); next(my); }
            }
        };
    })();

    const NOVOICE_MSG = 'Perangkat ini belum punya suara Bahasa Indonesia. Buka Pengaturan > Bahasa > Teks-ke-ucapan (Text-to-speech), lalu pasang atau pilih suara Indonesia. Di komputer, coba Chrome atau Edge terbaru.';
    function audioPanelHtml() {
        if (!Speech.supported()) return '<div class="pd-audio pd-audio-off"><b>\uD83C\uDFA7 Narasi audio</b><span>Browser ini belum mendukung suara otomatis. Coba Chrome atau Edge terbaru.</span></div>';
        return '<div class="pd-audio" data-pd-audio><b>\uD83C\uDFA7 Dengarkan narasi</b>' +
            '<div class="pd-audio-btns"><button type="button" data-pd-a="play">\u25B6 Putar</button><button type="button" data-pd-a="pause">\u23F8 Jeda</button><button type="button" data-pd-a="resume">\u23EF Lanjut</button><button type="button" data-pd-a="stop">\u23F9 Berhenti</button></div>' +
            '<div class="pd-audio-opts"><label>Kecepatan <select data-pd-a="rate"><option value="0.75">Pelan</option><option value="0.9" selected>Normal</option><option value="1.1">Cepat</option></select></label>' +
            '<label class="pd-voice" data-pd-voicewrap hidden>Suara <select data-pd-a="voice"></select></label></div>' +
            '<span class="pd-audio-status" data-pd-astatus>Siap diputar</span></div>';
    }
    function bindAudio(scope, getText) {
        const box = scope.querySelector('[data-pd-audio]');
        if (!box) return;
        const status = box.querySelector('[data-pd-astatus]');
        const setStatus = (s) => {
            if (!status) return;
            if (Speech.issue() === 'novoice') status.textContent = NOVOICE_MSG;
            else status.textContent = s === 'play' ? 'Sedang diputar...' : s === 'pause' ? 'Dijeda' : 'Siap diputar';
        };
        Speech.bind(setStatus);
        Speech.ready(() => {
            const vs = Speech.voices();
            if (!vs.length) { if (status) status.textContent = NOVOICE_MSG; return; }
            const sel = box.querySelector('[data-pd-a="voice"]');
            const wrap = box.querySelector('[data-pd-voicewrap]');
            if (sel && wrap && vs.length > 1) {
                sel.innerHTML = vs.map((v) => '<option value="' + esc(v.name) + '">' + esc(String(v.name).replace(/^Microsoft\s+|\s*-\s*Indonesian.*$/gi, '')) + '</option>').join('');
                wrap.hidden = false;
            }
        });
        box.querySelectorAll('[data-pd-a]').forEach((el) => {
            const a = el.getAttribute('data-pd-a');
            if (a === 'rate') el.addEventListener('change', () => Speech.setRate(el.value));
            else if (a === 'voice') el.addEventListener('change', () => Speech.setVoice(el.value));
            else el.addEventListener('click', () => {
                if (a === 'play') { const t = getText(); if (!Speech.play(t)) toast('Tidak ada teks narasi untuk dibacakan.'); }
                else if (a === 'pause') Speech.pause();
                else if (a === 'resume') Speech.resume();
                else if (a === 'stop') Speech.stop();
            });
        });
    }

    // ---------------------------------------------------------------
    // Penampil konten (modal): multimedia & museum
    // ---------------------------------------------------------------
    function coverHtml(m) {
        const url = safeUrl(m.coverUrl);
        if (url) {
            const lbl = m.coverLabel === 'dokumentasi' ? 'Dokumentasi' : 'Ilustrasi';
            return '<img src="' + esc(url) + '" alt="' + esc(m.title) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'">' +
                '<span class="pd-ilus">' + lbl + (m.coverCredit ? ' \u2022 ' + esc(m.coverCredit) : '') + '</span>';
        }
        const k = (m.cover === undefined || m.cover === 'auto' || m.cover === '' || m.cover === null) ? pickCover(m) : Number(m.cover);
        return uniq(cover(Number.isNaN(k) ? 0 : k)) + '<span class="pd-ilus">Ilustrasi</span>';
    }
    function ensureModal() {
        let m = document.getElementById('pd-modal');
        if (m) return m;
        m = document.createElement('div');
        m.id = 'pd-modal';
        m.className = 'pd-modal';
        m.hidden = true;
        m.innerHTML = '<div class="pd-modal-box pd" role="dialog" aria-modal="true"><button type="button" class="pd-close" aria-label="Tutup">\u00D7</button><div class="pd-modal-body" data-pd-mbody></div></div>';
        document.body.appendChild(m);
        m.addEventListener('click', (e) => { if (e.target === m) closeViewer(); });
        m.querySelector('.pd-close').addEventListener('click', closeViewer);
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) closeViewer(); });
        return m;
    }
    function closeViewer() {
        const m = document.getElementById('pd-modal');
        if (m) m.hidden = true;
        document.body.classList.remove('pd-lock');
        Speech.bind(null);
        Speech.stop();
    }
    function videoHtml(url) {
        const id = ytId(url);
        if (!id) return '';
        return '<div class="pd-video"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '" title="Video pembelajaran" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
    }
    function mediaGalleryHtml(media) {
        const rows = asArr(media).map((x) => {
            const url = safeUrl(x.url);
            if (!url) return '';
            const lbl = x.label === 'dokumentasi' ? 'Dokumentasi asli' : 'Ilustrasi';
            return '<figure class="pd-fig"><img src="' + esc(url) + '" alt="' + esc(x.caption || 'Gambar pendukung') + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest(\'figure\').style.display=\'none\'">' +
                '<figcaption><span class="pd-chip-sm">' + lbl + '</span> ' + esc(x.caption || '') + (x.credit ? ' <i>Sumber: ' + esc(x.credit) + '</i>' : '') + '</figcaption></figure>';
        }).join('');
        return rows ? '<div class="pd-gallery">' + rows + '</div>' : '';
    }
    function refsHtml(refs) {
        const r = asArr(refs).filter((x) => String(x).trim());
        if (!r.length) return '';
        return '<div class="pd-refs"><h4>Referensi</h4><ul>' + r.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
    }
    function metaLine(m) {
        const bits = [];
        const t = typeInfo(m);
        bits.push('<span class="pd-chip-sm pd-chip-type">' + t.ico + ' ' + esc(t.label) + '</span>');
        if (m.period) bits.push('<span class="pd-chip-sm">' + esc(periodLabel(m.period)) + '</span>');
        bits.push('<span class="pd-chip-sm">' + (m.jenjang === 'ALL' || !m.jenjang ? 'Kelas X \u2022 XI' : 'Kelas ' + esc(m.jenjang)) + '</span>');
        if (m.minutes) bits.push('<span class="pd-chip-sm">\u2248 ' + esc(m.minutes) + ' menit</span>');
        return '<div class="pd-chips-row">' + bits.join('') + '</div>' +
            '<div class="pd-byline">' + (m.author ? 'Oleh / sumber: <b>' + esc(m.author) + '</b>' : '') + (m.publishedAt ? ' \u2022 Terbit ' + esc(fmtDate(m.publishedAt)) : '') + '</div>';
    }

    function renderMultimedia(m, body, preview) {
        const hasScript = (body.script || body.text || '').trim().length > 0;
        const audioText = () => (body.script && body.script.trim()) || ((m.title ? m.title + '. ' : '') + (body.text || '').replace(/^##\s*/gm, '').replace(/\*\*/g, ''));
        const html = '<div class="pd-viewer">' +
            (preview ? '<div class="pd-preview-tag">PRATINJAU \u2022 belum diterbitkan</div>' : '') +
            '<div class="pd-vcover">' + coverHtml(m) + '</div>' +
            '<h2 class="pd-vtitle">' + esc(m.title) + '</h2>' + metaLine(m) +
            (m.desc ? '<p class="pd-vdesc">' + esc(m.desc) + '</p>' : '') +
            videoHtml(body.video) +
            (hasScript ? audioPanelHtml() : '') +
            (body.text ? '<div class="pd-prose">' + rich(body.text) + '</div>' : '') +
            mediaGalleryHtml(body.media) + refsHtml(body.refs) + '</div>';
        return { html: html, after: (scope) => { if (hasScript) bindAudio(scope, audioText); } };
    }

    function exhibitArt(it) {
        const url = safeUrl(it.imageUrl);
        if (url) {
            const lbl = it.imageLabel === 'dokumentasi' ? 'Dokumentasi asli' : 'Ilustrasi';
            return '<img src="' + esc(url) + '" alt="' + esc(it.name) + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML=\'<span class=&quot;pd-imgfail&quot;>Foto tidak dapat dimuat</span>\'"><span class="pd-ilus">' + lbl + (it.imageCredit ? ' \u2022 ' + esc(it.imageCredit) : '') + '</span>';
        }
        return artSvg(it.art) + '<span class="pd-ilus">Ilustrasi</span>';
    }
    function renderMuseum(m, body, preview, view) {
        const items = body.items;
        const head = '<div class="pd-viewer">' + (preview ? '<div class="pd-preview-tag">PRATINJAU \u2022 belum diterbitkan</div>' : '');
        if (typeof view === 'number' && items[view]) {
            const it = items[view];
            const narr = () => (it.narration && it.narration.trim()) || [it.name, it.desc, it.func ? 'Fungsi: ' + it.func : '', it.value ? 'Nilai historis: ' + it.value : ''].filter(Boolean).join('. ');
            const has = !!narr().trim();
            const html = head + '<button type="button" class="pd-back" data-pd-back>\u2190 Semua koleksi</button>' +
                '<div class="pd-exhibit"><div class="pd-frame-big"><div class="pd-art-box">' + exhibitArt(it) + '</div></div>' +
                '<div class="pd-plaque-big"><div class="pd-plaque-kicker">' + esc(m.title) + ' \u2022 Koleksi ' + (view + 1) + ' dari ' + items.length + '</div><h2 class="pd-vtitle">' + esc(it.name) + '</h2>' +
                '<div class="pd-chips-row">' + (it.period || m.period ? '<span class="pd-chip-sm">' + esc(periodLabel(it.period || m.period)) + '</span>' : '') + (it.origin ? '<span class="pd-chip-sm">\uD83D\uDCCD ' + esc(it.origin) + '</span>' : '') + '</div>' +
                (it.desc ? '<h4>Deskripsi</h4><p>' + esc(it.desc) + '</p>' : '') +
                (it.func ? '<h4>Fungsi / kegunaan</h4><p>' + esc(it.func) + '</p>' : '') +
                (it.value ? '<h4>Nilai historis</h4><p>' + esc(it.value) + '</p>' : '') + '</div></div>' +
                (has ? audioPanelHtml() : '') + videoHtml(it.video) + refsHtml(it.refs) +
                '<div class="pd-nav2"><button type="button" data-pd-nav="' + (view - 1) + '"' + (view <= 0 ? ' disabled' : '') + '>\u2039 Sebelumnya</button><button type="button" data-pd-nav="' + (view + 1) + '"' + (view >= items.length - 1 ? ' disabled' : '') + '>Berikutnya \u203A</button></div></div>';
            return { html: html, after: (scope) => { if (has) bindAudio(scope, narr); } };
        }
        const frames = items.map((it, i) =>
            '<button type="button" class="pd-frame" data-pd-open="' + i + '"><span class="pd-frame-art">' + exhibitArt(it) + '</span>' +
            '<span class="pd-plaque"><b>' + esc(it.name) + '</b><small>' + esc(it.origin || periodLabel(it.period || m.period) || '') + '</small></span></button>').join('');
        const hasIntro = (body.intro || '').trim().length > 0;
        const html = head + '<div class="pd-vcover">' + coverHtml(m) + '</div><h2 class="pd-vtitle">' + esc(m.title) + '</h2>' + metaLine(m) +
            (m.desc ? '<p class="pd-vdesc">' + esc(m.desc) + '</p>' : '') +
            (hasIntro ? audioPanelHtml() : '') +
            (body.intro ? '<div class="pd-prose">' + rich(body.intro) + '</div>' : '') +
            '<h3 class="pd-wall-title">' + MUSEUM_SMALL + ' Ruang Pamer \u2022 ' + items.length + ' koleksi</h3>' +
            (items.length ? '<div class="pd-wall">' + frames + '</div>' : '<div class="pd-empty">Belum ada koleksi di museum ini.</div>') +
            refsHtml(body.refs) + '</div>';
        return { html: html, after: (scope) => { if (hasIntro) bindAudio(scope, () => (m.title + '. ' + body.intro).replace(/^##\s*/gm, '').replace(/\*\*/g, '')); } };
    }

    let viewerCtx = null;
    function paintViewer(view) {
        if (!viewerCtx) return;
        const modal = ensureModal();
        const bodyEl = modal.querySelector('[data-pd-mbody]');
        const { meta, body, preview } = viewerCtx;
        Speech.bind(null);
        Speech.stop();
        const r = meta.section === 'museum' ? renderMuseum(meta, body, preview, view) : renderMultimedia(meta, body, preview);
        bodyEl.innerHTML = r.html;
        bodyEl.scrollTop = 0;
        modal.querySelector('.pd-modal-box').scrollTop = 0;
        if (r.after) r.after(bodyEl);
        bodyEl.querySelectorAll('[data-pd-open]').forEach((b) => b.addEventListener('click', () => paintViewer(Number(b.getAttribute('data-pd-open')))));
        bodyEl.querySelectorAll('[data-pd-nav]').forEach((b) => b.addEventListener('click', () => { if (!b.disabled) paintViewer(Number(b.getAttribute('data-pd-nav'))); }));
        const back = bodyEl.querySelector('[data-pd-back]');
        if (back) back.addEventListener('click', () => paintViewer(undefined));
    }
    function openViewerWith(meta, body, preview) {
        const modal = ensureModal();
        viewerCtx = { meta: meta, body: normBody(body), preview: !!preview };
        modal.hidden = false;
        document.body.classList.add('pd-lock');
        paintViewer(undefined);
    }
    async function openContent(id) {
        const meta = contentMap()[id];
        if (!meta) return;
        const modal = ensureModal();
        modal.hidden = false;
        document.body.classList.add('pd-lock');
        modal.querySelector('[data-pd-mbody]').innerHTML = '<div class="pd-loading">Memuat ' + esc(meta.title) + '...</div>';
        try {
            const body = await loadBody(id, false);
            openViewerWith(meta, body, false);
            markSeen(id);
        } catch (e) {
            modal.querySelector('[data-pd-mbody]').innerHTML = '<div class="pd-empty"><b>Gagal memuat konten</b>Periksa koneksi internet lalu coba lagi.</div>';
        }
    }

    // ---------------------------------------------------------------
    // Hero & kerangka halaman
    // ---------------------------------------------------------------
    const F = { q: '', kelas: 'ALL', cat: 'ALL', type: 'ALL', period: 'ALL' };
    let defaultCatSet = false;
    const expanded = new Set();
    let items = [];                       // bacaan lama (dari index.html)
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
        heroTimer = null;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        heroTimer = setInterval(() => {
            document.querySelectorAll('.pd[data-pd-root]').forEach((r) => { if (r.offsetParent !== null) setHero(r, heroIdx + 1); });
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
    function visibleNew() {
        // Artikel, ringkasan, audio, podcast, dan museum virtual sudah dihapus dari tampilan siswa (digantikan Video Sejarah).
        return [];
        const jen = ctxInfo.jen;
        return contentList().filter((m) => m.status === 'published' && (ctxInfo.isXii || !m.jenjang || m.jenjang === 'ALL' || m.jenjang === jen));
    }
    function countFor(cat) {
        const v = visibleNew();
        if (cat === 'multimedia') return items.length + v.filter((m) => m.section === 'multimedia').length;
        if (cat === 'museum') return v.filter((m) => m.section === 'museum').length;
        return 0;
    }

    function mountStudent() {
        const panel = document.getElementById('s-panel-perpus');
        const list = document.getElementById('perpus-list');
        if (!panel || !list) return null;
        let root = panel.querySelector('[data-pd-root]');
        if (root) return root;
        const summary = document.getElementById('perpus-summary');
        const oldHeader = summary ? summary.closest('.theme-card') : null;
        let noteText = 'Baca sampai waktu minimal terpenuhi, gulir sampai bagian bawah, lalu tekan Selesai untuk mendapat poin. Waktu hanya berjalan saat kamu aktif membaca.';
        if (oldHeader) { const p = oldHeader.querySelector('p'); if (p && p.textContent.trim()) noteText = p.textContent.trim(); }

        root = document.createElement('div');
        root.className = 'pd';
        root.setAttribute('data-pd-root', '1');
        root.innerHTML =
            '<div class="pd-titlebar"><div class="pd-title">' + BOOK_LOGO + '<h2>PERPUSTAKAAN DIGITAL</h2></div>' +
            '<span class="pd-tagline"><i>\u2605</i> Belajar Sejarah, Menyongsong Masa Depan</span></div>' +
            heroHtml({ button: true }) +
            '<div class="pd-cats" data-pd-cats></div>' +
            '<div class="pd-sec-head" id="pd-koleksi"><h3>' + MUSEUM_SMALL + ' Mau baca apa hari ini?</h3><span class="pd-sec-line"></span><span class="pd-summary-slot" data-pd-summary></span></div>' +
            '<div class="pd-toolbar"><div class="pd-search">' + SEARCH_ICO + '<input type="search" data-pd-q placeholder="Cari bacaan, audio, atau museum..." autocomplete="off" aria-label="Cari di Perpustakaan Digital"></div>' +
            '<div class="pd-chips pd-chips-big" data-pd-typechips></div>' +
            '<details class="pd-more"><summary>\u2699\uFE0F Pilihan lain (kelas &amp; periode)</summary>' +
            '<div class="pd-chips" data-pd-kelas></div><div class="pd-chips" data-pd-periodchips></div>' +
            '<div class="pd-note">' + esc(noteText) + '</div></details>' +
            '<div class="pd-chips" data-pd-catchips hidden></div></div>' +
            '<div class="pd-slot" data-pd-slot><div id="pd-new-grid" class="pd-grid"></div></div>' +
            '<div data-pd-ext hidden></div>' +
            '<div class="pd-empty" data-pd-soon hidden></div>' +
            '<div class="pd-quote">\u201CSejarah adalah jendela untuk memahami dunia\u201D</div>';
        panel.insertBefore(root, panel.firstChild);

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
            '<span class="pd-cat-state' + (isLive(c) ? '' : ' soon') + '">' + (isLive(c) ? countLabel(c) : 'Segera') + '</span></div>' +
            '<span class="pd-cat-go" aria-hidden="true">\u203A</span></button>').join('');
        box.querySelectorAll('[data-pd-cat]').forEach((b) => b.addEventListener('click', () => {
            F.cat = F.cat === b.getAttribute('data-pd-cat') ? 'ALL' : b.getAttribute('data-pd-cat');
            resetSub();
            renderChips(root); renderCats(root); applyFilters(root); scrollToCollection(root);
        }));
    }
    function resetSub() { F.type = 'ALL'; F.period = 'ALL'; }
    function chipRow(label, opts, current, attr) {
        return '<span class="pd-chip-label">' + label + '</span>' + opts.map((x) =>
            '<button type="button" class="pd-chip' + (current === x[0] ? ' on' : '') + '" data-' + attr + '="' + esc(x[0]) + '">' + esc(x[1]) + (x[2] !== undefined ? '<small>' + x[2] + '</small>' : '') + '</button>').join('');
    }
    function renderChips(root) {
        const k = root.querySelector('[data-pd-kelas]');
        k.innerHTML = chipRow('Kelas', [['ALL', 'Semua kelas'], ['X', 'Kelas X'], ['XI', 'Kelas XI']], F.kelas, 'pd-k');
        k.querySelectorAll('[data-pd-k]').forEach((b) => b.addEventListener('click', () => { F.kelas = b.getAttribute('data-pd-k'); renderChips(root); applyFilters(root); }));
        const c = root.querySelector('[data-pd-catchips]');
        if (c) { c.innerHTML = ''; c.hidden = true; }
        const t = root.querySelector('[data-pd-typechips]');
        if (t) { t.style.display = 'none'; t.innerHTML = ''; }
        const p = root.querySelector('[data-pd-periodchips]');
        if (F.cat === 'museum' || F.cat === 'multimedia') {
            p.style.display = '';
            p.innerHTML = chipRow('Periode', [['ALL', 'Semua']].concat(PERIODS.map((x) => [x.id, x.label])), F.period, 'pd-p');
            p.querySelectorAll('[data-pd-p]').forEach((b) => b.addEventListener('click', () => { F.period = b.getAttribute('data-pd-p'); renderChips(root); applyFilters(root); }));
        } else { p.style.display = 'none'; p.innerHTML = ''; }
    }

    // kartu bacaan lama diberi sampul (isi & tombol bacaan lama tidak berubah)
    function decorateCards() {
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
            cv.innerHTML = uniq(cover(pickCover(it))) + '<span class="pd-badge">\uD83D\uDCD6 Bacaan</span><span class="pd-jen">' + esc(jenLabel) + '</span><span class="pd-ilus">Ilustrasi</span>';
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

    // kartu konten baru (multimedia & museum)
    function newCardHtml(m) {
        const t = typeInfo(m);
        const isMu = m.section === 'museum';
        const seen = seenSet && seenSet.has(m.id);
        const jenLabel = m.jenjang === 'ALL' || !m.jenjang ? 'Kelas X \u2022 XI' : 'Kelas ' + m.jenjang;
        const meta = [];
        if (m.period) meta.push('<span>' + esc(periodLabel(m.period)) + '</span>');
        if (isMu) meta.push('<span>' + (Number(m.count) || 0) + ' koleksi</span>'); else if (m.minutes) meta.push('<span>\u2248 ' + esc(m.minutes) + ' menit</span>');
        if (m.author) meta.push('<span>' + esc(m.author) + '</span>');
        return '<article class="pd-ncard' + (isMu ? ' pd-ncard-museum' : '') + '" data-new-id="' + esc(m.id) + '">' +
            '<div class="pd-cover">' + coverHtml(m) + '<span class="pd-badge">' + t.ico + ' ' + esc(t.label) + '</span><span class="pd-jen">' + esc(jenLabel) + '</span></div>' +
            '<div class="pd-ncard-body"><h4>' + esc(m.title) + '</h4><div class="pd-meta">' + meta.join('') + '</div>' +
            (m.desc ? '<p class="pd-ndesc">' + esc(m.desc) + '</p>' : '') +
            (seen ? '<span class="pd-seen">\u2713 Sudah dilihat</span>' : '') +
            '<button type="button" class="pd-toggle" data-pd-open-content="' + esc(m.id) + '">' + (isMu ? 'Masuk Museum' : (m.type === 'video' || m.type === 'dokumenter' ? 'Tonton' : m.type === 'audio' || m.type === 'podcast' ? 'Dengarkan' : 'Buka')) + '</button></div></article>';
    }
    function renderNewGrid(root) {
        const grid = root.querySelector('#pd-new-grid');
        if (!grid) return;
        const list = visibleNew().slice().sort((a, b) => (Number(b.publishedAt) || 0) - (Number(a.publishedAt) || 0));
        grid.innerHTML = list.map(newCardHtml).join('');
        grid.querySelectorAll('[data-pd-open-content]').forEach((b) => b.addEventListener('click', () => openContent(b.getAttribute('data-pd-open-content'))));
    }
    function refreshStudentCards() {
        const root = document.querySelector('#s-panel-perpus [data-pd-root]');
        if (!root) return;
        renderNewGrid(root);
        renderChips(root);
        renderCats(root);
        applyFilters(root);
    }

    function applyFilters(root) {
        const list = document.getElementById('perpus-list');
        const grid = root.querySelector('#pd-new-grid');
        const soon = root.querySelector('[data-pd-soon]');
        if (!list || !grid || !soon) return;
        // Tahap C: Timeline & Peta dirender oleh modul terpisah
        const extCat = CATS.find((c) => c.id === F.cat && c.ext && isLive(c));
        const extBox = root.querySelector('[data-pd-ext]');
        if (!(extCat && extCat.id === 'video') && window.PerpusVideo && window.PerpusVideo.pause) window.PerpusVideo.pause();
        const tbar = root.querySelector('.pd-toolbar');
        if (tbar) tbar.style.display = extCat ? 'none' : '';
        if (extBox) {
            extBox.hidden = !extCat;
            if (extCat) {
                list.style.display = 'none'; grid.style.display = 'none'; soon.hidden = true;
                try { window.PerpusTahapC.renderStudent(extCat.id, extBox, ctxInfo); }
                catch (e) { extBox.innerHTML = '<div class="pd-empty"><b>Gagal memuat</b>Muat ulang halaman, lalu coba lagi.</div>'; if (window.console) console.warn('PerpusTahapC:', e); }
                return;
            }
        }
        const words = F.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const byId = new Map(items.map((it) => [it.id, it]));
        const soonCat = CATS.find((c) => c.id === F.cat && !isLive(c));
        const showMulti = F.cat === 'ALL' || F.cat === 'multimedia';
        const showMuseum = F.cat === 'ALL' || F.cat === 'museum';
        const showOld = showMulti && (F.type === 'ALL' || F.type === 'bacaan') && F.period === 'ALL';
        let shown = 0;
        list.querySelectorAll(':scope > [data-book-id]').forEach((card) => {
            const it = byId.get(card.getAttribute('data-book-id'));
            let ok = showOld && !!it;
            if (ok && F.kelas !== 'ALL') ok = it.jenjang === 'ALL' || it.jenjang === F.kelas;
            if (ok && words.length) { const hay = (it.title + ' ' + it.author + ' ' + it.desc).toLowerCase(); ok = words.every((w) => hay.includes(w)); }
            card.style.display = ok ? '' : 'none';
            if (ok) shown++;
        });
        const map = contentMap();
        grid.querySelectorAll('[data-new-id]').forEach((card) => {
            const m = map[card.getAttribute('data-new-id')];
            let ok = !!m;
            if (ok) ok = m.section === 'museum' ? showMuseum : showMulti;
            if (ok && F.type !== 'ALL') ok = m.section === 'multimedia' && (TYPE_GROUPS[F.type] || [F.type]).indexOf(m.type) >= 0;
            if (ok && F.period !== 'ALL') ok = m.period === F.period;
            if (ok && F.kelas !== 'ALL') ok = !m.jenjang || m.jenjang === 'ALL' || m.jenjang === F.kelas;
            if (ok && words.length) { const hay = ((m.title || '') + ' ' + (m.desc || '') + ' ' + (m.author || '') + ' ' + periodLabel(m.period)).toLowerCase(); ok = words.every((w) => hay.includes(w)); }
            card.style.display = ok ? '' : 'none';
            if (ok) shown++;
        });
        const newTotal = visibleNew().length;
        list.style.display = (showMulti && (items.length > 0 || newTotal === 0)) ? '' : 'none';
        grid.style.display = soonCat ? 'none' : '';
        let msg = '';
        if (soonCat) msg = '<b>' + esc(soonCat.title) + '</b>' + esc(soonCat.soon || '');
        else if (items.length === 0 && newTotal === 0) msg = '';
        else if (shown === 0 && (F.cat === 'museum' || F.cat === 'multimedia') && countFor(F.cat) === 0) msg = '<b>Belum ada konten</b>Koleksi di kategori ini sedang disiapkan oleh Bapak guru. Nantikan, ya!';
        else if (shown === 0) msg = '<b>Tidak ada yang cocok</b>Coba kata kunci lain, atau ubah filter kelas, kategori, dan periode.';
        soon.hidden = !msg;
        soon.innerHTML = msg;
    }

    function afterStudentRender(ctx) {
        if (!defaultCatSet) { defaultCatSet = true; if (window.PerpusVideo && window.PerpusVideo.count && window.PerpusVideo.count() > 0 && F.cat === 'ALL') F.cat = 'video'; }
        try {
            items = Array.isArray(ctx && ctx.books) ? ctx.books : [];
            ctxInfo = { jen: ctx && ctx.jen, isXii: !!(ctx && ctx.isXii) };
            const root = mountStudent();
            if (!root) return;
            renderNewGrid(root);
            renderChips(root);
            renderCats(root);
            decorateCards();
            applyFilters(root);
            loadSeen().then(() => refreshStudentCards()).catch(() => {});
        } catch (e) { if (window.console) console.warn('PerpusDigital:', e); }
    }

    // ---------------------------------------------------------------
    // Guru: kepala halaman + pengelola konten digital
    // ---------------------------------------------------------------
    let mgrFilter = 'ALL';
    function statusInfo(s) {
        return s === 'published' ? { l: 'Terbit', c: 'st-pub' } : s === 'archived' ? { l: 'Arsip', c: 'st-arc' } : { l: 'Draf', c: 'st-draft' };
    }
    function renderManager() {
        const box = document.querySelector('[data-pd-mgr-list]');
        if (!box) return;
        const all = contentList().slice().sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
        const chips = document.querySelector('[data-pd-mgr-chips]');
        const count = (s) => (s === 'ALL' ? all.length : all.filter((m) => (m.status || 'draft') === s).length);
        if (chips) {
            chips.innerHTML = [['ALL', 'Semua'], ['draft', 'Draf'], ['published', 'Terbit'], ['archived', 'Arsip']].map((x) =>
                '<button type="button" class="pd-chip' + (mgrFilter === x[0] ? ' on' : '') + '" data-pd-mf="' + x[0] + '">' + x[1] + '<small>' + count(x[0]) + '</small></button>').join('');
            chips.querySelectorAll('[data-pd-mf]').forEach((b) => b.addEventListener('click', () => { mgrFilter = b.getAttribute('data-pd-mf'); renderManager(); }));
        }
        const list = all.filter((m) => mgrFilter === 'ALL' || (m.status || 'draft') === mgrFilter);
        if (!list.length) { box.innerHTML = '<div class="pd-empty"><b>Belum ada konten</b>Klik tombol di atas untuk membuat konten multimedia atau museum virtual pertama Bapak.</div>'; return; }
        box.innerHTML = list.map((m) => {
            const s = statusInfo(m.status);
            const t = typeInfo(m);
            const pub = (m.status || 'draft') === 'published';
            const arc = m.status === 'archived';
            return '<div class="pd-row"><div class="pd-row-main"><b>' + esc(m.title) + '</b><small>' + t.ico + ' ' + esc(t.label) + (m.period ? ' \u2022 ' + esc(periodLabel(m.period)) : '') + ' \u2022 ' + (m.jenjang === 'ALL' || !m.jenjang ? 'Kelas X \u2022 XI' : 'Kelas ' + esc(m.jenjang)) + (m.updatedAt ? ' \u2022 diubah ' + esc(fmtDate(m.updatedAt)) : '') + '</small></div>' +
                '<span class="pd-status ' + s.c + '">' + s.l + '</span><div class="pd-row-btns">' +
                '<button type="button" data-pd-act="edit" data-id="' + esc(m.id) + '">Edit</button>' +
                '<button type="button" data-pd-act="preview" data-id="' + esc(m.id) + '">Pratinjau</button>' +
                (arc ? '' : (pub ? '<button type="button" data-pd-act="unpublish" data-id="' + esc(m.id) + '">Jadikan Draf</button>' : '<button type="button" class="pd-go" data-pd-act="publish" data-id="' + esc(m.id) + '">Terbitkan</button>')) +
                (arc ? '<button type="button" data-pd-act="restore" data-id="' + esc(m.id) + '">Pulihkan</button>' : '<button type="button" data-pd-act="archive" data-id="' + esc(m.id) + '">Arsipkan</button>') +
                '</div></div>';
        }).join('');
        box.querySelectorAll('[data-pd-act]').forEach((b) => b.addEventListener('click', () => mgrAction(b.getAttribute('data-pd-act'), b.getAttribute('data-id'))));
    }
    function persist() { const b = BR(); if (b && b.persist) b.persist(); }
    async function mgrAction(act, id) {
        const map = contentMap();
        const m = map[id];
        if (!m) return;
        if (act === 'edit') return openEditor(m.section, id);
        if (act === 'preview') {
            try { const body = await loadBody(id, true); openViewerWith(m, body, (m.status || 'draft') !== 'published'); }
            catch (e) { toast('Isi konten gagal dimuat. Periksa internet.'); }
            return;
        }
        if (act === 'publish') {
            if (m.section === 'museum' && !(Number(m.count) > 0)) return toast('Tambahkan minimal satu koleksi sebelum menerbitkan museum.');
            m.status = 'published'; m.publishedAt = m.publishedAt || Date.now(); toast('Konten diterbitkan. Siswa sekarang bisa melihatnya.');
        } else if (act === 'unpublish') { m.status = 'draft'; toast('Konten dikembalikan menjadi draf dan disembunyikan dari siswa.'); }
        else if (act === 'archive') { m.status = 'archived'; toast('Konten diarsipkan.'); }
        else if (act === 'restore') { m.status = 'draft'; toast('Konten dipulihkan sebagai draf.'); }
        m.updatedAt = Date.now();
        persist();
        renderManager();
        updateTeacherCats();
    }
    function updateTeacherCats() {
        const cats = document.querySelector('[data-pd-tcats]');
        if (!cats) return;
        const b = BR();
        const st = b ? b.state() : null;
        const totalBooks = st && Array.isArray(st.books) ? st.books.length : 0;
        const list = contentList();
        const pub = (sec) => list.filter((m) => m.status === 'published' && m.section === sec).length;
        const dr = (sec) => list.filter((m) => m.status !== 'published' && m.status !== 'archived' && m.section === sec).length;
        const label = { multimedia: totalBooks + pub('multimedia') + ' terbit' + (dr('multimedia') ? ' \u2022 ' + dr('multimedia') + ' draf' : ''), museum: pub('museum') + ' terbit' + (dr('museum') ? ' \u2022 ' + dr('museum') + ' draf' : '') };
        cats.innerHTML = CATS.map((c) =>
            '<div class="pd-cat" style="cursor:default">' + ICONS[c.id] + '<div class="pd-cat-body"><div class="pd-cat-title">' + esc(c.title) + '</div><div class="pd-cat-desc">' + esc(c.desc) + '</div>' +
            '<span class="pd-cat-state' + (isLive(c) ? '' : ' soon') + '">' + (isLive(c) ? (c.ext ? countLabel(c) : label[c.id]) : 'Segera') + '</span></div></div>').join('');
    }
    function afterTeacherRender() {
        try {
            const panel = document.getElementById('g-panel-bacaan');
            if (!panel) return;
            let root = panel.querySelector('[data-pd-teacher]');
            if (!root) {
                root = document.createElement('div');
                root.className = 'pd pd-teacher';
                root.setAttribute('data-pd-teacher', '1');
                root.setAttribute('data-pd-root', '1');
                root.innerHTML =
                    '<div class="pd-titlebar"><div class="pd-title">' + BOOK_LOGO + '<h2>PERPUSTAKAAN DIGITAL</h2></div><span class="pd-tagline"><i>\u2605</i> Tampilan guru</span></div>' +
                    heroHtml({ button: false }) +
                    '<div class="pd-cats" data-pd-tcats></div>' +
                    '<div class="pd-mgr" hidden><div class="pd-mgr-head"><h3>' + MUSEUM_SMALL + ' Konten Digital: Multimedia &amp; Museum</h3><div class="pd-mgr-actions">' +
                    '<button type="button" class="pd-btn-sm" data-pd-new="multimedia">+ Konten Multimedia</button><button type="button" class="pd-btn-sm" data-pd-new="museum">+ Museum Virtual</button></div></div>' +
                    '<p class="pd-note">Isi konten sendiri di sini: artikel, video (YouTube), audio, podcast, infografis, rangkuman, atau museum virtual berisi koleksi artefak. Hasilnya berupa draf yang bisa Bapak pratinjau, edit, lalu terbitkan. Konten diarsipkan, tidak dihapus. Bacaan bab dengan poin tetap dikelola di bagian Tambah Bacaan di bawah.</p>' +
                    '<div class="pd-chips" data-pd-mgr-chips></div><div data-pd-mgr-list></div></div>' +
                    '<div class="pd-studio">' + STUDIO_ICO + '<div><b>AI CONTENT STUDIO</b><p>Buat materi, museum, timeline, peta, dan kuis dengan bantuan AI. Khusus guru.</p></div><span class="tag">Segera hadir</span></div>';
                panel.insertBefore(root, panel.firstChild);
                bindHero(root);
                root.querySelectorAll('[data-pd-new]').forEach((b) => b.addEventListener('click', () => openEditor(b.getAttribute('data-pd-new'), null)));
                if (window.PerpusVideo && window.PerpusVideo.mountTeacher) window.PerpusVideo.mountTeacher(root);
                if (window.PerpusTahapC && window.PerpusTahapC.mountTeacher) window.PerpusTahapC.mountTeacher(root);
                if (window.PerpusKamus && window.PerpusKamus.mountTeacher) window.PerpusKamus.mountTeacher(root);
                if (window.PerpusStudio && window.PerpusStudio.mount) window.PerpusStudio.mount(root);
            }
            updateTeacherCats();
            renderManager();
            if (window.PerpusVideo && window.PerpusVideo.refreshTeacher) window.PerpusVideo.refreshTeacher();
            if (window.PerpusTahapC && window.PerpusTahapC.refreshTeacher) window.PerpusTahapC.refreshTeacher();
            if (window.PerpusKamus && window.PerpusKamus.refreshTeacher) window.PerpusKamus.refreshTeacher();
        } catch (e) { if (window.console) console.warn('PerpusDigital:', e); }
    }

    // ---------------------------------------------------------------
    // Editor manual (guru)
    // ---------------------------------------------------------------
    let ed = null;   // {kind, id, createdAt, status}
    function opt(list, cur) { return list.map((x) => '<option value="' + esc(x[0]) + '"' + (String(cur) === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join(''); }
    function fld(label, inner, cls, help) { return '<div class="pd-f ' + (cls || '') + '"><label>' + label + '</label>' + inner + (help ? '<small>' + help + '</small>' : '') + '</div>'; }
    function inp(id, v, ph, type) { return '<input type="' + (type || 'text') + '" id="' + id + '" value="' + esc(v) + '" placeholder="' + esc(ph || '') + '" autocomplete="off">'; }
    function area(id, v, rows, ph) { return '<textarea id="' + id + '" rows="' + (rows || 3) + '" placeholder="' + esc(ph || '') + '">' + esc(v) + '</textarea>'; }
    const COVER_OPTS = [['auto', 'Otomatis (sesuai topik)'], ['0', 'Candi'], ['1', 'Kapal'], ['2', 'Rempah'], ['3', 'Prasasti'], ['4', 'Naskah']];
    const LABEL_OPTS = [['ilustrasi', 'Ilustrasi'], ['dokumentasi', 'Dokumentasi asli']];

    function mediaRowHtml(x) {
        x = x || {};
        return '<div class="pd-mrow" data-pd-mrow><div class="pd-grid2">' +
            '<input type="text" data-f="url" placeholder="Link gambar (https://...)" value="' + esc(x.url) + '">' +
            '<input type="text" data-f="caption" placeholder="Keterangan gambar" value="' + esc(x.caption) + '"></div><div class="pd-grid2">' +
            '<input type="text" data-f="credit" placeholder="Sumber / kredit (wajib bila bukan karya sendiri)" value="' + esc(x.credit) + '">' +
            '<select data-f="label">' + opt(LABEL_OPTS, x.label || 'dokumentasi') + '</select></div>' +
            '<button type="button" class="pd-x" data-pd-rm title="Hapus baris">\u00D7</button></div>';
    }
    function itemRowHtml(it) {
        it = it || {};
        return '<div class="pd-item" data-pd-item><div class="pd-item-head"><b>Koleksi</b><span class="pd-item-btns">' +
            '<button type="button" data-pd-up title="Naikkan">\u2191</button><button type="button" data-pd-down title="Turunkan">\u2193</button><button type="button" data-pd-rm title="Hapus koleksi">Hapus</button></span></div>' +
            '<div class="pd-grid2"><div class="pd-f"><label>Nama objek / artefak*</label><input type="text" data-f="name" value="' + esc(it.name) + '"></div>' +
            '<div class="pd-f"><label>Ilustrasi</label><select data-f="art">' + opt(Object.keys(ART).map((k) => [k, ART[k].label]), it.art || 'arca') + '</select></div></div>' +
            '<div class="pd-grid2"><div class="pd-f"><label>Atau link foto (opsional)</label><input type="text" data-f="imageUrl" placeholder="https://..." value="' + esc(it.imageUrl) + '"></div>' +
            '<div class="pd-f"><label>Jenis gambar</label><select data-f="imageLabel">' + opt(LABEL_OPTS, it.imageLabel || 'dokumentasi') + '</select></div></div>' +
            '<div class="pd-f"><label>Sumber / kredit foto</label><input type="text" data-f="imageCredit" value="' + esc(it.imageCredit) + '"></div>' +
            '<div class="pd-grid2"><div class="pd-f"><label>Periode</label><select data-f="period"><option value="">(ikut museum)</option>' + opt(PERIODS.map((p) => [p.id, p.label]), it.period || '') + '</select></div>' +
            '<div class="pd-f"><label>Asal / lokasi</label><input type="text" data-f="origin" value="' + esc(it.origin) + '" placeholder="contoh: Trowulan, Jawa Timur"></div></div>' +
            '<div class="pd-f"><label>Deskripsi*</label><textarea data-f="desc" rows="3">' + esc(it.desc) + '</textarea></div>' +
            '<div class="pd-f"><label>Fungsi / kegunaan</label><textarea data-f="func" rows="2">' + esc(it.func) + '</textarea></div>' +
            '<div class="pd-f"><label>Nilai historis</label><textarea data-f="value" rows="2">' + esc(it.value) + '</textarea></div>' +
            '<div class="pd-f"><label>Narasi audio (opsional)</label><textarea data-f="narration" rows="3" placeholder="Jika kosong, narasi dibuat otomatis dari nama, deskripsi, fungsi, dan nilai historis.">' + esc(it.narration) + '</textarea></div>' +
            '<div class="pd-grid2"><div class="pd-f"><label>Video pendukung (YouTube, opsional)</label><input type="text" data-f="video" placeholder="https://youtu.be/..." value="' + esc(it.video) + '"></div>' +
            '<div class="pd-f"><label>Referensi (satu per baris)</label><textarea data-f="refs" rows="2">' + esc(asArr(it.refs).join('\n')) + '</textarea></div></div></div>';
    }

    function ensureEditor() {
        let e = document.getElementById('pd-editor');
        if (e) return e;
        e = document.createElement('div');
        e.id = 'pd-editor';
        e.className = 'pd-modal pd-ed-modal';
        e.hidden = true;
        e.innerHTML = '<div class="pd-modal-box pd pd-ed-box" role="dialog" aria-modal="true"><div data-pd-ebody></div></div>';
        document.body.appendChild(e);
        return e;
    }
    function closeEditor() {
        const e = document.getElementById('pd-editor');
        if (e) e.hidden = true;
        ed = null;
        document.body.classList.remove('pd-lock');
    }
    async function openEditor(kind, id) {
        kind = kind === 'museum' ? 'museum' : 'multimedia';
        let meta = {};
        let body = normBody({});
        if (id) {
            meta = contentMap()[id];
            if (!meta) return;
            try { body = await loadBody(id, true); } catch (e) { toast('Isi konten gagal dimuat. Periksa internet lalu coba lagi.'); return; }
        }
        ed = { kind: kind, id: id || ('lc_' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36)), createdAt: meta.createdAt || 0, status: meta.status || 'draft' };
        const modal = ensureEditor();
        const isMu = kind === 'museum';
        const html =
            '<div class="pd-ed-head"><h3>' + (id ? 'Edit ' : 'Buat ') + (isMu ? 'Museum Virtual' : 'Konten Multimedia') + '</h3><button type="button" class="pd-close pd-close-in" data-pd-ecancel aria-label="Tutup">\u00D7</button></div>' +
            '<div class="pd-ed-errs" data-pd-eerrs hidden></div>' +
            '<div class="pd-grid2">' +
            (isMu ? '' : fld('Jenis konten', '<select id="pe-type">' + opt(MM_TYPES.map((t) => [t.id, t.ico + ' ' + t.label]), meta.type || 'artikel') + '</select>')) +
            fld('Judul*', inp('pe-title', meta.title, isMu ? 'contoh: Museum Kerajaan Majapahit' : 'contoh: Kejayaan Majapahit')) + '</div>' +
            fld('Deskripsi singkat', area('pe-desc', meta.desc, 2, 'Satu atau dua kalimat yang tampil di kartu koleksi.')) +
            '<div class="pd-grid3">' + fld('Periode sejarah', '<select id="pe-period"><option value="">(tidak dipilih)</option>' + opt(PERIODS.map((p) => [p.id, p.label]), meta.period || '') + '</select>') +
            fld('Untuk kelas', '<select id="pe-jenjang">' + opt([['ALL', 'Kelas X dan XI'], ['X', 'Kelas X'], ['XI', 'Kelas XI']], meta.jenjang || 'ALL') + '</select>') +
            fld('Estimasi belajar (menit)', inp('pe-minutes', meta.minutes || '', 'contoh: 8', 'number')) + '</div>' +
            fld('Penulis / sumber', inp('pe-author', meta.author, 'contoh: Tim Sejarah SMK PGRI 3 Randudongkal'), '', 'Cantumkan sumber bila materi diambil dari karya orang lain.') +
            '<div class="pd-ed-sec"><b>Gambar sampul</b><div class="pd-grid2">' + fld('Ilustrasi sampul', '<select id="pe-cover">' + opt(COVER_OPTS, meta.cover === undefined ? 'auto' : meta.cover) + '</select>') +
            fld('Atau link foto sampul (opsional)', inp('pe-coverurl', meta.coverUrl, 'https://...')) + '</div><div class="pd-grid2">' +
            fld('Jenis gambar', '<select id="pe-coverlabel">' + opt(LABEL_OPTS, meta.coverLabel || 'dokumentasi') + '</select>') + fld('Sumber / kredit foto', inp('pe-covercredit', meta.coverCredit)) + '</div></div>' +
            (isMu
                ? fld('Pengantar museum', area('pe-intro', body.intro, 5, 'Ceritakan latar singkat museum ini. Format: baris kosong = paragraf baru, "## Judul" = subjudul, "- " = daftar.')) +
                '<div class="pd-ed-sec"><b>Koleksi museum</b><div data-pd-items class="pd-items">' + (body.items.length ? body.items : [{}]).map(itemRowHtml).join('') + '</div><button type="button" class="pd-btn-sm" data-pd-additem>+ Tambah koleksi</button></div>' +
                fld('Referensi museum (satu per baris)', area('pe-refs', asArr(body.refs).join('\n'), 3))
                : fld('Isi materi', area('pe-text', body.text, 12, 'Format: baris kosong = paragraf baru, "## Judul" = subjudul, "- " = daftar, **teks** = tebal.')) +
                '<div class="pd-grid2">' + fld('Video (link YouTube)', inp('pe-video', body.video, 'https://youtu.be/...'), '', 'Video disematkan dari YouTube, tidak diunggah ulang.') +
                fld('Naskah audio (opsional)', area('pe-script', body.script, 3, 'Jika kosong, audio membacakan isi materi.')) + '</div>' +
                '<div class="pd-ed-sec"><b>Media pendukung (gambar)</b><div data-pd-media class="pd-items">' + body.media.map(mediaRowHtml).join('') + '</div><button type="button" class="pd-btn-sm" data-pd-addmedia>+ Tambah gambar</button></div>' +
                fld('Referensi (satu per baris)', area('pe-refs', asArr(body.refs).join('\n'), 3))) +
            '<div class="pd-ed-foot"><span class="pd-ed-hint">Status sekarang: <b>' + esc(statusInfo(ed.status).l) + '</b></span><div class="pd-ed-btns">' +
            '<button type="button" data-pd-ecancel>Batal</button><button type="button" data-pd-epreview>Pratinjau</button><button type="button" data-pd-esave="draft">Simpan Draf</button><button type="button" class="pd-go" data-pd-esave="published">Terbitkan</button></div></div>';
        const bodyEl = modal.querySelector('[data-pd-ebody]');
        bodyEl.innerHTML = html;
        modal.hidden = false;
        document.body.classList.add('pd-lock');
        modal.querySelector('.pd-modal-box').scrollTop = 0;
        bindEditor(bodyEl);
    }
    function bindEditor(scope) {
        scope.querySelectorAll('[data-pd-ecancel]').forEach((b) => b.addEventListener('click', closeEditor));
        scope.querySelector('[data-pd-epreview]').addEventListener('click', () => {
            const r = collect();
            if (!r.meta.title) return showEdErrors(['Isi judul dulu untuk melihat pratinjau.']);
            if (r.errs.length) return showEdErrors(r.errs);
            showEdErrors([]);
            openViewerWith(Object.assign({}, r.meta, { status: 'draft' }), r.body, true);
        });
        scope.querySelectorAll('[data-pd-esave]').forEach((b) => b.addEventListener('click', () => saveEditor(b.getAttribute('data-pd-esave'))));
        const addItem = scope.querySelector('[data-pd-additem]');
        if (addItem) addItem.addEventListener('click', () => { const c = scope.querySelector('[data-pd-items]'); c.insertAdjacentHTML('beforeend', itemRowHtml({})); });
        const addMedia = scope.querySelector('[data-pd-addmedia]');
        if (addMedia) addMedia.addEventListener('click', () => { const c = scope.querySelector('[data-pd-media]'); c.insertAdjacentHTML('beforeend', mediaRowHtml({})); });
        // satu handler tunggal (onclick menimpa, bukan menumpuk) agar tidak ganda saat editor dibuka berulang
        scope.onclick = (e) => {
            const t = e.target;
            if (!(t instanceof Element)) return;
            const row = t.closest('[data-pd-item],[data-pd-mrow]');
            if (!row) return;
            if (t.hasAttribute('data-pd-rm')) { row.remove(); }
            else if (t.hasAttribute('data-pd-up') && row.previousElementSibling) row.parentNode.insertBefore(row, row.previousElementSibling);
            else if (t.hasAttribute('data-pd-down') && row.nextElementSibling) row.parentNode.insertBefore(row.nextElementSibling, row);
        };
    }
    function showEdErrors(errs) {
        const el = document.querySelector('[data-pd-eerrs]');
        if (!el) return;
        el.hidden = !errs.length;
        el.innerHTML = errs.length ? '<b>Mohon periksa:</b><ul>' + errs.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
        if (errs.length) el.scrollIntoView({ block: 'nearest' });
    }
    function lines(v) { return String(v || '').split('\n').map((x) => x.trim()).filter(Boolean); }
    function collect() {
        const errs = [];
        const val = (id) => String((document.getElementById(id) || {}).value || '').trim();
        const kind = ed.kind;
        const meta = {
            id: ed.id, section: kind, type: kind === 'museum' ? 'museum' : (val('pe-type') || 'artikel'),
            title: val('pe-title'), desc: val('pe-desc'), period: val('pe-period'), jenjang: val('pe-jenjang') || 'ALL',
            author: val('pe-author'), minutes: Math.max(0, Math.min(999, Number(val('pe-minutes')) || 0)),
            cover: val('pe-cover') || 'auto', coverUrl: val('pe-coverurl'), coverLabel: val('pe-coverlabel'), coverCredit: val('pe-covercredit')
        };
        if (meta.coverUrl && !safeUrl(meta.coverUrl)) errs.push('Link foto sampul harus diawali https://');
        if (meta.coverUrl && !meta.coverCredit) errs.push('Isi sumber / kredit untuk foto sampul.');
        const body = { refs: lines(val('pe-refs')) };
        if (kind === 'museum') {
            body.intro = val('pe-intro');
            body.items = [];
            document.querySelectorAll('#pd-editor [data-pd-item]').forEach((row, i) => {
                const g = (f) => String((row.querySelector('[data-f="' + f + '"]') || {}).value || '').trim();
                const it = { name: g('name'), art: g('art') || 'arca', imageUrl: g('imageUrl'), imageLabel: g('imageLabel'), imageCredit: g('imageCredit'), period: g('period'), origin: g('origin'), desc: g('desc'), func: g('func'), value: g('value'), narration: g('narration'), video: g('video'), refs: lines(g('refs')) };
                const any = it.name || it.desc || it.func || it.value || it.origin || it.imageUrl || it.video;
                if (!any) return;
                if (!it.name) errs.push('Koleksi ' + (i + 1) + ': nama objek wajib diisi.');
                if (it.imageUrl && !safeUrl(it.imageUrl)) errs.push('Koleksi ' + (i + 1) + ': link foto harus diawali https://');
                if (it.imageUrl && !it.imageCredit) errs.push('Koleksi ' + (i + 1) + ': isi sumber / kredit foto.');
                if (it.video && !ytId(it.video)) errs.push('Koleksi ' + (i + 1) + ': link video harus link YouTube.');
                body.items.push(it);
            });
            meta.count = body.items.length;
        } else {
            body.text = val('pe-text');
            body.video = val('pe-video');
            body.script = val('pe-script');
            if (body.video && !ytId(body.video)) errs.push('Link video harus link YouTube (https://youtube.com/watch?v=... atau https://youtu.be/...).');
            body.media = [];
            document.querySelectorAll('#pd-editor [data-pd-mrow]').forEach((row, i) => {
                const g = (f) => String((row.querySelector('[data-f="' + f + '"]') || {}).value || '').trim();
                const x = { url: g('url'), caption: g('caption'), credit: g('credit'), label: g('label') };
                if (!x.url && !x.caption) return;
                if (!safeUrl(x.url)) errs.push('Gambar pendukung ' + (i + 1) + ': link harus diawali https://');
                else if (!x.credit) errs.push('Gambar pendukung ' + (i + 1) + ': isi sumber / kredit.');
                body.media.push(x);
            });
        }
        return { meta: meta, body: body, errs: errs };
    }
    async function saveEditor(status) {
        if (!ed) return;
        const r = collect();
        const errs = r.errs.slice();
        if (!r.meta.title || r.meta.title.length < 3) errs.unshift('Judul wajib diisi (minimal 3 huruf).');
        if (status === 'published') {
            if (r.meta.section === 'museum') { if (!r.body.items.length) errs.push('Untuk menerbitkan, tambahkan minimal satu koleksi.'); else if (r.body.items.some((it) => !it.desc)) errs.push('Untuk menerbitkan, setiap koleksi perlu deskripsi.'); }
            else if (!r.body.text && !r.body.video && !r.body.media.length) errs.push('Untuk menerbitkan, isi materi, video, atau gambar pendukung harus ada.');
        }
        if (errs.length) return showEdErrors(errs);
        showEdErrors([]);
        const map = contentMap();
        const old = map[r.meta.id];
        const now = Date.now();
        r.meta.createdAt = (old && old.createdAt) || now;
        r.meta.updatedAt = now;
        r.meta.status = status;
        r.meta.publishedAt = status === 'published' ? ((old && old.publishedAt) || now) : ((old && old.publishedAt) || 0);
        try { await rest('PUT', 'libraryBody/' + encodeURIComponent(r.meta.id), r.body); }
        catch (e) { return showEdErrors(['Isi konten gagal disimpan ke Firebase. Pastikan internet aktif dan URL Firebase sudah diatur, lalu coba lagi.']); }
        bodyCache.set(r.meta.id, normBody(r.body));
        map[r.meta.id] = r.meta;
        persist();
        closeEditor();
        renderManager();
        updateTeacherCats();
        toast(status === 'published' ? 'Konten diterbitkan. Siswa sekarang bisa melihatnya.' : 'Draf tersimpan. Siswa belum bisa melihatnya.');
    }

    // Dipakai AI Content Studio: simpan hasil AI sebagai DRAF (tidak pernah langsung terbit)
    async function saveDraft(meta, body) {
        const now = Date.now();
        const m = Object.assign({ cover: 'auto', coverUrl: '', coverLabel: '', coverCredit: '' }, meta || {});
        m.id = 'lc-ai-' + now.toString(36) + Math.random().toString(36).slice(2, 5);
        m.status = 'draft'; m.createdAt = now; m.updatedAt = now; m.publishedAt = 0;
        try { await rest('PUT', 'libraryBody/' + encodeURIComponent(m.id), body); }
        catch (e) { return { ok: false, error: 'firebase' }; }
        bodyCache.set(m.id, normBody(body));
        contentMap()[m.id] = m;
        persist();
        renderManager();
        updateTeacherCats();
        return { ok: true, id: m.id };
    }

    window.PerpusDigital = {
        saveDraft: saveDraft,
        afterStudentRender: afterStudentRender,
        afterTeacherRender: afterTeacherRender,
        openContent: openContent,
        openEditor: openEditor,
        closeViewer: closeViewer,
        version: 'E1'
    };
})();

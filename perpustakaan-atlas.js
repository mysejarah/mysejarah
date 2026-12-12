/* ==========================================================
   PERPUSTAKAAN DIGITAL - ATLAS SEJARAH NUSANTARA
   Dipanggil oleh perpustakaan-timeline.js (dispatcher) lewat window.PerpusAtlas.
   Data: perpustakaan-atlas-data.js. Peta: Leaflet + OpenStreetMap (dimuat lewat PerpusTahapC.loadLeaflet).
   Titik/lingkaran = PERKIRAAN pusat dan jangkauan pengaruh, bukan batas wilayah resmi.
   ========================================================== */
(function () {
    'use strict';
    var D = window.PerpusAtlasData || { items: [], min: 350, max: 1950 };
    var COLORS = { hb: '#b45309', is: '#047857', kol: '#1d4ed8', jp: '#be123c', ri: '#c8102e' };
    var KIND_LABEL = { hb: 'Hindu-Buddha', is: 'Islam', kol: 'Kolonial', jp: 'Pendudukan Jepang', ri: 'Republik Indonesia' };
    var RING_KM = { inti: 40, regional: 150, luas: 450 };
    var BBOX = [[-11, 95], [6, 141]];
    var JUMPS = [400, 700, 1000, 1300, 1500, 1700, 1900, 1945];

    var S = { year: 1300, mode: 'jelajah', playing: false, timer: null, events: false, map: null, group: null, markers: {}, root: null, quiz: null };

    function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
    function active(it, y) { return it.from <= y && y <= it.to; }
    function era(y) {
        if (y < 1300) return 'Masa Hindu-Buddha';
        if (y < 1600) return 'Masa Majapahit dan awal kesultanan Islam';
        if (y < 1800) return 'Masa VOC dan kesultanan Islam';
        if (y < 1942) return 'Masa Hindia Belanda';
        if (y < 1945) return 'Masa Pendudukan Jepang';
        return 'Masa Kemerdekaan';
    }
    function dist(a, b) {
        var R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLng = (b.lng - a.lng) * Math.PI / 180;
        var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 2 * R * Math.asin(Math.sqrt(x));
    }
    function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function yr(it) { return it.from + '\u2013' + it.to; }

    // ---------- peta ----------
    function loadL() {
        var t = window.PerpusTahapC;
        return t && t.loadLeaflet ? t.loadLeaflet() : Promise.reject(new Error('leaflet'));
    }
    function labelIcon(L, it, plain) {
        var c = COLORS[it.kind] || '#7c2d12';
        return L.divIcon({ className: 'pa-pinwrap', html: '<div class="pa-pin" style="--c:' + c + '"><i></i>' + (plain ? '<span>?</span>' : '<span>' + esc(it.name) + '</span>') + '</div>', iconSize: [10, 10], iconAnchor: [5, 5], popupAnchor: [0, -6] });
    }
    function popupHtml(it) {
        return '<div class="pa-pop"><b>' + esc(it.name) + '</b><small>' + esc(yr(it)) + ' \u2022 ' + esc(it.place) + '</small><p>' + esc(it.desc) + '</p></div>';
    }
    function drawActive() {
        if (!S.map || !S.group || !window.L) return;
        var L = window.L;
        S.group.clearLayers(); S.markers = {};
        D.items.filter(function (it) { return active(it, S.year); }).forEach(function (it) {
            var c = COLORS[it.kind] || '#7c2d12';
            if (RING_KM[it.ring]) L.circle([it.lat, it.lng], { radius: RING_KM[it.ring] * 1000, color: c, weight: 1.5, dashArray: '5 5', fillColor: c, fillOpacity: 0.14, interactive: false }).addTo(S.group);
            else if (it.ring === 'nusantara') L.rectangle(BBOX, { color: c, weight: 1.5, dashArray: '6 6', fill: false, interactive: false }).addTo(S.group);
            var m = L.marker([it.lat, it.lng], { icon: labelIcon(L, it, false), title: it.name }).addTo(S.group);
            m.bindPopup(popupHtml(it), { maxWidth: 260 });
            S.markers[it.id] = m;
        });
        if (S.events) {
            var t = window.PerpusTahapC;
            var evs = t && t._all ? t._all() : [];
            evs.filter(function (e) { return e.status === 'published' && e.lat !== null && Math.abs(e.y - S.year) <= 15; }).forEach(function (e) {
                L.circleMarker([e.lat, e.lng], { radius: 6, color: '#fff', weight: 2, fillColor: '#4b2e1a', fillOpacity: 0.95 }).addTo(S.group).bindTooltip(e.y + ': ' + e.t);
            });
        }
    }
    function initMap(el) {
        loadL().then(function (L) {
            if (!document.body.contains(el)) return;
            if (S.map) { try { S.map.remove(); } catch (e) { /* abaikan */ } S.map = null; }
            var map = L.map(el, { scrollWheelZoom: false, zoomControl: false }).setView([-2.5, 117], 5);
            L.control.zoom({ position: 'bottomright' }).addTo(map);
            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
            S.map = map; S.group = L.layerGroup().addTo(map);
            if (S.mode === 'kuis') showQuestion(); else drawActive();
            setTimeout(function () { try { map.invalidateSize(); } catch (e) { /* abaikan */ } }, 120);
        }).catch(function () {
            if (!document.body.contains(el)) return;
            el.innerHTML = '<div class="pd-empty"><b>Peta belum bisa dimuat</b>Periksa koneksi internet, lalu buka lagi tab ini. Daftar kekuasaan di bawah tetap bisa dibaca.</div>';
        });
    }

    // ---------- tampilan Jelajah ----------
    function listHtml() {
        var act = D.items.filter(function (it) { return active(it, S.year); }).sort(function (a, b) { return a.from - b.from; });
        if (!act.length) return '<div class="pd-empty"><b>Belum ada catatan di tahun ini</b>Atlas ini mulai dari abad ke-4. Geser tahun ke kanan.</div>';
        return '<h4 class="pa-h">Yang berkuasa di tahun ' + S.year + ' (' + act.length + ')</h4><div class="pa-cards">' + act.map(function (it) {
            return '<div class="pa-card" style="--c:' + (COLORS[it.kind] || '#7c2d12') + '"><div class="pa-card-h"><b>' + esc(it.name) + '</b><span class="pa-kind">' + esc(KIND_LABEL[it.kind] || '') + '</span></div>' +
                '<div class="pa-meta">' + esc(yr(it)) + ' \u2022 \uD83D\uDCCD ' + esc(it.place) + '</div><p>' + esc(it.desc) + '</p>' +
                (it.who.length ? '<div class="pa-who">' + it.who.map(function (w) { return '<span class="pd-chip-sm">' + esc(w) + '</span>'; }).join('') + '</div>' : '') +
                (it.note ? '<div class="pa-warn">\u2139\uFE0F ' + esc(it.note) + '</div>' : '') +
                '<button type="button" class="pa-link" data-pa-fly="' + esc(it.id) + '">Lihat di peta</button></div>';
        }).join('') + '</div>';
    }
    function updateJelajah() {
        var r = S.root; if (!r) return;
        var y = r.querySelector('[data-pa-year]'); if (y) y.textContent = S.year;
        var e = r.querySelector('[data-pa-era]'); if (e) e.textContent = era(S.year);
        var rg = r.querySelector('[data-pa-range]'); if (rg && Number(rg.value) !== S.year) rg.value = S.year;
        var l = r.querySelector('[data-pa-list]'); if (l) { l.innerHTML = listHtml(); bindList(l); }
        r.querySelectorAll('[data-pa-jump]').forEach(function (b) { b.classList.toggle('on', Number(b.getAttribute('data-pa-jump')) === S.year); });
        drawActive();
    }
    function bindList(l) {
        l.querySelectorAll('[data-pa-fly]').forEach(function (b) {
            b.addEventListener('click', function () {
                var it = D.items.filter(function (x) { return x.id === b.getAttribute('data-pa-fly'); })[0];
                if (!it || !S.map) return;
                S.map.flyTo([it.lat, it.lng], it.ring === 'luas' || it.ring === 'nusantara' ? 5 : 7, { duration: 0.8 });
                var m = S.markers[it.id]; if (m) setTimeout(function () { m.openPopup(); }, 700);
                var box = S.root.querySelector('.pa-mapbox'); if (box && box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
        });
    }
    function setYear(y) { S.year = Math.max(D.min, Math.min(D.max, Math.round(y))); updateJelajah(); }
    function stopPlay() { S.playing = false; if (S.timer) { clearInterval(S.timer); S.timer = null; } var b = S.root && S.root.querySelector('[data-pa-play]'); if (b) b.textContent = '\u25B6 Putar'; }
    function togglePlay() {
        if (S.playing) return stopPlay();
        if (S.year >= D.max) S.year = D.min;
        S.playing = true;
        var b = S.root.querySelector('[data-pa-play]'); if (b) b.textContent = '\u23F8 Berhenti';
        S.timer = setInterval(function () {
            if (!document.body.contains(S.root)) return stopPlay();
            if (S.year >= D.max) return stopPlay();
            setYear(S.year + 10);
        }, 450);
    }

    // ---------- Kuis ----------
    function makeQuiz() {
        var items = D.items, qs = [], guard = 0;
        var mapable = items.filter(function (i) { return i.ring !== 'none' && i.ring !== 'nusantara'; });
        while (qs.length < 5 && guard++ < 300) {
            var e = pick(mapable);
            var lo = e.from, hi = Math.min(e.to, D.max);
            var y = Math.round((lo + Math.random() * (hi - lo)) / 10) * 10;
            y = Math.max(lo, Math.min(hi, y));
            var clash = items.some(function (x) { return x !== e && active(x, y) && dist(x, e) < 40; });
            if (clash) continue;
            if (qs.some(function (q) { return q.e === e; })) continue;
            var others = shuffle(items.filter(function (x) { return x !== e && !active(x, y); })).slice(0, 3);
            if (others.length < 3) continue;
            qs.push({ type: 'peta', e: e, y: y, options: shuffle([e].concat(others)).map(function (x) { return x.name; }), answer: e.name });
        }
        guard = 0;
        while (qs.length < 8 && guard++ < 300) {
            var a = pick(items), b = pick(items);
            if (a === b || Math.abs(a.from - b.from) < 60) continue;
            if (qs.some(function (q) { return q.type === 'urut' && (q.a === a || q.b === a || q.a === b || q.b === b); })) continue;
            var first = a.from < b.from ? a : b;
            qs.push({ type: 'urut', a: a, b: b, options: shuffle([a.name, b.name]), answer: first.name, e: first });
        }
        return { list: shuffle(qs), i: 0, score: 0, done: false, answered: false };
    }
    function quizHtml() {
        var Q = S.quiz;
        if (!Q) return '';
        if (Q.done) {
            var pct = Math.round(Q.score / Q.list.length * 100);
            return '<div class="pa-qcard pa-qend"><h4>Selesai!</h4><div class="pa-score">' + Q.score + ' / ' + Q.list.length + '</div><p>' + (pct >= 80 ? 'Hebat! Kamu paham urutan kerajaan di Nusantara.' : pct >= 50 ? 'Lumayan! Coba jelajahi atlas lagi lalu ulangi kuisnya.' : 'Tidak apa-apa. Jelajahi atlas dulu, lalu coba lagi.') + '</p><button type="button" class="pa-btn on" data-pa-qagain>Main lagi</button></div>';
        }
        var q = Q.list[Q.i];
        var title = q.type === 'peta'
            ? 'Pada tahun <b>' + q.y + '</b>, kekuasaan apa yang berpusat di titik bertanda <b>?</b> pada peta?'
            : 'Mana yang <b>lebih dulu berdiri</b>?';
        return '<div class="pa-qcard"><div class="pa-qn">Soal ' + (Q.i + 1) + ' dari ' + Q.list.length + ' \u2022 Skor ' + Q.score + '</div><p class="pa-qt">' + title + '</p>' +
            '<div class="pa-opts">' + q.options.map(function (o) { return '<button type="button" class="pa-opt" data-pa-ans="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>' +
            '<div class="pa-fb" data-pa-fb hidden></div></div>';
    }
    function showQuestion() {
        var Q = S.quiz, r = S.root; if (!r) return;
        var box = r.querySelector('[data-pa-quiz]'); if (box) { box.innerHTML = quizHtml(); bindQuiz(box); }
        var mapbox = r.querySelector('.pa-mapbox');
        var q = Q && !Q.done ? Q.list[Q.i] : null;
        if (mapbox) mapbox.style.display = q && q.type === 'peta' ? '' : 'none';
        if (q && q.type === 'peta' && S.map && window.L && S.group) {
            S.group.clearLayers();
            window.L.marker([q.e.lat, q.e.lng], { icon: labelIcon(window.L, q.e, true) }).addTo(S.group);
            S.map.setView([q.e.lat, q.e.lng], 6);
            setTimeout(function () { try { S.map.invalidateSize(); } catch (e) { /* abaikan */ } }, 80);
        }
    }
    function bindQuiz(box) {
        box.querySelectorAll('[data-pa-ans]').forEach(function (b) {
            b.addEventListener('click', function () {
                var Q = S.quiz; if (!Q || Q.answered) return;
                Q.answered = true;
                var q = Q.list[Q.i], ok = b.getAttribute('data-pa-ans') === q.answer;
                if (ok) Q.score++;
                box.querySelectorAll('[data-pa-ans]').forEach(function (x) {
                    x.disabled = true;
                    if (x.getAttribute('data-pa-ans') === q.answer) x.classList.add('good');
                    else if (x === b) x.classList.add('bad');
                });
                var fb = box.querySelector('[data-pa-fb]');
                var e = q.e;
                fb.hidden = false;
                fb.innerHTML = '<b>' + (ok ? '\u2705 Benar!' : '\u274C Belum tepat.') + '</b> ' + (q.type === 'peta'
                    ? esc(e.name) + ' (' + esc(yr(e)) + ') berpusat di ' + esc(e.place) + '. ' + esc(e.desc)
                    : esc(q.answer) + ' berdiri sekitar tahun ' + e.from + ', sedangkan yang lain sekitar tahun ' + (q.a === e ? q.b.from : q.a.from) + '.') +
                    '<div><button type="button" class="pa-btn on" data-pa-next>' + (Q.i + 1 >= Q.list.length ? 'Lihat skor' : 'Soal berikutnya') + '</button></div>';
                fb.querySelector('[data-pa-next]').addEventListener('click', function () {
                    Q.answered = false; Q.i++;
                    if (Q.i >= Q.list.length) Q.done = true;
                    showQuestion();
                });
            });
        });
        var again = box.querySelector('[data-pa-qagain]');
        if (again) again.addEventListener('click', function () { S.quiz = makeQuiz(); showQuestion(); });
    }
    function setMode(m) {
        S.mode = m; stopPlay();
        var r = S.root; if (!r) return;
        r.querySelectorAll('[data-pa-mode]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-pa-mode') === m); });
        r.querySelector('[data-pa-jel]').hidden = m !== 'jelajah';
        r.querySelector('[data-pa-quiz]').hidden = m !== 'kuis';
        var jf = r.querySelector('[data-pa-jelfoot]'); if (jf) jf.hidden = m !== 'jelajah';
        var mapbox = r.querySelector('.pa-mapbox');
        if (m === 'jelajah') { if (mapbox) mapbox.style.display = ''; updateJelajah(); if (S.map) setTimeout(function () { try { S.map.invalidateSize(); } catch (e) { /* abaikan */ } }, 80); }
        else { if (!S.quiz) S.quiz = makeQuiz(); showQuestion(); }
    }

    // ---------- render utama ----------
    function render(box) {
        if (box.querySelector('[data-pa-root]')) { S.root = box.querySelector('[data-pa-root]'); if (S.map) setTimeout(function () { try { S.map.invalidateSize(); } catch (e) { /* abaikan */ } }, 80); return; }
        box.innerHTML = '<div class="pa-wrap" data-pa-root>' +
            '<div class="pa-head"><div><h3>Atlas Sejarah Nusantara</h3><p>Geser tahun untuk melihat kerajaan dan kekuasaan yang ada saat itu.</p></div>' +
            '<div class="pa-tabs"><button type="button" class="pa-btn on" data-pa-mode="jelajah">\uD83D\uDDFA\uFE0F Jelajah</button><button type="button" class="pa-btn" data-pa-mode="kuis">\uD83C\uDFAF Kuis</button></div></div>' +
            '<div data-pa-jel><div class="pa-ctl"><div class="pa-year"><span data-pa-year>' + S.year + '</span><small data-pa-era></small></div>' +
            '<input type="range" class="pa-range" min="' + D.min + '" max="' + D.max + '" step="5" value="' + S.year + '" data-pa-range aria-label="Pilih tahun">' +
            '<div class="pa-btns"><button type="button" class="pa-btn" data-pa-step="-10">\u25C0 \u221210</button><button type="button" class="pa-btn on" data-pa-play>\u25B6 Putar</button><button type="button" class="pa-btn" data-pa-step="10">+10 \u25B6</button></div>' +
            '<div class="pa-jumps">' + JUMPS.map(function (y) { return '<button type="button" class="pa-jump" data-pa-jump="' + y + '">' + y + '</button>'; }).join('') + '</div></div></div>' +
            '<div data-pa-quiz hidden></div>' +
            '<div class="pa-mapbox"><div class="pa-map" data-pa-map></div></div>' +
            '<div data-pa-jelfoot><label class="pa-chk"><input type="checkbox" data-pa-ev> Tampilkan peristiwa dari Garis Waktu (\u00B115 tahun)</label>' +
            '<p class="pa-disc">Titik dan lingkaran adalah <b>perkiraan</b> pusat dan jangkauan pengaruh, bukan batas wilayah resmi. Para ahli sering berbeda pendapat tentang tahun dan luasnya. Peta \u00A9 kontributor OpenStreetMap.</p>' +
            '<div data-pa-list></div></div></div>';
        var r = box.querySelector('[data-pa-root]'); S.root = r;
        r.querySelector('[data-pa-range]').addEventListener('input', function (e) { stopPlay(); setYear(Number(e.target.value)); });
        r.querySelectorAll('[data-pa-step]').forEach(function (b) { b.addEventListener('click', function () { stopPlay(); setYear(S.year + Number(b.getAttribute('data-pa-step'))); }); });
        r.querySelectorAll('[data-pa-jump]').forEach(function (b) { b.addEventListener('click', function () { stopPlay(); setYear(Number(b.getAttribute('data-pa-jump'))); }); });
        r.querySelector('[data-pa-play]').addEventListener('click', togglePlay);
        r.querySelectorAll('[data-pa-mode]').forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-pa-mode')); }); });
        r.querySelector('[data-pa-ev]').addEventListener('change', function (e) { S.events = !!e.target.checked; drawActive(); });
        S.mode = 'jelajah';
        initMap(r.querySelector('[data-pa-map]'));
        updateJelajah();
    }

    window.PerpusAtlas = { count: function () { return D.items.length; }, render: render, _data: D };
})();

/* ==========================================================
   PERPUSTAKAAN DIGITAL - Tahap C: History Timeline + Peta Interaktif
   Modul terpisah. Dipanggil oleh perpustakaan.js lewat window.PerpusTahapC.
   Jika file ini gagal dimuat, kartu Timeline & Peta tetap tampil "Segera" dan fitur lain normal.
   Data : bawaan di perpustakaan-timeline-data.js (read-only)
          + perubahan/tambahan guru di state.libraryEvents (ikut sinkronisasi lama)
   Peta : Leaflet + OpenStreetMap (gratis, tanpa API key). Hanya lokasi bertanda terverifikasi
          (lat/lng) yang digambar; lainnya hanya didaftar sebagai "belum diverifikasi".
   ========================================================== */
(function () {
    'use strict';
    var SEED = window.PerpusTimelineSeed || { events: [], scenes: {}, refs: [] };
    var LEAFLET_JS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js';
    var LEAFLET_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css';

    var PERIODS = [
        { id: 'rempah', label: 'Jalur Rempah' },
        { id: 'kolonial', label: 'Kolonialisme' },
        { id: 'pergerakan', label: 'Pergerakan Nasional' },
        { id: 'jepang', label: 'Pendudukan Jepang' },
        { id: 'kemerdekaan', label: 'Kemerdekaan' }
    ];
    var SCENE_OPTS = [['naskah', 'Naskah / perjanjian'], ['kapal', 'Kapal'], ['benteng', 'Benteng'], ['bendera', 'Bendera'], ['rempah', 'Rempah'], ['keris', 'Keris / perlawanan'], ['gedung', 'Gedung'], ['api', 'Api'], ['matahari', 'Matahari'], ['padi', 'Tanaman / pertanian'], ['jalan', 'Jalan']];

    function esc(s) {
        return String(s === null || s === undefined ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function asArr(v) {
        if (Array.isArray(v)) return v.filter(function (x) { return x !== null && x !== undefined; });
        if (v && typeof v === 'object') return Object.keys(v).sort(function (a, b) { return Number(a) - Number(b); }).map(function (k) { return v[k]; }).filter(function (x) { return x !== null && x !== undefined; });
        return [];
    }
    function safeUrl(u) { u = String(u || '').trim(); return /^https:\/\//i.test(u) ? u : ''; }
    function periodLabel(id) { for (var i = 0; i < PERIODS.length; i++) if (PERIODS[i].id === id) return PERIODS[i].label; return ''; }

    // ---------- data ----------
    function BR() { return window.PerpusBridge || null; }
    function appState() { var b = BR(); return b ? b.state() : null; }
    function toast(m) { var b = BR(); if (b && b.toast) b.toast(m); }
    function persist() { var b = BR(); if (b && b.persist) b.persist(); }
    function evMap() {
        var st = appState();
        if (!st) return {};
        if (!st.libraryEvents || typeof st.libraryEvents !== 'object') st.libraryEvents = {};
        return st.libraryEvents;
    }
    function norm(e, seed) {
        var pl = e.pl && typeof e.pl === 'object' ? e.pl : null;
        var lat = pl ? Number(pl.lat) : NaN, lng = pl ? Number(pl.lng) : NaN;
        var ok = !!(pl && pl.v && isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180);
        return {
            id: String(e.id), y: Number(e.y) || 0, ye: e.ye ? Number(e.ye) : null, d: String(e.d || ''),
            t: String(e.t || ''), s: String(e.s || ''), p: String(e.p || 'kolonial'),
            who: asArr(e.who).map(String), sc: String(e.sc || 'naskah'),
            img: safeUrl(e.img), cap: String(e.cap || ''),
            pn: pl ? String(pl.n || '') : '', lat: ok ? lat : null, lng: ok ? lng : null,
            status: e.status === 'draft' ? 'draft' : 'published',
            seed: !!seed, ov: !seed ? false : false, u: Number(e.u) || 0
        };
    }
    function allEvents() {
        var map = evMap(), out = [], seen = {};
        (SEED.events || []).forEach(function (s) {
            var o = map[s.id];
            var n = o && typeof o === 'object' ? norm(o, true) : norm(s, true);
            n.ov = !!(o && typeof o === 'object');
            out.push(n); seen[s.id] = true;
        });
        Object.keys(map).forEach(function (k) {
            var o = map[k];
            if (seen[k] || !o || typeof o !== 'object' || !o.id) return;
            out.push(norm(o, false));
        });
        out.sort(function (a, b) { return (a.y - b.y) || ((a.ye || 0) - (b.ye || 0)) || a.t.localeCompare(b.t); });
        return out;
    }
    function visible() { return allEvents().filter(function (e) { return e.status === 'published'; }); }
    function yearTxt(e) { return e.ye && e.ye !== e.y ? e.y + '\u2013' + e.ye : String(e.y); }
    function sceneSvg(k) { return '<svg viewBox="0 0 64 64" aria-hidden="true">' + (SEED.scenes[k] || SEED.scenes.naskah || '') + '</svg>'; }

    // ---------- API untuk perpustakaan.js ----------
    var S = { period: 'ALL', q: '', focus: '', sig: '', mapObj: null, markers: {}, leaflet: null, loading: null };

    function count(cat) {
        if (cat === 'video') return window.PerpusVideo ? window.PerpusVideo.count() : 0;
        if (cat === 'atlas') return window.PerpusAtlas ? window.PerpusAtlas.count() : 0;
        if (cat === 'kamus') return window.PerpusKamus ? window.PerpusKamus.count() : 0;
        var v = visible();
        return cat === 'peta' ? v.filter(function (e) { return e.lat !== null; }).length : v.length;
    }
    function periodChips(list) {
        var cnt = {};
        list.forEach(function (e) { cnt[e.p] = (cnt[e.p] || 0) + 1; });
        var h = '<button type="button" class="pd-chip' + (S.period === 'ALL' ? ' on' : '') + '" data-pt-p="ALL">Semua<small>' + list.length + '</small></button>';
        PERIODS.forEach(function (p) {
            if (!cnt[p.id]) return;
            h += '<button type="button" class="pd-chip' + (S.period === p.id ? ' on' : '') + '" data-pt-p="' + p.id + '">' + esc(p.label) + '<small>' + cnt[p.id] + '</small></button>';
        });
        return h;
    }
    function matches(e) {
        if (S.period !== 'ALL' && e.p !== S.period) return false;
        var w = S.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
        if (!w.length) return true;
        var hay = (e.t + ' ' + e.s + ' ' + e.d + ' ' + e.who.join(' ') + ' ' + e.pn + ' ' + periodLabel(e.p) + ' ' + e.y).toLowerCase();
        return w.every(function (x) { return hay.indexOf(x) >= 0; });
    }
    function sigOf(cat) {
        return cat + '|' + allEvents().map(function (e) { return e.id + ':' + e.u + ':' + e.status + ':' + e.t.length + ':' + e.s.length; }).join(',');
    }

    function renderStudent(cat, box, ctx) {
        if (cat === 'video') { if (window.PerpusVideo) window.PerpusVideo.renderStudent(box, ctx); return; }
        if (cat === 'atlas') { if (window.PerpusAtlas) window.PerpusAtlas.render(box); return; }
        if (cat === 'kamus') { if (window.PerpusKamus) window.PerpusKamus.renderStudent(box); return; }
        var sig = sigOf(cat) + '|' + S.period + '|' + S.q + '|' + S.focus;
        if (box.getAttribute('data-pt-sig') === sig && box.firstChild) { fixMapSize(); return; }
        box.setAttribute('data-pt-sig', sig);
        var list = visible();
        var shell =
            '<div class="pt-wrap" data-pt-cat="' + cat + '">' +
            '<div class="pt-head"><div><h3>' + (cat === 'peta' ? 'Peta Interaktif' : 'Timeline Sejarah') + '</h3>' +
            '<p>' + (cat === 'peta' ? 'Ketuk penanda untuk membaca peristiwa di lokasinya.' : 'Telusuri peristiwa secara berurutan, dari masa ke masa.') + '</p></div>' +
            '<div class="pt-search"><input type="search" data-pt-q placeholder="Cari peristiwa, tokoh, tempat..." value="' + esc(S.q) + '" autocomplete="off" aria-label="Cari peristiwa"></div></div>' +
            '<div class="pd-chips pt-chips">' + periodChips(list) + '</div>' +
            '<div data-pt-body></div>' +
            '<p class="pt-ref">Ringkasan untuk belajar. Rujukan umum: ' + esc((SEED.refs || []).join('; ')) + '.</p></div>';
        box.innerHTML = shell;
        box.querySelectorAll('[data-pt-p]').forEach(function (b) {
            b.addEventListener('click', function () { S.period = b.getAttribute('data-pt-p'); S.focus = ''; box.removeAttribute('data-pt-sig'); renderStudent(cat, box); });
        });
        var q = box.querySelector('[data-pt-q]');
        q.addEventListener('input', function () {
            S.q = q.value; S.focus = '';
            var pos = q.selectionStart;
            box.removeAttribute('data-pt-sig'); renderStudent(cat, box);
            var q2 = box.querySelector('[data-pt-q]'); if (q2) { q2.focus(); try { q2.setSelectionRange(pos, pos); } catch (e) { /* abaikan */ } }
        });
        var body = box.querySelector('[data-pt-body]');
        if (cat === 'peta') renderMap(body, list.filter(matches)); else renderTimeline(body, list.filter(matches));
    }

    // ---------- Timeline ----------
    function eventCard(e, withPlaceBtn) {
        var img = e.img ? '<figure class="pt-photo"><img src="' + esc(e.img) + '" alt="' + esc(e.t) + '" loading="lazy" referrerpolicy="no-referrer"><figcaption>' + esc(e.cap || 'Dokumentasi') + '</figcaption></figure>' : '';
        var who = e.who.length ? '<div class="pt-who"><span class="pt-lbl">Tokoh</span>' + e.who.map(function (x) { return '<span class="pd-chip-sm">' + esc(x) + '</span>'; }).join('') + '</div>' : '';
        var place = '';
        if (e.pn) {
            place = '<div class="pt-place"><span>\uD83D\uDCCD ' + esc(e.pn) + '</span>' +
                (e.lat !== null && withPlaceBtn ? '<button type="button" class="pt-link" data-pt-map="' + esc(e.id) + '">Lihat di peta</button>' : '') +
                (e.lat === null ? '<em class="pt-unv">lokasi belum diverifikasi</em>' : '') + '</div>';
        }
        return '<div class="pt-art" aria-hidden="true">' + sceneSvg(e.sc) + '</div>' +
            '<div class="pt-main"><div class="pt-date">' + esc(e.d || yearTxt(e)) + ' <span class="pt-per">' + esc(periodLabel(e.p)) + '</span></div>' +
            '<h4>' + esc(e.t) + '</h4><p>' + esc(e.s) + '</p>' + img + who + place +
            '<p class="pt-ilus">Gambar berupa ilustrasi, bukan foto asli.</p></div>';
    }
    function renderTimeline(body, list) {
        if (!list.length) { body.innerHTML = '<div class="pd-empty"><b>Tidak ada peristiwa</b>Coba kata kunci lain atau pilih periode yang berbeda.</div>'; return; }
        body.innerHTML = '<ol class="pt-line">' + list.map(function (e) {
            return '<li class="pt-item" data-pt-id="' + esc(e.id) + '"><div class="pt-year"><span>' + esc(yearTxt(e)) + '</span></div><div class="pt-card">' + eventCard(e, true) + '</div></li>';
        }).join('') + '</ol>';
        body.querySelectorAll('[data-pt-map]').forEach(function (b) {
            b.addEventListener('click', function () { jump('peta', b.getAttribute('data-pt-map')); });
        });
        if (S.focus) {
            var el = body.querySelector('[data-pt-id="' + S.focus.replace(/"/g, '') + '"]');
            if (el) { el.classList.add('pt-hit'); setTimeout(function () { try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (x) { /* abaikan */ } }, 60); }
            S.focus = '';
        }
    }
    function jump(cat, id) {
        S.focus = id || '';
        S.period = 'ALL'; S.q = '';
        var btn = document.querySelector('[data-pd-cat="' + cat + '"]');
        if (btn) btn.click();
    }

    // ---------- Peta ----------
    function loadLeaflet() {
        if (window.L && window.L.map) return Promise.resolve(window.L);
        if (S.loading) return S.loading;
        S.loading = new Promise(function (resolve, reject) {
            if (!document.querySelector('link[data-pt-leaflet]')) {
                var l = document.createElement('link');
                l.rel = 'stylesheet'; l.href = LEAFLET_CSS; l.setAttribute('data-pt-leaflet', '1');
                document.head.appendChild(l);
            }
            var s = document.createElement('script');
            s.src = LEAFLET_JS; s.async = true;
            s.onload = function () { window.L && window.L.map ? resolve(window.L) : reject(new Error('leaflet')); };
            s.onerror = function () { S.loading = null; reject(new Error('leaflet')); };
            document.head.appendChild(s);
        });
        return S.loading;
    }
    function fixMapSize() { if (S.mapObj) setTimeout(function () { try { S.mapObj.invalidateSize(); } catch (e) { /* abaikan */ } }, 80); }
    function popupHtml(e) {
        return '<div class="pt-pop"><b>' + esc(e.t) + '</b><small>' + esc(e.d || yearTxt(e)) + ' \u2022 ' + esc(e.pn) + '</small>' +
            '<p>' + esc(e.s.length > 190 ? e.s.slice(0, 187) + '...' : e.s) + '</p>' +
            '<button type="button" class="pt-link" data-pt-tl="' + esc(e.id) + '">Baca di Timeline</button></div>';
    }
    function renderMap(body, list) {
        var plotted = list.filter(function (e) { return e.lat !== null; });
        var unver = list.filter(function (e) { return e.lat === null && e.pn; });
        body.innerHTML = '<div class="pt-mapbox"><div class="pt-map" data-pt-map-el></div><div class="pt-maplock" data-pt-maplock hidden></div></div>' +
            '<p class="pt-note">Peta \u00A9 kontributor OpenStreetMap. Hanya lokasi yang sudah ditandai terverifikasi yang digambar di peta.</p>' +
            (unver.length ? '<div class="pt-unvbox"><b>Lokasi belum diverifikasi (belum ada di peta)</b><ul>' + unver.map(function (e) {
                return '<li><span>' + esc(e.pn) + '</span> \u2013 ' + esc(e.t) + ' <small>(' + esc(yearTxt(e)) + ')</small> <button type="button" class="pt-link" data-pt-tl="' + esc(e.id) + '">Timeline</button></li>';
            }).join('') + '</ul></div>' : '');
        body.querySelectorAll('[data-pt-tl]').forEach(function (b) { b.addEventListener('click', function () { jump('timeline', b.getAttribute('data-pt-tl')); }); });
        var el = body.querySelector('[data-pt-map-el]');
        loadLeaflet().then(function (L) {
            if (!document.body.contains(el)) return;
            if (S.mapObj) { try { S.mapObj.remove(); } catch (e) { /* abaikan */ } S.mapObj = null; }
            var map = L.map(el, { scrollWheelZoom: false, worldCopyJump: false, zoomControl: false }).setView([-2.5, 118], 5);
            L.control.zoom({ position: 'bottomright' }).addTo(map);
            S.mapObj = map; S.markers = {};
            L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
            var pts = [];
            plotted.forEach(function (e) {
                var icon = L.divIcon({ className: 'pt-pinwrap', html: '<div class="pt-pin"><span>' + esc(String(e.y)) + '</span></div>', iconSize: [46, 30], iconAnchor: [23, 30], popupAnchor: [0, -28] });
                var m = L.marker([e.lat, e.lng], { icon: icon, title: e.t + ' (' + e.y + ')' }).addTo(map);
                m.bindPopup(popupHtml(e), { maxWidth: 270 });
                S.markers[e.id] = m;
                if (e.lat > -12 && e.lat < 7 && e.lng > 94 && e.lng < 142) pts.push([e.lat, e.lng]);
            });
            map.on('popupopen', function (ev) {
                var n = ev.popup.getElement ? ev.popup.getElement() : null;
                if (!n) return;
                n.querySelectorAll('[data-pt-tl]').forEach(function (b) { b.addEventListener('click', function () { jump('timeline', b.getAttribute('data-pt-tl')); }); });
            });
            if (!plotted.length) return;
            var focus = S.focus && S.markers[S.focus] ? S.focus : '';
            if (focus) {
                var m2 = S.markers[focus];
                map.setView(m2.getLatLng(), 8);
                setTimeout(function () { m2.openPopup(); }, 250);
                S.focus = '';
            } else if (pts.length) {
                map.fitBounds(pts, { padding: [28, 28], maxZoom: 7 });
            }
            fixMapSize();
        }).catch(function () {
            if (!document.body.contains(el)) return;
            el.outerHTML = '<div class="pd-empty"><b>Peta belum bisa dimuat</b>Periksa koneksi internet, lalu buka lagi tab ini. Daftar lokasi tetap tersedia di Timeline.</div>';
        });
    }

    // ---------- Guru: pengelola peristiwa ----------
    var mgrFilter = 'ALL';
    function statusChip(e) { return e.status === 'published' ? '<span class="pd-status st-pub">Terbit</span>' : '<span class="pd-status st-draft">Draf</span>'; }
    function mountTeacher(root) {
        if (!root || root.querySelector('[data-pt-mgr]')) return;
        var sec = document.createElement('div');
        sec.className = 'pd-mgr pt-mgr';
        sec.setAttribute('data-pt-mgr', '1');
        sec.innerHTML = '<div class="pd-mgr-head"><h3>\uD83D\uDDFA\uFE0F Timeline &amp; Peta: Peristiwa Sejarah</h3><div class="pd-mgr-actions"><button type="button" class="pd-btn-sm" data-pt-new>+ Peristiwa</button></div></div>' +
            '<p class="pd-note">Sudah terisi ' + (SEED.events || []).length + ' peristiwa awal. Bapak bisa mengubah, menyembunyikan (jadikan draf), atau menambah peristiwa. Lokasi hanya tampil di peta jika koordinat diisi dan dicentang \u201Csudah diverifikasi\u201D.</p>' +
            '<div class="pd-chips" data-pt-chips></div><div data-pt-list></div>';
        var studio = root.querySelector('.pd-studio');
        if (studio) root.insertBefore(sec, studio); else root.appendChild(sec);
        sec.querySelector('[data-pt-new]').addEventListener('click', function () { openEditor(null); });
        refreshTeacher();
    }
    function refreshTeacher() {
        var box = document.querySelector('[data-pt-list]');
        if (!box) return;
        var all = allEvents();
        var cnt = function (s) { return s === 'ALL' ? all.length : all.filter(function (e) { return e.status === s; }).length; };
        var chips = document.querySelector('[data-pt-chips]');
        if (chips) {
            chips.innerHTML = [['ALL', 'Semua'], ['published', 'Terbit'], ['draft', 'Draf']].map(function (x) {
                return '<button type="button" class="pd-chip' + (mgrFilter === x[0] ? ' on' : '') + '" data-pt-mf="' + x[0] + '">' + x[1] + '<small>' + cnt(x[0]) + '</small></button>';
            }).join('');
            chips.querySelectorAll('[data-pt-mf]').forEach(function (b) { b.addEventListener('click', function () { mgrFilter = b.getAttribute('data-pt-mf'); refreshTeacher(); }); });
        }
        var rows = all.filter(function (e) { return mgrFilter === 'ALL' || e.status === mgrFilter; });
        box.innerHTML = rows.map(function (e) {
            var loc = e.lat !== null ? '\uD83D\uDCCD di peta' : (e.pn ? '\uD83D\uDCCD belum diverifikasi' : 'tanpa lokasi');
            return '<div class="pd-row"><div class="pd-row-main"><b>' + esc(yearTxt(e)) + ' \u2022 ' + esc(e.t) + '</b><small>' + esc(periodLabel(e.p)) + ' \u2022 ' + loc + (e.seed ? (e.ov ? ' \u2022 bawaan (sudah diubah)' : ' \u2022 bawaan') : ' \u2022 buatan Bapak') + '</small></div>' +
                statusChip(e) + '<div class="pd-row-btns">' +
                '<button type="button" data-pt-act="edit" data-id="' + esc(e.id) + '">Edit</button>' +
                (e.status === 'published' ? '<button type="button" data-pt-act="draft" data-id="' + esc(e.id) + '">Jadikan Draf</button>' : '<button type="button" class="pd-go" data-pt-act="publish" data-id="' + esc(e.id) + '">Terbitkan</button>') +
                (e.seed && e.ov ? '<button type="button" data-pt-act="reset" data-id="' + esc(e.id) + '">Kembalikan ke bawaan</button>' : '') +
                (!e.seed ? '<button type="button" data-pt-act="del" data-id="' + esc(e.id) + '">Hapus</button>' : '') +
                '</div></div>';
        }).join('') || '<div class="pd-empty"><b>Belum ada peristiwa</b>Klik + Peristiwa untuk menambah.</div>';
        box.querySelectorAll('[data-pt-act]').forEach(function (b) { b.addEventListener('click', function () { mgrAct(b.getAttribute('data-pt-act'), b.getAttribute('data-id')); }); });
    }
    function rawOf(id) {
        var map = evMap();
        if (map[id] && typeof map[id] === 'object') return JSON.parse(JSON.stringify(map[id]));
        for (var i = 0; i < SEED.events.length; i++) if (SEED.events[i].id === id) return JSON.parse(JSON.stringify(SEED.events[i]));
        return null;
    }
    function afterChange() { persist(); refreshTeacher(); S.sig = ''; document.querySelectorAll('[data-pt-sig]').forEach(function (n) { n.removeAttribute('data-pt-sig'); }); }
    function mgrAct(act, id) {
        var map = evMap();
        if (act === 'edit') return openEditor(id);
        if (act === 'publish' || act === 'draft') {
            var r = rawOf(id); if (!r) return;
            r.status = act === 'publish' ? 'published' : 'draft'; r.u = Date.now();
            map[id] = r; afterChange();
            return toast(act === 'publish' ? 'Peristiwa diterbitkan.' : 'Peristiwa disembunyikan dari siswa (draf).');
        }
        if (act === 'reset') { delete map[id]; afterChange(); return toast('Peristiwa dikembalikan ke isi bawaan.'); }
        if (act === 'del') {
            if (!window.confirm('Hapus peristiwa ini secara permanen?')) return;
            delete map[id]; afterChange(); toast('Peristiwa dihapus.');
        }
    }

    function opt(list, cur) { return list.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(cur) === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); }
    function fld(label, inner, cls, help) { return '<div class="pd-f ' + (cls || '') + '"><label>' + label + '</label>' + inner + (help ? '<small>' + help + '</small>' : '') + '</div>'; }
    function ensureModal() {
        var m = document.getElementById('pt-editor');
        if (m) return m;
        m = document.createElement('div');
        m.id = 'pt-editor'; m.className = 'pd-modal pd-ed-modal'; m.hidden = true;
        m.innerHTML = '<div class="pd-modal-box pd pd-ed-box" role="dialog" aria-modal="true"><div data-pt-ebody></div></div>';
        document.body.appendChild(m);
        return m;
    }
    function closeEditor() { var m = document.getElementById('pt-editor'); if (m) m.hidden = true; document.body.classList.remove('pd-lock'); }
    function openEditor(id) {
        var m = ensureModal();
        var raw = id ? rawOf(id) : null;
        var e = raw ? norm(raw, false) : { id: '', y: '', ye: '', d: '', t: '', s: '', p: 'kolonial', who: [], sc: 'naskah', img: '', cap: '', pn: '', lat: null, lng: null, status: 'draft' };
        var rp = raw && raw.pl ? raw.pl : {};
        var ver = !!(rp && rp.v);
        var body = m.querySelector('[data-pt-ebody]');
        body.innerHTML = '<button type="button" class="pd-x" data-pt-x aria-label="Tutup">\u00D7</button>' +
            '<div class="pd-ed-head"><h3>' + (id ? 'Edit Peristiwa' : 'Peristiwa Baru') + '</h3></div>' +
            '<div class="pd-ed-errs" data-pt-errs hidden></div>' +
            '<div class="pt-g2">' +
            fld('Tahun *', '<input type="number" id="pt-y" value="' + esc(raw ? e.y : '') + '" placeholder="1945" min="1" max="2100">') +
            fld('Tahun akhir (opsional)', '<input type="number" id="pt-ye" value="' + esc(e.ye || '') + '" placeholder="untuk peristiwa panjang">') + '</div>' +
            fld('Tanggal / keterangan waktu', '<input type="text" id="pt-d" value="' + esc(e.d) + '" placeholder="17 Agustus 1945" autocomplete="off">') +
            fld('Judul peristiwa *', '<input type="text" id="pt-t" value="' + esc(e.t) + '" maxlength="120" autocomplete="off">') +
            fld('Ringkasan *', '<textarea id="pt-s" rows="5" maxlength="900" placeholder="2\u20134 kalimat: apa yang terjadi, siapa, dan mengapa penting.">' + esc(e.s) + '</textarea>') +
            '<div class="pt-g2">' + fld('Periode', '<select id="pt-p">' + opt(PERIODS.map(function (p) { return [p.id, p.label]; }), e.p) + '</select>') +
            fld('Ilustrasi', '<select id="pt-sc">' + opt(SCENE_OPTS, e.sc) + '</select>') + '</div>' +
            fld('Tokoh (satu per baris)', '<textarea id="pt-who" rows="3">' + esc(e.who.join('\n')) + '</textarea>') +
            '<div class="pt-box"><b>Lokasi di peta (opsional)</b>' +
            fld('Nama tempat', '<input type="text" id="pt-pn" value="' + esc(e.pn) + '" autocomplete="off">') +
            '<div class="pt-g2">' + fld('Lintang (lat)', '<input type="text" id="pt-lat" inputmode="decimal" value="' + esc(rp && rp.lat !== undefined && rp.lat !== null ? rp.lat : '') + '" placeholder="-6.20">') +
            fld('Bujur (lng)', '<input type="text" id="pt-lng" inputmode="decimal" value="' + esc(rp && rp.lng !== undefined && rp.lng !== null ? rp.lng : '') + '" placeholder="106.83">') + '</div>' +
            '<label class="pt-chk"><input type="checkbox" id="pt-v"' + (ver ? ' checked' : '') + '> Koordinat sudah saya verifikasi (dari sumber tepercaya, misalnya OpenStreetMap)</label>' +
            '<small>Jika tidak dicentang atau koordinat kosong, tempat hanya didaftar sebagai \u201Cbelum diverifikasi\u201D dan tidak digambar di peta.</small></div>' +
            '<div class="pt-g2">' + fld('Gambar dokumentasi (https, opsional)', '<input type="url" id="pt-img" value="' + esc(e.img) + '" placeholder="https://...">') +
            fld('Keterangan gambar / sumber', '<input type="text" id="pt-cap" value="' + esc(e.cap) + '" autocomplete="off">') + '</div>' +
            '<div class="pd-ed-btns"><button type="button" class="pd-go" data-pt-save="published">Simpan &amp; Terbitkan</button><button type="button" data-pt-save="draft">Simpan sebagai Draf</button><button type="button" data-pt-cancel>Batal</button></div>';
        m.hidden = false; document.body.classList.add('pd-lock');
        body.querySelector('[data-pt-x]').addEventListener('click', closeEditor);
        body.querySelector('[data-pt-cancel]').addEventListener('click', closeEditor);
        body.querySelectorAll('[data-pt-save]').forEach(function (b) { b.addEventListener('click', function () { saveEditor(id, b.getAttribute('data-pt-save')); }); });
    }
    function val(id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }
    function saveEditor(id, status) {
        var errs = [];
        var y = parseInt(val('pt-y'), 10), ye = val('pt-ye') ? parseInt(val('pt-ye'), 10) : null;
        if (!(y >= 1 && y <= 2100)) errs.push('Tahun wajib diisi (1\u20132100).');
        if (ye !== null && !(ye >= y && ye <= 2100)) errs.push('Tahun akhir harus sama atau lebih besar dari tahun awal.');
        if (!val('pt-t')) errs.push('Judul wajib diisi.');
        if (val('pt-s').length < 20) errs.push('Ringkasan minimal 20 karakter.');
        var img = val('pt-img'); if (img && !safeUrl(img)) errs.push('Alamat gambar harus diawali https://');
        var pn = val('pt-pn'), latS = val('pt-lat').replace(',', '.'), lngS = val('pt-lng').replace(',', '.');
        var lat = latS === '' ? null : Number(latS), lng = lngS === '' ? null : Number(lngS);
        var v = !!(document.getElementById('pt-v') && document.getElementById('pt-v').checked);
        if ((latS !== '' && !isFinite(lat)) || (lngS !== '' && !isFinite(lng))) errs.push('Lintang dan bujur harus berupa angka.');
        if (isFinite(lat) && lat !== null && Math.abs(lat) > 90) errs.push('Lintang harus antara -90 dan 90.');
        if (isFinite(lng) && lng !== null && Math.abs(lng) > 180) errs.push('Bujur harus antara -180 dan 180.');
        if (v && (lat === null || lng === null)) errs.push('Untuk menandai terverifikasi, isi lintang dan bujur.');
        var box = document.querySelector('[data-pt-errs]');
        if (errs.length) { if (box) { box.hidden = false; box.innerHTML = errs.map(function (x) { return '<div>\u2022 ' + esc(x) + '</div>'; }).join(''); } return; }
        var obj = {
            id: id || ('ev_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
            y: y, ye: ye, d: val('pt-d'), t: val('pt-t'), s: val('pt-s'), p: val('pt-p'), sc: val('pt-sc'),
            who: val('pt-who').split('\n').map(function (x) { return x.trim(); }).filter(Boolean),
            img: img, cap: val('pt-cap'), status: status, u: Date.now(),
            pl: pn || lat !== null ? { n: pn, lat: lat, lng: lng, v: v } : null
        };
        evMap()[obj.id] = obj;
        closeEditor(); afterChange();
        toast(status === 'published' ? 'Peristiwa disimpan dan diterbitkan.' : 'Peristiwa disimpan sebagai draf.');
    }

    window.PerpusTahapC = { loadLeaflet: loadLeaflet, count: count, renderStudent: renderStudent, mountTeacher: mountTeacher, refreshTeacher: refreshTeacher, _all: allEvents };
})();

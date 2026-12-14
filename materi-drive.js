/* ==========================================================
   MY SEJARAH - MATERI: Unggah langsung ke Google Drive guru + tampil di dalam website
   Alur guru : tab Materi > "Unggah langsung" > Masuk dengan Google (sekali per sesi) > pilih file.
               File dikirim LANGSUNG dari browser ke Google Drive milik guru (tanpa server kita),
               lalu otomatis dibuat bisa dilihat "siapa saja yang memiliki link".
   Alur siswa: tombol "Lihat" membuka penampil di dalam website (iframe pratinjau Google Drive).
   Keamanan  : hanya izin 'drive.file' (aplikasi hanya bisa menyentuh file yang ia buat sendiri).
               Client ID (bukan rahasia) disimpan di state.driveCfg dan ikut sinkron Firebase.
   Catatan   : memakai variabel/fungsi global dari app-*.js (state, persistAll, findMateriFile, formatSize, fileExt, escapeHtml).
   ========================================================== */
(function () {
    'use strict';
    var SCOPE = 'https://www.googleapis.com/auth/drive.file';
    var CHUNK = 8 * 1024 * 1024;               // kelipatan 256 KB
    var MAX_SIZE = 1024 * 1024 * 1024;         // 1 GB
    var EXT_MIME = { pdf: 'application/pdf', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', txt: 'text/plain', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', mp4: 'video/mp4', mov: 'video/quicktime', m4v: 'video/x-m4v', webm: 'video/webm' };
    var VIDEO_EXT = ['mp4', 'mov', 'm4v', 'webm'];
    var token = null, tokenExp = 0;
    var pend = { 'new': [], 'edit': [] };
    var busy = { 'new': false, 'edit': false };
    var prog = { 'new': [], 'edit': [] };       // [{name, pct, err}]

    function S() { return typeof state !== 'undefined' ? state : null; }
    function toast(m) { if (window.showToast) window.showToast(m); }
    function esc(s) { return typeof escapeHtml === 'function' ? escapeHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function extOf(n) { var m = /\.([A-Za-z0-9]+)$/.exec(String(n || '')); return m ? m[1].toLowerCase() : ''; }
    function sizeTxt(n) { n = Number(n) || 0; return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
    function cfg() { var s = S(); if (!s) return {}; if (!s.driveCfg || typeof s.driveCfg !== 'object') s.driveCfg = {}; return s.driveCfg; }
    function saveCfg() { if (typeof persistAll === 'function') persistAll(true); }
    function validClient(c) { return /^[0-9]+-[A-Za-z0-9_]+\.apps\.googleusercontent\.com$/.test(String(c || '').trim()); }
    function validDriveId(id) { return /^[A-Za-z0-9_-]{10,120}$/.test(String(id || '')); }
    function signedIn() { return !!token && Date.now() < tokenExp - 60000; }

    // ---------- masuk Google (Google Identity Services) ----------
    function loadGis() {
        return new Promise(function (res, rej) {
            if (window.google && window.google.accounts && window.google.accounts.oauth2) return res();
            var s = document.createElement('script');
            s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
            s.onload = function () { res(); }; s.onerror = function () { rej(new Error('GIS')); };
            document.head.appendChild(s);
        });
    }
    function signIn() {
        var cid = cfg().clientId;
        if (!validClient(cid)) return Promise.reject(new Error('NOCLIENT'));
        return loadGis().then(function () {
            return new Promise(function (resolve, reject) {
                var tc = window.google.accounts.oauth2.initTokenClient({
                    client_id: cid, scope: SCOPE,
                    callback: function (r) {
                        if (!r || r.error) return reject(new Error((r && r.error) || 'AUTH'));
                        token = r.access_token; tokenExp = Date.now() + (Number(r.expires_in) || 3600) * 1000; resolve(token);
                    },
                    error_callback: function (e) { reject(new Error((e && e.type) || 'POPUP')); }
                });
                tc.requestAccessToken({ prompt: '' });
            });
        });
    }

    // ---------- permintaan HTTP ----------
    function xhr(method, url, headers, body, onProgress) {
        return new Promise(function (resolve, reject) {
            var x = new XMLHttpRequest();
            x.open(method, url, true);
            Object.keys(headers || {}).forEach(function (k) { x.setRequestHeader(k, headers[k]); });
            if (onProgress && x.upload) x.upload.onprogress = function (e) { if (e.lengthComputable) onProgress(e.loaded); };
            x.onload = function () { resolve({ status: x.status, text: x.responseText || '', hdr: function (n) { return x.getResponseHeader(n); } }); };
            x.onerror = function () { reject(new Error('NETWORK')); };
            x.ontimeout = function () { reject(new Error('NETWORK')); };
            x.send(body);
        });
    }
    function apiError(r) {
        var reason = '', msg = '';
        try { var j = JSON.parse(r.text); var e = j.error || {}; msg = e.message || ''; reason = (e.errors && e.errors[0] && e.errors[0].reason) || e.status || ''; } catch (e2) { /* abaikan */ }
        if (r.status === 401) return 'Sesi Google habis. Klik Masuk dengan Google lagi.';
        if (r.status === 403 && /accessNotConfigured|SERVICE_DISABLED/i.test(reason + msg)) return 'Google Drive API belum diaktifkan di proyek Google Cloud (lihat PANDUAN-DRIVE.md langkah 2).';
        if (r.status === 403 && /storageQuota|quota/i.test(reason + msg)) return 'Ruang Google Drive penuh.';
        if (r.status === 403) return 'Google menolak izin (' + (reason || '403') + '). Pastikan akun Bapak terdaftar sebagai Test user.';
        return 'Google Drive: kesalahan ' + r.status + (msg ? ' (' + msg.slice(0, 80) + ')' : '') + '.';
    }
    function authHdr(extra) { return Object.assign({ Authorization: 'Bearer ' + token }, extra || {}); }

    function ensureFolder() {
        var c = cfg();
        if (c.folderId) return Promise.resolve(c.folderId);
        return xhr('POST', 'https://www.googleapis.com/drive/v3/files?fields=id', authHdr({ 'Content-Type': 'application/json; charset=UTF-8' }), JSON.stringify({ name: 'MY SEJARAH Materi', mimeType: 'application/vnd.google-apps.folder' }))
            .then(function (r) {
                if (r.status !== 200) throw new Error(apiError(r));
                var id = JSON.parse(r.text).id; c.folderId = id; saveCfg(); return id;
            });
    }

    // ---------- unggah satu file (resumable, per potongan) ----------
    function uploadOne(file, onPct) {
        var ext = extOf(file.name), mime = file.type || EXT_MIME[ext] || 'application/octet-stream';
        function init(folderId) {
            var meta = { name: file.name }; if (folderId) meta.parents = [folderId];
            return xhr('POST', 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size',
                authHdr({ 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': String(file.size) }), JSON.stringify(meta));
        }
        return ensureFolder().catch(function () { return ''; })
            .then(function (fid) { return init(fid).then(function (r) { if (r.status === 404 && fid) { cfg().folderId = ''; return init(''); } return r; }); })
            .then(function (r) {
                if (r.status !== 200) throw new Error(apiError(r));
                var session = r.hdr('Location');
                if (!session) { var up = r.hdr('X-GUploader-UploadID'); if (up) session = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=' + up; }
                if (!session) throw new Error('Browser tidak bisa membaca alamat unggah dari Google. Coba browser Chrome terbaru.');
                var start = 0;
                function next() {
                    var end = Math.min(start + CHUNK, file.size);
                    var tries = 0;
                    function put() {
                        tries++;
                        return xhr('PUT', session, { 'Content-Range': 'bytes ' + start + '-' + (end - 1) + '/' + file.size }, file.slice(start, end), function (loaded) { onPct(Math.min(99, Math.round((start + loaded) / file.size * 100))); })
                            .catch(function (e) { if (tries < 3) return new Promise(function (ok) { setTimeout(ok, 1500 * tries); }).then(put); throw e; })
                            .then(function (p) {
                                if (p.status >= 500 && tries < 3) return new Promise(function (ok) { setTimeout(ok, 1500 * tries); }).then(put);
                                return p;
                            });
                    }
                    return put().then(function (p) {
                        if (p.status === 308) { start = end; return next(); }
                        if (p.status === 200 || p.status === 201) return JSON.parse(p.text);
                        throw new Error(apiError(p));
                    });
                }
                return next();
            })
            .then(function (meta) {
                if (!meta || !validDriveId(meta.id)) throw new Error('Google tidak mengembalikan ID file.');
                return xhr('POST', 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(meta.id) + '/permissions?fields=id', authHdr({ 'Content-Type': 'application/json; charset=UTF-8' }), JSON.stringify({ role: 'reader', type: 'anyone' }))
                    .then(function (pr) {
                        if (pr.status !== 200) throw new Error('File terunggah, tetapi gagal diatur agar bisa dilihat siswa: ' + apiError(pr));
                        onPct(100);
                        return { id: 'dr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), drive: meta.id, name: file.name, size: file.size, mime: meta.mimeType || mime, mode: 'view' };
                    });
            });
    }

    // ---------- tampilan pemilih ----------
    function box(kind) { return document.getElementById('drive-picker-' + kind); }
    function render(kind) {
        var b = box(kind); if (!b) return;
        var c = cfg(), h = '<div class="theme-input border rounded-2xl p-3 space-y-2"><div class="font-black text-xs">\uD83D\uDCE4 Unggah langsung &mdash; tampil di website (PPT, Word, Excel, video)</div>';
        if (!validClient(c.clientId)) {
            h += '<div class="text-[11px] theme-muted font-semibold">Isi sekali saja: Client ID dari Google (caranya ada di PANDUAN-DRIVE.md).</div>' +
                '<input type="text" id="drv-cid-' + kind + '" placeholder="123456789-abc.apps.googleusercontent.com" autocomplete="off" class="theme-input w-full border rounded-xl px-3 py-2 text-xs font-bold">' +
                '<button type="button" onclick="window.MateriDrive.saveClient(\'' + kind + '\')" class="theme-primary-btn px-3 py-2 rounded-xl text-xs font-black">Simpan Client ID</button>';
        } else if (!signedIn()) {
            h += '<div class="text-[11px] theme-muted font-semibold">Masuk dengan akun Google Bapak (sekali per sesi). File akan tersimpan di Google Drive Bapak, folder &ldquo;MY SEJARAH Materi&rdquo;.</div>' +
                '<button type="button" onclick="window.MateriDrive.login(\'' + kind + '\')" class="theme-primary-btn px-3 py-2 rounded-xl text-xs font-black">\uD83D\uDD10 Masuk dengan Google</button> ' +
                '<button type="button" onclick="window.MateriDrive.changeClient(\'' + kind + '\')" class="text-[11px] font-black underline theme-muted">Ganti Client ID</button>';
        } else {
            h += '<label class="theme-primary-btn inline-block px-3 py-2 rounded-xl text-xs font-black cursor-pointer' + (busy[kind] ? ' opacity-60' : '') + '">\uD83D\uDCC1 Pilih file<input type="file" id="drv-file-' + kind + '" multiple class="hidden" accept=".ppt,.pptx,.doc,.docx,.xls,.xlsx,.pdf,.txt,.mp4,.mov,.m4v,.webm,image/png,image/jpeg,image/gif,image/webp"' + (busy[kind] ? ' disabled' : '') + ' onchange="window.MateriDrive.pick(\'' + kind + '\', this)"></label>' +
                '<div class="text-[11px] theme-muted font-semibold">Maksimal 1 GB per file. Untuk video, file kecil (di bawah 100 MB) lebih lancar ditonton siswa.</div>';
        }
        h += prog[kind].map(function (p) { return '<div class="text-[11px] font-bold">' + esc(p.name) + ' &mdash; ' + (p.err ? '<span class="text-red-700">' + esc(p.err) + '</span>' : p.pct + '%') + '<div class="h-1.5 rounded bg-black/10 overflow-hidden"><div style="width:' + (p.err ? 100 : p.pct) + '%;height:100%;background:' + (p.err ? '#b91c1c' : '#7c2d12') + '"></div></div></div>'; }).join('');
        h += pend[kind].map(function (f, i) { return '<div class="flex items-center justify-between gap-2 text-[11px] font-bold border rounded-xl px-3 py-1.5"><span class="break-all">\u2705 ' + esc(f.name) + ' (' + sizeTxt(f.size) + ') &middot; tersimpan di Google Drive</span><button type="button" onclick="window.MateriDrive.removePending(\'' + kind + '\',' + i + ')" class="text-red-700 font-black px-1">\u00D7</button></div>'; }).join('');
        h += '</div>';
        b.innerHTML = h;
    }
    function saveClient(kind) {
        var el = document.getElementById('drv-cid-' + kind), v = el ? String(el.value || '').trim() : '';
        if (!validClient(v)) return toast('Client ID tidak valid. Bentuknya: angka-huruf.apps.googleusercontent.com');
        cfg().clientId = v; saveCfg(); render('new'); render('edit'); toast('Client ID disimpan.');
    }
    function changeClient(kind) { cfg().clientId = ''; token = null; saveCfg(); render('new'); render('edit'); }
    function login(kind) {
        signIn().then(function () { render('new'); render('edit'); toast('Berhasil masuk. Silakan pilih file.'); })
            .catch(function (e) {
                var m = String(e && e.message || '');
                toast(m === 'GIS' ? 'Tidak bisa memuat layanan Google. Periksa internet.' : m === 'popup_closed' || m === 'POPUP' ? 'Jendela masuk ditutup atau diblokir browser. Izinkan pop-up lalu coba lagi.' : m === 'access_denied' ? 'Izin ditolak. Pastikan akun Bapak terdaftar sebagai Test user.' : 'Gagal masuk Google (' + m + '). Periksa Client ID dan Authorized JavaScript origins.');
            });
    }
    function pick(kind, input) {
        var files = Array.prototype.slice.call((input && input.files) || []);
        input.value = '';
        if (!files.length || busy[kind]) return;
        if (!signedIn()) { render(kind); return toast('Sesi Google habis. Klik Masuk dengan Google lagi.'); }
        var ok = files.filter(function (f) {
            var e = extOf(f.name);
            if (!EXT_MIME[e]) { toast(f.name + ': jenis file tidak didukung.'); return false; }
            if (f.size === 0) { toast(f.name + ': file kosong.'); return false; }
            if (f.size > MAX_SIZE) { toast(f.name + ': lebih dari 1 GB.'); return false; }
            return true;
        });
        if (!ok.length) return;
        busy[kind] = true; prog[kind] = ok.map(function (f) { return { name: f.name, pct: 0, err: '' }; }); render(kind);
        var i = 0;
        function step() {
            if (i >= ok.length) { busy[kind] = false; setTimeout(function () { prog[kind] = prog[kind].filter(function (p) { return p.err; }); render(kind); }, 800); return; }
            var idx = i, f = ok[i++];
            uploadOne(f, function (pct) { prog[kind][idx].pct = pct; render(kind); })
                .then(function (meta) { pend[kind].push(meta); prog[kind][idx].pct = 100; })
                .catch(function (e) { prog[kind][idx].err = String(e && e.message || 'Gagal'); if (/Sesi Google habis/.test(prog[kind][idx].err)) token = null; })
                .then(function () { render(kind); step(); });
        }
        step();
    }
    function removePending(kind, i) { pend[kind].splice(i, 1); render(kind); }
    function takePending(kind) { var a = pend[kind].slice(); pend[kind] = []; prog[kind] = []; render(kind); return a; }
    function reset(kind) { pend[kind] = []; prog[kind] = []; render(kind); }

    // ---------- tampilan lampiran + penampil ----------
    function chip(f) {
        var ext = extOf(f.name), isVid = VIDEO_EXT.indexOf(ext) >= 0;
        return '<div class="flex flex-wrap items-center justify-between gap-2 theme-input border rounded-xl px-3 py-2">' +
            '<div class="min-w-0"><div class="font-black text-xs break-all">' + esc(f.name) + '</div>' +
            '<div class="text-[11px] theme-muted font-semibold">' + esc((isVid ? 'VIDEO' : ext.toUpperCase())) + ' &bull; ' + sizeTxt(f.size) + ' &bull; tampil langsung</div></div>' +
            '<button type="button" onclick="window.viewDriveFile(\'' + esc(f.id) + '\')" class="theme-primary-btn px-3 py-1.5 rounded-lg text-[11px] font-black">' + (isVid ? '\u25B6 Putar' : '\uD83D\uDC41 Lihat') + '</button></div>';
    }
    function ensureViewer() {
        var v = document.getElementById('drive-view'); if (v) return v;
        var st = document.createElement('style');
        st.textContent = '#drive-view{position:fixed;inset:0;z-index:99999;background:#111;display:none;flex-direction:column}#drive-view.on{display:flex}' +
            '#drive-view .dv-top{display:flex;align-items:center;gap:.5rem;padding:.6rem .8rem;color:#fff;font:800 .8rem Inter,system-ui,sans-serif}#drive-view .dv-top b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
            '#drive-view button{border:0;border-radius:999px;padding:.45rem .9rem;font:800 .72rem Inter,system-ui,sans-serif;cursor:pointer;background:#fff;color:#2b1a0e}' +
            '#drive-view .dv-body{flex:1;position:relative;background:#111}#drive-view iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff}#drive-view .dv-load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font:700 .85rem Inter,system-ui,sans-serif;text-align:center;padding:1rem}' +
            '#drive-view .dv-note{padding:.4rem .8rem;color:#e5e7eb;font:600 .68rem Inter,system-ui,sans-serif}';
        document.head.appendChild(st);
        v = document.createElement('div'); v.id = 'drive-view'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
        v.innerHTML = '<div class="dv-top"><b data-dv-title></b><button type="button" data-dv-full>Layar penuh</button><button type="button" data-dv-close>Tutup</button></div><div class="dv-body" data-dv-body></div><div class="dv-note">Jika tidak muncul, tunggu sebentar atau periksa internet. Video baru diunggah kadang butuh waktu diproses Google.</div>';
        document.body.appendChild(v);
        v.querySelector('[data-dv-close]').addEventListener('click', closeViewer);
        v.querySelector('[data-dv-full]').addEventListener('click', function () { var b = v.querySelector('[data-dv-body]'); var rq = b.requestFullscreen || b.webkitRequestFullscreen; if (rq) { try { rq.call(b); } catch (e) { /* abaikan */ } } else toast('Layar penuh tidak didukung browser ini.'); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && v.classList.contains('on')) closeViewer(); });
        return v;
    }
    function closeViewer() { var v = document.getElementById('drive-view'); if (!v) return; v.classList.remove('on'); var b = v.querySelector('[data-dv-body]'); if (b) b.innerHTML = ''; document.body.style.overflow = ''; }
    window.viewDriveFile = function (fid) {
        var f = typeof findMateriFile === 'function' ? findMateriFile(fid) : null;
        if (!f || !f.drive || !validDriveId(f.drive)) return toast('File tidak ditemukan.');
        var v = ensureViewer();
        v.querySelector('[data-dv-title]').textContent = f.name || 'File';
        var b = v.querySelector('[data-dv-body]');
        b.innerHTML = '<div class="dv-load">Memuat tampilan...</div><iframe title="' + esc(f.name || 'File') + '" src="https://drive.google.com/file/d/' + encodeURIComponent(f.drive) + '/preview" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="origin"></iframe>';
        var fr = b.querySelector('iframe'); fr.addEventListener('load', function () { var l = b.querySelector('.dv-load'); if (l) l.remove(); });
        v.classList.add('on'); document.body.style.overflow = 'hidden';
    };

    function mountAll() { render('new'); render('edit'); }
    window.MateriDrive = { saveClient: saveClient, changeClient: changeClient, login: login, pick: pick, removePending: removePending, takePending: takePending, reset: reset, chip: chip, render: render, mount: mountAll, _test: { uploadOne: uploadOne, validClient: validClient } };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll); else mountAll();
})();

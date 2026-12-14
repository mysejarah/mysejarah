/* MY SEJARAH - Unggah & tampilkan file materi (PPT, Word, gambar)
   Bagian 10 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // ================= FILE MATERI (PPT, Word, gambar, dll.) =================
            const MATERI_MAX_FILE = 8 * 1024 * 1024;
            const MATERI_EXT = {
                pdf: 'application/pdf',
                ppt: 'application/vnd.ms-powerpoint',
                pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                doc: 'application/msword',
                docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                xls: 'application/vnd.ms-excel',
                xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                txt: 'text/plain',
                png: 'image/png',
                jpg: 'image/jpeg',
                jpeg: 'image/jpeg',
                gif: 'image/gif',
                webp: 'image/webp'
            };
            const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'gif', 'webp'];
            let pendingMateriFiles = [];
            let materiUploading = false;
            let currentViewFileId = '';
            let currentViewUrl = '';

            function fileExt(name) {
                const m = /\.([A-Za-z0-9]+)$/.exec(String(name || ''));
                return m ? m[1].toLowerCase() : '';
            }
            function formatSize(n) {
                n = Number(n) || 0;
                return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
            }
            function safeFileName(name) {
                return String(name || 'file').replace(/[\u0000-\u001f<>:"\\|?*\/]/g, '_').slice(0, 120);
            }
            function filesBaseUrl() {
                return firebaseConfig.databaseUrl ? firebaseConfig.databaseUrl + '/' + firebaseConfig.rootPath + '/files' : '';
            }
            function isSafeFileId(id) {
                return /^[A-Za-z0-9_]{6,80}$/.test(String(id || ''));
            }
            function findMateriFile(fid) {
                for (const m of state.materi) {
                    for (const f of (m.files || [])) { if (f && f.id === fid) return f; }
                }
                return null;
            }
            function safeLink(u) {
                const s = String(u || '').trim();
                return /^https?:\/\//i.test(s) ? s : '';
            }
            function isViewableExt(ext) { return ext === 'pdf' || IMAGE_EXT.includes(ext); }
            let pendingMateriModes = [];
            function renderPendingMateriFiles() {
                const box = document.getElementById('materi-file-list');
                if (!box) return;
                box.innerHTML = pendingMateriFiles.map((f, i) => {
                    const viewable = isViewableExt(fileExt(f.name));
                    const m = pendingMateriModes[i];
                    const sel = viewable
                        ? '<select onchange="window.setPendingMode(' + i + ', this.value)" class="theme-card border rounded-lg px-2 py-1 text-[11px] font-black">' +
                            '<option value="both"' + (m === 'both' ? ' selected' : '') + '>Lihat &amp; Unduh</option>' +
                            '<option value="view"' + (m === 'view' ? ' selected' : '') + '>Hanya Lihat</option>' +
                            '<option value="download"' + (m === 'download' ? ' selected' : '') + '>Hanya Unduh</option></select>'
                        : '<span class="text-[11px] font-black theme-muted">Hanya Unduh <span class="font-semibold">(simpan sebagai PDF agar bisa dilihat langsung di aplikasi)</span></span>';
                    return '<div class="theme-input border rounded-xl px-3 py-2 space-y-1"><div class="flex items-center justify-between gap-2"><span class="break-all font-bold">' +
                        escapeHtml(f.name) + ' (' + formatSize(f.size) + ')</span>' +
                        '<button type="button" onclick="window.removeMateriPending(' + i + ')" class="text-red-700 font-black px-1">×</button></div>' + sel + '</div>';
                }).join('');
            }
            window.onMateriFilesChosen = (input) => {
                const incoming = Array.from((input && input.files) || []);
                incoming.forEach((f) => {
                    const ext = fileExt(f.name);
                    if (!MATERI_EXT[ext]) return window.showToast(f.name + ': jenis file tidak didukung.');
                    const isImg = IMAGE_EXT.includes(ext);
                    if (!isImg && f.size > MATERI_MAX_FILE) return window.showToast(f.name + ': ukuran melebihi 8 MB.');
                    if (isImg && f.size > 25 * 1024 * 1024) return window.showToast(f.name + ': gambar terlalu besar (maksimal 25 MB).');
                    if (pendingMateriFiles.length >= 10) return window.showToast('Maksimal 10 file untuk satu materi.');
                    pendingMateriFiles.push(f);
                    pendingMateriModes.push(isViewableExt(ext) ? 'both' : 'download');
                });
                if (input) input.value = '';
                renderPendingMateriFiles();
            };
            window.setPendingMode = (i, v) => {
                if (['both', 'view', 'download'].includes(v)) pendingMateriModes[i] = v;
            };
            window.removeMateriPending = (i) => {
                pendingMateriFiles.splice(i, 1);
                pendingMateriModes.splice(i, 1);
                renderPendingMateriFiles();
            };
            async function fileToArrayBuffer(f) {
                if (typeof f.arrayBuffer === 'function') return f.arrayBuffer();
                return new Promise((resolve, reject) => {
                    const r = new FileReader();
                    r.onload = () => resolve(r.result);
                    r.onerror = () => reject(r.error);
                    r.readAsArrayBuffer(f);
                });
            }
            function arrayBufferToBase64(buf) {
                const bytes = new Uint8Array(buf);
                let bin = '';
                const step = 0x8000;
                for (let i = 0; i < bytes.length; i += step) {
                    bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + step)));
                }
                return btoa(bin);
            }
            function imageToJpegBase64(file, maxSide, quality) {
                return new Promise((resolve, reject) => {
                    const url = URL.createObjectURL(file);
                    const img = new Image();
                    img.onload = () => {
                        try {
                            const sc = Math.min(1, maxSide / Math.max(img.width, img.height));
                            const w = Math.max(1, Math.round(img.width * sc));
                            const h = Math.max(1, Math.round(img.height * sc));
                            const c = document.createElement('canvas');
                            c.width = w;
                            c.height = h;
                            const ctx = c.getContext('2d');
                            ctx.fillStyle = '#ffffff';
                            ctx.fillRect(0, 0, w, h);
                            ctx.drawImage(img, 0, 0, w, h);
                            const data = c.toDataURL('image/jpeg', quality);
                            URL.revokeObjectURL(url);
                            resolve(data.split(',')[1]);
                        } catch (e) { URL.revokeObjectURL(url); reject(e); }
                    };
                    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')); };
                    img.src = url;
                });
            }
            async function prepareMateriFile(f) {
                const ext = fileExt(f.name);
                if (['png', 'jpg', 'jpeg', 'webp'].includes(ext)) {
                    const b64 = await imageToJpegBase64(f, 1600, 0.82);
                    return { name: safeFileName(f.name.replace(/\.[^.]+$/, '') + '.jpg'), size: Math.floor(b64.length * 3 / 4), b64 };
                }
                const b64 = arrayBufferToBase64(await fileToArrayBuffer(f));
                return { name: safeFileName(f.name), size: f.size, b64 };
            }
            async function uploadFileToCloud(fid, meta) {
                const base = filesBaseUrl();
                if (!base) throw new Error('nocloud');
                const CH = 700000;
                const c = {};
                let n = 0;
                for (let i = 0; i < meta.b64.length; i += CH) c[String(n++)] = meta.b64.slice(i, i + CH);
                const res = await fetch(base + '/' + fid + '.json', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: meta.name, size: meta.size, n, c })
                });
                if (!res.ok) throw new Error('upload');
            }
            function deleteFileFromCloud(fid) {
                const base = filesBaseUrl();
                if (!base || !isSafeFileId(fid) || /^dr/.test(String(fid))) return;   // 'dr...' = file Google Drive, tidak ada di Firebase
                try { fetch(base + '/' + fid + '.json', { method: 'DELETE' }).catch(() => {}); } catch (e) {}
            }
            async function fetchCloudFileBlob(f) {
                const base = filesBaseUrl();
                if (!base || !isSafeFileId(f.id)) throw new Error('bad');
                const res = await fetch(base + '/' + f.id + '.json', { cache: 'no-store' });
                if (!res.ok) throw new Error('http');
                const data = await res.json();
                if (!data || !data.c) throw new Error('empty');
                const parts = Array.isArray(data.c) ? data.c : Object.keys(data.c).sort((a, b) => Number(a) - Number(b)).map((k) => data.c[k]);
                const bin = atob(parts.join(''));
                const bytes = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                return new Blob([bytes], { type: MATERI_EXT[fileExt(f.name)] || 'application/octet-stream' });
            }
            window.downloadMateriFile = async (fid) => {
                const f = findMateriFile(fid);
                if (!f) return window.showToast('File tidak ditemukan.');
                window.showToast('Mengunduh ' + f.name + '...');
                try {
                    const blob = await fetchCloudFileBlob(f);
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = f.name;
                    if (document.body) document.body.appendChild(a);
                    a.click();
                    if (a.remove) a.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 5000);
                } catch (e) {
                    window.showToast('Gagal mengunduh file. Periksa koneksi internet.');
                }
            };
            function canDownloadFile(f) {
                const teacher = !!state.activeSession && state.activeSession.role === 'guru';
                return teacher || (f.mode || 'both') !== 'view' || !isViewableExt(fileExt(f.name));
            }
            window.viewMateriImage = async (fid) => {
                const f = findMateriFile(fid);
                if (!f) return window.showToast('File tidak ditemukan.');
                try {
                    const blob = await fetchCloudFileBlob(f);
                    if (currentViewUrl) URL.revokeObjectURL(currentViewUrl);
                    currentViewUrl = URL.createObjectURL(blob);
                    currentViewFileId = fid;
                    document.getElementById('file-view-title').textContent = f.name;
                    document.getElementById('file-view-img').src = currentViewUrl;
                    document.getElementById('file-view-download').classList.toggle('hidden', !canDownloadFile(f));
                    document.getElementById('modal-file-view').classList.remove('hidden');
                } catch (e) {
                    window.showToast('Gagal membuka gambar. Periksa koneksi internet.');
                }
            };
            window.closeFileView = () => {
                document.getElementById('modal-file-view').classList.add('hidden');
                document.getElementById('file-view-img').removeAttribute('src');
                if (currentViewUrl) URL.revokeObjectURL(currentViewUrl);
                currentViewUrl = '';
            };
            window.downloadCurrentViewFile = () => {
                if (currentViewFileId) window.downloadMateriFile(currentViewFileId);
            };

            // Penampil PDF di dalam aplikasi (PDF.js dimuat hanya saat dibutuhkan)
            const PDFJS_BASE = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
            let pdfLibPromise = null;
            let pdfViewToken = 0;
            function loadPdfLib() {
                if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
                if (pdfLibPromise) return pdfLibPromise;
                pdfLibPromise = new Promise((resolve, reject) => {
                    try {
                        const s = document.createElement('script');
                        s.src = PDFJS_BASE + 'pdf.min.js';
                        s.onload = () => {
                            if (window.pdfjsLib) {
                                window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_BASE + 'pdf.worker.min.js';
                                resolve(window.pdfjsLib);
                            } else { pdfLibPromise = null; reject(new Error('nolib')); }
                        };
                        s.onerror = () => { pdfLibPromise = null; reject(new Error('load')); };
                        document.head.appendChild(s);
                    } catch (e) { pdfLibPromise = null; reject(e); }
                });
                return pdfLibPromise;
            }
            window.viewMateriPdf = async (fid) => {
                const f = findMateriFile(fid);
                if (!f) return window.showToast('File tidak ditemukan.');
                const my = ++pdfViewToken;
                const status = document.getElementById('pdf-view-status');
                const pagesBox = document.getElementById('pdf-view-pages');
                document.getElementById('pdf-view-title').textContent = f.name;
                document.getElementById('pdf-view-download').classList.toggle('hidden', !canDownloadFile(f));
                currentViewFileId = fid;
                pagesBox.innerHTML = '';
                status.textContent = 'Memuat penampil PDF...';
                document.getElementById('modal-pdf-view').classList.remove('hidden');
                let lib;
                try { lib = await loadPdfLib(); } catch (e) {
                    status.textContent = 'Penampil PDF tidak bisa dimuat. Periksa koneksi internet lalu coba lagi.';
                    return;
                }
                let bytes;
                try {
                    const blob = await fetchCloudFileBlob(f);
                    bytes = new Uint8Array(await blob.arrayBuffer());
                } catch (e) {
                    status.textContent = 'Gagal memuat file. Periksa koneksi internet.';
                    return;
                }
                try {
                    const pdf = await lib.getDocument({ data: bytes }).promise;
                    const width = Math.max(240, pagesBox.clientWidth - 24);
                    const dpr = Math.min(window.devicePixelRatio || 1, 2);
                    for (let n = 1; n <= pdf.numPages; n++) {
                        if (my !== pdfViewToken) return;
                        status.textContent = 'Memuat halaman ' + n + ' dari ' + pdf.numPages + '...';
                        const page = await pdf.getPage(n);
                        const vp0 = page.getViewport({ scale: 1 });
                        const vp = page.getViewport({ scale: (width / vp0.width) * dpr });
                        const canvas = document.createElement('canvas');
                        canvas.width = Math.floor(vp.width);
                        canvas.height = Math.floor(vp.height);
                        canvas.style.width = width + 'px';
                        canvas.style.maxWidth = '100%';
                        canvas.className = 'mx-auto rounded-lg border theme-border bg-white';
                        pagesBox.appendChild(canvas);
                        await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
                    }
                    if (my === pdfViewToken) status.textContent = pdf.numPages + ' halaman';
                } catch (e) {
                    status.textContent = 'File PDF tidak bisa ditampilkan. Coba unduh file-nya.';
                }
            };
            window.closePdfView = () => {
                pdfViewToken++;
                document.getElementById('modal-pdf-view').classList.add('hidden');
                document.getElementById('pdf-view-pages').innerHTML = '';
            };
            window.setMateriFileMode = (mid, fid, mode) => {
                const m = state.materi.find((x) => String(x.id) === String(mid));
                if (!m) return;
                const f = (m.files || []).find((x) => x.id === fid);
                if (!f) return;
                f.mode = isViewableExt(fileExt(f.name)) ? (['both', 'view', 'download'].includes(mode) ? mode : 'both') : 'download';
                persistAll(true);
                renderGuruMateriTab();
                window.showToast('Pengaturan file disimpan.');
            };
            function fileChipsHtml(m) {
                const teacher = !!state.activeSession && state.activeSession.role === 'guru';
                return (m.files || []).filter((f) => f && isSafeFileId(f.id)).map((f) => {
                    if (f.drive && window.MateriDrive) return window.MateriDrive.chip(f);
                    const ext = fileExt(f.name);
                    const viewable = isViewableExt(ext);
                    const mode = viewable ? (f.mode || 'both') : 'download';
                    const showView = viewable && (teacher || mode === 'both' || mode === 'view');
                    const showDown = teacher || mode === 'both' || mode === 'download';
                    let btns = '';
                    if (showView) btns += '<button type="button" onclick="window.' + (ext === 'pdf' ? 'viewMateriPdf' : 'viewMateriImage') + '(\'' + f.id + '\')" class="theme-pill border px-2.5 py-1 rounded-lg text-[11px] font-black">Lihat</button>';
                    if (showDown) btns += '<button type="button" onclick="window.downloadMateriFile(\'' + f.id + '\')" class="theme-primary-btn px-2.5 py-1 rounded-lg text-[11px] font-black">Unduh</button>';
                    const modeSel = teacher
                        ? (viewable
                            ? '<select onchange="window.setMateriFileMode(\'' + m.id + '\', \'' + f.id + '\', this.value)" class="theme-card border rounded-lg px-2 py-1 text-[11px] font-black">' +
                                '<option value="both"' + (mode === 'both' ? ' selected' : '') + '>Lihat &amp; Unduh</option>' +
                                '<option value="view"' + (mode === 'view' ? ' selected' : '') + '>Hanya Lihat</option>' +
                                '<option value="download"' + (mode === 'download' ? ' selected' : '') + '>Hanya Unduh</option></select>'
                            : '<span class="text-[11px] theme-muted font-bold">Hanya Unduh</span>')
                        : '';
                    return '<div class="flex flex-wrap items-center justify-between gap-2 theme-input border rounded-xl px-3 py-2">' +
                        '<div class="min-w-0"><div class="font-black text-xs break-all">' + escapeHtml(f.name) + '</div>' +
                        '<div class="text-[11px] theme-muted font-semibold">' + escapeHtml(ext.toUpperCase()) + ' • ' + formatSize(f.size) + '</div></div>' +
                        '<div class="flex flex-wrap items-center gap-1.5 shrink-0">' + modeSel + btns + '</div></div>';
                }).join('');
            }


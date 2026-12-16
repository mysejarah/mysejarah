/* MY SEJARAH - Perpustakaan bacaan lama (pembaca + pewaktu), kehadiran %, ekspor Excel semua kelas
   Bagian 14 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // ================= PERPUSTAKAAN BACAAN =================
            const READ_MIN_DEFAULT = 7;     // menit minimal per bab
            const READ_PTS_DEFAULT = 15;    // poin per bab
            const READ_IDLE_MS = 60000;     // tanpa gerakan selama ini = waktu berhenti
            const bookCache = {};

            function readKey(u, bid, cid) { return u + '~' + bid + '~' + cid; }
            function readPoints(u) {
                let n = 0;
                Object.keys(state.readProgress || {}).forEach((k) => {
                    if (k.indexOf(u + '~') === 0) { const r = state.readProgress[k]; if (r && r.done) n += Number(r.pts) || 0; }
                });
                return n;
            }
            function readCount(u) {
                let n = 0;
                Object.keys(state.readProgress || {}).forEach((k) => {
                    if (k.indexOf(u + '~') === 0) { const r = state.readProgress[k]; if (r && r.done) n += 1; }
                });
                return n;
            }
            function badgeUnlocked(b, pts) {
                if (b.bab) {
                    const u = state.activeSession && state.activeSession.username;
                    return !!u && readCount(u) >= b.bab;
                }
                return pts >= (b.min || 0);
            }
            function badgeNeedText(b) {
                return b.bab ? '🔒 Selesaikan ' + b.bab + ' bab bacaan' : '🔒 Butuh ' + b.min + ' poin';
            }
            function fmtClock(sec) {
                sec = Math.max(0, Math.floor(sec));
                return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
            }
            function wordCount(text) { return String(text || '').split(/\s+/).filter(Boolean).length; }
            // ---- novel bawaan (novel-bawaan.js): disuntikkan ke state.books bila belum ada ----
            function seedNovels() { const s = window.MysNovelSeed; return s && Array.isArray(s.books) ? s.books : []; }
            function seedChapterText(bid, cid) {
                const s = window.MysNovelSeed;
                const t = s && s.text && s.text[bid] ? s.text[bid][cid] : null;
                return typeof t === 'string' ? t : null;
            }
            function ensureSeedBooks() {
                const list = seedNovels();
                if (!list.length) return;
                if (!Array.isArray(state.books)) state.books = [];
                const removed = state.removedSeedBooks && typeof state.removedSeedBooks === 'object' ? state.removedSeedBooks : {};
                list.forEach((sb) => {
                    if (removed[sb.id]) return;
                    if (!state.books.some((x) => x && x.id === sb.id)) state.books.push(JSON.parse(JSON.stringify(sb)));
                });
            }
            async function booksReq(method, path, body) {
                const base = firebaseConfig.databaseUrl ? firebaseConfig.databaseUrl + '/' + firebaseConfig.rootPath + '/books' : '';
                if (!base) throw new Error('nocloud');
                const res = await fetch(base + '/' + path + '.json', {
                    method,
                    headers: { 'Content-Type': 'application/json' },
                    body: body === undefined ? undefined : JSON.stringify(body),
                    cache: 'no-store'
                });
                if (!res.ok) throw new Error('http');
                return method === 'GET' ? res.json() : null;
            }

            // ---- guru: tambah bacaan ----
            function parseBookText(raw) {
                const text = String(raw || '').replace(/\r\n?/g, '\n');
                const parts = [];
                let cur = null;
                text.split('\n').forEach((line) => {
                    const m = /^\s*##\s+(.+?)\s*$/.exec(line);
                    if (m) { if (cur) parts.push(cur); cur = { title: m[1].slice(0, 80), lines: [] }; }
                    else { if (!cur) cur = { title: 'Bab 1', lines: [] }; cur.lines.push(line); }
                });
                if (cur) parts.push(cur);
                return parts.map((p) => ({ title: p.title, text: p.lines.join('\n').trim() })).filter((p) => p.text.length > 0);
            }
            window.bookPreview = () => {
                const parts = parseBookText(document.getElementById('bk-text').value);
                const box = document.getElementById('bk-preview');
                if (!parts.length) { box.innerHTML = '<div class="theme-muted font-semibold">Tempel teks bacaan dulu. Awali tiap bab dengan baris seperti: ## Bab 1: Judul Bab</div>'; return; }
                const total = parts.reduce((a, p) => a + p.text.length, 0);
                box.innerHTML = '<div class="font-black">Terdeteksi ' + parts.length + ' bab (' + total + ' karakter)</div>' + parts.map((p, i) =>
                    '<div>' + (i + 1) + '. ' + escapeHtml(p.title) + ' — ' + wordCount(p.text) + ' kata' + (p.text.length > 60000 ? ' <span class="text-red-700 font-black">(terlalu panjang, maksimal 60.000 karakter)</span>' : '') + '</div>').join('');
            };
            window.publishBook = async () => {
                const title = (document.getElementById('bk-title').value || '').trim();
                const author = (document.getElementById('bk-author').value || '').trim();
                const jenjang = document.getElementById('bk-jenjang').value || 'ALL';
                const desc = (document.getElementById('bk-desc').value || '').trim();
                const minMin = Math.max(1, Number(document.getElementById('bk-min').value) || READ_MIN_DEFAULT);
                const points = Math.max(0, Number(document.getElementById('bk-pts').value));
                const parts = parseBookText(document.getElementById('bk-text').value);
                if (!title) return window.showToast('Judul bacaan wajib diisi.');
                if (!parts.length) return window.showToast('Tempel teks bacaan dulu.');
                if (parts.length > 40) return window.showToast('Maksimal 40 bab per bacaan.');
                if (parts.some((p) => p.text.length > 60000)) return window.showToast('Ada bab yang terlalu panjang (maksimal 60.000 karakter). Bagi menjadi bab lebih kecil.');
                if (!firebaseConfig.databaseUrl || !cloudReady) return window.showToast('Belum terhubung ke Firebase. Muat ulang halaman lalu coba lagi.');
                const bid = 'b' + Date.now().toString(36);
                const chapters = [];
                try {
                    for (let i = 0; i < parts.length; i++) {
                        window.showToast('Mengunggah bab ' + (i + 1) + ' dari ' + parts.length + '...');
                        const cid = 'c' + (i + 1);
                        await booksReq('PUT', bid + '/' + cid, parts[i].text);
                        chapters.push({ id: cid, title: parts[i].title, words: wordCount(parts[i].text), minMin, points: Number.isNaN(points) ? READ_PTS_DEFAULT : points });
                    }
                } catch (e) {
                    try { await booksReq('DELETE', bid); } catch (e2) {}
                    return window.showToast('Gagal mengunggah bacaan. Periksa internet dan Rules Firebase.');
                }
                if (!Array.isArray(state.books)) state.books = [];
                state.books.unshift({ id: bid, title: title.slice(0, 120), author: author.slice(0, 80), jenjang, desc: desc.slice(0, 400), ts: Date.now(), chapters });
                ['bk-title', 'bk-author', 'bk-desc', 'bk-text'].forEach((id) => { document.getElementById(id).value = ''; });
                document.getElementById('bk-preview').innerHTML = '';
                persistAll(true);
                renderBacaanTab();
                window.showToast('Bacaan diterbitkan: ' + chapters.length + ' bab.');
            };
            window.deleteBook = (bid) => {
                const b = (state.books || []).find((x) => x.id === bid);
                if (!b) return;
                window.openDialog('Hapus Bacaan?', 'Hapus "' + b.title + '" beserta seluruh babnya? Poin yang sudah didapat siswa tetap ada.', false, () => {
                    if (seedNovels().some((x) => x.id === bid)) {
                        if (!state.removedSeedBooks || typeof state.removedSeedBooks !== 'object') state.removedSeedBooks = {};
                        state.removedSeedBooks[bid] = 1;
                    } else {
                        booksReq('DELETE', bid).catch(() => {});
                    }
                    state.books = state.books.filter((x) => x.id !== bid);
                    persistAll(true);
                    renderBacaanTab();
                    window.showToast('Bacaan dihapus.');
                });
            };
            window.saveBookSettings = (bid) => {
                const b = (state.books || []).find((x) => x.id === bid);
                if (!b) return;
                b.chapters.forEach((c) => {
                    const m = Number(document.getElementById('bkm-' + bid + '-' + c.id)?.value);
                    const p = Number(document.getElementById('bkp-' + bid + '-' + c.id)?.value);
                    if (m >= 1) c.minMin = m;
                    if (p >= 0 && !Number.isNaN(p)) c.points = p;
                });
                persistAll(true);
                window.showToast('Pengaturan bab disimpan.');
            };
            function jenjangOkForBook(b, jen) { return jen === 'XII' || !b.jenjang || b.jenjang === 'ALL' || b.jenjang === jen; }

            function renderBacaanTab() {
                const books = Array.isArray(state.books) ? state.books : [];
                const box = document.getElementById('bk-list');
                box.innerHTML = books.length === 0
                    ? '<div class="theme-card border rounded-3xl p-6 text-center text-xs theme-muted font-bold">Belum ada bacaan. Tambahkan bacaan pertama di atas.</div>'
                    : books.map((b) => '<div class="theme-card border rounded-3xl p-4 space-y-2 shadow-sm">' +
                        '<div class="flex items-start justify-between gap-2"><div><span class="text-[10px] font-black theme-pill border px-2.5 py-0.5 rounded-full">' + escapeHtml(jenjangLabel(b.jenjang)) + ' • ' + b.chapters.length + ' bab</span>' +
                        '<h4 class="font-black text-sm mt-1">' + escapeHtml(b.title) + '</h4><p class="text-xs theme-muted font-semibold">' + escapeHtml(b.author || '') + '</p><p class="text-xs theme-muted">' + escapeHtml(b.desc || '') + '</p></div>' +
                        '<button type="button" onclick="window.deleteBook(\'' + b.id + '\')" class="text-red-700 text-xs font-black shrink-0">Hapus</button></div>' +
                        '<div class="overflow-x-auto"><table class="w-full text-xs"><thead><tr class="theme-muted text-[11px] uppercase"><th class="text-left py-1 px-2">Bab</th><th class="py-1 px-2">Kata</th><th class="py-1 px-2">Min. menit</th><th class="py-1 px-2">Poin</th></tr></thead><tbody>' +
                        b.chapters.map((c) => '<tr class="border-t theme-border"><td class="py-1.5 px-2 font-bold">' + escapeHtml(c.title) + '</td><td class="py-1.5 px-2 text-center">' + c.words + '</td>' +
                            '<td class="py-1.5 px-2 text-center"><input type="number" min="1" id="bkm-' + b.id + '-' + c.id + '" value="' + c.minMin + '" class="theme-input border rounded-lg px-2 py-1 w-16 text-center font-bold"></td>' +
                            '<td class="py-1.5 px-2 text-center"><input type="number" min="0" id="bkp-' + b.id + '-' + c.id + '" value="' + c.points + '" class="theme-input border rounded-lg px-2 py-1 w-16 text-center font-bold"></td></tr>').join('') +
                        '</tbody></table></div><button type="button" onclick="window.saveBookSettings(\'' + b.id + '\')" class="theme-pill border px-3 py-1.5 rounded-xl text-[11px] font-black">Simpan Pengaturan Bab</button></div>').join('');
                const bs = document.getElementById('bk-report-book');
                if (bs) {
                    const prev = bs.value;
                    bs.innerHTML = books.map((b) => '<option value="' + b.id + '">' + escapeHtml(b.title) + '</option>').join('');
                    if (prev && books.some((b) => b.id === prev)) bs.value = prev;
                }
                const cs = document.getElementById('bk-report-class');
                if (cs && cs.getAttribute('data-built') !== '1') {
                    cs.innerHTML = classesSorted(state.classes.filter((c) => c.jenjang === 'X' || c.jenjang === 'XI')).map((c) => '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + '</option>').join('');
                    cs.setAttribute('data-built', '1');
                }
                window.renderBookReport();
                if (window.PerpusDigital) { try { window.PerpusDigital.afterTeacherRender({ total: books.length }); } catch (e) {} }
            }
            window.renderBookReport = () => {
                const out = document.getElementById('bk-report');
                const bid = document.getElementById('bk-report-book')?.value;
                const cid = document.getElementById('bk-report-class')?.value;
                const b = (state.books || []).find((x) => x.id === bid);
                if (!out) return;
                if (!b || !cid) { out.innerHTML = '<div class="theme-muted text-xs font-semibold">Pilih bacaan dan kelas.</div>'; return; }
                const list = state.students[cid] || [];
                let html = '<table class="w-full text-xs"><thead><tr class="theme-muted text-[11px] uppercase border-b theme-border"><th class="text-left py-2 px-2">No</th><th class="text-left py-2 px-2">Nama</th>' +
                    b.chapters.map((c) => '<th class="py-2 px-2 text-center">' + escapeHtml(c.title) + '</th>').join('') + '<th class="py-2 px-2 text-center">Bab selesai</th><th class="py-2 px-2 text-center">Poin</th></tr></thead><tbody>';
                studentsSorted(list).forEach(({ s }, i) => {
                    let done = 0, pts = 0;
                    const cells = b.chapters.map((c) => {
                        const r = (state.readProgress || {})[readKey(s.username, b.id, c.id)];
                        if (r && r.done) { done++; pts += Number(r.pts) || 0; return '<td class="py-2 px-2 text-center text-emerald-800 font-black">✓ ' + escapeHtml(formatDateTime(r.done)) + '<div class="text-[10px] theme-muted font-semibold">' + escapeHtml(fmtClock(r.sec || 0)) + '</div></td>'; }
                        if (r && r.sec) return '<td class="py-2 px-2 text-center theme-muted font-bold">' + escapeHtml(fmtClock(r.sec)) + '</td>';
                        return '<td class="py-2 px-2 text-center theme-muted">-</td>';
                    }).join('');
                    html += '<tr class="border-b theme-border"><td class="py-2 px-2 font-bold">' + (i + 1) + '</td><td class="py-2 px-2 font-black">' + escapeHtml(s.name) + '</td>' + cells +
                        '<td class="py-2 px-2 text-center font-black">' + done + '/' + b.chapters.length + '</td><td class="py-2 px-2 text-center font-black">' + pts + '</td></tr>';
                });
                out.innerHTML = html + '</tbody></table>';
            };

            // ---- siswa: daftar bacaan ----
            function renderSiswaPerpus() {
                const sess = state.activeSession;
                const jen = state.classes.find((c) => c.id === sess?.cid)?.jenjang || 'XI';
                const box = document.getElementById('perpus-list');
                const books = (Array.isArray(state.books) ? state.books : []).filter((b) => jenjangOkForBook(b, jen));
                const u = sess.username;
                const total = readPoints(u);
                const cnt = readCount(u);
                document.getElementById('perpus-summary').textContent = 'Bab selesai: ' + cnt + ' • Poin bacaan: ' + total;
                box.innerHTML = books.length === 0
                    ? '<div class="theme-card border rounded-3xl p-6 text-center text-xs theme-muted font-bold">Belum ada bacaan. Nantikan bacaan dari guru.</div>'
                    : books.map((b) => '<div data-book-id="' + escapeHtml(b.id) + '" class="theme-card border rounded-3xl p-5 space-y-3 shadow-sm"><div><h4 class="font-black text-base">' + escapeHtml(b.title) + '</h4>' +
                        '<p class="text-xs theme-muted font-bold">' + escapeHtml(b.author || '') + '</p><p class="text-xs theme-muted mt-1">' + escapeHtml(b.desc || '') + '</p></div><div class="space-y-2">' +
                        b.chapters.map((c) => {
                            const r = (state.readProgress || {})[readKey(u, b.id, c.id)];
                            const need = Math.round(c.minMin * 60);
                            let st;
                            if (r && r.done) st = '<span class="text-emerald-700 font-black">✓ Selesai • +' + (Number(r.pts) || 0) + ' poin</span>';
                            else if (r && r.sec) st = '<span class="text-amber-800 font-black">Sedang dibaca ' + fmtClock(r.sec) + ' / ' + fmtClock(need) + '</span>';
                            else st = '<span class="theme-muted font-bold">Belum dibaca • minimal ' + c.minMin + ' menit • ' + c.points + ' poin</span>';
                            const label = r && r.done ? 'Baca Lagi' : r && r.sec ? 'Lanjutkan' : 'Baca';
                            return '<div class="theme-input border rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"><div><div class="font-black text-xs">' + escapeHtml(c.title) + '</div><div class="text-[11px]">' + st + '</div></div>' +
                                '<button type="button" onclick="window.openReader(\'' + b.id + '\',\'' + c.id + '\')" class="theme-primary-btn px-4 py-2 rounded-xl text-xs font-black">' + label + '</button></div>';
                        }).join('') + '</div></div>').join('');
                if (window.PerpusDigital) {
                    try {
                        window.PerpusDigital.afterStudentRender({
                            jen: jen,
                            isXii: jen === 'XII',
                            books: books.map((b) => ({
                                id: b.id, title: b.title || '', author: b.author || '', jenjang: b.jenjang || 'ALL', desc: b.desc || '',
                                chapters: b.chapters.length,
                                minutes: b.chapters.reduce((a, c) => a + (Number(c.minMin) || 0), 0),
                                done: b.chapters.filter((c) => { const r = (state.readProgress || {})[readKey(u, b.id, c.id)]; return !!(r && r.done); }).length
                            }))
                        });
                    } catch (e) {}
                }
            }

            // ---- pembaca dengan pewaktu ----
            let reader = null;
            let readerTimer = null;
            function readerCanFinish(r) { return !r.done && r.sec >= r.minSec && r.reachedBottom; }
            function updateReaderUI() {
                const r = reader;
                if (!r) return;
                document.getElementById('reader-timer').textContent = fmtClock(r.sec) + ' / ' + fmtClock(r.minSec);
                document.getElementById('reader-bar').style.width = Math.min(100, (r.sec / r.minSec) * 100) + '%';
                const btn = document.getElementById('reader-finish');
                const st = document.getElementById('reader-status');
                if (r.done) {
                    btn.disabled = true; btn.className = 'theme-pill border px-5 py-3 rounded-2xl text-sm font-black';
                    btn.textContent = '✓ Bab ini sudah selesai';
                    st.textContent = 'Poin untuk bab ini sudah kamu dapatkan.';
                    return;
                }
                const can = readerCanFinish(r);
                btn.disabled = !can;
                btn.className = 'theme-primary-btn px-5 py-3 rounded-2xl text-sm font-black' + (can ? '' : ' opacity-50');
                btn.textContent = 'Saya sudah selesai membaca bab ini (+' + r.points + ' poin)';
                st.textContent = r.sec < r.minSec
                    ? 'Waktu membaca belum cukup. Waktu hanya bertambah saat kamu aktif membaca di halaman ini.'
                    : (!r.reachedBottom ? 'Gulir sampai bagian paling bawah untuk mengaktifkan tombol selesai.' : 'Kamu sudah memenuhi syarat. Tekan tombol selesai.');
            }
            function saveReaderProgress() {
                const r = reader;
                if (!r || r.done) return;
                const prev = state.readProgress[r.key] || {};
                state.readProgress[r.key] = Object.assign({}, prev, { sec: Math.floor(r.sec), last: Date.now() });
                r.lastSave = Date.now();
                persistAll(true);
            }
            function readerTick() {
                const r = reader;
                if (!r) return;
                const now = Date.now();
                const dt = Math.min(2000, now - r.lastTick);
                r.lastTick = now;
                const focused = typeof document.hasFocus !== 'function' || document.hasFocus();
                const active = !document.hidden && focused && (now - r.lastActivity) < READ_IDLE_MS;
                if (active && !r.done) r.sec += dt / 1000;
                updateReaderUI();
                if (now - r.lastSave > 15000) saveReaderProgress();
            }
            function readerOnLeave() { saveReaderProgress(); }
            window.readerActivity = () => { if (reader) reader.lastActivity = Date.now(); };
            window.readerOnScroll = () => {
                if (!reader) return;
                reader.lastActivity = Date.now();
                const el = document.getElementById('reader-scroll');
                if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) reader.reachedBottom = true;
                updateReaderUI();
            };
            window.openReader = async (bid, cid) => {
                const sess = state.activeSession;
                const b = (state.books || []).find((x) => x.id === bid);
                const c = b && b.chapters.find((x) => x.id === cid);
                if (!sess || !c) return;
                let text = bookCache[bid + '/' + cid];
                if (text === undefined) {
                    const sx = seedChapterText(bid, cid);
                    if (sx !== null) { text = sx; bookCache[bid + '/' + cid] = sx; }
                }
                if (text === undefined && !firebaseConfig.databaseUrl) return window.showToast('Belum terhubung ke Firebase.');
                if (text === undefined) {
                    try { text = await booksReq('GET', bid + '/' + cid); } catch (e) { return window.showToast('Gagal memuat bacaan. Periksa koneksi internet.'); }
                    if (typeof text !== 'string') return window.showToast('Isi bab tidak ditemukan.');
                    bookCache[bid + '/' + cid] = text;
                }
                window.closeReader();
                const key = readKey(sess.username, bid, cid);
                const rec = state.readProgress[key] || {};
                reader = { bid, cid, key, sec: Number(rec.sec) || 0, minSec: Math.round(c.minMin * 60), points: Number(c.points) || 0, done: !!rec.done,
                    lastTick: Date.now(), lastActivity: Date.now(), lastSave: Date.now(), reachedBottom: !!rec.done };
                document.getElementById('reader-book').textContent = b.title;
                document.getElementById('reader-chapter').textContent = c.title;
                document.getElementById('reader-text').innerHTML = text.split(/\n\s*\n/).map((p) => '<p>' + escapeHtml(p.trim()).replace(/\n/g, '<br>') + '</p>').join('');
                document.getElementById('modal-reader').classList.remove('hidden');
                const sc = document.getElementById('reader-scroll');
                sc.scrollTop = 0;
                if (sc.scrollHeight <= sc.clientHeight + 40) reader.reachedBottom = true;
                updateReaderUI();
                readerTimer = setInterval(readerTick, 500);
                document.addEventListener('visibilitychange', readerOnLeave);
                window.addEventListener('blur', readerOnLeave);
            };
            window.finishReading = () => {
                const r = reader;
                if (!r || r.done) return;
                if (!readerCanFinish(r)) return window.showToast('Syarat belum terpenuhi: waktu minimal dan gulir sampai bawah.');
                state.readProgress[r.key] = { sec: Math.floor(r.sec), done: Date.now(), pts: isXiiSession() ? 0 : r.points, last: Date.now() };
                r.done = true;
                persistAll(true);
                updateReaderUI();
                window.showToast(isXiiSession() ? 'Bab selesai! Kelas XII tidak menambah poin.' : 'Bab selesai! +' + r.points + ' poin bacaan.');
            };
            window.closeReader = () => {
                if (readerTimer) { clearInterval(readerTimer); readerTimer = null; }
                document.removeEventListener('visibilitychange', readerOnLeave);
                window.removeEventListener('blur', readerOnLeave);
                if (reader) {
                    readerTick();
                    saveReaderProgress();
                    reader = null;
                }
                const m = document.getElementById('modal-reader');
                if (m) m.classList.add('hidden');
                if (state.activeSession && state.activeSession.role === 'siswa') {
                    const p = document.getElementById('s-panel-perpus');
                    if (p && !p.classList.contains('hidden')) renderSiswaPerpus();
                }
            };

            // ================= KEHADIRAN (%) & EKSPOR EXCEL SEMUA KELAS =================
            function attendanceStats(cid, u) {
                const total = state.meetings.length;
                if (!total) return { pct: null, hadir: 0, total: 0 };
                let h = 0;
                state.meetings.forEach((m) => {
                    if ((state.attendance[cid + '_' + m.id + '_' + u] || 'Hadir') === 'Hadir') h++;   // tanpa catatan = Hadir (sama seperti tab Presensi)
                });
                return { pct: Math.round((h / total) * 100), hadir: h, total };
            }
            // merah: di bawah 65% | kuning: 65-70% | hijau: 71-100%
            function attColor(pct) {
                if (pct === null) return 'theme-pill border';
                if (pct < 65) return 'bg-red-600 text-white';
                if (pct < 71) return 'bg-yellow-400 text-yellow-950';
                return 'bg-emerald-600 text-white';
            }
            function attChipHtml(cid, u) {
                const a = attendanceStats(cid, u);
                if (a.pct === null) return '<span class="theme-muted">-</span>';
                return '<span title="Hadir ' + a.hadir + ' dari ' + a.total + ' pertemuan" class="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-black ' + attColor(a.pct) + '">' + a.pct + '%</span>';
            }
            function safeSheetName(name, used) {
                const base = String(name || 'Kelas').replace(/[\[\]:*?\/\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28) || 'Kelas';
                let n = base;
                let i = 2;
                while (used.has(n.toLowerCase())) { n = base.slice(0, 28 - String(i).length - 1) + ' ' + i; i++; }
                used.add(n.toLowerCase());
                return n;
            }
            function exportClasses() {
                return state.classes.filter((c) => c.jenjang === 'X' || c.jenjang === 'XI');
            }
            function fmtMeetingDate(d) {
                const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || ''));
                return m ? m[3] + '-' + m[2] + '-' + m[1] : String(d || '');
            }
            function buildAttendanceRows(cid) {
                const head = ['NO', 'NAMA SISWA'];
                state.meetings.forEach((m, i) => head.push('P' + (i + 1) + ' ' + fmtMeetingDate(m.date) + ' (' + m.jp + ' JP)'));
                head.push('H', 'I', 'S', 'A', 'B', '% HADIR');
                const rows = [head];
                const total = state.meetings.length || 1;
                studentsSorted(state.students[cid]).forEach(({ s }, idx) => {
                    const cnt = { Hadir: 0, Izin: 0, Sakit: 0, Alpa: 0, Bolos: 0 };
                    const cells = state.meetings.map((m) => {
                        const st = state.attendance[cid + '_' + m.id + '_' + s.username] || 'Hadir';
                        cnt[st] = (cnt[st] || 0) + 1;
                        return st;
                    });
                    rows.push([idx + 1, s.name, ...cells, cnt.Hadir, cnt.Izin, cnt.Sakit, cnt.Alpa, cnt.Bolos, Math.round((cnt.Hadir / total) * 100)]);
                });
                return rows;
            }
            function attendanceExportGuard() {
                if (!window.XLSX) { window.showToast('Library Excel belum siap.'); return false; }
                if (attendanceDirty) { window.showToast('Simpan dulu perubahan presensi (tombol Simpan Perubahan), baru ekspor.'); return false; }
                return true;
            }
            window.exportAttendanceClass = () => {
                if (!attendanceExportGuard()) return;
                const cid = state.currentClassId;
                if (!cid) return window.showToast('Pilih kelas dulu.');
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(buildAttendanceRows(cid)), 'Presensi');
                XLSX.writeFile(wb, 'Presensi_' + cid + '.xlsx');
            };
            window.exportAttendanceAll = () => {
                if (!attendanceExportGuard()) return;
                const classes = exportClasses();
                if (!classes.length) return window.showToast('Belum ada kelas.');
                const nm = state.meetings.length;
                const rekap = [['KELAS', 'NO', 'NAMA SISWA', 'H', 'I', 'S', 'A', 'B', '% HADIR']];
                classes.forEach((c) => {
                    buildAttendanceRows(c.id).slice(1).forEach((r) => {
                        rekap.push([c.name, r[0], r[1], r[2 + nm], r[3 + nm], r[4 + nm], r[5 + nm], r[6 + nm], r[7 + nm]]);
                    });
                });
                const used = new Set(['rekap']);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rekap), 'REKAP');
                classes.forEach((c) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(buildAttendanceRows(c.id)), safeSheetName(c.name, used)));
                XLSX.writeFile(wb, 'Presensi_Semua_Kelas.xlsx');
                window.showToast('Presensi ' + classes.length + ' kelas diekspor (sheet REKAP + satu sheet per kelas).');
            };

            function localDateStr(d) {
                d = d || new Date();
                const p = (n) => String(n).padStart(2, '0');
                return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
            }

            function shuffleArray(arr) {
                const a = arr.slice();
                for (let i = a.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [a[i], a[j]] = [a[j], a[i]];
                }
                return a;
            }

            function safeKey(str) {
                return String(str == null ? '' : str).replace(/[.#$\[\]\/]/g, ' ').replace(/\s+/g, ' ').trim();
            }

            function escapeHtml(str) {
                return String(str ?? '')
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
            }

            function escapeAttr(str) {
                return String(str ?? '').replace(/'/g, "\\'");
            }


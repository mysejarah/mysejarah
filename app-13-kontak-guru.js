/* MY SEJARAH - Kontak guru: WhatsApp, kotak pesan, pengumuman, lupa password
   Bagian 13 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // ================= KONTAK GURU: WhatsApp, kotak pesan, pengumuman =================
            function defaultContact() { return { wa: '', days: [1, 2, 3, 4, 5, 6], start: '07:00', end: '17:00' }; }
            function contactCfg() {
                const c = state.contact || {};
                let days = Array.isArray(c.days) ? c.days.map(Number) : (c.days && typeof c.days === 'object' ? Object.keys(c.days).map((k) => Number(c.days[k])) : [1, 2, 3, 4, 5, 6]);
                if (!days.length) days = [1, 2, 3, 4, 5, 6];
                return { wa: String(c.wa || ''), days, start: c.start || '07:00', end: c.end || '17:00' };
            }
            const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
            function wibNowParts() {
                const d = new Date(Date.now() + 7 * 3600 * 1000);
                return { day: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
            }
            function hhmmToMin(s) {
                const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ''));
                return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
            }
            function serviceInfo() {
                const c = contactCfg();
                const w = wibNowParts();
                const open = c.days.includes(w.day) && w.min >= hhmmToMin(c.start) && w.min < hhmmToMin(c.end);
                const d = c.days.slice().sort((a, b) => a - b);
                let dayText;
                const consecutive = d.every((x, i) => i === 0 || x === d[i - 1] + 1);
                if (d.length >= 3 && consecutive) dayText = DAY_NAMES[d[0]] + ' - ' + DAY_NAMES[d[d.length - 1]];
                else dayText = d.map((x) => DAY_NAMES[x]).join(', ');
                return { open, text: dayText + ', pukul ' + c.start.replace(':', '.') + ' - ' + c.end.replace(':', '.') + ' WIB' };
            }
            function normalizeWa(num) {
                let n = String(num || '').replace(/\D+/g, '');
                if (n.startsWith('0')) n = '62' + n.slice(1);
                else if (n.startsWith('8')) n = '62' + n;
                return n;
            }
            function openWhatsApp(text) {
                const n = normalizeWa(contactCfg().wa);
                if (!n) { window.showToast('Nomor WhatsApp guru belum diatur. Gunakan pilihan kirim lewat aplikasi.'); return false; }
                const url = 'https://wa.me/' + n + (text ? '?text=' + encodeURIComponent(text) : '');
                try { window.open(url, '_blank', 'noopener'); } catch (e) {}
                return url;
            }
            function contactRulesHtml(forLupa) {
                const s = serviceInfo();
                const ex = forLupa
                    ? 'Assalamualaikum, mohon maaf Pak, saya (nama lengkap) dari kelas (kelas) ingin bertanya, saya lupa/salah password akun MY SEJARAH. Mohon bantuannya. Terima kasih.'
                    : 'Assalamualaikum, mohon maaf Bapak mengganggu. Perkenalkan saya (nama lengkap) dari kelas (kelas). Saya ingin menyampaikan terkait (topik): (isi pesan). Terima kasih, Pak. Wassalamualaikum.';
                return '<div class="font-black text-sm">Harap perhatikan tata cara menghubungi gurumu</div>' +
                    '<ol class="list-decimal pl-5 space-y-1 font-semibold">' +
                    '<li>Hubungi hanya pada jam layanan: <b>' + escapeHtml(s.text) + '</b>.</li>' +
                    '<li>Awali dengan salam (Assalamualaikum atau Selamat pagi/siang/sore).</li>' +
                    '<li>Perkenalkan diri: <b>nama lengkap</b> dan <b>kelas</b> (cukup pada pesan WhatsApp pertama kali; pesan berikutnya tidak perlu).</li>' +
                    '<li>Sampaikan keperluan dengan jelas, singkat, dan sopan.</li>' +
                    '<li>Akhiri dengan ucapan terima kasih.</li>' +
                    '<li>Tunggu balasan. Jangan mengirim pesan berulang-ulang.</li></ol>' +
                    '<div class="theme-card border rounded-xl p-3 font-semibold"><div class="text-[11px] theme-muted font-black uppercase mb-1">Contoh pesan</div>' + escapeHtml(ex) + '</div>';
            }
            function serviceStatusHtml() {
                return serviceInfo().open
                    ? '<span class="text-emerald-700 font-black">● Sedang jam layanan</span>'
                    : '<span class="text-amber-800 font-black">● Di luar jam layanan. Pesanmu akan dibalas pada jam layanan berikutnya.</span>';
            }

            // ---- pengaturan kontak (guru) ----
            function renderContactSettings() {
                const c = contactCfg();
                const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
                set('contact-wa', c.wa);
                set('contact-start', c.start);
                set('contact-end', c.end);
                for (let i = 0; i < 7; i++) {
                    const el = document.getElementById('contact-day-' + i);
                    if (el) el.checked = c.days.includes(i);
                }
            }
            window.saveContactSettings = () => {
                const wa = (document.getElementById('contact-wa').value || '').trim();
                const start = document.getElementById('contact-start').value || '07:00';
                const end = document.getElementById('contact-end').value || '17:00';
                const days = [];
                for (let i = 0; i < 7; i++) { if (document.getElementById('contact-day-' + i)?.checked) days.push(i); }
                if (wa && normalizeWa(wa).length < 10) return window.showToast('Nomor WhatsApp tidak valid. Contoh: 6281234567890');
                if (!days.length) return window.showToast('Pilih minimal satu hari layanan.');
                if (hhmmToMin(end) <= hhmmToMin(start)) return window.showToast('Jam selesai harus setelah jam mulai.');
                state.contact = { wa, days, start, end };
                persistAll(true);
                window.showToast('Pengaturan kontak guru disimpan.');
            };

            // ---- penyimpanan pesan (jalur terpisah di Firebase) ----
            async function inboxReq(method, path, body) {
                const base = firebaseConfig.databaseUrl ? firebaseConfig.databaseUrl + '/' + firebaseConfig.rootPath + '/inbox' : '';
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
            function newMsgId() { return 'm' + Date.now().toString(36) + randomId(3); }
            function threadKeyOf(cid, u) { return cid + '_' + u; }
            function classNameOf(cid) { const c = state.classes.find((x) => x.id === cid); return c ? c.name : cid; }
            function deleteInboxThread(cid, u) {
                if (!firebaseConfig.databaseUrl) return;
                inboxReq('DELETE', 't/' + threadKeyOf(cid, u)).catch(() => {});
            }
            async function moveInboxThread(cid, oldU, newU) {
                if (!firebaseConfig.databaseUrl || !cloudReady) return;
                const old = await inboxReq('GET', 't/' + threadKeyOf(cid, oldU));
                if (!old) return;
                const out = {};
                Object.keys(old).forEach((k) => { out[k] = Object.assign({}, old[k], { u: newU }); });
                await inboxReq('PUT', 't/' + threadKeyOf(cid, newU), out);
                await inboxReq('DELETE', 't/' + threadKeyOf(cid, oldU));
            }

            // ---- Lupa password (halaman login) ----
            window.openLupa = () => {
                document.getElementById('lupa-rules').innerHTML = contactRulesHtml(true);
                document.getElementById('lupa-status').innerHTML = serviceStatusHtml();
                document.getElementById('lupa-form').classList.add('hidden');
                document.getElementById('lupa-result').textContent = '';
                ['lupa-name', 'lupa-kelas', 'lupa-text'].forEach((id) => { document.getElementById(id).value = ''; });
                document.getElementById('lupa-agree').checked = false;
                document.getElementById('modal-lupa').classList.remove('hidden');
            };
            window.closeLupa = () => document.getElementById('modal-lupa').classList.add('hidden');
            window.lupaWhatsApp = () => { openWhatsApp(''); };   // tanpa teks: siswa mengetik sendiri
            window.lupaShowForm = () => document.getElementById('lupa-form').classList.remove('hidden');
            window.lupaSend = async () => {
                const name = (document.getElementById('lupa-name').value || '').trim();
                const kls = (document.getElementById('lupa-kelas').value || '').trim();
                const text = (document.getElementById('lupa-text').value || '').trim();
                if (name.length < 3) return window.showToast('Tulis nama lengkap Anda.');
                if (kls.length < 2) return window.showToast('Tulis kelas Anda.');
                if (text.length < 15) return window.showToast('Tulis pesan dengan lengkap (salam, perkenalan, dan keperluan).');
                if (text.length > 500) return window.showToast('Pesan terlalu panjang (maksimal 500 karakter).');
                if (!document.getElementById('lupa-agree').checked) return window.showToast('Centang dulu bahwa kamu sudah membaca tata cara menghubungi guru.');
                let last = 0;
                try { last = Number(localStorage.getItem('MY_SEJARAH_LAST_LUPA') || 0); } catch (e) {}
                if (Date.now() - last < 120000) return window.showToast('Tunggu beberapa menit sebelum mengirim pesan lagi.');
                const id = newMsgId();
                try {
                    await inboxReq('PUT', 'lupa/' + id, { id, ts: Date.now(), name: name.slice(0, 80), kls: kls.slice(0, 40), text, read: 0 });
                    try { localStorage.setItem('MY_SEJARAH_LAST_LUPA', String(Date.now())); } catch (e) {}
                    document.getElementById('lupa-result').textContent = 'Pesan terkirim ke guru. Mohon tunggu balasan pada jam layanan.';
                    document.getElementById('lupa-text').value = '';
                } catch (e) {
                    window.showToast('Pesan gagal terkirim. Periksa internet atau pakai WhatsApp.');
                }
            };

            // ---- Hubungi Guru (siswa yang sudah masuk) ----
            const KONTAK_CATS = [
                { id: 'tugas', label: 'Tugas / Kuis', hint: 'Contoh: kuis saya terhenti karena sinyal hilang, mohon dibukakan kesempatan ulang.' },
                { id: 'materi', label: 'Materi', hint: 'Contoh: saya belum paham materi Bab 2 bagian ..., mohon penjelasannya.' },
                { id: 'nilai', label: 'Nilai', hint: 'Contoh: nilai tugas 1 saya belum muncul di tabel.' },
                { id: 'izin', label: 'Izin / Sakit', hint: 'Contoh: saya izin tidak mengikuti pelajaran hari ... karena sakit.' },
                { id: 'akun', label: 'Akun / Password', hint: 'Contoh: saya tidak bisa masuk ke akun saya.' },
                { id: 'baca', label: 'Perpustakaan Bacaan', hint: 'Contoh: waktu baca saya tidak bertambah di bab ...' },
                { id: 'lainnya', label: 'Lainnya (tulis topik sendiri)', hint: 'Tulis topik dan isi pesanmu dengan sopan.' }
            ];
            function kontakCat() { const id = document.getElementById('kontak-cat').value; return KONTAK_CATS.find((c) => c.id === id) || KONTAK_CATS[0]; }
            function composeTeacherMessage(name, kelas, topic, body, short) {
                const b = String(body || '').trim();
                const end = /[.!?]$/.test(b) ? b : b + '.';
                if (short) {
                    return 'Assalamualaikum, mohon maaf Bapak mengganggu. Saya ingin menyampaikan terkait ' + topic + ': ' + end +
                        ' Terima kasih, Pak. Wassalamualaikum. (' + name + ', ' + kelas + ')';
                }
                return 'Assalamualaikum, mohon maaf Bapak mengganggu. Perkenalkan saya ' + name + ' dari kelas ' + kelas +
                    '. Saya ingin menyampaikan terkait ' + topic + ': ' + end + ' Terima kasih, Pak. Wassalamualaikum.';
            }
            function kontakCompose(requireAgree, channel) {
                const sess = state.activeSession;
                const cat = kontakCat();
                const topic = cat.id === 'lainnya' ? (document.getElementById('kontak-topic').value || '').trim() : cat.label;
                const body = (document.getElementById('kontak-text').value || '').trim();
                if (cat.id === 'lainnya' && (topic.length < 3 || topic.length > 40)) return { err: 'Tulis topik pesan (3-40 karakter).' };
                if (body.length < 10) return { err: 'Tulis isi pesan dengan jelas (minimal 10 karakter).' };
                if (body.length > 400) return { err: 'Isi pesan terlalu panjang (maksimal 400 karakter).' };
                if (requireAgree && !document.getElementById('kontak-agree').checked) return { err: 'Centang dulu bahwa kamu sudah membaca tata cara menghubungi guru.' };
                return { text: composeTeacherMessage(sess.name, classNameOf(sess.cid), topic, body, channel === 'wa' && waKnown()), cat: cat.id, topic, body };
            }
            window.kontakUpdate = () => {
                const cat = kontakCat();
                document.getElementById('kontak-topic-wrap').classList.toggle('hidden', cat.id !== 'lainnya');
                document.getElementById('kontak-text').placeholder = cat.hint;
                const sess = state.activeSession;
                const body = (document.getElementById('kontak-text').value || '').trim() || '(isi pesanmu di sini)';
                const topic = cat.id === 'lainnya' ? ((document.getElementById('kontak-topic').value || '').trim() || '(topik)') : cat.label;
                const waShort = waKnown();
                document.getElementById('kontak-preview').textContent = sess ? composeTeacherMessage(sess.name, classNameOf(sess.cid), topic, body, waShort) : '';
                const waNote = document.getElementById('kontak-wa-note');
                if (waNote) waNote.textContent = waShort
                    ? 'Kamu sudah pernah menghubungi guru lewat WhatsApp, jadi tidak perlu perkenalan lagi. Pesan lewat aplikasi tetap memuat identitas lengkap.'
                    : 'Ini pesan pertamamu lewat WhatsApp, jadi ada perkenalan diri. Pesan berikutnya akan lebih singkat.';
            };
            window.kontakWhatsApp = () => {
                const c = kontakCompose(true, 'wa');
                if (c.err) return window.showToast(c.err);
                if (openWhatsApp(c.text)) { markWaContacted(); window.kontakUpdate(); }
            };
            let lastAppMsg = 0;
            window.kontakSendApp = async () => {
                const c = kontakCompose(true);
                if (c.err) return window.showToast(c.err);
                if (Date.now() - lastAppMsg < 20000) return window.showToast('Tunggu sebentar sebelum mengirim pesan lagi.');
                const sess = state.activeSession;
                const id = newMsgId();
                try {
                    await inboxReq('PUT', 't/' + threadKeyOf(sess.cid, sess.username) + '/' + id, {
                        id, ts: Date.now(), dir: 's', text: c.text, cat: c.cat, topic: c.topic, name: sess.name, cid: sess.cid, kls: classNameOf(sess.cid), u: sess.username, read: 0
                    });
                    lastAppMsg = Date.now();
                    document.getElementById('kontak-text').value = '';
                    document.getElementById('kontak-agree').checked = false;
                    window.kontakUpdate();
                    window.showToast('Pesan terkirim ke guru.');
                    renderKontakThread();
                } catch (e) {
                    window.showToast('Pesan gagal terkirim. Periksa internet atau pakai WhatsApp.');
                }
            };
            async function renderKontakThread() {
                const sess = state.activeSession;
                const box = document.getElementById('kontak-thread');
                if (!sess || !box) return;
                let data = null;
                try { data = await inboxReq('GET', 't/' + threadKeyOf(sess.cid, sess.username)); } catch (e) {
                    box.innerHTML = '<div class="theme-muted text-xs font-semibold">Riwayat pesan tidak bisa dimuat sekarang.</div>';
                    return;
                }
                const msgs = data ? Object.keys(data).map((k) => data[k]).sort((a, b) => a.ts - b.ts) : [];
                box.innerHTML = msgs.length === 0
                    ? '<div class="theme-muted text-xs font-semibold">Belum ada pesan lewat aplikasi.</div>'
                    : msgs.map((m) => '<div class="flex ' + (m.dir === 's' ? 'justify-end' : 'justify-start') + '"><div class="max-w-[85%] rounded-2xl px-3 py-2 text-xs font-semibold ' + (m.dir === 's' ? 'theme-primary-btn' : 'theme-input border') + '">' +
                        '<div class="text-[10px] opacity-80 font-black mb-0.5">' + (m.dir === 's' ? 'Kamu' : 'Guru') + ' • ' + escapeHtml(formatDateTime(m.ts)) + '</div>' + escapeHtml(m.text) + '</div></div>').join('');
                const unread = msgs.filter((m) => m.dir === 't' && m.read !== 1);
                if (unread.length) {
                    const patch = {};
                    unread.forEach((m) => { patch[m.id + '/read'] = 1; });
                    try { await inboxReq('PATCH', 't/' + threadKeyOf(sess.cid, sess.username), patch); } catch (e) {}
                }
                setStudentBadge(0);
            }
            function setStudentBadge(n) {
                const el = document.getElementById('s-kontak-badge');
                if (!el) return;
                el.textContent = n > 0 ? String(n) : '';
                el.classList.toggle('hidden', !(n > 0));
            }
            async function refreshStudentBadge() {
                const sess = state.activeSession;
                if (!sess || sess.role !== 'siswa' || !firebaseConfig.databaseUrl) return;
                try {
                    const data = await inboxReq('GET', 't/' + threadKeyOf(sess.cid, sess.username));
                    const n = data ? Object.keys(data).filter((k) => data[k].dir === 't' && data[k].read !== 1).length : 0;
                    setStudentBadge(n);
                } catch (e) {}
            }
            function renderSiswaKontak() {
                const sel = document.getElementById('kontak-cat');
                if (sel && !sel.options.length) sel.innerHTML = KONTAK_CATS.map((c) => '<option value="' + c.id + '">' + escapeHtml(c.label) + '</option>').join('');
                document.getElementById('kontak-rules').innerHTML = contactRulesHtml(false);
                document.getElementById('kontak-status').innerHTML = serviceStatusHtml();
                window.kontakUpdate();
                renderKontakThread();
            }

            // ---- Pengumuman ----
            function announceMatches(a, cid, username, name) {
                if (!a || !a.text) return false;
                const now = Date.now();
                if (a.from && now < Number(a.from)) return false;
                if (a.to && now > Number(a.to)) return false;
                if (a.target === 'SISWA') {
                    if (a.cid !== cid) return false;
                    return asArr(a.users).some((x) => x && (x.u === username || (x.n && name && x.n === name)));
                }
                const cls = state.classes.find((c) => c.id === cid);
                return a.target === 'ALL' || a.target === cid || (cls && a.target === cls.jenjang);
            }
            function renderSiswaAnnounce() {
                const box = document.getElementById('siswa-announce');
                const sess = state.activeSession;
                if (!box || !sess) return;
                const list = (Array.isArray(state.announcements) ? state.announcements : []).filter((a) => announceMatches(a, sess.cid, sess.username, sess.name)).slice(0, 5);
                box.innerHTML = list.map((a) => '<div class="theme-card border-2 border-amber-500 rounded-2xl px-4 py-3 text-xs font-semibold"><div class="font-black text-[11px] uppercase text-amber-800 mb-0.5">' + (a.target === 'SISWA' ? '📌 Pemberitahuan untukmu' : '📢 Pengumuman') + ' • ' +
                    escapeHtml(formatDateTime(a.from || a.ts)) + (a.to ? ' (sampai ' + escapeHtml(formatDateTime(a.to)) + ')' : '') + '</div>' + escapeHtml(a.text) + '</div>').join('');
            }
            window.postAnnouncement = () => {
                const text = (document.getElementById('ann-text').value || '').trim();
                const target = document.getElementById('ann-target').value;
                if (text.length < 5) return window.showToast('Tulis isi pengumuman.');
                if (text.length > 400) return window.showToast('Pengumuman terlalu panjang (maksimal 400 karakter).');
                if (!Array.isArray(state.announcements)) state.announcements = [];
                const aFrom = parseDeadline(document.getElementById('ann-from')?.value);
                const aTo = parseDeadline(document.getElementById('ann-to')?.value);
                if (aTo && aFrom && aTo <= aFrom) return window.showToast('Waktu berakhir harus setelah waktu mulai.');
                if (aTo && !aFrom && aTo <= Date.now()) return window.showToast('Waktu berakhir sudah lewat.');
                const annItem = { id: 'a' + Date.now().toString(36), text, target, ts: Date.now() };
                if (aFrom) annItem.from = aFrom;
                if (aTo) annItem.to = aTo;
                if (target === 'SISWA') {
                    const scid = document.getElementById('ann-siswa-kelas')?.value;
                    const picked = Array.from(document.querySelectorAll('#ann-siswa-list input:checked')).map((x) => (state.students[scid] || [])[Number(x.value)]).filter(Boolean);
                    if (!scid || !picked.length) return window.showToast('Pilih minimal satu siswa.');
                    annItem.cid = scid;
                    annItem.users = picked.map((s) => ({ u: s.username, n: s.name }));
                }
                state.announcements.unshift(annItem);
                if (document.getElementById('ann-from')) document.getElementById('ann-from').value = '';
                if (document.getElementById('ann-to')) document.getElementById('ann-to').value = '';
                state.announcements = state.announcements.slice(0, 30);
                document.getElementById('ann-text').value = '';
                persistAll(true);
                renderPesanTab();
                window.showToast('Pengumuman diterbitkan.');
            };
            window.deleteAnnouncement = (id) => {
                state.announcements = (state.announcements || []).filter((a) => a.id !== id);
                persistAll(true);
                renderPesanTab();
            };

            // ---- Kotak pesan (guru) ----
            let inboxCache = { t: {}, lupa: {} };
            function threadsFromCache() {
                return Object.keys(inboxCache.t).map((tk) => {
                    const obj = inboxCache.t[tk] || {};
                    const msgs = Object.keys(obj).map((k) => obj[k]).sort((a, b) => a.ts - b.ts);
                    if (!msgs.length) return null;
                    const first = msgs.find((m) => m.dir === 's') || msgs[0];
                    return { tk, msgs, last: msgs[msgs.length - 1], unread: msgs.filter((m) => m.dir === 's' && m.read !== 1).length, name: first.name, kls: first.kls, cid: first.cid, u: first.u };
                }).filter(Boolean).sort((a, b) => ((b.unread > 0) - (a.unread > 0)) || (b.last.ts - a.last.ts));
            }
            function lupaFromCache() {
                return Object.keys(inboxCache.lupa).map((k) => inboxCache.lupa[k]).filter(Boolean).sort((a, b) => b.ts - a.ts);
            }
            function updatePesanBadge() {
                const n = threadsFromCache().filter((t) => t.unread > 0).length + lupaFromCache().filter((m) => m.read !== 1).length;
                const el = document.getElementById('g-pesan-badge');
                if (el) { el.textContent = n > 0 ? String(n) : ''; el.classList.toggle('hidden', !(n > 0)); }
                return n;
            }
            async function loadInboxAll() {
                const t = await inboxReq('GET', 't');
                const l = await inboxReq('GET', 'lupa');
                inboxCache = { t: t || {}, lupa: l || {} };
                updatePesanBadge();
            }
            async function refreshPesanBadge() {
                const sess = state.activeSession;
                if (!sess || sess.role !== 'guru' || !firebaseConfig.databaseUrl) return;
                try { await loadInboxAll(); if (!document.getElementById('g-panel-pesan')?.classList.contains('hidden')) renderPesanLists(); } catch (e) {}
            }
            function renderPesanLists() {
                const lupa = lupaFromCache();
                const lbox = document.getElementById('pesan-lupa-list');
                lbox.innerHTML = lupa.length === 0
                    ? '<div class="theme-muted text-xs font-semibold">Belum ada pesan lupa password.</div>'
                    : lupa.map((m) => '<div class="theme-card border rounded-2xl p-3 space-y-1 ' + (m.read !== 1 ? 'border-2 border-amber-500' : '') + '">' +
                        '<div class="flex flex-wrap items-center justify-between gap-2"><div class="font-black text-xs">' + escapeHtml(m.name) + ' <span class="theme-muted font-bold">(' + escapeHtml(m.kls) + ')</span></div>' +
                        '<div class="text-[11px] theme-muted font-bold">' + escapeHtml(formatDateTime(m.ts)) + '</div></div>' +
                        '<div class="text-xs font-semibold whitespace-pre-wrap">' + escapeHtml(m.text) + '</div>' +
                        '<div class="flex gap-2 pt-1">' + (m.read !== 1 ? '<button type="button" onclick="window.lupaDone(\'' + m.id + '\')" class="theme-pill border px-3 py-1 rounded-lg text-[11px] font-black">Tandai sudah ditangani</button>' : '<span class="text-[11px] text-emerald-700 font-black">✓ Ditangani</span>') +
                        '<button type="button" onclick="window.lupaDelete(\'' + m.id + '\')" class="text-red-700 text-[11px] font-black">Hapus</button></div></div>').join('');
                const threads = threadsFromCache();
                const tbox = document.getElementById('pesan-thread-list');
                tbox.innerHTML = threads.length === 0
                    ? '<div class="theme-muted text-xs font-semibold">Belum ada pesan dari siswa lewat aplikasi.</div>'
                    : threads.map((th, i) => '<button type="button" onclick="window.openThread(' + i + ')" class="w-full text-left theme-card border rounded-2xl p-3 ' + (th.unread ? 'border-2 border-amber-500' : '') + '">' +
                        '<div class="flex flex-wrap items-center justify-between gap-2"><div class="font-black text-xs">' + escapeHtml(th.name) + ' <span class="theme-muted font-bold">(' + escapeHtml(th.kls) + ')</span>' +
                        (th.unread ? ' <span class="bg-red-600 text-white rounded-full px-2 py-0.5 text-[10px] font-black">' + th.unread + ' baru</span>' : '') + '</div>' +
                        '<div class="text-[11px] theme-muted font-bold">' + escapeHtml(formatDateTime(th.last.ts)) + '</div></div>' +
                        '<div class="text-xs theme-muted font-semibold truncate">' + (th.last.dir === 't' ? 'Anda: ' : '') + escapeHtml(th.last.text) + '</div></button>').join('');
            }
            function renderPesanTab() {
                const sel = document.getElementById('ann-target');
                if (sel && sel.getAttribute('data-built') !== '1') {
                    sel.innerHTML = '<option value="ALL">Semua siswa</option><option value="X">Semua kelas X</option><option value="XI">Semua kelas XI</option><option value="SISWA">Siswa tertentu (pilih nama)...</option>' +
                        state.classes.filter((c) => c.jenjang === 'X' || c.jenjang === 'XI').map((c) => '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + '</option>').join('');
                    sel.setAttribute('data-built', '1');
                }
                const anns = Array.isArray(state.announcements) ? state.announcements : [];
                document.getElementById('ann-list').innerHTML = anns.length === 0
                    ? '<div class="theme-muted text-xs font-semibold">Belum ada pengumuman.</div>'
                    : anns.map((a) => '<div class="theme-input border rounded-xl p-3 flex items-start justify-between gap-2"><div><div class="text-[11px] theme-muted font-bold">' + escapeHtml(formatDateTime(a.ts)) + ' • untuk: ' +
                        escapeHtml(annTargetLabel(a)) + escapeHtml(annPeriodHtml(a)) + '</div>' +
                        '<div class="text-xs font-semibold whitespace-pre-wrap">' + escapeHtml(a.text) + '</div></div>' +
                        '<button type="button" onclick="window.deleteAnnouncement(\'' + a.id + '\')" class="text-red-700 text-[11px] font-black shrink-0">Hapus</button></div>').join('');
                renderPesanLists();
                annInit();
                refreshPesanBadge();
            }
            window.refreshInbox = async () => {
                try { await loadInboxAll(); renderPesanLists(); window.showToast('Pesan diperbarui.'); } catch (e) { window.showToast('Gagal memuat pesan. Periksa internet.'); }
            };
            window.lupaDone = async (id) => {
                try { await inboxReq('PATCH', 'lupa/' + id, { read: 1 }); if (inboxCache.lupa[id]) inboxCache.lupa[id].read = 1; updatePesanBadge(); renderPesanLists(); } catch (e) { window.showToast('Gagal memperbarui.'); }
            };
            window.lupaDelete = async (id) => {
                try { await inboxReq('DELETE', 'lupa/' + id); delete inboxCache.lupa[id]; updatePesanBadge(); renderPesanLists(); } catch (e) { window.showToast('Gagal menghapus.'); }
            };
            let openThreadKey = '';
            function renderThreadModal() {
                const th = threadsFromCache().find((x) => x.tk === openThreadKey);
                if (!th) return;
                document.getElementById('thread-title').textContent = th.name + ' (' + th.kls + ')';
                document.getElementById('thread-msgs').innerHTML = th.msgs.map((m) => '<div class="flex ' + (m.dir === 's' ? 'justify-start' : 'justify-end') + '"><div class="max-w-[85%] rounded-2xl px-3 py-2 text-xs font-semibold ' + (m.dir === 's' ? 'theme-input border' : 'theme-primary-btn') + '">' +
                    '<div class="text-[10px] opacity-80 font-black mb-0.5">' + (m.dir === 's' ? escapeHtml(th.name) : 'Anda') + ' • ' + escapeHtml(formatDateTime(m.ts)) + '</div><div class="whitespace-pre-wrap">' + escapeHtml(m.text) + '</div></div></div>').join('');
            }
            window.openThread = async (i) => {
                const th = threadsFromCache()[i];
                if (!th) return;
                openThreadKey = th.tk;
                document.getElementById('thread-reply').value = '';
                renderThreadModal();
                document.getElementById('modal-thread').classList.remove('hidden');
                const unread = th.msgs.filter((m) => m.dir === 's' && m.read !== 1);
                if (unread.length) {
                    const patch = {};
                    unread.forEach((m) => { patch[m.id + '/read'] = 1; inboxCache.t[th.tk][m.id].read = 1; });
                    try { await inboxReq('PATCH', 't/' + th.tk, patch); } catch (e) {}
                    updatePesanBadge();
                    renderPesanLists();
                }
            };
            window.closeThread = () => { document.getElementById('modal-thread').classList.add('hidden'); openThreadKey = ''; };
            window.sendThreadReply = async () => {
                const text = (document.getElementById('thread-reply').value || '').trim();
                if (text.length < 2) return window.showToast('Tulis balasan dulu.');
                const th = threadsFromCache().find((x) => x.tk === openThreadKey);
                if (!th) return;
                const id = newMsgId();
                const msg = { id, ts: Date.now(), dir: 't', text: text.slice(0, 500), name: th.name, cid: th.cid, u: th.u, read: 0 };
                try {
                    await inboxReq('PUT', 't/' + th.tk + '/' + id, msg);
                    inboxCache.t[th.tk][id] = msg;
                    document.getElementById('thread-reply').value = '';
                    renderThreadModal();
                    renderPesanLists();
                } catch (e) { window.showToast('Balasan gagal terkirim.'); }
            };

            // ---- polling ringan saat sudah login ----
            let pollTimer = null;
            function stopPolling() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } }
            function startPolling() {
                stopPolling();
                const poll = () => {
                    const r = state.activeSession && state.activeSession.role;
                    if (r === 'guru') refreshPesanBadge(); else if (r === 'siswa') refreshStudentBadge();
                };
                pollTimer = setInterval(poll, 60000);
                setTimeout(poll, 800);
            }


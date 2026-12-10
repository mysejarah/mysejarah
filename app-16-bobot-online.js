/* MY SEJARAH - Bobot nilai, perkenalan WhatsApp pertama, siswa online & lama login
   Bagian 16 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // =====================================================================
            // ===== TAHAP 2: bobot nilai, kontak WhatsApp, siswa online & lama login
            // =====================================================================

            // ---------- Bobot nilai (satu bobot untuk semua kelas) ----------
            function renderBobotUI() {
                ['tugas', 'uts', 'uas'].forEach((k) => {
                    const el = document.getElementById('bw-' + k);
                    if (el && document.activeElement !== el) el.value = String(GRADE_WEIGHTS[k]);
                    const sp = document.getElementById('rk-w-' + k);
                    if (sp) sp.textContent = String(GRADE_WEIGHTS[k]);
                });
                window.bwInput();
            }
            function bwRead() {
                const out = {};
                ['tugas', 'uts', 'uas'].forEach((k) => {
                    const raw = String(document.getElementById('bw-' + k)?.value || '').replace(',', '.').trim();
                    out[k] = raw === '' ? NaN : parseFloat(raw);
                });
                return out;
            }
            window.bwInput = () => {
                const w = bwRead();
                const sum = ['tugas', 'uts', 'uas'].reduce((a, k) => a + (Number.isNaN(w[k]) ? 0 : w[k]), 0);
                const ok = Math.abs(sum - 100) < 0.01;
                const el = document.getElementById('bw-total');
                if (el) {
                    el.textContent = 'Total: ' + (Math.round(sum * 100) / 100) + '% ' + (ok ? '✓' : '(harus 100%)');
                    el.className = 'text-xs font-black ' + (ok ? 'text-emerald-700' : 'text-red-700');
                }
            };
            window.saveBobot = () => {
                const w = bwRead();
                const keys = ['tugas', 'uts', 'uas'];
                if (keys.some((k) => Number.isNaN(w[k]) || w[k] < 0 || w[k] > 100)) return window.showToast('Isi ketiga bobot dengan angka 0 sampai 100.');
                const sum = keys.reduce((a, k) => a + w[k], 0);
                if (Math.abs(sum - 100) >= 0.01) return window.showToast('Total bobot harus tepat 100% (sekarang ' + (Math.round(sum * 100) / 100) + '%).');
                state.weights = { tugas: w.tugas, uts: w.uts, uas: w.uas };
                persistAll(true);
                renderGuruPenilaianTab();
                window.showToast('Bobot nilai disimpan. Semua nilai akhir dihitung ulang.');
            };
            window.resetBobot = () => {
                state.weights = { tugas: DEFAULT_WEIGHTS.tugas, uts: DEFAULT_WEIGHTS.uts, uas: DEFAULT_WEIGHTS.uas };
                persistAll(true);
                renderGuruPenilaianTab();
                window.showToast('Bobot dikembalikan ke ' + DEFAULT_WEIGHTS.tugas + ' / ' + DEFAULT_WEIGHTS.uts + ' / ' + DEFAULT_WEIGHTS.uas + '.');
            };

            // Menu "..." Penilaian -> buka kartu Bobot nilai (bilah bobot lama disembunyikan)
            window.showBobotCard = () => {
                if (typeof window.switchNilaiSub === 'function') window.switchNilaiSub('asli');
                const c = document.getElementById('bw-card');
                if (c && c.classList.contains('hidden') && typeof window.toggleBobot === 'function') window.toggleBobot();
                if (c && c.scrollIntoView) c.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            };

            // ---------- Hubungi Guru: perkenalan hanya pada WhatsApp pertama ----------
            function waKey() {
                const sess = state.activeSession;
                return sess ? sess.cid + '_' + sess.username : '';
            }
            function waKnown() {
                const k = waKey();
                return !!(k && state.waContacted && state.waContacted[k]);
            }
            function markWaContacted() {
                const k = waKey();
                if (!k) return;
                if (!state.waContacted || typeof state.waContacted !== 'object') state.waContacted = {};
                if (!state.waContacted[k]) { state.waContacted[k] = Date.now(); persistAll(true); }
            }

            // ---------- Siswa online & lama login ----------
            const ONLINE_MS = 150000;   // dianggap online bila penanda terakhir kurang dari 2,5 menit
            let presenceCache = null;
            let presenceAt = 0;
            let presenceBusy = false;
            let hbTimer = null;
            let hbLast = 0;
            let onlineTimer = null;

            function presenceBase() {
                return firebaseConfig.databaseUrl ? firebaseConfig.databaseUrl + '/' + firebaseConfig.rootPath : '';
            }
            async function presenceReq(method, path, body) {
                const base = presenceBase();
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
            function wibDayKey() { return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10); }

            // --- sisi siswa: penanda hadir otomatis, tanpa tampilan apa pun ---
            async function hbBeat(first) {
                const sess = state.activeSession;
                if (!sess || sess.role !== 'siswa' || !presenceBase() || isXiiSession()) return;
                if (document.hidden && !first) return;
                const now = Date.now();
                const inc = hbLast ? Math.max(0, Math.min(90, Math.round((now - hbLast) / 1000))) : 0;
                hbLast = now;
                const key = sess.cid + '_' + sess.username;
                const body = { ts: { '.sv': 'timestamp' }, name: sess.name, cid: sess.cid, u: sess.username };
                if (inc > 0) body.tot = { '.sv': { increment: inc } };
                if (first) body.n = { '.sv': { increment: 1 } };
                try {
                    await presenceReq('PATCH', 'presence/' + key, body);
                    if (inc > 0) await presenceReq('PATCH', 'presenceDays/' + key, { [wibDayKey()]: { '.sv': { increment: inc } } });
                } catch (e) {}
            }
            function stopHeartbeat() {
                if (hbTimer) { clearInterval(hbTimer); hbTimer = null; }
                hbLast = 0;
            }
            function startHeartbeat() {
                stopHeartbeat();
                hbBeat(true);
                hbTimer = setInterval(() => hbBeat(false), 60000);
            }
            function initPresence() {
                document.addEventListener('visibilitychange', () => {
                    const sess = state.activeSession;
                    if (!document.hidden && sess && sess.role === 'siswa' && hbTimer) { hbLast = Date.now(); hbBeat(false); }
                });
            }
            async function movePresence(cid, oldU, newU) {
                if (!presenceBase()) return;
                for (const node of ['presence', 'presenceDays']) {
                    const d = await presenceReq('GET', node + '/' + cid + '_' + oldU);
                    if (!d) continue;
                    if (node === 'presence') d.u = newU;
                    await presenceReq('PUT', node + '/' + cid + '_' + newU, d);
                    await presenceReq('DELETE', node + '/' + cid + '_' + oldU);
                }
            }

            // --- sisi guru ---
            async function loadPresence() {
                try { presenceCache = (await presenceReq('GET', 'presence')) || {}; presenceAt = Date.now(); return true; }
                catch (e) { if (!presenceCache) presenceCache = {}; presenceAt = Date.now(); return false; }
            }
            function presRec(cid, u) { return presenceCache ? presenceCache[cid + '_' + u] : null; }
            function fmtDur(sec) {
                sec = Math.round(Number(sec) || 0);
                if (sec <= 0) return '—';
                if (sec < 60) return '< 1 mnt';
                const h = Math.floor(sec / 3600);
                const m = Math.floor((sec % 3600) / 60);
                return h ? h + ' j ' + m + ' mnt' : m + ' mnt';
            }
            function fmtAgo(ts) {
                const d = (Date.now() - Number(ts)) / 1000;
                if (d < 60) return 'baru saja';
                if (d < 3600) return Math.floor(d / 60) + ' menit lalu';
                if (d < 86400) return Math.floor(d / 3600) + ' jam lalu';
                if (d < 7 * 86400) return Math.floor(d / 86400) + ' hari lalu';
                return formatDateTime(ts);
            }
            function isOnlineRec(r) { return !!(r && r.ts && Date.now() - Number(r.ts) < ONLINE_MS); }
            function presenceCell(cid, u) {
                const r = presRec(cid, u);
                if (!r || !r.ts) return '<span class="theme-muted text-[11px] font-semibold">Belum pernah masuk</span>';
                const on = isOnlineRec(r);
                return '<div class="text-[11px] font-black ' + (on ? 'text-emerald-700' : 'theme-muted') + '">' + (on ? '● Online' : 'Terakhir ' + escapeHtml(fmtAgo(r.ts))) + '</div>' +
                    '<div class="text-[11px] font-bold">Total: ' + escapeHtml(fmtDur(r.tot)) + ' • ' + (Number(r.n) || 0) + '× masuk</div>' +
                    '<button type="button" onclick="window.openPresenceDetail(\'' + escapeHtml(cid) + '\', \'' + escapeHtml(u) + '\')" class="underline text-[10px] font-black theme-muted">Rincian harian</button>';
            }
            async function ensurePresence() {
                if (presenceBusy || !presenceBase()) return;
                if (presenceCache && Date.now() - presenceAt < 60000) return;
                presenceBusy = true;
                try { await loadPresence(); } finally { presenceBusy = false; }
                if (!document.getElementById('g-panel-kelas')?.classList.contains('hidden')) renderGuruKelasTab();
            }
            window.openPresenceDetail = async (cid, u) => {
                const s = (state.students[cid] || []).find((x) => x.username === u);
                document.getElementById('pr-title').textContent = (s ? s.name : u) + ' • ' + classNameOf(cid);
                const box = document.getElementById('pr-days');
                box.innerHTML = '<div class="theme-muted font-semibold">Memuat...</div>';
                document.getElementById('modal-presence').classList.remove('hidden');
                try {
                    const days = (await presenceReq('GET', 'presenceDays/' + cid + '_' + u)) || {};
                    const keys = Object.keys(days).sort().reverse().slice(0, 45);
                    const r = presRec(cid, u);
                    document.getElementById('pr-total').textContent = r ? 'Total ' + fmtDur(r.tot) + ' • ' + (Number(r.n) || 0) + '× masuk' : '';
                    box.innerHTML = keys.length === 0 ? '<div class="theme-muted font-semibold">Belum ada catatan harian.</div>'
                        : keys.map((k) => {
                            const d = new Date(k + 'T00:00:00Z');
                            const lbl = DAY_NAMES[d.getUTCDay()] + ', ' + d.getUTCDate() + '/' + (d.getUTCMonth() + 1) + '/' + d.getUTCFullYear();
                            return '<div class="flex items-center justify-between border-b theme-border pb-1.5"><span class="font-bold">' + escapeHtml(lbl) + '</span><span class="font-black">' + escapeHtml(fmtDur(days[k])) + '</span></div>';
                        }).join('');
                } catch (e) {
                    box.innerHTML = '<div class="text-red-700 font-bold">Gagal memuat. Periksa internet atau aturan (Rules) Firebase.</div>';
                }
            };
            window.closePresenceDetail = () => { document.getElementById('modal-presence').classList.add('hidden'); };

            function stopOnlineTimer() { if (onlineTimer) { clearInterval(onlineTimer); onlineTimer = null; } }
            function startOnlineTimer() {
                stopOnlineTimer();
                onOffLimit = 30;
                renderOnlineTab();
                onlineTimer = setInterval(() => {
                    if (document.getElementById('g-panel-online')?.classList.contains('hidden')) stopOnlineTimer(); else renderOnlineTab();
                }, 30000);
            }
            let onOffLimit = 30;
            window.onMoreOff = () => { onOffLimit += 30; renderOnlineTab(); };
            window.refreshOnline = () => { onOffLimit = 30; renderOnlineTab(); };
            async function renderOnlineTab() {
                const sel = document.getElementById('on-class');
                if (!sel) return;
                const prev = sel.value || 'ALL';
                const cls = state.classes.filter((c) => c.jenjang === 'X' || c.jenjang === 'XI');
                sel.innerHTML = '<option value="ALL">Semua kelas</option>' + cls.map((c) => '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + '</option>').join('');
                sel.value = Array.from(sel.options).some((o) => o.value === prev) ? prev : 'ALL';
                const stEl = document.getElementById('on-status');
                if (!presenceBase()) { stEl.textContent = 'URL Firebase belum diatur, daftar online tidak tersedia.'; return; }
                stEl.textContent = 'Memuat...';
                const ok = await loadPresence();
                const f = sel.value;
                const entries = [];
                cls.filter((c) => f === 'ALL' || c.id === f).forEach((c) => (state.students[c.id] || []).forEach((s) => entries.push({ c, s, r: presRec(c.id, s.username) })));
                const online = entries.filter((e) => isOnlineRec(e.r)).sort((a, b) => a.s.name.localeCompare(b.s.name));
                const seen = entries.filter((e) => e.r && e.r.ts && !isOnlineRec(e.r)).sort((a, b) => Number(b.r.ts) - Number(a.r.ts));
                const never = entries.filter((e) => !e.r || !e.r.ts);
                const row = (e, on) => '<div class="on-person' + (on ? ' is-on' : '') + '"><div class="on-av">' + (tinyAvatar(e.s.username) || '<span class="on-ini">' + escapeHtml(String(e.s.name || '?').trim().charAt(0).toUpperCase()) + '</span>') + (on ? '<span class="on-dot"></span>' : '') + '</div>' +
                    '<div class="on-main"><div class="on-name">' + escapeHtml(e.s.name) + '</div><div class="on-sub">' + escapeHtml(e.c.name) + '</div></div>' +
                    '<div class="on-end">' + (on ? '<span class="on-live">Online</span>' : '<span class="on-ago">' + escapeHtml(fmtAgo(e.r.ts)) + '</span>') +
                    '<span class="on-tot">Total ' + escapeHtml(fmtDur(e.r.tot)) + '</span></div></div>';
                const dayAgo = Date.now() - 86400000;
                document.getElementById('on-count').textContent = String(online.length);
                document.getElementById('on-24h').textContent = String(entries.filter((e) => e.r && Number(e.r.ts) > dayAgo).length);
                document.getElementById('on-ever').textContent = entries.length - never.length + ' / ' + entries.length;
                document.getElementById('on-list').innerHTML = online.length ? online.map((e) => row(e, true)).join('') : '<div class="on-empty">Tidak ada siswa online sekarang.</div>';
                document.getElementById('off-list').innerHTML = seen.length ? seen.slice(0, onOffLimit).map((e) => row(e, false)).join('') : '<div class="on-empty">Belum ada catatan aktivitas.</div>';
                const moreEl = document.getElementById('off-more');
                if (moreEl) {
                    moreEl.classList.toggle('hidden', seen.length <= onOffLimit);
                    moreEl.innerHTML = seen.length > onOffLimit ? '<button type="button" onclick="window.onMoreOff()" class="theme-pill border px-4 py-2 rounded-full text-xs font-black">Tampilkan lebih banyak (' + (seen.length - onOffLimit) + ' lagi)</button>' : '';
                }
                const d = new Date();
                const p = (n) => String(n).padStart(2, '0');
                stEl.textContent = (ok ? 'Diperbarui ' : 'Gagal memuat, menampilkan data terakhir • ') + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + ' • otomatis tiap 30 detik';
            }


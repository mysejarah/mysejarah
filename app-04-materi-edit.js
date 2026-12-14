/* MY SEJARAH - Edit Materi (guru): ubah bab, jenjang, judul, ringkasan, link, lampiran
   Bagian 4 dari 17. Dipecah dari index.html; berbagi lingkup global dengan file app-*.js lain (dimuat berurutan). */
'use strict';
            // ---- Edit Materi (guru): ubah bab, jenjang, judul, ringkasan, link, dan kelola lampiran ----
            let editMateriId = null;
            let editMateriFiles = [];      // lampiran yang sudah ada: { ...meta, remove }
            let editMateriNew = [];        // File baru yang akan diunggah
            let editMateriNewModes = [];
            let editMateriBusy = false;
            function editMateriRender() {
                const box = document.getElementById('em-file-list');
                if (!box) return;
                const modeSel = (name, cur, onch) => isViewableExt(fileExt(name))
                    ? '<select onchange="' + onch + '" class="theme-card border rounded-lg px-2 py-1 text-[11px] font-black">' +
                        ['both|Lihat & Unduh', 'view|Hanya Lihat', 'download|Hanya Unduh'].map((o) => { const p = o.split('|'); return '<option value="' + p[0] + '"' + (cur === p[0] ? ' selected' : '') + '>' + escapeHtml(p[1]) + '</option>'; }).join('') + '</select>'
                    : '<span class="text-[11px] font-black theme-muted">Hanya Unduh</span>';
                const old = editMateriFiles.map((f, i) => '<div class="em-file' + (f.remove ? ' is-removed' : '') + '"><div class="flex items-center justify-between gap-2"><span class="em-fname break-all">' +
                    escapeHtml(f.name) + ' (' + formatSize(f.size) + ')</span><button type="button" onclick="window.toggleEditMateriFile(' + i + ')" class="text-xs font-black ' + (f.remove ? 'theme-pill border px-2 py-0.5 rounded-lg' : 'text-red-700') + '">' + (f.remove ? 'Batal hapus' : 'Hapus') + '</button></div>' +
                    (f.remove ? '' : (f.drive ? '<span class="text-[11px] font-black theme-muted">Tampil langsung (Google Drive)</span>' : modeSel(f.name, f.mode || 'both', 'window.setEditMateriMode(' + i + ', this.value)'))) + '</div>').join('');
                const nw = editMateriNew.map((f, i) => '<div class="em-file"><div class="flex items-center justify-between gap-2"><span class="break-all">' + escapeHtml(f.name) + ' (' + formatSize(f.size) + ') <span class="text-[10px] font-black theme-muted">BARU</span></span>' +
                    '<button type="button" onclick="window.removeEditMateriNew(' + i + ')" class="text-red-700 font-black px-1">×</button></div>' +
                    modeSel(f.name, editMateriNewModes[i], 'window.setEditMateriNewMode(' + i + ', this.value)') + '</div>').join('');
                box.innerHTML = (old || nw) ? old + nw : '<div class="text-[11px] theme-muted font-semibold">Belum ada lampiran.</div>';
            }
            window.openEditMateri = (id) => {
                const m = state.materi.find((x) => x.id === id);
                if (!m) return;
                editMateriId = id;
                editMateriNew = [];
                editMateriNewModes = [];
                editMateriFiles = (m.files || []).map((f) => Object.assign({}, f, { remove: false }));
                const babs = ['BAB 1', 'BAB 2', 'BAB 3', 'BAB 4', 'BAB 5', 'BAB 6', 'BAB 7', 'BAB 8'];
                if (m.bab && !babs.includes(m.bab)) babs.push(m.bab);
                document.getElementById('em-bab').innerHTML = babs.map((b) => '<option value="' + escapeHtml(b) + '"' + (b === m.bab ? ' selected' : '') + '>' + escapeHtml(b) + '</option>').join('');
                document.getElementById('em-jenjang').value = ['ALL', 'X', 'XI'].includes(m.jenjang) ? m.jenjang : 'ALL';
                document.getElementById('em-title').value = m.title || '';
                document.getElementById('em-desc').value = m.desc || '';
                document.getElementById('em-link').value = m.link || '';
                document.getElementById('em-file-input').value = '';
                if (window.MateriDrive) window.MateriDrive.reset('edit');
                editMateriRender();
                document.getElementById('modal-edit-materi').classList.remove('hidden');
            };
            window.closeEditMateri = () => {
                if (editMateriBusy) return;
                editMateriId = null;
                editMateriNew = [];
                editMateriNewModes = [];
                editMateriFiles = [];
                document.getElementById('modal-edit-materi').classList.add('hidden');
            };
            window.toggleEditMateriFile = (i) => { if (editMateriFiles[i]) { editMateriFiles[i].remove = !editMateriFiles[i].remove; editMateriRender(); } };
            window.setEditMateriMode = (i, v) => { if (editMateriFiles[i] && ['both', 'view', 'download'].includes(v)) editMateriFiles[i].mode = v; };
            window.setEditMateriNewMode = (i, v) => { if (['both', 'view', 'download'].includes(v)) editMateriNewModes[i] = v; };
            window.removeEditMateriNew = (i) => { editMateriNew.splice(i, 1); editMateriNewModes.splice(i, 1); editMateriRender(); };
            window.onEditMateriFilesChosen = (input) => {
                Array.from((input && input.files) || []).forEach((f) => {
                    const ext = fileExt(f.name);
                    if (!MATERI_EXT[ext]) return window.showToast(f.name + ': jenis file tidak didukung.');
                    const isImg = IMAGE_EXT.includes(ext);
                    if (!isImg && f.size > MATERI_MAX_FILE) return window.showToast(f.name + ': ukuran melebihi 8 MB.');
                    if (isImg && f.size > 25 * 1024 * 1024) return window.showToast(f.name + ': gambar terlalu besar (maksimal 25 MB).');
                    const kept = editMateriFiles.filter((x) => !x.remove).length;
                    if (kept + editMateriNew.length >= 10) return window.showToast('Maksimal 10 file untuk satu materi.');
                    editMateriNew.push(f);
                    editMateriNewModes.push(isViewableExt(ext) ? 'both' : 'download');
                });
                if (input) input.value = '';
                editMateriRender();
            };
            window.saveEditMateri = async () => {
                if (editMateriBusy) return;
                const m = state.materi.find((x) => x.id === editMateriId);
                if (!m) return window.closeEditMateri();
                const bab = document.getElementById('em-bab').value;
                const jenjang = document.getElementById('em-jenjang').value;
                const title = (document.getElementById('em-title').value || '').trim();
                const desc = (document.getElementById('em-desc').value || '').trim();
                const link = (document.getElementById('em-link').value || '').trim();
                if (!title) return window.showToast('Judul materi wajib diisi.');
                if (link && !safeLink(link)) return window.showToast('Link harus diawali http:// atau https://');
                const btnSave = document.getElementById('em-save');
                const metas = [];
                if (editMateriNew.length) {
                    if (!firebaseConfig.databaseUrl || !cloudReady) return window.showToast('Belum terhubung ke Firebase. Muat ulang halaman lalu coba lagi.');
                    editMateriBusy = true;
                    if (btnSave) btnSave.textContent = 'Mengunggah file...';
                    try {
                        for (let i = 0; i < editMateriNew.length; i++) {
                            window.showToast('Mengunggah ' + (i + 1) + ' dari ' + editMateriNew.length + ': ' + editMateriNew[i].name);
                            const prepared = await prepareMateriFile(editMateriNew[i]);
                            if (prepared.size > MATERI_MAX_FILE) throw new Error('toobig:' + editMateriNew[i].name);
                            const fid = 'f' + Date.now().toString(36) + '_' + i + Math.random().toString(36).slice(2, 7);
                            await uploadFileToCloud(fid, prepared);
                            metas.push({ id: fid, name: prepared.name, size: prepared.size, mode: isViewableExt(fileExt(prepared.name)) ? (editMateriNewModes[i] || 'both') : 'download' });
                        }
                    } catch (e) {
                        metas.forEach((x) => deleteFileFromCloud(x.id));
                        editMateriBusy = false;
                        if (btnSave) btnSave.textContent = 'Simpan Perubahan';
                        return window.showToast(/^toobig:/.test(String(e && e.message)) ? 'Ukuran file terlalu besar (maksimal 8 MB).' : 'Gagal mengunggah file. Perubahan belum disimpan.');
                    }
                    editMateriBusy = false;
                    if (btnSave) btnSave.textContent = 'Simpan Perubahan';
                }
                const removed = editMateriFiles.filter((f) => f.remove);
                const kept = editMateriFiles.filter((f) => !f.remove).map((f) => {
                    const o = Object.assign({}, f); delete o.remove;
                    o.mode = isViewableExt(fileExt(o.name)) ? (o.mode || 'both') : 'download';
                    return o;
                });
                m.bab = bab; m.jenjang = jenjang; m.title = title; m.desc = desc; m.link = link;
                if (window.MateriDrive) window.MateriDrive.takePending('edit').forEach((x) => metas.push(x));
                m.files = kept.concat(metas);
                persistAll(true);
                removed.forEach((f) => deleteFileFromCloud(f.id));   // hapus dari cloud setelah perubahan tersimpan
                editMateriId = null; editMateriNew = []; editMateriNewModes = []; editMateriFiles = [];
                document.getElementById('modal-edit-materi').classList.add('hidden');
                renderGuruMateriTab();
                window.showToast('Perubahan materi disimpan.');
            };

            // TAB 5: Tugas & Kuis + Modal Builder Soal
            window.updateMaxScoreHint = () => {
                const count = Math.max(1, Number(document.getElementById('tugas-jumlah-input')?.value) || 1);
                const weight = Math.max(1, Number(document.getElementById('tugas-bobot-input')?.value) || 10);
                const total = count * weight;
                const ideal = Math.round((100 / count) * 10) / 10;
                const hint = document.getElementById('tugas-max-score-hint');
                if (hint) {
                    hint.textContent = `Nilai maksimal: ${total} (agar maksimal 100, isi bobot ${ideal})`;
                }
            };

            window.renderQuizBuilderQuestions = () => {
                window.updateMaxScoreHint();
                const count = Math.max(1, Math.min(100, Number(document.getElementById('tugas-jumlah-input')?.value) || 1));
                const type = document.getElementById('tugas-tipe-select')?.value || 'PG';
                const box = document.getElementById('quiz-builder-questions-list');
                if (!box) return;

                let html = '';
                for (let i = 0; i < count; i++) {
                    html += `<div class="theme-input border rounded-2xl p-3.5 space-y-2">
                        <div class="font-black">Soal ${i + 1}</div>
                        <input type="text" id="qb_q_${i}" placeholder="Tulis pertanyaan soal ${i + 1}..." class="theme-card border w-full rounded-xl px-3 py-2 font-bold">
                        ${type === 'PG' ? `
                            <div class="grid sm:grid-cols-2 gap-2">
                                <input type="text" id="qb_a_${i}" placeholder="Opsi A" class="theme-card border rounded-xl px-3 py-1.5 font-bold">
                                <input type="text" id="qb_b_${i}" placeholder="Opsi B" class="theme-card border rounded-xl px-3 py-1.5 font-bold">
                                <input type="text" id="qb_c_${i}" placeholder="Opsi C" class="theme-card border rounded-xl px-3 py-1.5 font-bold">
                                <input type="text" id="qb_d_${i}" placeholder="Opsi D" class="theme-card border rounded-xl px-3 py-1.5 font-bold">
                                <input type="text" id="qb_e_${i}" placeholder="Opsi E (opsional)" class="theme-card border rounded-xl px-3 py-1.5 font-bold">
                            </div>
                            <div class="flex items-center gap-2 pt-1">
                                <span class="font-extrabold">Kunci Jawaban:</span>
                                <select id="qb_ans_${i}" class="theme-card border rounded-xl px-3 py-1 font-black">
                                    <option value="A">A</option>
                                    <option value="B">B</option>
                                    <option value="C">C</option>
                                    <option value="D">D</option>
                                    <option value="E">E</option>
                                </select>
                            </div>
                        ` : `<p class="text-[11px] theme-muted">Jawaban essay siswa akan dikoreksi & divalidasi oleh guru.</p>`}
                    </div>`;
                }
                box.innerHTML = html;
            };


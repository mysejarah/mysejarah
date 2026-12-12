/**
 * MY SEJARAH - AI Content Studio: PERANTARA (Google Apps Script)
 * ---------------------------------------------------------------
 * Kunci Gemini TIDAK pernah ada di website. Kunci disimpan di "Script Properties" milik Bapak.
 *
 * Script Properties yang harus diisi (Project Settings > Script Properties):
 *   GEMINI_API_KEY : kunci dari Google AI Studio (aistudio.google.com/apikey)
 *   STUDIO_TOKEN   : kata sandi bebas buatan Bapak (misal 20+ huruf acak). Sama dengan yang diisi di website.
 *   GEMINI_MODEL   : (opsional) nama model, bawaan: gemini-3.5-flash-lite. Cek nama model terbaru di AI Studio.
 *   MAX_PER_DAY    : (opsional) batas permintaan per hari, bawaan: 80.
 *
 * Deploy: Deploy > New deployment > Web app
 *   Execute as: Me   |   Who has access: Anyone
 * Salin URL yang berakhiran /exec ke website (Perpustakaan > AI Content Studio > Pengaturan).
 * Setiap mengubah kode ini, buat "New version" pada deployment agar perubahan aktif.
 */

var DEFAULT_MODEL = 'gemini-3.5-flash-lite';
var ART_KINDS = ['arca', 'candi', 'prasasti', 'kapak', 'gerabah', 'keris', 'naskah', 'kapal', 'meriam', 'koin', 'bendera', 'radio'];
var PERIODS = ['praaksara', 'hindu-buddha', 'islam', 'rempah', 'kolonial', 'pergerakan', 'jepang', 'kemerdekaan', 'reformasi'];
var TL_PERIODS = ['rempah', 'kolonial', 'pergerakan', 'jepang', 'kemerdekaan'];
var SCENES = ['naskah', 'kapal', 'benteng', 'bendera', 'rempah', 'keris', 'gedung', 'api', 'matahari', 'padi', 'jalan'];

var SYSTEM_RULES = [
  'Kamu asisten guru Sejarah di SMK (siswa kelas X dan XI, usia 15-17 tahun) di Indonesia.',
  'Tulis dalam Bahasa Indonesia yang sederhana, jelas, ramah, dan mudah dipahami remaja. Hindari istilah rumit tanpa penjelasan.',
  'AKURASI: jangan mengarang nama, angka, tanggal, kutipan, atau peristiwa. Bila tidak yakin, gunakan kata "sekitar" atau tulis secara umum. Lebih baik singkat dan benar daripada panjang dan keliru.',
  'Jangan menyertakan alamat web (URL), tautan foto, kredit foto, atau koordinat lintang-bujur. Guru yang akan menambahkannya.',
  'Daftar rujukan (refs) hanya boleh berisi buku atau sumber umum yang benar-benar ada, misalnya buku teks Sejarah Indonesia Kemendikbud. Jika ragu, kosongkan.',
  'Netral dan sopan. Tidak mengandung SARA, politik praktis, ujaran kebencian, atau kekerasan grafis. Bila topik sensitif, sampaikan faktual dan berimbang.',
  'Keluarkan HANYA JSON valid sesuai bentuk yang diminta, tanpa teks lain dan tanpa blok kode.'
].join('\n');

function doPost(e) {
  try {
    var props = PropertiesService.getScriptProperties();
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var token = props.getProperty('STUDIO_TOKEN');
    if (!token || !req || req.token !== token) return out_({ ok: false, error: 'TOKEN_SALAH' });
    if (!props.getProperty('GEMINI_API_KEY')) return out_({ ok: false, error: 'KUNCI_BELUM_DIISI' });
    var model = props.getProperty('GEMINI_MODEL') || DEFAULT_MODEL;

    if (req.action === 'ping') return out_({ ok: true, model: model, sisaHariIni: remaining_(props, false) });

    if (req.action !== 'generate' && req.action !== 'regenerate') return out_({ ok: false, error: 'AKSI_TIDAK_DIKENAL' });
    var left = remaining_(props, true);
    if (left < 0) return out_({ ok: false, error: 'BATAS_HARIAN' });

    var prompt = buildPrompt_(req);
    if (!prompt) return out_({ ok: false, error: 'PERMINTAAN_TIDAK_VALID' });
    var data = callGemini_(props.getProperty('GEMINI_API_KEY'), model, prompt);
    return out_({ ok: true, data: data, sisaHariIni: left });
  } catch (err) {
    return out_({ ok: false, error: 'GAGAL: ' + String(err && err.message ? err.message : err).slice(0, 300) });
  }
}

function doGet() {
  return out_({ ok: true, info: 'MY SEJARAH AI Content Studio aktif. Gunakan dari website (POST).' });
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ---- batas pemakaian harian (menjaga kuota dan biaya) ----
function remaining_(props, consume) {
  var max = Number(props.getProperty('MAX_PER_DAY')) || 80;
  var day = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd');
  var key = 'USED_' + day;
  var used = Number(props.getProperty(key)) || 0;
  if (consume) {
    if (used >= max) return -1;
    props.setProperty(key, String(used + 1));
    used += 1;
  }
  return Math.max(0, max - used);
}

// ---- Panggil Gemini ----
function callGemini_(key, model, prompt, triedSuggested) {
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
  var payload = {
    systemInstruction: { parts: [{ text: SYSTEM_RULES }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0.6, maxOutputTokens: 8192 }
  };
  var opts = { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(payload), muteHttpExceptions: true };
  var res, code, tries = 0;
  do {
    res = UrlFetchApp.fetch(url, opts);
    code = res.getResponseCode();
    tries++;
    if (code === 429 || code === 503) Utilities.sleep(1500 * tries);
  } while ((code === 429 || code === 503) && tries < 3);
  // Model sudah dihentikan Google? Pesan error biasanya menyebut model pengganti: pakai itu otomatis (sekali).
  if (code === 404 && !triedSuggested) {
    var txt = res.getContentText();
    var hit = /use models\/([A-Za-z0-9._\-]+)/i.exec(txt);
    if (hit && hit[1] && hit[1] !== model) return callGemini_(key, hit[1], prompt, true);
  }
  if (code !== 200) throw new Error('Gemini HTTP ' + code + ': ' + res.getContentText().slice(0, 200));
  var body = JSON.parse(res.getContentText());
  var cand = body.candidates && body.candidates[0];
  var text = cand && cand.content && cand.content.parts && cand.content.parts.map(function (p) { return p.text || ''; }).join('');
  if (!text) throw new Error('Jawaban kosong (kemungkinan diblokir filter keamanan). Coba ubah topik.');
  return parseJson_(text);
}

function parseJson_(text) {
  var t = String(text).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(t); } catch (e) {
    var a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
    throw new Error('Jawaban AI bukan JSON yang valid. Coba buat ulang.');
  }
}

// ---- Susun perintah per jenis ----
function clean_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ').slice(0, n || 400); }

function lengthHint_(p) {
  if (p === 'singkat') return 'sekitar 250-350 kata';
  if (p === 'panjang') return 'sekitar 700-900 kata';
  return 'sekitar 450-600 kata';
}

function context_(req) {
  var s = 'Topik: ' + clean_(req.topic, 200) + '\n' +
    'Kelas sasaran: ' + (req.kelas === 'X' || req.kelas === 'XI' ? 'Kelas ' + req.kelas : 'Kelas X dan XI') + '\n';
  if (req.period) s += 'Periode sejarah: ' + clean_(req.period, 40) + '\n';
  if (req.note) s += 'Catatan guru: ' + clean_(req.note, 400) + '\n';
  return s;
}

function buildPrompt_(req) {
  var type = req.type;
  if (!req.topic || String(req.topic).length < 3) return '';
  var ctx = context_(req);
  var regen = req.action === 'regenerate';
  var cur = regen ? '\nKonten saat ini (JSON):\n' + clean_(JSON.stringify(req.current || {}), 6000) + '\n' : '';
  var instr = regen && req.instruction ? '\nPerintah perbaikan dari guru: ' + clean_(req.instruction, 300) + '\n' : '';

  if (type === 'artikel' || type === 'rangkuman' || type === 'audio' || type === 'podcast') {
    var isSpeech = (type === 'audio' || type === 'podcast');
    var fmt = 'Bentuk JSON: {"title": string (maks 90 huruf), "desc": string (1-2 kalimat, maks 170 huruf), "text": string, "minutes": number, "refs": [string]' + (isSpeech ? ', "script": string' : '') + '}.\n' +
      'Aturan "text": gunakan format sederhana: baris judul bagian diawali "## ", daftar diawali "- ", teks tebal dengan **tebal**. Pisahkan paragraf dengan baris kosong. Panjang ' + lengthHint_(req.panjang) + '. ' +
      (type === 'rangkuman' ? 'Susun sebagai rangkuman poin-poin penting yang rapi.' : 'Susun sebagai artikel mengalir dengan pembuka, isi, dan penutup yang menarik.') + '\n' +
      (isSpeech ? 'Aturan "script": naskah untuk dibacakan suara komputer. Tulis seperti bercerita dalam kalimat pendek (maks 20 kata). Tulis angka dan tahun dengan HURUF (contoh: seribu sembilan ratus empat puluh lima). Jangan pakai tanda #, *, -, atau tanda kurung. ' + (type === 'podcast' ? 'Gaya podcast: akrab, menyapa pendengar, satu pembicara.' : 'Gaya narasi: jelas dan tenang.') + '\n' : '');
    if (regen && req.section) {
      var sec = req.section;
      var only = sec === 'meta' ? '"title" dan "desc"' : sec === 'script' ? '"script"' : sec === 'refs' ? '"refs"' : '"text" dan "minutes"';
      return 'Perbaiki HANYA bagian ' + only + ' untuk konten berikut. Kembalikan JSON yang hanya berisi kunci itu.\n' + ctx + cur + instr + fmt;
    }
    return 'Buat ' + (type === 'rangkuman' ? 'rangkuman' : type === 'artikel' ? 'artikel' : type === 'audio' ? 'materi audio narasi' : 'materi podcast') + ' pembelajaran.\n' + ctx + instr + fmt;
  }

  if (type === 'museum') {
    var f = 'Bentuk JSON: {"title": string, "desc": string (maks 170 huruf), "intro": string (2-3 kalimat sambutan ramah untuk pengunjung museum virtual), "items": [ {"name": string, "art": one of ' + JSON.stringify(ART_KINDS) + ', "period": one of ' + JSON.stringify(PERIODS) + ', "origin": string (asal/tempat), "desc": string (2-3 kalimat), "func": string (fungsi benda), "value": string (nilai sejarah)} ]}.\n' +
      'Buat 4 sampai 6 koleksi berupa benda atau situs bersejarah yang NYATA dan dikenal terkait topik. Pilih "art" yang paling mendekati bentuk bendanya. Jangan menyebut nomor inventaris atau lokasi museum yang tidak pasti.\n';
    if (regen && req.section === 'intro') return 'Tulis ulang HANYA "intro" dan "desc". Kembalikan JSON berisi kunci itu.\n' + ctx + cur + instr + f;
    if (regen && req.section === 'item') return 'Buat ulang HANYA satu koleksi (indeks ' + Number(req.index || 0) + '), kembalikan JSON {"item": {...}} dengan bentuk koleksi seperti di bawah dan jangan menduplikasi koleksi lain.\n' + ctx + cur + instr + f;
    return 'Buat sebuah museum virtual bertema topik berikut.\n' + ctx + instr + f;
  }

  if (type === 'timeline') {
    var t = 'Bentuk JSON: {"events": [ {"y": number (tahun awal), "ye": number atau null (tahun akhir), "d": string (teks tanggal, misal "17 Agustus 1945"), "t": string (judul peristiwa), "s": string (ringkasan 2-3 kalimat), "p": one of ' + JSON.stringify(TL_PERIODS) + ', "who": [string] (tokoh), "placeName": string (nama tempat, boleh kosong), "sc": one of ' + JSON.stringify(SCENES) + '} ]}.\n' +
      'Buat 4 sampai 8 peristiwa berurutan menurut tahun yang NYATA dan terkait topik. Jangan menulis lintang/bujur.\n';
    if (regen && req.section === 'item') return 'Buat ulang HANYA satu peristiwa (indeks ' + Number(req.index || 0) + '), kembalikan JSON {"event": {...}}.\n' + ctx + cur + instr + t;
    return 'Buat daftar peristiwa untuk Timeline dan Peta.\n' + ctx + instr + t;
  }

  if (type === 'kuis') {
    var n = Math.max(3, Math.min(12, Number(req.count) || 6));
    var q = 'Bentuk JSON: {"title": string, "questions": [ {"q": string, "opts": [string, string, string, string], "answer": "A"|"B"|"C"|"D", "explanation": string (1-2 kalimat)} ]}.\n' +
      'Buat tepat ' + n + ' soal pilihan ganda dengan 4 pilihan. Hanya satu jawaban benar. Variasikan posisi jawaban benar. Pengecoh harus masuk akal. Tingkat kesulitan sedang untuk siswa SMK. Jangan menulis huruf A/B/C/D di dalam teks pilihan.\n';
    if (regen && req.section === 'item') return 'Buat ulang HANYA satu soal (indeks ' + Number(req.index || 0) + '), kembalikan JSON {"question": {...}}.\n' + ctx + cur + instr + q;
    return 'Buat kuis pilihan ganda.\n' + ctx + instr + q;
  }
  return '';
}

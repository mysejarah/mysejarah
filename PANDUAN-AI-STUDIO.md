# Panduan Memasang AI Content Studio (untuk Bapak Arfan)

Studio ini membuat draf materi, museum, timeline & peta, serta kuis dengan bantuan AI Gemini.
Kunci AI **tidak** ditaruh di website. Kunci disimpan di akun Google Bapak lewat "perantara" kecil (Google Apps Script).
Semua hasil AI hanya menjadi **draf**; tidak ada yang tampil ke siswa sebelum Bapak menerbitkan.

Waktu pemasangan: sekitar 15 menit, sekali saja.

## Yang Bapak perlukan
- Akun Google (Gmail).
- Kunci API dari Google AI Studio.
- File `studio-perantara.gs` (ada di paket unggahan).

## Langkah 1 - Ambil kunci Gemini
1. Buka https://aistudio.google.com/apikey dan masuk dengan akun Google.
2. Klik **Create API key**, lalu salin kuncinya.
3. Simpan di tempat aman. **Jangan** dikirim ke siapa pun dan jangan ditaruh di GitHub atau di website.
4. Cek di halaman yang sama berapa kuota gratis yang berlaku (kuota dan nama model bisa berubah dari waktu ke waktu).

## Langkah 2 - Pasang perantara
1. Buka https://script.google.com lalu klik **New project**.
2. Hapus kode bawaan, lalu salin seluruh isi `studio-perantara.gs` ke dalamnya. Klik ikon simpan.
3. Klik ikon roda gigi (**Project Settings**) > bagian **Script Properties** > **Add script property**. Isi:
   - `GEMINI_API_KEY` = kunci dari Langkah 1
   - `STUDIO_TOKEN` = kata sandi buatan Bapak sendiri (acak, minimal 20 huruf; ini yang nanti diisi di website)
   - `GEMINI_MODEL` = (boleh dilewati) nama model, bawaannya `gemini-3.5-flash-lite`. Bila nanti muncul error "model tidak ditemukan", lihat nama model terbaru di AI Studio dan isi di sini.
   - `MAX_PER_DAY` = (boleh dilewati) batas permintaan per hari, bawaannya 80
4. Klik **Deploy > New deployment**, ikon roda gigi pilih **Web app**, lalu isi:
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Klik **Deploy**. Google akan meminta izin (Authorize access). Pilih akun Bapak. Bila muncul peringatan "Google hasn't verified this app", klik **Advanced** lalu **Go to ... (unsafe)**. Ini aman karena skripnya milik Bapak sendiri.
6. Salin **Web app URL** (berakhiran `/exec`).

Catatan: setiap kali kode `.gs` diubah, buat **Manage deployments > Edit > New version** agar perubahan aktif.

## Langkah 3 - Hubungkan ke website
1. Buka website, login guru, masuk tab **Bacaan** (Perpustakaan), lalu klik kartu **AI CONTENT STUDIO**.
2. Di **Pengaturan perantara**, isi **URL Web App** dan **Token** (sama dengan `STUDIO_TOKEN`), lalu klik **Simpan** dan **Tes koneksi**.
3. Bila muncul tanda centang hijau dan nama model, siap dipakai.
Pengaturan ini hanya tersimpan di perangkat/browser itu. Di HP atau komputer lain, isi lagi.

## Cara memakai
1. Pilih jenis (Artikel, Rangkuman, Audio narasi, Podcast, Museum virtual, Timeline & Peta, Kuis).
2. Tulis topik, pilih kelas dan periode, lalu klik **Buat dengan AI**.
3. Periksa hasilnya. Semua kotak bisa diedit. Tombol **Buat ulang** memperbaiki satu bagian saja; kolom "Perintah perbaikan" boleh diisi (misal: lebih singkat).
4. Klik **Simpan sebagai Draf**.
   - Artikel/Rangkuman/Audio/Podcast/Museum masuk ke **Konten Digital** sebagai draf. Buka **Edit** untuk menambah foto (dengan sumber/kredit), lalu **Terbitkan**.
   - Timeline masuk ke pengelola **Timeline & Peta** sebagai draf. Koordinat peta tidak dibuat AI; isi dan verifikasi sendiri bila ingin tampil di peta.
   - Kuis: klik **Salin untuk Impor Soal**, lalu tempel di **Tugas > Impor Soal**.

## Yang wajib Bapak periksa sebelum menerbitkan
AI bisa keliru atau mengarang (tahun, nama, istilah, rujukan). Periksa fakta, hapus rujukan yang meragukan, dan pastikan bahasanya cocok untuk siswa.

## Masalah umum
| Pesan | Penyebab dan solusi |
|---|---|
| Token salah | Token di website berbeda dengan `STUDIO_TOKEN`. |
| Tidak bisa terhubung | URL bukan yang berakhiran `/exec`, atau akses deployment bukan **Anyone**, atau internet putus. |
| Batas harian tercapai | Naikkan `MAX_PER_DAY` atau coba lagi besok. |
| Jawaban kosong / diblokir | Ubah topik atau catatan; filter keamanan Google menolak topik tertentu. |
| Model tidak ditemukan / tidak tersedia | Model lama dihentikan Google. Tambahkan `GEMINI_MODEL` = `gemini-3.5-flash-lite` (atau nama terbaru dari AI Studio) di Script Properties. Tidak perlu deploy ulang. |

## Keamanan
- Jangan membagikan URL dan token ke siswa.
- Bila token terlanjur bocor: ganti `STUDIO_TOKEN`, lalu isi ulang di website. Bila kunci Gemini bocor: hapus kunci di AI Studio dan buat yang baru.

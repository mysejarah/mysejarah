# Panduan Memasang Unggah Langsung ke Google Drive (sekali saja, ±15 menit)

Setelah ini Bapak cukup menekan **Pilih file** di tab Materi. File PPT, Word, Excel, dan video akan tersimpan di Google Drive Bapak dan tampil langsung di website untuk siswa.

Yang Bapak perlukan: akun Gmail pribadi (disarankan, bukan akun sekolah) dan komputer/laptop (lebih mudah daripada HP).
Tampilan menu Google Cloud kadang berubah nama atau urutan. Bila ada yang berbeda, cari menu yang artinya sama.

## Bagian 1 - Buat proyek di Google Cloud
1. Buka **console.cloud.google.com** dan login dengan Gmail Bapak. Setujui syarat layanan bila diminta.
2. Di bagian atas, klik pilihan proyek, lalu **Proyek baru** (New project).
3. Nama proyek: `MY SEJARAH`. Klik **Buat** (Create). Tunggu sebentar, lalu pastikan proyek `MY SEJARAH` yang terpilih di bagian atas.

## Bagian 2 - Aktifkan Google Drive API
1. Buka menu **APIs & Services > Library** (atau cari "Google Drive API" di kotak pencarian atas).
2. Klik **Google Drive API**, lalu klik **Enable** (Aktifkan).

## Bagian 3 - Atur layar izin (OAuth consent screen)
1. Buka **APIs & Services > OAuth consent screen** (di menu baru bernama **Google Auth Platform**). Klik **Get started** bila ada.
2. Isi: App name `MY SEJARAH`, User support email (Gmail Bapak), lalu Audience/User type pilih **External**, dan Contact email (Gmail Bapak). Setujui kebijakan lalu **Create**.
3. Buka bagian **Data Access** (atau Scopes), klik **Add or remove scopes**, cari dan centang `.../auth/drive.file` ("See, edit, create, and delete only the specific Google Drive files you use with this app"), lalu **Update** dan **Save**.
4. Buka bagian **Audience**. Pastikan status **Testing**, lalu pada **Test users** klik **Add users** dan masukkan **Gmail Bapak sendiri**. Simpan.
   Status Testing sudah cukup, karena hanya Bapak yang mengunggah. Siswa tidak perlu login apa pun.

## Bagian 4 - Buat Client ID
1. Buka **APIs & Services > Credentials** (atau **Clients**), klik **Create credentials > OAuth client ID** (atau **Create client**).
2. Application type: **Web application**. Nama: `MY SEJARAH Web`.
3. Pada **Authorized JavaScript origins**, klik **Add URI** dan isi persis:
   `https://arfanachmadf-pixel.github.io`
   (tanpa garis miring di akhir dan tanpa `/mysejarah`)
4. Klik **Create**. Salin **Client ID** (bentuknya `1234567890-abcdefg.apps.googleusercontent.com`).
   Client ID bukan rahasia, tetapi **jangan** membagikan "Client secret" bila muncul (kita tidak memakainya).

## Bagian 5 - Hubungkan ke website
1. Pastikan file website terbaru sudah diunggah ke GitHub.
2. Login guru > tab **Materi**. Cari kotak **"Unggah langsung - tampil di website"**.
3. Tempel **Client ID**, klik **Simpan Client ID**.
4. Klik **Masuk dengan Google**, pilih Gmail Bapak. Bila muncul peringatan "Google hasn't verified this app", klik **Lanjutan (Advanced)** lalu **Buka MY SEJARAH (tidak aman)**, lalu **Lanjutkan** dan centang izin Drive. Ini aman karena aplikasinya milik Bapak sendiri.
5. Tombol **Pilih file** muncul. Pilih file (PPTX, DOCX, XLSX, PDF, atau video), tunggu sampai muncul tanda centang hijau.
6. Isi judul materi lalu klik **Terbitkan Materi**.
Pengaturan Client ID tersimpan di data website, jadi di HP atau komputer lain Bapak tidak perlu mengisinya lagi. Masuk Google tetap perlu sekali per sesi.

## Cara siswa melihat
Di tab Materi siswa muncul tombol **Lihat** (atau **Putar** untuk video). Penampil terbuka di dalam website. Ada tombol **Layar penuh**.

## Masalah umum
| Pesan | Penyebab dan solusi |
|---|---|
| Google Drive API belum diaktifkan | Ulangi Bagian 2 pada proyek yang sama. |
| Izin ditolak / Google menolak izin | Gmail Bapak belum ada di **Test users** (Bagian 3 langkah 4). |
| Gagal masuk Google (idpiframe / origin) | Authorized JavaScript origins salah. Harus persis `https://arfanachmadf-pixel.github.io`. |
| Jendela masuk ditutup atau diblokir | Izinkan pop-up untuk situs ini di browser, lalu coba lagi. |
| Sesi Google habis | Klik **Masuk dengan Google** lagi (berlaku sekitar 1 jam). |
| Video belum bisa diputar siswa | Video baru kadang diproses Google dulu beberapa menit. |
| Tampil "Anda perlu akses" di siswa | Siswa sedang login beberapa akun Google di HP-nya. Coba buka lewat jendela penyamaran atau keluar dari akun lain. |

## Hal yang perlu Bapak tahu
- File tersimpan di Drive Bapak dalam folder **MY SEJARAH Materi**. Siapa pun yang memegang tautan file bisa membukanya (tautannya tidak diumumkan, tetapi bukan rahasia mutlak).
- Menghapus lampiran di website **tidak** menghapus file di Drive. Hapus manual di Drive bila perlu.
- Penampil milik Google bisa menampilkan tombol bawaan (misalnya buka di tab baru). Itu tidak bisa dihilangkan dari website.
- Ruang gratis Google Drive 15 GB dipakai bersama Gmail dan Foto.

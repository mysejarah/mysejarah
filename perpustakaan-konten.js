/* ==========================================================
   PERPUSTAKAAN DIGITAL - Tahap D: KONTEN AWAL (bawaan)
   12 materi Multimedia + 3 Museum Virtual (7 foto asli dari Wikimedia Commons). Dibaca oleh perpustakaan.js lewat window.PerpusSeedContent.
   - Data ringkas (meta) disuntikkan ke state.libraryContent bila belum ada; isi lengkap (body) dibaca dari
     sini bila belum ada di Firebase (libraryBody/{id}). Setelah guru menyimpan ulang lewat editor, isi
     Firebase yang dipakai.
   - Semua konten berstatus TERBIT. Guru bisa Pratinjau, Edit, Jadikan Draf, atau Arsipkan.
   - Museum: 7 koleksi memakai foto asli Wikimedia Commons (kredit ditampilkan); 5 lainnya ilustrasi buatan.
   - Ringkasan disusun sebagai bahan belajar; periksa kembali sebelum dipakai untuk penilaian.
   ========================================================== */
(function () {
    'use strict';
    var T = Date.parse('2026-12-09T00:00:00Z');
    var AUTHOR = 'MY SEJARAH (ringkasan belajar)';
    var REFS = [
        'Buku teks Sejarah Indonesia (Kemendikbud), Kelas X dan XI',
        'M.C. Ricklefs, A History of Modern Indonesia since c.1200',
        'Marwati Djoened Poesponegoro & Nugroho Notosusanto (ed.), Sejarah Nasional Indonesia'
    ];
    var ITEMS = [];
    function M(id, type, title, desc, period, cover, minutes, text, script) {
        ITEMS.push({
            meta: { id: id, section: 'multimedia', type: type, title: title, desc: desc, period: period, jenjang: 'ALL', author: AUTHOR, minutes: minutes, cover: cover, coverUrl: '', coverLabel: '', coverCredit: '', status: 'published', createdAt: T, updatedAt: T, publishedAt: T },
            body: { text: text, video: '', script: script || '', media: [], refs: REFS.slice() }
        });
    }
    function S(id, title, desc, period, cover, intro, items) {
        ITEMS.push({
            meta: { id: id, section: 'museum', type: 'museum', title: title, desc: desc, period: period, jenjang: 'ALL', author: AUTHOR, minutes: 0, cover: cover, coverUrl: '', coverLabel: '', coverCredit: '', count: items.length, status: 'published', createdAt: T, updatedAt: T, publishedAt: T },
            body: { intro: intro, items: items, refs: REFS.slice() }
        });
    }

    // ------------------------------------------------------------------ Multimedia
    M('lc-konsep-sejarah', 'rangkuman', 'Mengenal Sejarah: Konsep Dasar yang Perlu Kamu Tahu',
        'Rangkuman singkat tentang apa itu sejarah, jenis sumber, dan cara sejarawan bekerja.', 'praaksara', '4', 4,
        '## Apa itu sejarah?\n' +
        'Sejarah adalah kisah tentang peristiwa masa lalu manusia yang disusun berdasarkan bukti. Sejarah tidak hanya soal tanggal dan nama, tetapi juga tentang **mengapa** sesuatu terjadi dan **apa dampaknya** sampai sekarang.\n\n' +
        '## Empat konsep waktu\n' +
        '- **Kronologis**: peristiwa disusun berurutan menurut waktu.\n' +
        '- **Diakronik**: melihat perkembangan satu hal dalam rentang waktu yang panjang.\n' +
        '- **Sinkronik**: melihat banyak hal yang terjadi pada waktu yang sama.\n' +
        '- **Sebab-akibat (kausalitas)**: setiap peristiwa punya latar belakang dan dampak.\n\n' +
        '## Sumber sejarah\n' +
        '- **Sumber primer**: dibuat oleh pelaku atau saksi pada masanya, misalnya prasasti, surat, foto, dan arsip.\n' +
        '- **Sumber sekunder**: ditulis kemudian oleh orang yang tidak mengalami langsung, misalnya buku pelajaran dan artikel.\n' +
        'Bentuknya bisa tertulis, lisan, benda, atau rekaman.\n\n' +
        '## Empat langkah penelitian sejarah\n' +
        '- **Heuristik**: mengumpulkan sumber.\n' +
        '- **Kritik sumber**: menguji apakah sumber asli (kritik ekstern) dan isinya dapat dipercaya (kritik intern).\n' +
        '- **Interpretasi**: menafsirkan dan menghubungkan fakta.\n' +
        '- **Historiografi**: menuliskan hasilnya menjadi kisah sejarah.\n\n' +
        '## Mengapa penting?\n' +
        'Dengan memahami sejarah, kita belajar dari keberhasilan dan kesalahan masa lalu, mengenal identitas bangsa, dan lebih bijak mengambil keputusan hari ini.');

    M('lc-jalur-rempah', 'artikel', 'Jalur Rempah: Mengapa Rempah Begitu Berharga?',
        'Cerita tentang cengkih, pala, dan lada yang membuat Nusantara jadi tujuan dunia.', 'rempah', '2', 5,
        '## Harta dari kepulauan\n' +
        'Jauh sebelum ada minyak atau emas hitam, rempah-rempah adalah komoditas paling dicari. Cengkih dan pala berasal dari Maluku, sedangkan lada banyak tumbuh di Sumatra dan Jawa bagian barat. Di Eropa, rempah dipakai untuk bumbu, pengawet makanan, dan obat.\n\n' +
        '## Jalur perdagangan\n' +
        'Pedagang dari Nusantara, India, Arab, dan Tiongkok bertemu di pelabuhan-pelabuhan besar. Selat Malaka menjadi simpul penting karena semua kapal harus melewatinya. Dari sana barang dikirim ke India, Timur Tengah, lalu ke Eropa.\n\n' +
        '## Pelabuhan penting\n' +
        '- **Malaka**: pelabuhan transit terbesar di Selat Malaka.\n' +
        '- **Banten dan Sunda Kelapa**: pusat perdagangan lada.\n' +
        '- **Ternate dan Tidore**: pusat perdagangan cengkih.\n' +
        '- **Banda**: pusat perdagangan pala.\n\n' +
        '## Datangnya bangsa Eropa\n' +
        'Portugis merebut Malaka pada 1511 untuk menguasai perdagangan rempah. Disusul Spanyol dan Belanda. Pada 1602 Belanda mendirikan VOC yang memonopoli perdagangan rempah dengan cara yang sering keras.\n\n' +
        '## Warisan jalur rempah\n' +
        'Selain barang, jalur ini membawa agama, bahasa, makanan, dan seni. Banyak budaya Nusantara terbentuk dari pertemuan antarbangsa ini. Kamu bisa menjelajahi lokasinya di menu **Peta Interaktif**.');

    M('lc-kerajaan-hindu-buddha', 'artikel', 'Kerajaan Hindu-Buddha di Nusantara: Ringkasan Cepat',
        'Dari Kutai sampai Majapahit: kerajaan besar, bukti sejarahnya, dan ciri khasnya.', 'hindu-buddha', '0', 5,
        '## Bukti tertua: Kutai\n' +
        'Kerajaan Kutai di Kalimantan Timur dikenal dari tujuh **Yupa**, tiang batu bertulisan huruf Pallawa dan bahasa Sanskerta. Yupa menyebut raja bernama Mulawarman.\n\n' +
        '## Tarumanegara\n' +
        'Kerajaan di Jawa Barat dengan raja Purnawarman. Bukti sejarahnya antara lain Prasasti Ciaruteun dan Prasasti Tugu yang berkaitan dengan pembangunan saluran air.\n\n' +
        '## Sriwijaya\n' +
        'Berpusat di sekitar Palembang dan menguasai jalur Selat Malaka. Prasasti Kedukan Bukit bertarikh 682 Masehi. Sriwijaya juga dikenal sebagai pusat belajar agama Buddha.\n\n' +
        '## Mataram Kuno dan Borobudur\n' +
        'Di Jawa Tengah berdiri Mataram Kuno. Candi Borobudur dibangun pada masa Wangsa Syailendra (sekitar abad ke-8 sampai ke-9) dan Candi Prambanan dibangun pada masa yang berdekatan sebagai candi Hindu.\n\n' +
        '## Majapahit\n' +
        'Didirikan Raden Wijaya pada 1293 di Jawa Timur. Mencapai puncak pada masa Raja Hayam Wuruk dengan patih Gajah Mada yang terkenal dengan Sumpah Palapa. Kitab Nagarakretagama menggambarkan kebesaran Majapahit.\n\n' +
        '## Ciri umum\n' +
        '- Rajanya dianggap punya kedudukan istimewa.\n' +
        '- Memakai huruf Pallawa dan bahasa Sanskerta pada prasasti awal.\n' +
        '- Meninggalkan candi, arca, dan prasasti sebagai sumber sejarah.');

    M('lc-masuknya-islam', 'artikel', 'Masuknya Islam ke Nusantara: Teori dan Perkembangannya',
        'Tiga teori utama tentang asal Islam di Nusantara dan cara penyebarannya.', 'islam', '4', 4,
        '## Islam datang lewat jalur dagang\n' +
        'Islam masuk ke Nusantara secara bertahap, terutama melalui pelabuhan dan pedagang. Para ahli berbeda pendapat tentang dari mana asalnya.\n\n' +
        '## Tiga teori yang sering dipelajari\n' +
        '- **Teori Gujarat**: Islam dibawa pedagang dari Gujarat (India). Pendukungnya antara lain Pijnappel dan Snouck Hurgronje.\n' +
        '- **Teori Mekah (Arab)**: Islam dibawa langsung dari tanah Arab. Salah satu tokoh pendukungnya adalah Hamka.\n' +
        '- **Teori Persia**: Islam dibawa dari Persia. Salah satu tokoh pendukungnya adalah P.A. Hoesein Djajadiningrat.\n' +
        'Tidak ada satu teori yang diterima semua ahli. Setiap teori memakai bukti yang berbeda.\n\n' +
        '## Cara penyebaran\n' +
        '- **Perdagangan**: pedagang Muslim bergaul dengan penduduk setempat.\n' +
        '- **Perkawinan**: membentuk keluarga Muslim di pesisir.\n' +
        '- **Pendidikan**: pesantren dan guru agama.\n' +
        '- **Seni dan budaya**: wayang, gamelan, dan tembang dipakai untuk berdakwah, seperti yang dilakukan para Wali di Jawa.\n' +
        '- **Politik**: raja yang memeluk Islam diikuti rakyatnya.\n\n' +
        '## Kerajaan Islam\n' +
        'Kerajaan Islam yang dikenal antara lain Samudera Pasai, Aceh, Demak, Mataram Islam, Banten, Ternate-Tidore, dan Gowa-Tallo.');

    M('lc-penjajahan', 'artikel', 'Mengapa Bangsa Eropa Datang dan Menjajah?',
        'Motif, tahapan, dan dampak datangnya bangsa Eropa ke Nusantara.', 'kolonial', '1', 5,
        '## Motif datang\n' +
        'Para sejarawan sering meringkas motif bangsa Eropa dengan 3G:\n' +
        '- **Gold**: mencari kekayaan dan keuntungan dagang.\n' +
        '- **Glory**: mencari kejayaan dan kekuasaan.\n' +
        '- **Gospel**: menyebarkan agama.\n' +
        'Ini ringkasan sederhana, kenyataannya motif ekonomi sangat kuat.\n\n' +
        '## Urutan kedatangan\n' +
        '- **Portugis**: merebut Malaka pada 1511.\n' +
        '- **Spanyol**: tiba lewat Filipina dan sempat berada di Maluku.\n' +
        '- **Belanda**: tiba di Banten pada 1596, mendirikan VOC pada 1602, dan menjadikan Batavia pusat kekuasaan.\n' +
        '- **Inggris**: menguasai Jawa pada 1811 sampai 1816 di bawah Thomas Stamford Raffles.\n' +
        'Setelah itu kekuasaan kembali ke Belanda.\n\n' +
        '## Cara Belanda menguasai\n' +
        'Belanda memakai monopoli dagang, perjanjian yang tidak seimbang, dan politik adu domba (*devide et impera*). Lewat kebijakan seperti Tanam Paksa, rakyat dipaksa menanam tanaman ekspor sehingga banyak yang menderita.\n\n' +
        '## Dampaknya\n' +
        '- Kerugian: kemiskinan, kerja paksa, hilangnya kedaulatan.\n' +
        '- Dampak lain: pembangunan jalan, kereta api, dan sekolah modern yang awalnya untuk kepentingan penjajah, tetapi kelak melahirkan kaum terpelajar yang memperjuangkan kemerdekaan.\n\n' +
        '## Perlawanan rakyat\n' +
        'Rakyat melawan di banyak daerah, misalnya Sultan Hasanuddin, Pattimura, Imam Bonjol, Diponegoro, dan Teuku Umar. Kamu bisa membaca urutannya di menu **Timeline**.');

    M('lc-pergerakan-nasional', 'rangkuman', 'Pergerakan Nasional: Dari Budi Utomo sampai Sumpah Pemuda',
        'Organisasi-organisasi penting yang menyatukan rakyat menuju Indonesia merdeka.', 'pergerakan', '4', 4,
        '## Awal kebangkitan\n' +
        'Politik Etis membuat sebagian pribumi bisa bersekolah. Dari kalangan terpelajar inilah muncul organisasi modern.\n\n' +
        '## Organisasi penting\n' +
        '- **Budi Utomo (1908)**: organisasi modern pertama, lahir 20 Mei 1908. Tanggalnya diperingati sebagai Hari Kebangkitan Nasional.\n' +
        '- **Sarekat Islam (1911/1912)**: berawal dari Sarekat Dagang Islam, berkembang menjadi organisasi massa dengan tokoh H.O.S. Tjokroaminoto.\n' +
        '- **Muhammadiyah (1912)**: didirikan K.H. Ahmad Dahlan di Yogyakarta, bergerak di pendidikan dan sosial.\n' +
        '- **Indische Partij (1912)**: partai politik pertama yang terang-terangan menuntut Indonesia merdeka.\n' +
        '- **Nahdlatul Ulama (1926)**: organisasi para ulama pesantren.\n' +
        '- **PNI (1927)**: didirikan Soekarno dan kawan-kawan di Bandung dengan tujuan Indonesia merdeka.\n\n' +
        '## Sumpah Pemuda (1928)\n' +
        'Pada Kongres Pemuda II, 27 sampai 28 Oktober 1928 di Batavia, para pemuda dari berbagai daerah berikrar **satu tanah air, satu bangsa, dan satu bahasa**: Indonesia. Lagu Indonesia Raya pertama kali diperdengarkan di kongres ini.\n\n' +
        '## Pelajaran penting\n' +
        'Perjuangan berubah dari perlawanan bersenjata di daerah menjadi perjuangan organisasi, pendidikan, dan persatuan nasional.');

    M('lc-jepang', 'artikel', 'Masa Pendudukan Jepang (1942-1945): Apa yang Berubah?',
        'Kehidupan rakyat, organisasi bentukan Jepang, dan jalan menuju kemerdekaan.', 'jepang', '4', 5,
        '## Datangnya Jepang\n' +
        'Pada Maret 1942 Belanda menyerah kepada Jepang. Awalnya Jepang disambut dengan harapan karena menyebut diri \u201Csaudara tua\u201D, tetapi harapan itu cepat pudar.\n\n' +
        '## Kehidupan rakyat\n' +
        '- **Romusha**: kerja paksa untuk membangun pertahanan dan jalan, dengan korban yang sangat banyak.\n' +
        '- **Kekurangan pangan dan sandang**: hasil panen diambil untuk perang.\n' +
        '- **Pembatasan**: organisasi lama dilarang dan kegiatan diawasi ketat.\n\n' +
        '## Organisasi bentukan Jepang\n' +
        '- **Gerakan 3A** (1942): propaganda Nippon pemimpin, pelindung, dan cahaya Asia.\n' +
        '- **Putera** (1943): dipimpin empat serangkai agar Jepang bisa memanfaatkan pengaruh tokoh Indonesia.\n' +
        '- **Jawa Hokokai** (1944): menggantikan Putera untuk mengerahkan tenaga dan hasil bumi.\n' +
        '- **Heiho dan PETA**: pasukan bantuan dan tentara sukarela. PETA (1943) kelak menjadi bekal penting bagi tentara Indonesia.\n\n' +
        '## Menuju kemerdekaan\n' +
        'Ketika Jepang mulai terdesak dalam perang, Jepang menjanjikan kemerdekaan dan membentuk BPUPKI (1945) dan PPKI. Setelah Jepang menyerah kepada Sekutu pada Agustus 1945, para tokoh bangsa memanfaatkan kekosongan kekuasaan untuk memproklamasikan kemerdekaan.');

    M('lc-proklamasi', 'artikel', 'Detik-detik Menuju Proklamasi 17 Agustus 1945',
        'Rengasdengklok, penyusunan naskah, dan pembacaan Proklamasi.', 'kemerdekaan', '4', 5,
        '## Jepang menyerah\n' +
        'Pada pertengahan Agustus 1945 kabar menyerahnya Jepang kepada Sekutu sampai ke Indonesia. Golongan muda mendesak agar kemerdekaan segera diproklamasikan tanpa menunggu janji Jepang. Golongan tua lebih berhati-hati.\n\n' +
        '## Rengasdengklok (16 Agustus)\n' +
        'Para pemuda membawa Soekarno dan Hatta ke Rengasdengklok supaya terhindar dari pengaruh Jepang. Setelah ada kesepakatan, keduanya kembali ke Jakarta.\n\n' +
        '## Menyusun naskah\n' +
        'Malam harinya, di rumah Laksamana Maeda, para tokoh menyusun naskah proklamasi. Soekarno menuliskan, Hatta dan Ahmad Soebardjo ikut merumuskan, lalu Sayuti Melik mengetiknya.\n\n' +
        '## 17 Agustus 1945\n' +
        'Pagi hari di Jalan Pegangsaan Timur 56, Jakarta, Soekarno membacakan Proklamasi atas nama bangsa Indonesia bersama Mohammad Hatta. Bendera Merah Putih yang dijahit Fatmawati dikibarkan dan lagu Indonesia Raya dinyanyikan.\n\n' +
        '## Setelah itu\n' +
        'Pada 18 Agustus 1945 PPKI mengesahkan UUD 1945 dan memilih Soekarno sebagai presiden serta Hatta sebagai wakil presiden. Kemerdekaan kemudian harus dipertahankan dari upaya Belanda untuk kembali berkuasa.');

    M('lc-pancasila', 'artikel', 'Lahirnya Pancasila: dari Sidang BPUPKI sampai 18 Agustus 1945',
        'Perjalanan perumusan dasar negara dalam beberapa langkah.', 'kemerdekaan', '4', 4,
        '## Sidang BPUPKI\n' +
        'BPUPKI bersidang untuk membahas dasar negara. Pada sidang pertama (29 Mei sampai 1 Juni 1945), beberapa tokoh menyampaikan gagasan, di antaranya Mohammad Yamin, Soepomo, dan Soekarno.\n\n' +
        '## 1 Juni 1945\n' +
        'Soekarno menyampaikan lima dasar negara yang ia namakan Pancasila. Karena itu 1 Juni diperingati sebagai Hari Lahir Pancasila.\n\n' +
        '## Panitia Sembilan dan Piagam Jakarta\n' +
        'Sembilan tokoh merumuskan rancangan pembukaan undang-undang dasar yang dikenal sebagai Piagam Jakarta pada 22 Juni 1945.\n\n' +
        '## 18 Agustus 1945\n' +
        'PPKI mengesahkan UUD 1945 dengan Pembukaan yang memuat Pancasila sebagai dasar negara. Rumusan sila pertama menjadi **Ketuhanan Yang Maha Esa**.\n\n' +
        '## Lima sila\n' +
        '- Ketuhanan Yang Maha Esa\n' +
        '- Kemanusiaan yang adil dan beradab\n' +
        '- Persatuan Indonesia\n' +
        '- Kerakyatan yang dipimpin oleh hikmat kebijaksanaan dalam permusyawaratan/perwakilan\n' +
        '- Keadilan sosial bagi seluruh rakyat Indonesia');

    M('lc-audio-mempertahankan', 'audio', 'Dengarkan: Mempertahankan Kemerdekaan (1945-1949)',
        'Ringkasan perjuangan setelah proklamasi, bisa didengarkan lewat narasi suara.', 'kemerdekaan', '0', 3,
        '## Ringkasan 1945\u20131949\n' +
        'Setelah proklamasi, Belanda ingin kembali berkuasa dengan membonceng pasukan Sekutu. Rakyat dan tentara melawan lewat pertempuran dan perundingan.\n\n' +
        '- **10 November 1945**: Pertempuran Surabaya, diperingati sebagai Hari Pahlawan.\n' +
        '- **Maret 1946**: Bandung Lautan Api.\n' +
        '- **1946\u20131947**: Perundingan Linggarjati.\n' +
        '- **Juli 1947**: Agresi Militer Belanda I.\n' +
        '- **Januari 1948**: Perjanjian Renville.\n' +
        '- **Desember 1948**: Agresi Militer Belanda II dan pembentukan PDRI.\n' +
        '- **1 Maret 1949**: Serangan Umum di Yogyakarta.\n' +
        '- **27 Desember 1949**: Belanda menyerahkan kedaulatan setelah Konferensi Meja Bundar.',
        'Setelah proklamasi dibacakan pada tujuh belas Agustus seribu sembilan ratus empat puluh lima, perjuangan belum selesai. Belanda ingin kembali berkuasa dengan membonceng pasukan Sekutu. Rakyat dan tentara melawan lewat dua jalan, yaitu pertempuran dan perundingan. ' +
        'Pada sepuluh November seribu sembilan ratus empat puluh lima terjadi Pertempuran Surabaya. Tanggal itu kini diperingati sebagai Hari Pahlawan. ' +
        'Pada Maret seribu sembilan ratus empat puluh enam, rakyat Bandung membakar kota mereka sendiri dan mundur, yang dikenal sebagai Bandung Lautan Api. ' +
        'Perundingan Linggarjati membuat Belanda mengakui kekuasaan Republik atas Jawa, Madura, dan Sumatra, tetapi Belanda kemudian melancarkan Agresi Militer Pertama pada Juli seribu sembilan ratus empat puluh tujuh. Perjanjian Renville menyusul pada Januari seribu sembilan ratus empat puluh delapan. ' +
        'Pada Desember seribu sembilan ratus empat puluh delapan, Belanda menyerang Yogyakarta dan menahan para pemimpin. Pemerintah Darurat Republik Indonesia dibentuk di Sumatra. ' +
        'Pada satu Maret seribu sembilan ratus empat puluh sembilan, pasukan Republik menguasai Yogyakarta selama enam jam untuk menunjukkan bahwa Republik masih ada. ' +
        'Akhirnya setelah Konferensi Meja Bundar, Belanda menyerahkan kedaulatan pada dua puluh tujuh Desember seribu sembilan ratus empat puluh sembilan.');

    M('lc-podcast-kenapa-sejarah', 'podcast', 'Podcast: Kenapa Kita Harus Belajar Sejarah?',
        'Obrolan singkat tentang manfaat sejarah dalam kehidupan sehari-hari dan dunia kerja.', 'praaksara', '2', 3,
        '## Poin obrolan\n' +
        '- Sejarah mengajarkan kita berpikir sebab-akibat.\n' +
        '- Sejarah melatih kita menyaring informasi.\n' +
        '- Sejarah membantu memahami identitas dan budaya sendiri.\n' +
        '- Kemampuan menganalisis sumber berguna juga di dunia kerja.',
        'Halo, selamat datang di obrolan sejarah. Pernah nggak sih kamu bertanya, kenapa kita harus belajar sejarah, padahal peristiwanya sudah lewat? ' +
        'Pertama, sejarah melatih kita berpikir sebab dan akibat. Setiap kejadian punya latar belakang, dan setiap keputusan punya dampak. Cara berpikir ini berguna saat kita mengambil keputusan, baik dalam belajar maupun bekerja. ' +
        'Kedua, sejarah melatih kita menyaring informasi. Sejarawan selalu bertanya: siapa yang menulis, kapan, dan untuk apa. Kebiasaan ini sangat berguna di zaman media sosial, ketika kabar benar dan kabar palsu bercampur. ' +
        'Ketiga, sejarah membantu kita mengenal diri sendiri. Dari mana budaya, bahasa, dan tempat tinggal kita berasal? Jawabannya ada di masa lalu. ' +
        'Keempat, kemampuan menganalisis sumber, membandingkan data, dan menyusun kesimpulan juga dipakai di banyak pekerjaan. ' +
        'Jadi sejarah bukan hafalan tanggal, tetapi latihan berpikir. Terima kasih sudah mendengarkan, sampai jumpa di topik berikutnya.');

    M('lc-literasi-sumber', 'rangkuman', 'Cara Menilai Sumber Sejarah dan Menghindari Hoaks',
        'Langkah praktis memeriksa kabar atau cerita sejarah sebelum kamu percaya dan membagikannya.', 'praaksara', '4', 3,
        '## Tanyakan lima hal\n' +
        '- **Siapa** yang menulis atau membuatnya?\n' +
        '- **Kapan** dibuat, dekat dengan peristiwanya atau jauh?\n' +
        '- **Untuk apa** dibuat: menginformasikan, mempromosikan, atau mempengaruhi?\n' +
        '- **Apa buktinya**: ada sumber lain yang mendukung?\n' +
        '- **Apa yang tidak disebut**: sudut pandang siapa yang hilang?\n\n' +
        '## Bandingkan lebih dari satu sumber\n' +
        'Cerita yang sama dari beberapa sumber yang berbeda lebih bisa dipercaya daripada satu sumber saja. Bila ada perbedaan, catat dan cari tahu penyebabnya.\n\n' +
        '## Waspadai tanda-tanda hoaks\n' +
        '- Judul yang berlebihan dan memancing emosi.\n' +
        '- Tidak ada nama penulis, tanggal, atau sumber.\n' +
        '- Gambar lama dipakai seolah kejadian baru.\n' +
        '- Mengajak membagikan tanpa memeriksa.\n\n' +
        '## Kebiasaan baik\n' +
        'Periksa dulu sebelum membagikan. Utamakan sumber yang jelas seperti buku, arsip, museum, dan lembaga resmi.');

    // ------------------------------------------------------------------ Museum
    // Foto asli dimuat langsung dari Wikimedia Commons (berkas bebas: domain publik atau Creative Commons).
    // Tiap foto menampilkan kredit pembuat dan lisensinya. Benda tanpa foto yang terverifikasi memakai ilustrasi.
    function C(file) { return 'https://commons.wikimedia.org/wiki/Special:FilePath/' + file + '?width=900'; }
    var P = {
        kapal: { u: C('Borobudur_ship.JPG'), c: 'Michael J. Lowe, CC BY-SA 2.5, via Wikimedia Commons' },
        duit: { u: C('VOC_duit.jpg'), c: 'Svdmolen, GFDL, via Wikimedia Commons' },
        arca: { u: C('Prajnaparamita_Java_Front.JPG'), c: 'Gunkarta, via Wikimedia Commons (berkas bebas: Prajnaparamita_Java_Front.JPG)' },
        candi: { u: C('Prambanan_Temple_Yogyakarta_Indonesia.jpg'), c: 'Cmichel67, CC BY-SA 4.0, via Wikimedia Commons' },
        prasasti: { u: C('One_of_earliest_Sanskrit_inscriptions_in_Java_Indonesia.jpg'), c: 'Ms Sarah Welch, Creative Commons 4.0, via Wikimedia Commons' },
        bendera: { u: C('Indonesia_flag_raising_witnesses_17_August_1945.jpg'), c: 'Frans Mendur, 1945, domain publik, via Wikimedia Commons' },
        baca: { u: C('Indonesia_declaration_of_independence_17_August_1945.jpg'), c: 'Frans Mendur, 1945, domain publik, via Wikimedia Commons' }
    };
    function ph(p) { return { imageUrl: p.u, imageLabel: 'dokumentasi', imageCredit: p.c }; }
    function cover(museumId, p) {
        for (var i = 0; i < ITEMS.length; i++) {
            if (ITEMS[i].meta.id === museumId) { ITEMS[i].meta.coverUrl = p.u; ITEMS[i].meta.coverLabel = 'dokumentasi'; ITEMS[i].meta.coverCredit = p.c; }
        }
    }
    function X(o, p) { if (p) { o.imageUrl = p.u; o.imageLabel = 'dokumentasi'; o.imageCredit = p.c; } return o; }

    S('lc-museum-jalur-rempah', 'Museum Jalur Rempah',
        'Foto relief kapal Borobudur dan koin VOC, serta benda lain tentang perdagangan rempah.', 'rempah', '1',
        'Selamat datang di Museum Jalur Rempah. Di ruang pamer ini kamu akan melihat benda dan foto yang mewakili kisah pelayaran, perdagangan, dan perebutan rempah di Nusantara. Foto bertanda \u201CDokumentasi asli\u201D adalah foto sungguhan dari Wikimedia Commons, sedangkan yang bertanda \u201CIlustrasi\u201D adalah gambar buatan. Ketuk sebuah bingkai untuk membaca ceritanya.',
        [
            X({ name: 'Relief Kapal di Candi Borobudur', art: 'kapal', period: 'hindu-buddha', origin: 'Candi Borobudur, Magelang', desc: 'Relief di dinding Candi Borobudur (sekitar abad ke-8 sampai ke-9) menggambarkan kapal layar bercadik yang membawa orang dan barang. Gambar ini menjadi bukti bahwa pelayaran antarpulau sudah ramai jauh sebelum bangsa Eropa tiba.', func: 'Rekaman visual jenis kapal yang dipakai untuk pelayaran dan perdagangan pada masa Syailendra.', value: 'Menunjukkan keahlian maritim bangsa Nusantara dan terhubungnya Nusantara dengan dunia lewat jalur laut.', narration: '' }, P.kapal),
            X({ name: 'Duit VOC', art: 'koin', period: 'kolonial', origin: 'Hindia Timur', desc: 'Duit adalah koin tembaga bernilai kecil yang dicetak untuk wilayah dagang VOC. Pada salah satu sisinya tertera monogram VOC.', func: 'Alat tukar untuk transaksi sehari-hari dalam perdagangan pada masa VOC.', value: 'Membantu sejarawan mengetahui kegiatan ekonomi dan jangkauan kekuasaan dagang VOC.', narration: '' }, P.duit),
            { name: 'Meriam Benteng', art: 'meriam', period: 'kolonial', origin: 'Benteng pelabuhan', desc: 'Meriam dipasang di benteng untuk menjaga pelabuhan dan gudang rempah. Benteng-benteng dibangun bangsa Eropa dan juga penguasa lokal. (Gambar ilustrasi.)', func: 'Pertahanan pelabuhan dan alat menunjukkan kekuasaan.', value: 'Menunjukkan bahwa perdagangan rempah juga diwarnai persaingan dan konflik.', narration: '' },
            { name: 'Surat Perjanjian Dagang', art: 'naskah', period: 'kolonial', origin: 'Kantor dagang', desc: 'Perjanjian dagang sering memuat hak monopoli dan pembagian wilayah. Sebagian perjanjian tidak seimbang dan merugikan penguasa lokal. (Gambar ilustrasi.)', func: 'Mengatur hubungan dagang dan kekuasaan.', value: 'Menjadi sumber untuk memahami bagaimana kekuasaan kolonial dibangun.', narration: '' }
        ]);
    cover('lc-museum-jalur-rempah', P.kapal);

    S('lc-museum-hindu-buddha', 'Museum Masa Hindu-Buddha',
        'Foto arca Prajnaparamita, Candi Prambanan, dan prasasti sebagai jejak kerajaan Hindu-Buddha.', 'hindu-buddha', '0',
        'Selamat datang di Museum Masa Hindu-Buddha. Kamu akan mengenal benda-benda yang menjadi sumber sejarah kerajaan-kerajaan kuno di Nusantara. Foto bertanda \u201CDokumentasi asli\u201D adalah foto sungguhan dari Wikimedia Commons, sedangkan yang bertanda \u201CIlustrasi\u201D adalah gambar buatan.',
        [
            X({ name: 'Arca Prajnaparamita', art: 'arca', period: 'hindu-buddha', origin: 'Singhasari, Jawa Timur', desc: 'Arca dewi kebijaksanaan Buddha dari masa Singhasari (sekitar abad ke-13), ditemukan di reruntuhan Cungkup Putri dekat Candi Singosari. Arca ini dikenal sebagai salah satu karya terbaik seni arca klasik Jawa dan kini disimpan di Museum Nasional Indonesia, Jakarta.', func: 'Arca pemujaan dalam agama Buddha.', value: 'Menunjukkan tingginya seni pahat dan kehidupan keagamaan pada masa Singhasari.', narration: '' }, P.arca),
            X({ name: 'Candi Prambanan', art: 'candi', period: 'hindu-buddha', origin: 'Perbatasan Yogyakarta dan Jawa Tengah', desc: 'Kompleks candi Hindu dari sekitar abad ke-9. Candi-candi utamanya dipersembahkan bagi Trimurti (Siwa, Wisnu, dan Brahma), dan dindingnya dihiasi relief yang bercerita.', func: 'Tempat ibadah umat Hindu.', value: 'Menunjukkan kemampuan arsitektur dan seni pada masa Mataram Kuno. Prambanan termasuk Warisan Dunia UNESCO.', narration: '' }, P.candi),
            X({ name: 'Prasasti Sanskerta Awal di Jawa', art: 'prasasti', period: 'hindu-buddha', origin: 'Jawa', desc: 'Prasasti adalah tulisan pada batu atau logam. Prasasti awal di Nusantara memakai huruf Pallawa dan bahasa Sanskerta. Foto ini menampilkan salah satu prasasti Sanskerta paling awal di Jawa menurut keterangan sumbernya.', func: 'Mencatat peristiwa, peresmian, atau perintah raja.', value: 'Sumber tertulis yang paling penting untuk mempelajari kerajaan kuno.', narration: '' }, P.prasasti),
            { name: 'Naskah Lontar', art: 'naskah', period: 'hindu-buddha', origin: 'Jawa dan Bali', desc: 'Naskah ditulis pada daun lontar yang dikeringkan. Isinya meliputi sastra, hukum, ajaran, dan catatan sejarah, misalnya kitab Nagarakretagama dari masa Majapahit. (Gambar ilustrasi.)', func: 'Menyimpan pengetahuan dan karya sastra.', value: 'Memperkaya pengetahuan kita tentang kehidupan, bahasa, dan pemikiran masa lalu.', narration: '' }
        ]);
    cover('lc-museum-hindu-buddha', P.candi);

    S('lc-museum-kemerdekaan', 'Museum Perjuangan Kemerdekaan',
        'Foto asli peristiwa Proklamasi 17 Agustus 1945 karya Frans Mendur dan benda perjuangan lainnya.', 'kemerdekaan', '4',
        'Selamat datang di Museum Perjuangan Kemerdekaan. Ruang pamer ini menampilkan foto asli Proklamasi 17 Agustus 1945 dan benda-benda yang mewakili perjuangan setelahnya. Foto bertanda \u201CDokumentasi asli\u201D adalah foto sungguhan dari Wikimedia Commons, sedangkan yang bertanda \u201CIlustrasi\u201D adalah gambar buatan.',
        [
            X({ name: 'Pengibaran Bendera Merah Putih', art: 'bendera', period: 'kemerdekaan', origin: 'Jakarta, 17 Agustus 1945', desc: 'Foto karya Frans Mendur ini merekam pengibaran bendera Merah Putih di hadapan para saksi pada hari Proklamasi. Bendera yang dikibarkan saat itu dijahit oleh Fatmawati.', func: 'Lambang kedaulatan dan persatuan bangsa.', value: 'Menjadi dokumentasi visual penting dan simbol perjuangan bangsa Indonesia.', narration: '' }, P.bendera),
            X({ name: 'Pembacaan Teks Proklamasi', art: 'naskah', period: 'kemerdekaan', origin: 'Pegangsaan Timur 56, Jakarta', desc: 'Soekarno, didampingi Mohammad Hatta, membacakan teks Proklamasi pada pukul 10.00 hari Jumat, 17 Agustus 1945. Naskahnya diketik oleh Sayuti Melik dan isinya sangat singkat.', func: 'Peristiwa pernyataan kemerdekaan Indonesia.', value: 'Dokumentasi peristiwa pendirian negara yang menjadi dasar sejarah Indonesia merdeka.', narration: '' }, P.baca),
            { name: 'Radio Kuno', art: 'radio', period: 'kemerdekaan', origin: 'Indonesia, 1945', desc: 'Radio menjadi sarana penting menyebarkan kabar proklamasi ke berbagai daerah. Radio Republik Indonesia (RRI) didirikan pada 11 September 1945. (Gambar ilustrasi.)', func: 'Menyebarkan berita dan semangat perjuangan.', value: 'Menunjukkan peran media dalam menyatukan rakyat yang tersebar di banyak pulau.', narration: '' },
            { name: 'Keris Pusaka Perjuangan', art: 'keris', period: 'kemerdekaan', origin: 'Berbagai daerah', desc: 'Senjata tradisional seperti keris dan bambu runcing dipakai rakyat dalam perlawanan lokal. Keris juga dihargai sebagai pusaka dan lambang kehormatan. (Gambar ilustrasi.)', func: 'Senjata tradisional dan lambang keberanian.', value: 'Mengingatkan bahwa perjuangan dilakukan oleh rakyat dari berbagai lapisan.', narration: '' }
        ]);
    cover('lc-museum-kemerdekaan', P.bendera);

    window.PerpusSeedContent = { items: ITEMS };
})();

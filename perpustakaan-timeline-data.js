/* ==========================================================
   PERPUSTAKAAN DIGITAL - Tahap C: DATA AWAL Timeline & Peta
   30 peristiwa, dari kedatangan bangsa Eropa (1511) sampai pengakuan kedaulatan (1949).
   Isi ini bawaan (read-only). Guru dapat mengubah, menyembunyikan, atau menambah peristiwa
   lewat editor di tab Perpustakaan; perubahan guru disimpan di state.libraryEvents.

   Format: E(id, tahun, tahunAkhir|null, teksTanggal, judul, ringkasan, periode, [tokoh], lokasi|null, ilustrasi)
   Lokasi: { n: nama, lat, lng, v: true } -> v:true = koordinat sudah dicek ke sumber (setingkat kota/landmark; 2\u20133 desimal).
           { n: nama } tanpa lat/lng = "belum diverifikasi", tidak digambar di peta (hanya didaftar).
   Catatan: ringkasan disusun sebagai bahan belajar; periksa kembali sebelum dipakai untuk penilaian.
   ========================================================== */
(function () {
    'use strict';
    function E(id, y, ye, d, t, s, p, who, pl, sc) {
        return { id: id, y: y, ye: ye, d: d, t: t, s: s, p: p, who: who || [], pl: pl || null, sc: sc || 'naskah', status: 'published', seed: true };
    }
    var EVENTS = [
        E('tl-1511-malaka', 1511, null, '24 Agustus 1511', 'Portugis merebut Malaka',
            'Armada Portugis di bawah Afonso de Albuquerque merebut Malaka, pelabuhan dagang terpenting di Selat Malaka. Peristiwa ini menandai awal kehadiran bangsa Eropa dalam perdagangan rempah di Asia Tenggara, dan banyak pedagang Muslim kemudian beralih ke pelabuhan lain seperti Aceh dan Banten.',
            'rempah', ['Afonso de Albuquerque', 'Sultan Mahmud Syah'], { n: 'Malaka (Melaka)', lat: 2.19, lng: 102.25, v: true }, 'kapal'),
        E('tl-1570-ternate', 1570, 1575, '1570\u20131575', 'Sultan Baabullah mengusir Portugis dari Ternate',
            'Sultan Khairun dari Ternate terbunuh dalam perundingan dengan Portugis pada 1570. Putranya, Sultan Baabullah, memimpin perlawanan rakyat Ternate hingga Portugis meninggalkan benteng mereka di Ternate pada 1575.',
            'rempah', ['Sultan Khairun', 'Sultan Baabullah'], { n: 'Ternate, Maluku Utara', lat: 0.79, lng: 127.38, v: true }, 'benteng'),
        E('tl-1596-banten', 1596, null, 'Juni 1596', 'Ekspedisi Cornelis de Houtman tiba di Banten',
            'Empat kapal Belanda di bawah Cornelis de Houtman mendarat di Banten, pelabuhan lada yang ramai. Pelayaran pertama ini membuka jalan bagi ekspedisi dagang Belanda berikutnya ke Nusantara.',
            'rempah', ['Cornelis de Houtman'], { n: 'Banten Lama', lat: -6.03, lng: 106.15, v: true }, 'kapal'),
        E('tl-1602-voc', 1602, null, '20 Maret 1602', 'VOC didirikan',
            'Para pedagang Belanda disatukan dalam Vereenigde Oostindische Compagnie (VOC) agar tidak saling bersaing. VOC memperoleh hak monopoli dagang di Asia, termasuk hak membentuk tentara, membangun benteng, dan membuat perjanjian dengan penguasa setempat.',
            'kolonial', ['Johan van Oldenbarnevelt'], null, 'naskah'),
        E('tl-1619-batavia', 1619, null, '30 Mei 1619', 'Coen merebut Jayakarta, lahirnya Batavia',
            'Jan Pieterszoon Coen merebut Jayakarta dan membangun kota baru sebagai pusat kekuasaan VOC di Asia. Kota itu dinamai Batavia pada 1621 dan menjadi pusat perdagangan sekaligus pemerintahan kolonial.',
            'kolonial', ['Jan Pieterszoon Coen', 'Pangeran Jayawikarta'], { n: 'Batavia (Kota Tua Jakarta)', lat: -6.13, lng: 106.81, v: true }, 'benteng'),
        E('tl-1621-banda', 1621, null, '1621', 'VOC menguasai Kepulauan Banda',
            'VOC menaklukkan Kepulauan Banda, penghasil pala utama dunia saat itu, di bawah pimpinan Coen. Jumlah penduduk asli Banda berkurang drastis akibat pembunuhan, perbudakan, dan pengusiran, lalu kebun pala dikelola VOC.',
            'kolonial', ['Jan Pieterszoon Coen'], { n: 'Banda Neira, Maluku', lat: -4.52, lng: 129.90, v: true }, 'rempah'),
        E('tl-1667-bongaya', 1667, null, '18 November 1667', 'Perjanjian Bongaya',
            'Kerajaan Gowa-Tallo yang dipimpin Sultan Hasanuddin dikalahkan VOC yang dibantu Arung Palakka. Perjanjian Bongaya memaksa Gowa mengakui monopoli dagang VOC dan menyerahkan sejumlah wilayah.',
            'kolonial', ['Sultan Hasanuddin', 'Arung Palakka', 'Cornelis Speelman'], { n: 'Makassar (Benteng Rotterdam)', lat: -5.13, lng: 119.41, v: true }, 'naskah'),
        E('tl-1755-giyanti', 1755, null, '13 Februari 1755', 'Perjanjian Giyanti',
            'Perjanjian Giyanti membagi Kesultanan Mataram menjadi dua, yaitu Kasunanan Surakarta dan Kesultanan Yogyakarta. VOC berperan sebagai pihak penengah sehingga pengaruhnya di Jawa semakin kuat. Lokasi penandatanganan kini berada di Dukuh Kerten, Desa Jantiharjo, Karanganyar, Jawa Tengah.',
            'kolonial', ['Pangeran Mangkubumi (Hamengkubuwono I)', 'Pakubuwono III'], { n: 'Dukuh Kerten, Desa Jantiharjo, Karanganyar (Jawa Tengah)' }, 'naskah'),
        E('tl-1799-voc-bubar', 1799, null, '31 Desember 1799', 'VOC dibubarkan',
            'VOC dibubarkan karena korupsi dan utang yang sangat besar. Wilayah dan aset VOC diambil alih pemerintah Belanda, sehingga dimulailah pemerintahan kolonial langsung di Hindia Belanda.',
            'kolonial', [], null, 'gedung'),
        E('tl-1808-daendels', 1808, 1811, '1808\u20131811', 'Daendels membangun Jalan Raya Pos',
            'Gubernur Jenderal Herman Willem Daendels membangun Jalan Raya Pos dari Anyer sampai Panarukan untuk kepentingan pertahanan dan pengiriman pos. Pembangunannya memakai kerja paksa dan memakan banyak korban jiwa.',
            'kolonial', ['Herman Willem Daendels'], null, 'jalan'),
        E('tl-1817-pattimura', 1817, null, 'Mei 1817', 'Perlawanan Pattimura di Saparua',
            'Thomas Matulessy (Kapitan Pattimura) memimpin rakyat Saparua merebut Benteng Duurstede sebagai protes atas monopoli, kerja paksa, dan beban lain dari Belanda. Perlawanan ini dipadamkan, dan Pattimura dihukum gantung di Ambon pada 16 Desember 1817.',
            'kolonial', ['Thomas Matulessy (Pattimura)', 'Christina Martha Tiahahu'], { n: 'Benteng Duurstede, Saparua, Maluku', lat: -3.575, lng: 128.659, v: true }, 'benteng'),
        E('tl-1821-padri', 1821, 1837, '1821\u20131837', 'Perang Padri',
            'Perang Padri berawal dari pertentangan kaum Padri (pembaru agama) dan kaum Adat di Minangkabau. Belanda ikut campur membantu kaum Adat, lalu perlawanan bergeser menjadi perang melawan Belanda yang berakhir setelah Tuanku Imam Bonjol ditangkap pada 1837. Ketegangan Padri-Adat sendiri sudah muncul sejak awal abad ke-19.',
            'kolonial', ['Tuanku Imam Bonjol', 'Tuanku Nan Renceh'], { n: 'Bonjol, Pasaman (Sumatra Barat)', lat: 0.00, lng: 100.22, v: true }, 'benteng'),
        E('tl-1825-diponegoro', 1825, 1830, '1825\u20131830', 'Perang Diponegoro (Perang Jawa)',
            'Pangeran Diponegoro memimpin perang besar melawan Belanda, dipicu antara lain pemasangan patok jalan di tanah leluhurnya di Tegalrejo. Perang ini menguras kas Belanda, dan Diponegoro ditangkap lewat perundingan di Magelang pada 28 Maret 1830.',
            'kolonial', ['Pangeran Diponegoro', 'Kyai Mojo', 'Sentot Prawirodirdjo', 'Jenderal De Kock'], { n: 'Magelang, Jawa Tengah', lat: -7.47, lng: 110.22, v: true }, 'keris'),
        E('tl-1830-tanam-paksa', 1830, 1870, '1830 (berlaku hingga 1870)', 'Sistem Tanam Paksa (Cultuurstelsel)',
            'Gubernur Jenderal Johannes van den Bosch memberlakukan Tanam Paksa: petani wajib menyisihkan sebagian tanah dan tenaganya untuk menanam tanaman ekspor seperti kopi, tebu, dan nila. Belanda memperoleh keuntungan besar, sedangkan rakyat, terutama di Pulau Jawa, mengalami kelaparan dan beban kerja berat.',
            'kolonial', ['Johannes van den Bosch'], null, 'padi'),
        E('tl-1873-aceh', 1873, 1904, '26 Maret 1873', 'Perang Aceh dimulai',
            'Belanda menyatakan perang kepada Kesultanan Aceh setelah Aceh menolak tunduk. Rakyat Aceh yang dipimpin antara lain Teuku Umar, Cut Nyak Dien, dan Teuku Cik Di Tiro melawan dengan gigih selama puluhan tahun.',
            'kolonial', ['Teuku Umar', 'Cut Nyak Dien', 'Teuku Cik Di Tiro', 'Panglima Polim'], { n: 'Banda Aceh', lat: 5.55, lng: 95.32, v: true }, 'benteng'),
        E('tl-1901-politik-etis', 1901, null, '1901', 'Politik Etis (Politik Balas Budi)',
            'Ratu Wilhelmina mengumumkan Politik Etis untuk meningkatkan kesejahteraan rakyat Hindia Belanda melalui irigasi, edukasi, dan emigrasi (transmigrasi). Pendidikan yang terbuka lebih luas melahirkan kaum terpelajar yang kelak memimpin pergerakan nasional.',
            'kolonial', ['Ratu Wilhelmina', 'C.Th. van Deventer'], null, 'naskah'),
        E('tl-1908-budi-utomo', 1908, null, '20 Mei 1908', 'Budi Utomo berdiri',
            'Para pelajar STOVIA mendirikan Budi Utomo, organisasi modern pertama di Hindia Belanda. Tanggal berdirinya diperingati sebagai Hari Kebangkitan Nasional.',
            'pergerakan', ['dr. Wahidin Sudirohusodo', 'dr. Soetomo', 'Goenawan Mangoenkoesoemo'], { n: 'STOVIA, Jakarta', lat: -6.18, lng: 106.85, v: true }, 'gedung'),
        E('tl-1928-sumpah-pemuda', 1928, null, '27\u201328 Oktober 1928', 'Sumpah Pemuda',
            'Kongres Pemuda II di Batavia menghasilkan ikrar satu tanah air, satu bangsa, dan satu bahasa persatuan: Indonesia. Dalam kongres ini lagu Indonesia Raya karya W.R. Supratman pertama kali diperdengarkan.',
            'pergerakan', ['Soegondo Djojopoespito', 'Mohammad Yamin', 'W.R. Supratman'], { n: 'Jakarta (Kramat Raya)', lat: -6.18, lng: 106.85, v: true }, 'naskah'),
        E('tl-1942-jepang', 1942, null, '8 Maret 1942', 'Belanda menyerah, Jepang berkuasa',
            'Pasukan Jepang menguasai Jawa dan pemerintah Hindia Belanda menyerah di Kalijati, Subang. Dimulailah pendudukan Jepang (1942\u20131945) dengan pengerahan romusha, pelatihan militer seperti PETA, dan pelarangan organisasi lama.',
            'jepang', ['Hitoshi Imamura', 'Ter Poorten'], { n: 'Kalijati, Subang (Lanud Suryadarma)', lat: -6.53, lng: 107.66, v: true }, 'matahari'),
        E('tl-1945-bpupki', 1945, null, '29 Mei \u2013 1 Juni 1945', 'Sidang BPUPKI dan lahirnya gagasan Pancasila',
            'Badan Penyelidik Usaha-usaha Persiapan Kemerdekaan Indonesia (BPUPKI) bersidang untuk merumuskan dasar negara. Pada 1 Juni 1945 Ir. Soekarno menyampaikan lima dasar negara yang kemudian dikenal sebagai Pancasila.',
            'jepang', ['dr. Radjiman Wedyodiningrat', 'Soekarno', 'Mohammad Yamin', 'Soepomo'], { n: 'Jakarta (kawasan Pejambon)', lat: -6.18, lng: 106.83, v: true }, 'gedung'),
        E('tl-1945-rengasdengklok', 1945, null, '16 Agustus 1945', 'Peristiwa Rengasdengklok',
            'Sekelompok pemuda membawa Soekarno dan Hatta ke Rengasdengklok agar segera memproklamasikan kemerdekaan tanpa menunggu Jepang. Perbedaan pandangan golongan muda dan golongan tua berakhir dengan kesepakatan untuk memproklamasikan kemerdekaan di Jakarta.',
            'kemerdekaan', ['Soekarno', 'Mohammad Hatta', 'Sukarni', 'Wikana', 'Chairul Saleh', 'Ahmad Soebardjo'], { n: 'Rengasdengklok, Karawang', lat: -6.16, lng: 107.30, v: true }, 'gedung'),
        E('tl-1945-proklamasi', 1945, null, '17 Agustus 1945', 'Proklamasi Kemerdekaan Indonesia',
            'Soekarno dan Mohammad Hatta atas nama bangsa Indonesia membacakan Proklamasi di Jalan Pegangsaan Timur 56, Jakarta. Naskah proklamasi diketik oleh Sayuti Melik, dan bendera Merah Putih yang dijahit Fatmawati dikibarkan.',
            'kemerdekaan', ['Soekarno', 'Mohammad Hatta', 'Fatmawati', 'Sayuti Melik'], { n: 'Jakarta (Pegangsaan Timur)', lat: -6.20, lng: 106.83, v: true }, 'bendera'),
        E('tl-1945-ppki', 1945, null, '18 Agustus 1945', 'PPKI mengesahkan UUD 1945',
            'Panitia Persiapan Kemerdekaan Indonesia (PPKI) mengesahkan UUD 1945 sebagai konstitusi dan memilih Soekarno-Hatta sebagai presiden dan wakil presiden. Sidang juga membagi wilayah Indonesia menjadi delapan provinsi.',
            'kemerdekaan', ['Soekarno', 'Mohammad Hatta'], { n: 'Jakarta', lat: -6.18, lng: 106.83, v: true }, 'naskah'),
        E('tl-1945-surabaya', 1945, null, '10 November 1945', 'Pertempuran Surabaya',
            'Arek-arek Surabaya melawan pasukan Inggris dan Belanda (NICA) setelah ultimatum agar rakyat menyerahkan senjata. Pertempuran berlangsung berminggu-minggu, dan tanggal 10 November diperingati sebagai Hari Pahlawan.',
            'kemerdekaan', ['Bung Tomo', 'Gubernur Soerjo'], { n: 'Surabaya', lat: -7.25, lng: 112.75, v: true }, 'api'),
        E('tl-1946-bandung', 1946, null, '23\u201324 Maret 1946', 'Bandung Lautan Api',
            'Setelah Sekutu meminta pasukan Indonesia meninggalkan Bandung, rakyat dan pejuang membakar rumah mereka sendiri lalu mundur ke selatan agar kota tidak dipakai musuh. Peristiwa ini dikenal sebagai Bandung Lautan Api.',
            'kemerdekaan', ['A.H. Nasution'], { n: 'Bandung', lat: -6.92, lng: 107.61, v: true }, 'api'),
        E('tl-1946-linggarjati', 1946, null, '11\u201313 November 1946', 'Perundingan Linggarjati',
            'Perundingan Indonesia dan Belanda berlangsung pada 11\u201313 November 1946 dengan Sutan Sjahrir memimpin delegasi Indonesia. Belanda mengakui secara de facto kekuasaan Republik Indonesia atas Jawa, Madura, dan Sumatra, serta sepakat membentuk negara serikat. Naskah diparaf pada 15 November 1946, ditandatangani resmi pada 25 Maret 1947, dan tidak lama kemudian dilanggar Belanda.',
            'kemerdekaan', ['Sutan Sjahrir', 'Schermerhorn', 'Lord Killearn'], { n: 'Gedung Perundingan Linggarjati, Kuningan', lat: -6.88, lng: 108.47, v: true }, 'naskah'),
        E('tl-1947-agresi-1', 1947, null, '21 Juli 1947', 'Agresi Militer Belanda I',
            'Belanda melancarkan Agresi Militer I dengan sebutan \u201Caksi polisional\u201D dan menyerang wilayah Republik, terutama daerah perkebunan dan pelabuhan. Dewan Keamanan PBB turun tangan hingga lahirnya Perjanjian Renville pada 17 Januari 1948.',
            'kemerdekaan', [], null, 'benteng'),
        E('tl-1948-agresi-2', 1948, null, '19 Desember 1948', 'Agresi Militer Belanda II dan PDRI',
            'Belanda menyerang Yogyakarta, ibu kota Republik, dan menahan Soekarno, Hatta, serta sejumlah pemimpin. Sebelum ditahan, mereka memberi mandat kepada Syafruddin Prawiranegara untuk membentuk Pemerintah Darurat Republik Indonesia (PDRI) di Sumatra.',
            'kemerdekaan', ['Soekarno', 'Mohammad Hatta', 'Syafruddin Prawiranegara', 'Jenderal Soedirman'], { n: 'Yogyakarta', lat: -7.80, lng: 110.37, v: true }, 'bendera'),
        E('tl-1949-serangan-umum', 1949, null, '1 Maret 1949', 'Serangan Umum 1 Maret di Yogyakarta',
            'Pasukan Republik menyerang dan menguasai Yogyakarta selama enam jam untuk menunjukkan kepada dunia bahwa Republik Indonesia masih ada. Sri Sultan Hamengkubuwono IX berperan penting dalam perencanaannya, dan Letkol Soeharto memimpin pasukan di lapangan.',
            'kemerdekaan', ['Sri Sultan Hamengkubuwono IX', 'Letkol Soeharto', 'Jenderal Soedirman'], { n: 'Yogyakarta', lat: -7.80, lng: 110.36, v: true }, 'keris'),
        E('tl-1949-kmb', 1949, null, '27 Desember 1949', 'Pengakuan kedaulatan setelah KMB',
            'Setelah Konferensi Meja Bundar di Den Haag (23 Agustus\u20132 November 1949), Belanda menyerahkan kedaulatan kepada Republik Indonesia Serikat pada 27 Desember 1949. RIS kemudian kembali menjadi negara kesatuan pada 17 Agustus 1950.',
            'kemerdekaan', ['Mohammad Hatta', 'Ratu Juliana'], { n: 'Den Haag, Belanda (lokasi KMB)', lat: 52.07, lng: 4.30, v: true }, 'naskah')
    ];

    // Ilustrasi sederhana (bukan foto asli). Warna mengikuti variabel CSS .pt-art
    var SCENES = {
        kapal: '<path d="M8 44 H56 L48 54 H16 Z" fill="var(--pt-ink)"/><path d="M32 8 V44" stroke="var(--pt-ink)" stroke-width="2.4"/><path d="M34 10 L52 38 H34 Z" fill="var(--pt-accent)"/><path d="M30 16 L16 38 H30 Z" fill="var(--pt-accent-2)"/>',
        benteng: '<path d="M8 54 V24 H16 V30 H22 V24 H30 V30 H34 V24 H42 V30 H48 V24 H56 V54 Z" fill="var(--pt-ink)"/><path d="M27 54 V40 a5 5 0 0 1 10 0 V54 Z" fill="var(--pt-accent)"/>',
        naskah: '<rect x="14" y="8" width="36" height="48" rx="4" fill="var(--pt-accent-2)"/><path d="M22 20 H42 M22 28 H42 M22 36 H36" stroke="var(--pt-ink)" stroke-width="2.6" stroke-linecap="round"/><circle cx="42" cy="46" r="5" fill="var(--pt-accent)"/>',
        bendera: '<path d="M16 8 V58" stroke="var(--pt-ink)" stroke-width="3" stroke-linecap="round"/><path d="M18 10 H52 V26 H18 Z" fill="#c8102e"/><path d="M18 26 H52 V42 H18 Z" fill="#f8f4ea" stroke="var(--pt-ink)" stroke-width="1"/>',
        rempah: '<circle cx="32" cy="34" r="16" fill="var(--pt-accent)"/><path d="M32 18 V50 M16 34 H48" stroke="var(--pt-ink)" stroke-width="2" opacity=".35"/><path d="M32 18 C30 10 40 6 46 10 C44 16 38 18 32 18Z" fill="var(--pt-accent-2)"/>',
        keris: '<path d="M32 6 C38 14 28 20 34 28 C40 36 30 42 34 50 L28 50 C26 42 36 36 30 28 C24 20 34 14 28 6Z" fill="var(--pt-ink)"/><rect x="24" y="50" width="16" height="5" rx="2" fill="var(--pt-accent)"/><rect x="29" y="55" width="6" height="6" rx="2" fill="var(--pt-accent-2)"/>',
        gedung: '<path d="M8 24 L32 8 L56 24 Z" fill="var(--pt-ink)"/><rect x="14" y="26" width="6" height="26" fill="var(--pt-accent-2)"/><rect x="29" y="26" width="6" height="26" fill="var(--pt-accent-2)"/><rect x="44" y="26" width="6" height="26" fill="var(--pt-accent-2)"/><rect x="8" y="52" width="48" height="6" fill="var(--pt-ink)"/>',
        api: '<path d="M32 6 C40 16 50 24 46 38 C44 48 36 56 28 56 C18 56 12 48 14 38 C16 30 22 26 24 18 C28 22 30 26 30 30 C34 24 34 14 32 6Z" fill="var(--pt-accent)"/><path d="M30 56 C24 54 22 48 26 42 C28 46 32 46 32 40 C38 44 38 54 30 56Z" fill="var(--pt-accent-2)"/>',
        matahari: '<circle cx="32" cy="32" r="12" fill="var(--pt-accent)"/><path d="M32 6 V16 M32 48 V58 M6 32 H16 M48 32 H58 M14 14 L21 21 M43 43 L50 50 M50 14 L43 21 M21 43 L14 50" stroke="var(--pt-ink)" stroke-width="3" stroke-linecap="round"/>',
        padi: '<path d="M32 58 V20" stroke="var(--pt-ink)" stroke-width="2.6" stroke-linecap="round"/><path d="M32 22 C24 22 20 16 20 10 C28 10 32 14 32 22Z M32 30 C40 30 44 24 44 18 C36 18 32 22 32 30Z M32 40 C24 40 20 34 20 28 C28 28 32 32 32 40Z" fill="var(--pt-accent)"/><path d="M12 58 H52" stroke="var(--pt-accent-2)" stroke-width="3" stroke-linecap="round"/>',
        jalan: '<path d="M26 8 H38 L54 58 H10 Z" fill="var(--pt-ink)"/><path d="M32 12 V20 M32 28 V38 M32 46 V56" stroke="var(--pt-accent)" stroke-width="3" stroke-linecap="round"/>'
    };

    window.PerpusTimelineSeed = {
        events: EVENTS,
        scenes: SCENES,
        refs: [
            'Buku teks Sejarah Indonesia (Kemendikbud), Kelas X dan XI',
            'M.C. Ricklefs, A History of Modern Indonesia since c.1200',
            'Marwati Djoened Poesponegoro & Nugroho Notosusanto (ed.), Sejarah Nasional Indonesia'
        ]
    };
})();

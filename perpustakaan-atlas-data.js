/* ==========================================================
   ATLAS SEJARAH NUSANTARA - DATA (bawaan, read-only)
   21 kerajaan/kekuasaan, abad ke-4 sampai 1950.
   PENTING: titik = perkiraan pusat/kawasan (setingkat kota), lingkaran = perkiraan jangkauan pengaruh.
   BUKAN batas wilayah resmi. Tahun adalah perkiraan umum buku pelajaran; para ahli kerap berbeda pendapat.
   Koordinat Muara Kaman, Lhokseumawe, Banten, Banda Aceh, Makassar sudah dicek ke sumber; sisanya titik kota/kawasan umum.
   ring: inti (~40 km) | regional (~150 km) | luas (~450 km) | nusantara (kotak seluruh Nusantara) | none
   kind: hb = Hindu-Buddha, is = Islam, kol = kolonial, jp = Jepang, ri = Republik Indonesia
   ========================================================== */
(function () {
    'use strict';
    function A(id, name, kind, from, to, place, lat, lng, ring, desc, who, note) {
        return { id: id, name: name, kind: kind, from: from, to: to, place: place, lat: lat, lng: lng, ring: ring, desc: desc, who: who || [], note: note || '' };
    }
    var ITEMS = [
        A('kutai', 'Kutai Martadipura', 'hb', 400, 1635, 'Muara Kaman, Kalimantan Timur', 0.06, 116.86, 'regional',
            'Kerajaan Hindu tertua yang dikenal di Nusantara. Buktinya tujuh prasasti Yupa yang ditemukan di Muara Kaman. Raja yang terkenal adalah Mulawarman.',
            ['Kudungga', 'Aswawarman', 'Mulawarman'], 'Tahun awal adalah perkiraan abad ke-4 sampai ke-5. Kerajaan ini akhirnya ditaklukkan Kutai Kartanegara sekitar 1635.'),
        A('tarumanegara', 'Tarumanegara', 'hb', 400, 650, 'Kawasan Bogor\u2013Bekasi (perkiraan), Jawa Barat', -6.45, 106.80, 'regional',
            'Kerajaan Hindu di Jawa Barat dengan raja Purnawarman. Peninggalannya antara lain Prasasti Ciaruteun dan Prasasti Tugu yang berkaitan dengan saluran air.',
            ['Purnawarman'], 'Letak pusat kerajaan belum dipastikan. Titik di peta hanya perkiraan kawasan.'),
        A('sriwijaya', 'Sriwijaya', 'hb', 650, 1250, 'Palembang, Sumatra Selatan', -2.98, 104.75, 'luas',
            'Kerajaan maritim yang menguasai jalur Selat Malaka dan menjadi pusat belajar agama Buddha. Prasasti Kedukan Bukit bertarikh 682 Masehi.',
            ['Dapunta Hyang Sri Jayanasa', 'Balaputradewa'], 'Kapan tepatnya berakhir masih diperdebatkan. Pengaruhnya menurun setelah serangan Cola pada 1025.'),
        A('mataram-kuno', 'Mataram Kuno (Medang)', 'hb', 732, 1006, 'Jawa Tengah (kawasan Prambanan)', -7.75, 110.49, 'regional',
            'Kerajaan di Jawa Tengah yang kemudian berpindah ke Jawa Timur. Pada masa ini dibangun Candi Borobudur (Wangsa Syailendra) dan Candi Prambanan.',
            ['Sanjaya', 'Rakai Pikatan', 'Mpu Sindok'], 'Pusat kerajaan berpindah ke Jawa Timur sekitar tahun 929 pada masa Mpu Sindok.'),
        A('kediri', 'Kediri (Panjalu)', 'hb', 1042, 1222, 'Kediri, Jawa Timur', -7.82, 112.01, 'regional',
            'Muncul setelah Airlangga membagi kerajaannya pada 1042. Dikenal lewat karya sastra seperti Kakawin Bharatayuddha pada masa Raja Jayabaya.',
            ['Airlangga', 'Jayabaya'], 'Berakhir ketika Ken Arok mengalahkan raja Kediri pada 1222.'),
        A('singhasari', 'Singhasari', 'hb', 1222, 1292, 'Singosari, Jawa Timur', -7.89, 112.65, 'regional',
            'Didirikan Ken Arok. Puncaknya pada masa Kertanegara yang mengirim ekspedisi Pamalayu. Berakhir saat diserang Jayakatwang pada 1292.',
            ['Ken Arok', 'Kertanegara']),
        A('majapahit', 'Majapahit', 'hb', 1293, 1500, 'Trowulan, Jawa Timur', -7.55, 112.37, 'luas',
            'Didirikan Raden Wijaya. Mencapai puncak pada masa Raja Hayam Wuruk dengan Patih Gajah Mada yang terkenal dengan Sumpah Palapa. Kitab Nagarakretagama menggambarkan kebesarannya.',
            ['Raden Wijaya', 'Hayam Wuruk', 'Gajah Mada'], 'Para ahli berbeda pendapat tentang seberapa luas kekuasaannya dan kapan tepatnya berakhir (sekitar 1478 sampai 1527).'),
        A('pasai', 'Samudera Pasai', 'is', 1267, 1524, 'Lhokseumawe\u2013Aceh Utara, Aceh', 5.19, 97.14, 'regional',
            'Kerajaan Islam di pesisir utara Sumatra yang sering disebut sebagai yang pertama di Nusantara. Menjadi pusat perdagangan dan penyebaran Islam, lalu dikuasai Aceh.',
            ['Sultan Malik as-Saleh']),
        A('aceh', 'Kesultanan Aceh', 'is', 1500, 1903, 'Banda Aceh, Aceh', 5.55, 95.32, 'regional',
            'Kesultanan kuat di ujung utara Sumatra. Puncaknya pada masa Sultan Iskandar Muda (1607\u20131636). Melawan Belanda dalam Perang Aceh sejak 1873.',
            ['Ali Mughayat Syah', 'Iskandar Muda', 'Teuku Umar', 'Cut Nyak Dien'], 'Awal berdirinya ditulis 1496 atau 1511 di berbagai sumber. Di sini dipakai sekitar 1500.'),
        A('demak', 'Kesultanan Demak', 'is', 1478, 1546, 'Demak, Jawa Tengah', -6.89, 110.64, 'regional',
            'Kesultanan Islam pertama di Jawa, didirikan Raden Patah. Berperan besar dalam penyebaran Islam di Jawa bersama para Wali.',
            ['Raden Patah', 'Sultan Trenggana'], 'Tahun berdiri dan berakhir berbeda-beda di tiap sumber.'),
        A('banten', 'Kesultanan Banten', 'is', 1526, 1813, 'Banten Lama, Banten', -6.03, 106.15, 'regional',
            'Kesultanan pelabuhan lada di ujung barat Jawa. Mencapai puncak pada masa Sultan Ageng Tirtayasa (1651\u20131683) yang melawan VOC.',
            ['Maulana Hasanuddin', 'Sultan Ageng Tirtayasa']),
        A('gowa', 'Kesultanan Gowa-Tallo (Makassar)', 'is', 1500, 1669, 'Makassar\u2013Gowa, Sulawesi Selatan', -5.13, 119.41, 'regional',
            'Kesultanan di Sulawesi Selatan dengan pelabuhan dagang Makassar. Dipimpin Sultan Hasanuddin melawan VOC, lalu kalah dan menandatangani Perjanjian Bongaya (1667).',
            ['Sultan Hasanuddin', 'Arung Palakka'], 'Kerajaan Gowa sebenarnya lebih tua. Tahun 1500 dipakai sebagai perkiraan awal masa jayanya.'),
        A('mataram-islam', 'Mataram Islam', 'is', 1587, 1755, 'Kotagede, Yogyakarta', -7.83, 110.40, 'regional',
            'Kerajaan Islam di pedalaman Jawa yang didirikan Panembahan Senopati. Puncaknya pada masa Sultan Agung. Dibagi dua lewat Perjanjian Giyanti pada 1755.',
            ['Panembahan Senopati', 'Sultan Agung']),
        A('surakarta', 'Kasunanan Surakarta', 'is', 1755, 1945, 'Surakarta (Solo), Jawa Tengah', -7.57, 110.82, 'inti',
            'Lahir dari Perjanjian Giyanti 1755, dipimpin Pakubuwono III. Setelah kemerdekaan, wilayahnya menjadi bagian Republik Indonesia.',
            ['Pakubuwono III']),
        A('yogyakarta', 'Kasultanan Yogyakarta', 'is', 1755, 1945, 'Yogyakarta', -7.80, 110.37, 'inti',
            'Berdiri 1755 dipimpin Pangeran Mangkubumi (Hamengkubuwono I). Pada 1945 menyatakan bergabung dengan Republik Indonesia dan kini menjadi Daerah Istimewa Yogyakarta.',
            ['Hamengkubuwono I', 'Hamengkubuwono IX']),
        A('voc', 'VOC', 'kol', 1602, 1799, 'Batavia (Jakarta Kota)', -6.13, 106.81, 'regional',
            'Perusahaan dagang Belanda yang memonopoli perdagangan rempah dan menguasai pelabuhan penting. Pusatnya di Batavia sejak 1619. Dibubarkan pada 1799.',
            ['Jan Pieterszoon Coen'], 'VOC menguasai pos dagang dan daerah pesisir secara bertahap, bukan seluruh Nusantara.'),
        A('inggris', 'Pemerintahan Inggris di Jawa', 'kol', 1811, 1816, 'Batavia / Buitenzorg (Bogor)', -6.18, 106.83, 'regional',
            'Inggris menguasai Jawa di bawah Letnan Gubernur Thomas Stamford Raffles, lalu mengembalikannya kepada Belanda.',
            ['Thomas Stamford Raffles']),
        A('hindia-belanda', 'Hindia Belanda', 'kol', 1800, 1942, 'Batavia (pusat pemerintahan)', -6.13, 106.81, 'nusantara',
            'Pemerintah Belanda mengambil alih wilayah VOC. Penguasaan seluruh Nusantara baru lengkap pada awal abad ke-20. Pada masa ini ada Tanam Paksa, Politik Etis, dan lahirnya pergerakan nasional.',
            [], 'Pada 1811\u20131816 Jawa dikuasai Inggris. Kotak di peta hanya menunjukkan cakupan umum Nusantara.'),
        A('jepang', 'Pendudukan Jepang', 'jp', 1942, 1945, 'Jakarta', -6.18, 106.83, 'nusantara',
            'Jepang menguasai Hindia Belanda sejak Maret 1942. Rakyat mengalami kerja paksa (romusha) dan kekurangan pangan, tetapi pemuda juga mendapat pelatihan militer seperti PETA.',
            ['Hitoshi Imamura']),
        A('ri', 'Republik Indonesia (masa perjuangan)', 'ri', 1945, 1950, 'Jakarta; Yogyakarta (ibu kota 1946\u20131949)', -6.18, 106.83, 'none',
            'Indonesia memproklamasikan kemerdekaan pada 17 Agustus 1945. Perang kemerdekaan berlangsung hingga Belanda menyerahkan kedaulatan pada 27 Desember 1949.',
            ['Soekarno', 'Mohammad Hatta'], 'Selama 1945\u20131949 kendali Republik berubah-ubah. Tidak digambar sebagai wilayah karena batasnya terus bergeser.')
    ];
    window.PerpusAtlasData = { items: ITEMS, min: 350, max: 1950 };
})();

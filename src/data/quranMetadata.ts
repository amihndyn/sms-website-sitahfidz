export interface SurahMeta {
  surahNumber: number;
  nameArabic: string;
  nameLatin: string;
  translationId: string;
  ayahCount: number;
  revelationType: 'Makkiyah' | 'Madaniyah';
  juzStart: number;
  juzEnd: number;
  pageStart: number;
  pageEnd: number;
}

export interface JuzMapping {
  juzNumber: number;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  endAyah: number;
  pageStart: number;
  pageEnd: number;
}

/**
 * Verified standard Mushaf Utsmani (Kufan ayah numbering, 6,236 total ayahs, 604 pages, 30 juz).
 * Reference metadata only — Arabic verse texts are fetched strictly from trusted verified sources.
 */
export const QURAN_SURAHS: SurahMeta[] = [
  { surahNumber: 1, nameArabic: 'الفاتحة', nameLatin: 'Al-Fatihah', translationId: 'Pembukaan', ayahCount: 7, revelationType: 'Makkiyah', juzStart: 1, juzEnd: 1, pageStart: 1, pageEnd: 1 },
  { surahNumber: 2, nameArabic: 'البقرة', nameLatin: 'Al-Baqarah', translationId: 'Sapi Betina', ayahCount: 286, revelationType: 'Madaniyah', juzStart: 1, juzEnd: 3, pageStart: 2, pageEnd: 49 },
  { surahNumber: 3, nameArabic: 'آل عمران', nameLatin: 'Ali \'Imran', translationId: 'Keluarga Imran', ayahCount: 200, revelationType: 'Madaniyah', juzStart: 3, juzEnd: 4, pageStart: 50, pageEnd: 76 },
  { surahNumber: 4, nameArabic: 'النساء', nameLatin: 'An-Nisa\'', translationId: 'Wanita', ayahCount: 176, revelationType: 'Madaniyah', juzStart: 4, juzEnd: 6, pageStart: 77, pageEnd: 106 },
  { surahNumber: 5, nameArabic: 'المائدة', nameLatin: 'Al-Ma\'idah', translationId: 'Hidangan', ayahCount: 120, revelationType: 'Madaniyah', juzStart: 6, juzEnd: 7, pageStart: 106, pageEnd: 127 },
  { surahNumber: 6, nameArabic: 'الأنعام', nameLatin: 'Al-An\'am', translationId: 'Binatang Ternak', ayahCount: 165, revelationType: 'Makkiyah', juzStart: 7, juzEnd: 8, pageStart: 128, pageEnd: 150 },
  { surahNumber: 7, nameArabic: 'الأعراف', nameLatin: 'Al-A\'raf', translationId: 'Tempat Tertinggi', ayahCount: 206, revelationType: 'Makkiyah', juzStart: 8, juzEnd: 9, pageStart: 151, pageEnd: 176 },
  { surahNumber: 8, nameArabic: 'الأنفال', nameLatin: 'Al-Anfal', translationId: 'Rampasan Perang', ayahCount: 75, revelationType: 'Madaniyah', juzStart: 9, juzEnd: 10, pageStart: 177, pageEnd: 186 },
  { surahNumber: 9, nameArabic: 'التوبة', nameLatin: 'At-Taubah', translationId: 'Pengampunan', ayahCount: 129, revelationType: 'Madaniyah', juzStart: 10, juzEnd: 11, pageStart: 187, pageEnd: 207 },
  { surahNumber: 10, nameArabic: 'يونس', nameLatin: 'Yunus', translationId: 'Nabi Yunus', ayahCount: 109, revelationType: 'Makkiyah', juzStart: 11, juzEnd: 11, pageStart: 208, pageEnd: 221 },
  { surahNumber: 11, nameArabic: 'هود', nameLatin: 'Hud', translationId: 'Nabi Hud', ayahCount: 123, revelationType: 'Makkiyah', juzStart: 11, juzEnd: 12, pageStart: 221, pageEnd: 235 },
  { surahNumber: 12, nameArabic: 'يوسف', nameLatin: 'Yusuf', translationId: 'Nabi Yusuf', ayahCount: 111, revelationType: 'Makkiyah', juzStart: 12, juzEnd: 13, pageStart: 235, pageEnd: 248 },
  { surahNumber: 13, nameArabic: 'الرعد', nameLatin: 'Ar-Ra\'d', translationId: 'Guruh', ayahCount: 43, revelationType: 'Madaniyah', juzStart: 13, juzEnd: 13, pageStart: 249, pageEnd: 255 },
  { surahNumber: 14, nameArabic: 'إبراهيم', nameLatin: 'Ibrahim', translationId: 'Nabi Ibrahim', ayahCount: 52, revelationType: 'Makkiyah', juzStart: 13, juzEnd: 13, pageStart: 255, pageEnd: 261 },
  { surahNumber: 15, nameArabic: 'الحجر', nameLatin: 'Al-Hijr', translationId: 'Al-Hijr', ayahCount: 99, revelationType: 'Makkiyah', juzStart: 14, juzEnd: 14, pageStart: 262, pageEnd: 267 },
  { surahNumber: 16, nameArabic: 'النحل', nameLatin: 'An-Nahl', translationId: 'Lebah', ayahCount: 128, revelationType: 'Makkiyah', juzStart: 14, juzEnd: 14, pageStart: 267, pageEnd: 281 },
  { surahNumber: 17, nameArabic: 'الإسراء', nameLatin: 'Al-Isra\'', translationId: 'Memperjalankan Malam', ayahCount: 111, revelationType: 'Makkiyah', juzStart: 15, juzEnd: 15, pageStart: 282, pageEnd: 293 },
  { surahNumber: 18, nameArabic: 'الكهف', nameLatin: 'Al-Kahf', translationId: 'Penghuni Gua', ayahCount: 110, revelationType: 'Makkiyah', juzStart: 15, juzEnd: 16, pageStart: 293, pageEnd: 304 },
  { surahNumber: 19, nameArabic: 'مريم', nameLatin: 'Maryam', translationId: 'Maryam', ayahCount: 98, revelationType: 'Makkiyah', juzStart: 16, juzEnd: 16, pageStart: 305, pageEnd: 312 },
  { surahNumber: 20, nameArabic: 'طه', nameLatin: 'Taha', translationId: 'Ta Ha', ayahCount: 135, revelationType: 'Makkiyah', juzStart: 16, juzEnd: 16, pageStart: 312, pageEnd: 321 },
  { surahNumber: 21, nameArabic: 'الأنبياء', nameLatin: 'Al-Anbiya\'', translationId: 'Para Nabi', ayahCount: 112, revelationType: 'Makkiyah', juzStart: 17, juzEnd: 17, pageStart: 322, pageEnd: 331 },
  { surahNumber: 22, nameArabic: 'الحج', nameLatin: 'Al-Hajj', translationId: 'Haji', ayahCount: 78, revelationType: 'Madaniyah', juzStart: 17, juzEnd: 17, pageStart: 332, pageEnd: 341 },
  { surahNumber: 23, nameArabic: 'المؤمنون', nameLatin: 'Al-Mu\'minun', translationId: 'Orang-Orang Mukmin', ayahCount: 118, revelationType: 'Makkiyah', juzStart: 18, juzEnd: 18, pageStart: 342, pageEnd: 349 },
  { surahNumber: 24, nameArabic: 'النور', nameLatin: 'An-Nur', translationId: 'Cahaya', ayahCount: 64, revelationType: 'Madaniyah', juzStart: 18, juzEnd: 18, pageStart: 350, pageEnd: 359 },
  { surahNumber: 25, nameArabic: 'الفرقان', nameLatin: 'Al-Furqan', translationId: 'Pembeda', ayahCount: 77, revelationType: 'Makkiyah', juzStart: 18, juzEnd: 19, pageStart: 359, pageEnd: 366 },
  { surahNumber: 26, nameArabic: 'الشعراء', nameLatin: 'Asy-Syu\'ara\'', translationId: 'Penyair', ayahCount: 227, revelationType: 'Makkiyah', juzStart: 19, juzEnd: 19, pageStart: 367, pageEnd: 376 },
  { surahNumber: 27, nameArabic: 'النمل', nameLatin: 'An-Naml', translationId: 'Semut', ayahCount: 93, revelationType: 'Makkiyah', juzStart: 19, juzEnd: 20, pageStart: 377, pageEnd: 385 },
  { surahNumber: 28, nameArabic: 'القصص', nameLatin: 'Al-Qasas', translationId: 'Kisah-Kisah', ayahCount: 88, revelationType: 'Makkiyah', juzStart: 20, juzEnd: 20, pageStart: 385, pageEnd: 396 },
  { surahNumber: 29, nameArabic: 'العنكبوت', nameLatin: 'Al-\'Ankabut', translationId: 'Laba-Laba', ayahCount: 69, revelationType: 'Makkiyah', juzStart: 20, juzEnd: 21, pageStart: 396, pageEnd: 404 },
  { surahNumber: 30, nameArabic: 'الروم', nameLatin: 'Ar-Rum', translationId: 'Romawi', ayahCount: 60, revelationType: 'Makkiyah', juzStart: 21, juzEnd: 21, pageStart: 404, pageEnd: 410 },
  { surahNumber: 31, nameArabic: 'لقمان', nameLatin: 'Luqman', translationId: 'Luqman', ayahCount: 34, revelationType: 'Makkiyah', juzStart: 21, juzEnd: 21, pageStart: 411, pageEnd: 414 },
  { surahNumber: 32, nameArabic: 'السجدة', nameLatin: 'As-Sajdah', translationId: 'Sujud', ayahCount: 30, revelationType: 'Makkiyah', juzStart: 21, juzEnd: 21, pageStart: 415, pageEnd: 417 },
  { surahNumber: 33, nameArabic: 'الأحزاب', nameLatin: 'Al-Ahzab', translationId: 'Golongan Bersekutu', ayahCount: 73, revelationType: 'Madaniyah', juzStart: 21, juzEnd: 22, pageStart: 418, pageEnd: 427 },
  { surahNumber: 34, nameArabic: 'سبأ', nameLatin: 'Saba\'', translationId: 'Saba\'', ayahCount: 54, revelationType: 'Makkiyah', juzStart: 22, juzEnd: 22, pageStart: 428, pageEnd: 434 },
  { surahNumber: 35, nameArabic: 'فاطر', nameLatin: 'Fatir', translationId: 'Pencipta', ayahCount: 45, revelationType: 'Makkiyah', juzStart: 22, juzEnd: 22, pageStart: 434, pageEnd: 440 },
  { surahNumber: 36, nameArabic: 'يس', nameLatin: 'Yasin', translationId: 'Ya Sin', ayahCount: 83, revelationType: 'Makkiyah', juzStart: 22, juzEnd: 23, pageStart: 440, pageEnd: 445 },
  { surahNumber: 37, nameArabic: 'الصافات', nameLatin: 'As-Saffat', translationId: 'Barisan-Barisan', ayahCount: 182, revelationType: 'Makkiyah', juzStart: 23, juzEnd: 23, pageStart: 446, pageEnd: 452 },
  { surahNumber: 38, nameArabic: 'ص', nameLatin: 'Sad', translationId: 'Sad', ayahCount: 88, revelationType: 'Makkiyah', juzStart: 23, juzEnd: 23, pageStart: 453, pageEnd: 458 },
  { surahNumber: 39, nameArabic: 'الزمر', nameLatin: 'Az-Zumar', translationId: 'Rombongan', ayahCount: 75, revelationType: 'Makkiyah', juzStart: 23, juzEnd: 24, pageStart: 458, pageEnd: 467 },
  { surahNumber: 40, nameArabic: 'غافر', nameLatin: 'Gafir', translationId: 'Maha Pengampun', ayahCount: 85, revelationType: 'Makkiyah', juzStart: 24, juzEnd: 24, pageStart: 467, pageEnd: 476 },
  { surahNumber: 41, nameArabic: 'فصلت', nameLatin: 'Fussilat', translationId: 'Yang Dijelaskan', ayahCount: 54, revelationType: 'Makkiyah', juzStart: 24, juzEnd: 25, pageStart: 477, pageEnd: 482 },
  { surahNumber: 42, nameArabic: 'الشورى', nameLatin: 'Asy-Syura', translationId: 'Musyawarah', ayahCount: 53, revelationType: 'Makkiyah', juzStart: 25, juzEnd: 25, pageStart: 483, pageEnd: 489 },
  { surahNumber: 43, nameArabic: 'الزخرف', nameLatin: 'Az-Zukhruf', translationId: 'Perhiasan', ayahCount: 89, revelationType: 'Makkiyah', juzStart: 25, juzEnd: 25, pageStart: 489, pageEnd: 495 },
  { surahNumber: 44, nameArabic: 'الدخان', nameLatin: 'Ad-Dukhan', translationId: 'Kabut', ayahCount: 59, revelationType: 'Makkiyah', juzStart: 25, juzEnd: 25, pageStart: 496, pageEnd: 498 },
  { surahNumber: 45, nameArabic: 'الجاثية', nameLatin: 'Al-Jasiyah', translationId: 'Yang Bertekuk Lutut', ayahCount: 37, revelationType: 'Makkiyah', juzStart: 25, juzEnd: 25, pageStart: 499, pageEnd: 502 },
  { surahNumber: 46, nameArabic: 'الأحقاف', nameLatin: 'Al-Ahqaf', translationId: 'Bukit-Bukit Pasir', ayahCount: 35, revelationType: 'Makkiyah', juzStart: 26, juzEnd: 26, pageStart: 502, pageEnd: 506 },
  { surahNumber: 47, nameArabic: 'محمد', nameLatin: 'Muhammad', translationId: 'Nabi Muhammad', ayahCount: 38, revelationType: 'Madaniyah', juzStart: 26, juzEnd: 26, pageStart: 507, pageEnd: 510 },
  { surahNumber: 48, nameArabic: 'الفتح', nameLatin: 'Al-Fath', translationId: 'Kemenangan', ayahCount: 29, revelationType: 'Madaniyah', juzStart: 26, juzEnd: 26, pageStart: 511, pageEnd: 515 },
  { surahNumber: 49, nameArabic: 'الحجرات', nameLatin: 'Al-Hujurat', translationId: 'Kamar-Kamar', ayahCount: 18, revelationType: 'Madaniyah', juzStart: 26, juzEnd: 26, pageStart: 515, pageEnd: 517 },
  { surahNumber: 50, nameArabic: 'ق', nameLatin: 'Qaf', translationId: 'Qaf', ayahCount: 45, revelationType: 'Makkiyah', juzStart: 26, juzEnd: 26, pageStart: 518, pageEnd: 520 },
  { surahNumber: 51, nameArabic: 'الذاريات', nameLatin: 'Az-Zariyat', translationId: 'Angin yang Menerbangkan', ayahCount: 60, revelationType: 'Makkiyah', juzStart: 26, juzEnd: 27, pageStart: 520, pageEnd: 523 },
  { surahNumber: 52, nameArabic: 'الطور', nameLatin: 'At-Tur', translationId: 'Bukit', ayahCount: 49, revelationType: 'Makkiyah', juzStart: 27, juzEnd: 27, pageStart: 523, pageEnd: 525 },
  { surahNumber: 53, nameArabic: 'النجم', nameLatin: 'An-Najm', translationId: 'Bintang', ayahCount: 62, revelationType: 'Makkiyah', juzStart: 27, juzEnd: 27, pageStart: 526, pageEnd: 528 },
  { surahNumber: 54, nameArabic: 'القمر', nameLatin: 'Al-Qamar', translationId: 'Bulan', ayahCount: 55, revelationType: 'Makkiyah', juzStart: 27, juzEnd: 27, pageStart: 528, pageEnd: 531 },
  { surahNumber: 55, nameArabic: 'الرحمن', nameLatin: 'Ar-Rahman', translationId: 'Yang Maha Pemurah', ayahCount: 78, revelationType: 'Madaniyah', juzStart: 27, juzEnd: 27, pageStart: 531, pageEnd: 534 },
  { surahNumber: 56, nameArabic: 'الواقعة', nameLatin: 'Al-Waqi\'ah', translationId: 'Hari Kiamat', ayahCount: 96, revelationType: 'Makkiyah', juzStart: 27, juzEnd: 27, pageStart: 534, pageEnd: 537 },
  { surahNumber: 57, nameArabic: 'الحديد', nameLatin: 'Al-Hadid', translationId: 'Besi', ayahCount: 29, revelationType: 'Madaniyah', juzStart: 27, juzEnd: 27, pageStart: 537, pageEnd: 541 },
  { surahNumber: 58, nameArabic: 'المجادلة', nameLatin: 'Al-Mujadalah', translationId: 'Wanita yang Mengajukan Gugatan', ayahCount: 22, revelationType: 'Madaniyah', juzStart: 28, juzEnd: 28, pageStart: 542, pageEnd: 545 },
  { surahNumber: 59, nameArabic: 'الحشر', nameLatin: 'Al-Hasyr', translationId: 'Pengusiran', ayahCount: 24, revelationType: 'Madaniyah', juzStart: 28, juzEnd: 28, pageStart: 545, pageEnd: 548 },
  { surahNumber: 60, nameArabic: 'الممتحنة', nameLatin: 'Al-Mumtahanah', translationId: 'Wanita yang Diuji', ayahCount: 13, revelationType: 'Madaniyah', juzStart: 28, juzEnd: 28, pageStart: 549, pageEnd: 551 },
  { surahNumber: 61, nameArabic: 'الصف', nameLatin: 'As-Saff', translationId: 'Barisan', ayahCount: 14, revelationType: 'Madaniyah', juzStart: 28, juzEnd: 28, pageStart: 551, pageEnd: 552 },
  { surahNumber: 62, nameArabic: 'الجمعة', nameLatin: 'Al-Jumu\'ah', translationId: 'Hari Jum\'at', ayahCount: 11, revelationType: 'Madaniyah', juzStart: 28, juzEnd: 28, pageStart: 553, pageEnd: 554 },
  { surahNumber: 63, nameArabic: 'المنافقون', nameLatin: 'Al-Munafiqun', translationId: 'Orang-Orang Munafik', ayahCount: 11, revelationType: 'Madaniyah', juzStart: 28, juzEnd: 28, pageStart: 554, pageEnd: 555 },
  { surahNumber: 64, nameArabic: 'التغابن', nameLatin: 'At-Tagabun', translationId: 'Hari Ditampakkan Kesalahan', ayahCount: 18, revelationType: 'Madaniyah', juzStart: 28, juzEnd: 28, pageStart: 556, pageEnd: 557 },
  { surahNumber: 65, nameArabic: 'الطلاق', nameLatin: 'At-Talaq', translationId: 'Talak', ayahCount: 12, revelationType: 'Madaniyah', juzStart: 28, juzEnd: 28, pageStart: 558, pageEnd: 559 },
  { surahNumber: 66, nameArabic: 'التحريم', nameLatin: 'At-Tahrim', translationId: 'Mengharamkan', ayahCount: 12, revelationType: 'Madaniyah', juzStart: 28, juzEnd: 28, pageStart: 560, pageEnd: 561 },
  { surahNumber: 67, nameArabic: 'الملك', nameLatin: 'Al-Mulk', translationId: 'Kerajaan', ayahCount: 30, revelationType: 'Makkiyah', juzStart: 29, juzEnd: 29, pageStart: 562, pageEnd: 564 },
  { surahNumber: 68, nameArabic: 'القلم', nameLatin: 'Al-Qalam', translationId: 'Pena', ayahCount: 52, revelationType: 'Makkiyah', juzStart: 29, juzEnd: 29, pageStart: 564, pageEnd: 566 },
  { surahNumber: 69, nameArabic: 'الحاقة', nameLatin: 'Al-Haqqah', translationId: 'Hari Kiamat', ayahCount: 52, revelationType: 'Makkiyah', juzStart: 29, juzEnd: 29, pageStart: 566, pageEnd: 568 },
  { surahNumber: 70, nameArabic: 'المعارج', nameLatin: 'Al-Ma\'arij', translationId: 'Tempat Naik', ayahCount: 44, revelationType: 'Makkiyah', juzStart: 29, juzEnd: 29, pageStart: 568, pageEnd: 570 },
  { surahNumber: 71, nameArabic: 'نوح', nameLatin: 'Nuh', translationId: 'Nabi Nuh', ayahCount: 28, revelationType: 'Makkiyah', juzStart: 29, juzEnd: 29, pageStart: 570, pageEnd: 571 },
  { surahNumber: 72, nameArabic: 'الجن', nameLatin: 'Al-Jinn', translationId: 'Jin', ayahCount: 28, revelationType: 'Makkiyah', juzStart: 29, juzEnd: 29, pageStart: 572, pageEnd: 573 },
  { surahNumber: 73, nameArabic: 'المزمل', nameLatin: 'Al-Muzzammil', translationId: 'Orang yang Berselimut', ayahCount: 20, revelationType: 'Makkiyah', juzStart: 29, juzEnd: 29, pageStart: 574, pageEnd: 575 },
  { surahNumber: 74, nameArabic: 'المدثر', nameLatin: 'Al-Muddassir', translationId: 'Orang yang Berkemul', ayahCount: 56, revelationType: 'Makkiyah', juzStart: 29, juzEnd: 29, pageStart: 575, pageEnd: 577 },
  { surahNumber: 75, nameArabic: 'القيامة', nameLatin: 'Al-Qiyamah', translationId: 'Hari Kiamat', ayahCount: 40, revelationType: 'Makkiyah', juzStart: 29, juzEnd: 29, pageStart: 577, pageEnd: 578 },
  { surahNumber: 76, nameArabic: 'الإنسان', nameLatin: 'Al-Insan', translationId: 'Manusia', ayahCount: 31, revelationType: 'Madaniyah', juzStart: 29, juzEnd: 29, pageStart: 578, pageEnd: 580 },
  { surahNumber: 77, nameArabic: 'المرسلات', nameLatin: 'Al-Mursalat', translationId: 'Malaikat yang Diutus', ayahCount: 50, revelationType: 'Makkiyah', juzStart: 29, juzEnd: 29, pageStart: 580, pageEnd: 581 },
  { surahNumber: 78, nameArabic: 'النبأ', nameLatin: 'An-Naba\'', translationId: 'Berita Besar', ayahCount: 40, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 582, pageEnd: 583 },
  { surahNumber: 79, nameArabic: 'النازعات', nameLatin: 'An-Nazi\'at', translationId: 'Malaikat yang Mencabut', ayahCount: 46, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 583, pageEnd: 584 },
  { surahNumber: 80, nameArabic: 'عبس', nameLatin: '\'Abasa', translationId: 'Berwajah Masam', ayahCount: 42, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 585, pageEnd: 585 },
  { surahNumber: 81, nameArabic: 'التكوير', nameLatin: 'At-Takwir', translationId: 'Menggulung', ayahCount: 29, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 586, pageEnd: 586 },
  { surahNumber: 82, nameArabic: 'الانفطار', nameLatin: 'Al-Infitar', translationId: 'Terbelah', ayahCount: 19, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 587, pageEnd: 587 },
  { surahNumber: 83, nameArabic: 'المطففين', nameLatin: 'Al-Mutaffifin', translationId: 'Orang-Orang yang Curang', ayahCount: 36, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 587, pageEnd: 589 },
  { surahNumber: 84, nameArabic: 'الانشقاق', nameLatin: 'Al-Insyiqaq', translationId: 'Terbelah', ayahCount: 25, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 589, pageEnd: 589 },
  { surahNumber: 85, nameArabic: 'البروج', nameLatin: 'Al-Buruj', translationId: 'Gugusan Bintang', ayahCount: 22, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 590, pageEnd: 590 },
  { surahNumber: 86, nameArabic: 'الطارق', nameLatin: 'At-Tariq', translationId: 'Yang Datang di Malam Hari', ayahCount: 17, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 591, pageEnd: 591 },
  { surahNumber: 87, nameArabic: 'الأعلى', nameLatin: 'Al-A\'la', translationId: 'Yang Paling Tinggi', ayahCount: 19, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 591, pageEnd: 592 },
  { surahNumber: 88, nameArabic: 'الغاشية', nameLatin: 'Al-Gasyiyah', translationId: 'Hari Pembalasan', ayahCount: 26, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 592, pageEnd: 592 },
  { surahNumber: 89, nameArabic: 'الفجر', nameLatin: 'Al-Fajr', translationId: 'Fajar', ayahCount: 30, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 593, pageEnd: 594 },
  { surahNumber: 90, nameArabic: 'البلد', nameLatin: 'Al-Balad', translationId: 'Negeri', ayahCount: 20, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 594, pageEnd: 594 },
  { surahNumber: 91, nameArabic: 'الشمس', nameLatin: 'Asy-Syams', translationId: 'Matahari', ayahCount: 15, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 595, pageEnd: 595 },
  { surahNumber: 92, nameArabic: 'الليل', nameLatin: 'Al-Lail', translationId: 'Malam', ayahCount: 21, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 595, pageEnd: 596 },
  { surahNumber: 93, nameArabic: 'الضحى', nameLatin: 'Ad-Duha', translationId: 'Waktu Duha', ayahCount: 11, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 596, pageEnd: 596 },
  { surahNumber: 94, nameArabic: 'الشرح', nameLatin: 'Asy-Syarh', translationId: 'Kelapangan', ayahCount: 8, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 596, pageEnd: 596 },
  { surahNumber: 95, nameArabic: 'التين', nameLatin: 'At-Tin', translationId: 'Buah Tin', ayahCount: 8, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 597, pageEnd: 597 },
  { surahNumber: 96, nameArabic: 'العلق', nameLatin: 'Al-\'Alaq', translationId: 'Segumpal Darah', ayahCount: 19, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 597, pageEnd: 597 },
  { surahNumber: 97, nameArabic: 'القدر', nameLatin: 'Al-Qadr', translationId: 'Kemuliaan', ayahCount: 5, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 598, pageEnd: 598 },
  { surahNumber: 98, nameArabic: 'البينة', nameLatin: 'Al-Bayyinah', translationId: 'Pembuktian', ayahCount: 8, revelationType: 'Madaniyah', juzStart: 30, juzEnd: 30, pageStart: 598, pageEnd: 599 },
  { surahNumber: 99, nameArabic: 'الزلزلة', nameLatin: 'Az-Zalzalah', translationId: 'Kegoncangan', ayahCount: 8, revelationType: 'Madaniyah', juzStart: 30, juzEnd: 30, pageStart: 599, pageEnd: 599 },
  { surahNumber: 100, nameArabic: 'العاديات', nameLatin: 'Al-\'Adiyat', translationId: 'Kuda Perang yang Berlari Kencang', ayahCount: 11, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 599, pageEnd: 600 },
  { surahNumber: 101, nameArabic: 'القارعة', nameLatin: 'Al-Qari\'ah', translationId: 'Hari Kiamat', ayahCount: 11, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 600, pageEnd: 600 },
  { surahNumber: 102, nameArabic: 'التكاثر', nameLatin: 'At-Takasur', translationId: 'Bermegah-Megahan', ayahCount: 8, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 600, pageEnd: 600 },
  { surahNumber: 103, nameArabic: 'العصر', nameLatin: 'Al-\'Asr', translationId: 'Masa', ayahCount: 3, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 601, pageEnd: 601 },
  { surahNumber: 104, nameArabic: 'الهمزة', nameLatin: 'Al-Humazah', translationId: 'Pengumpat', ayahCount: 9, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 601, pageEnd: 601 },
  { surahNumber: 105, nameArabic: 'الفيل', nameLatin: 'Al-Fil', translationId: 'Gajah', ayahCount: 5, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 601, pageEnd: 601 },
  { surahNumber: 106, nameArabic: 'قريش', nameLatin: 'Quraisy', translationId: 'Suku Quraisy', ayahCount: 4, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 602, pageEnd: 602 },
  { surahNumber: 107, nameArabic: 'الماعون', nameLatin: 'Al-Ma\'un', translationId: 'Barang-Barang yang Berguna', ayahCount: 7, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 602, pageEnd: 602 },
  { surahNumber: 108, nameArabic: 'الكوثر', nameLatin: 'Al-Kausar', translationId: 'Nikmat yang Banyak', ayahCount: 3, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 602, pageEnd: 602 },
  { surahNumber: 109, nameArabic: 'الكافرون', nameLatin: 'Al-Kafirun', translationId: 'Orang-Orang Kafir', ayahCount: 6, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 603, pageEnd: 603 },
  { surahNumber: 110, nameArabic: 'النصر', nameLatin: 'An-Nasr', translationId: 'Pertolongan', ayahCount: 3, revelationType: 'Madaniyah', juzStart: 30, juzEnd: 30, pageStart: 603, pageEnd: 603 },
  { surahNumber: 111, nameArabic: 'المسد', nameLatin: 'Al-Lahab', translationId: 'Gejolak Api', ayahCount: 5, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 603, pageEnd: 603 },
  { surahNumber: 112, nameArabic: 'الإخلاص', nameLatin: 'Al-Ikhlas', translationId: 'Ikhlas', ayahCount: 4, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 604, pageEnd: 604 },
  { surahNumber: 113, nameArabic: 'الفلق', nameLatin: 'Al-Falaq', translationId: 'Waktu Subuh', ayahCount: 5, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 604, pageEnd: 604 },
  { surahNumber: 114, nameArabic: 'الناس', nameLatin: 'An-Nas', translationId: 'Manusia', ayahCount: 6, revelationType: 'Makkiyah', juzStart: 30, juzEnd: 30, pageStart: 604, pageEnd: 604 },
];

export const QURAN_JUZ_MAPPINGS: JuzMapping[] = [
  { juzNumber: 1, startSurah: 1, startAyah: 1, endSurah: 2, endAyah: 141, pageStart: 1, pageEnd: 21 },
  { juzNumber: 2, startSurah: 2, startAyah: 142, endSurah: 2, endAyah: 252, pageStart: 22, pageEnd: 41 },
  { juzNumber: 3, startSurah: 2, startAyah: 253, endSurah: 3, endAyah: 92, pageStart: 42, pageEnd: 61 },
  { juzNumber: 4, startSurah: 3, startAyah: 93, endSurah: 4, endAyah: 23, pageStart: 62, pageEnd: 81 },
  { juzNumber: 5, startSurah: 4, startAyah: 24, endSurah: 4, endAyah: 147, pageStart: 82, pageEnd: 101 },
  { juzNumber: 6, startSurah: 4, startAyah: 148, endSurah: 5, endAyah: 81, pageStart: 102, pageEnd: 121 },
  { juzNumber: 7, startSurah: 5, startAyah: 82, endSurah: 6, endAyah: 110, pageStart: 122, pageEnd: 141 },
  { juzNumber: 8, startSurah: 6, startAyah: 111, endSurah: 7, endAyah: 87, pageStart: 142, pageEnd: 161 },
  { juzNumber: 9, startSurah: 7, startAyah: 88, endSurah: 8, endAyah: 40, pageStart: 162, pageEnd: 181 },
  { juzNumber: 10, startSurah: 8, startAyah: 41, endSurah: 9, endAyah: 92, pageStart: 182, pageEnd: 201 },
  { juzNumber: 11, startSurah: 9, startAyah: 93, endSurah: 11, endAyah: 5, pageStart: 202, pageEnd: 221 },
  { juzNumber: 12, startSurah: 11, startAyah: 6, endSurah: 12, endAyah: 52, pageStart: 222, pageEnd: 241 },
  { juzNumber: 13, startSurah: 12, startAyah: 53, endSurah: 14, endAyah: 52, pageStart: 242, pageEnd: 261 },
  { juzNumber: 14, startSurah: 15, startAyah: 1, endSurah: 16, endAyah: 128, pageStart: 262, pageEnd: 281 },
  { juzNumber: 15, startSurah: 17, startAyah: 1, endSurah: 18, endAyah: 74, pageStart: 282, pageEnd: 301 },
  { juzNumber: 16, startSurah: 18, startAyah: 75, endSurah: 20, endAyah: 135, pageStart: 302, pageEnd: 321 },
  { juzNumber: 17, startSurah: 21, startAyah: 1, endSurah: 22, endAyah: 78, pageStart: 322, pageEnd: 341 },
  { juzNumber: 18, startSurah: 23, startAyah: 1, endSurah: 25, endAyah: 20, pageStart: 342, pageEnd: 361 },
  { juzNumber: 19, startSurah: 25, startAyah: 21, endSurah: 27, endAyah: 55, pageStart: 362, pageEnd: 381 },
  { juzNumber: 20, startSurah: 27, startAyah: 56, endSurah: 29, endAyah: 45, pageStart: 382, pageEnd: 401 },
  { juzNumber: 21, startSurah: 29, startAyah: 46, endSurah: 33, endAyah: 30, pageStart: 402, pageEnd: 421 },
  { juzNumber: 22, startSurah: 33, startAyah: 31, endSurah: 36, endAyah: 27, pageStart: 422, pageEnd: 441 },
  { juzNumber: 23, startSurah: 36, startAyah: 28, endSurah: 39, endAyah: 31, pageStart: 442, pageEnd: 461 },
  { juzNumber: 24, startSurah: 39, startAyah: 32, endSurah: 41, endAyah: 46, pageStart: 462, pageEnd: 481 },
  { juzNumber: 25, startSurah: 41, startAyah: 47, endSurah: 45, endAyah: 37, pageStart: 482, pageEnd: 501 },
  { juzNumber: 26, startSurah: 46, startAyah: 1, endSurah: 51, endAyah: 30, pageStart: 502, pageEnd: 521 },
  { juzNumber: 27, startSurah: 51, startAyah: 31, endSurah: 57, endAyah: 29, pageStart: 522, pageEnd: 541 },
  { juzNumber: 28, startSurah: 58, startAyah: 1, endSurah: 66, endAyah: 12, pageStart: 542, pageEnd: 561 },
  { juzNumber: 29, startSurah: 67, startAyah: 1, endSurah: 77, endAyah: 50, pageStart: 562, pageEnd: 581 },
  { juzNumber: 30, startSurah: 78, startAyah: 1, endSurah: 114, endAyah: 6, pageStart: 582, pageEnd: 604 },
];

export const TOTAL_QURAN_AYAHS = QURAN_SURAHS.reduce((sum, s) => sum + s.ayahCount, 0);

export function getSurahMeta(surahNumber: number): SurahMeta | undefined {
  return QURAN_SURAHS.find((s) => s.surahNumber === surahNumber);
}

/**
 * Exact lookup of Juz number for any (surah, ayah) coordinate based on verified Utsmani boundaries.
 */
export function resolveJuzForAyah(surahNumber: number, ayahNumber: number): number {
  for (const juz of QURAN_JUZ_MAPPINGS) {
    const afterStart =
      surahNumber > juz.startSurah ||
      (surahNumber === juz.startSurah && ayahNumber >= juz.startAyah);
    const beforeEnd =
      surahNumber < juz.endSurah ||
      (surahNumber === juz.endSurah && ayahNumber <= juz.endAyah);
    if (afterStart && beforeEnd) {
      return juz.juzNumber;
    }
  }
  return getSurahMeta(surahNumber)?.juzStart ?? 30;
}

/**
 * Exact count of ayahs between (startSurah, startAyah) and (endSurah, endAyah) inclusive.
 */
export function countAyahsInRange(
  startSurah: number,
  startAyah: number,
  endSurah: number,
  endAyah: number
): number {
  if (startSurah > endSurah) return 0;
  if (startSurah === endSurah) {
    const meta = getSurahMeta(startSurah);
    if (!meta || startAyah < 1 || endAyah < startAyah || endAyah > meta.ayahCount) return 0;
    return endAyah - startAyah + 1;
  }
  let total = 0;
  for (let s = startSurah; s <= endSurah; s++) {
    const meta = getSurahMeta(s);
    if (!meta) return 0;
    if (s === startSurah) {
      total += Math.max(0, meta.ayahCount - startAyah + 1);
    } else if (s === endSurah) {
      total += Math.min(meta.ayahCount, endAyah);
    } else {
      total += meta.ayahCount;
    }
  }
  return total;
}

/**
 * Exact count of ayahs in a Juz (1-30).
 */
export function countAyahsInJuz(juzNumber: number): number {
  const juz = QURAN_JUZ_MAPPINGS.find((j) => j.juzNumber === juzNumber);
  if (!juz) return 0;
  return countAyahsInRange(juz.startSurah, juz.startAyah, juz.endSurah, juz.endAyah);
}

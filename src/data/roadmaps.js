/**
 * DOSYA: src/data/roadmaps.js
 * AMAÇ: Sınav türlerine göre dersleri, derslerin alt konu ağaçlarını (Dropdown için)
 *       ve profildeki esprili öğrenci unvanlarını (sıfır emoji, ikon anahtarlı) barındırır.
 */

export const EXAM_OPTIONS = [
  { id: 'KPSS', label: 'KPSS', desc: 'Genel Yetenek - Genel Kültür & Alan', hasTrack: false },
  { id: 'YKS', label: 'YKS', desc: 'TYT & AYT Üniversite Hazırlık', hasTrack: true },
  { id: 'DGS', label: 'DGS', desc: 'Dikey Geçiş Sınavı', hasTrack: false },
  { id: 'ALES', label: 'ALES', desc: 'Akademik Personel ve Lisansüstü', hasTrack: false },
  { id: 'LGS', label: 'LGS', desc: 'Liseye Geçiş Sistemi', hasTrack: false },
];

export const YKS_TRACKS = [
  { id: 'Sayısal', label: 'Sayısal (MF)', iconName: 'Atom' },
  { id: 'Eşit Ağırlık', label: 'Eşit Ağırlık (TM)', iconName: 'Scale' },
  { id: 'Sözel', label: 'Sözel (TS)', iconName: 'BookOpen' },
  { id: 'Dil', label: 'Yabancı Dil (YDT)', iconName: 'Globe' },
];

// Emoji yerine Lucide ikon isimleriyle eşleşen öğrenci unvanları
export const FUNNY_TITLES = [
  { id: 'coffee', label: 'Kahveyle Hayatta Kalan', iconName: 'Coffee' },
  { id: 'owl', label: 'Gece Baykuşu (02:00 Tayfa)', iconName: 'Moon' },
  { id: 'strategist', label: 'Şıklardan Giden Stratejist', iconName: 'Target' },
  { id: 'miracle', label: 'Son Gün Mucizesi Bekleyen', iconName: 'Flame' },
  { id: 'monster', label: 'Paragraf Canavarı', iconName: 'Brain' },
  { id: 'nap', label: '"5 Dk Uzaniyim" Deyip Uyuyan', iconName: 'BedDouble' },
];

export function generateRoadmap(exam, track = '') {
  const key = exam === 'YKS' ? `YKS-${track}` : exam;

  const curriculumDatabase = {
    'KPSS': [
      {
        id: 'kpss-tarih',
        category: 'Genel Kültür',
        subject: 'Tarih',
        topics: [
          { id: 't1', title: 'İslamiyet Öncesi Türk Tarihi', status: 'done' },
          { id: 't2', title: 'İlk Türk-İslam Devletleri', status: 'studying' },
          { id: 't3', title: 'Türkiye Tarihi (Anadolu Selçuklu)', status: 'todo' },
          { id: 't4', title: 'Osmanlı Kültür ve Medeniyeti', status: 'todo' },
          { id: 't5', title: 'Kurtuluş Savaşı Hazırlık ve Cepheler', status: 'todo' },
          { id: 't6', title: 'Atatürk İlke ve İnkılapları', status: 'todo' },
        ]
      },
      {
        id: 'kpss-turkce',
        category: 'Genel Yetenek',
        subject: 'Türkçe',
        topics: [
          { id: 'tr1', title: 'Sözcükte ve Cümlede Anlam', status: 'done' },
          { id: 'tr2', title: 'Paragrafta Anlam ve Yapı', status: 'studying' },
          { id: 'tr3', title: 'Ses Bilgisi, Yazım Kuralları ve Noktalama', status: 'todo' },
          { id: 'tr4', title: 'Sözcük Türleri ve Cümlenin Ögeleri', status: 'todo' },
          { id: 'tr5', title: 'Sözel Mantık ve Muhakeme', status: 'todo' },
        ]
      },
      {
        id: 'kpss-mat',
        category: 'Genel Yetenek',
        subject: 'Matematik',
        topics: [
          { id: 'm1', title: 'Temel Kavramlar ve Sayı Basamakları', status: 'studying' },
          { id: 'm2', title: 'Bölme - Bölünebilme, EBOB - EKOK', status: 'todo' },
          { id: 'm3', title: 'Rasyonel Sayılar, Üslü ve Köklü İfadeler', status: 'todo' },
          { id: 'm4', title: 'Sayı, Kesir, Yaş ve Yüzde Problemleri', status: 'todo' },
          { id: 'm5', title: 'Sayısal Mantık ve Grafik Yorumlama', status: 'todo' },
        ]
      },
      {
        id: 'kpss-cog',
        category: 'Genel Kültür',
        subject: 'Coğrafya & Vatandaşlık',
        topics: [
          { id: 'c1', title: 'Türkiye\'nin Coğrafi Konumu ve Yer Şekilleri', status: 'todo' },
          { id: 'c2', title: 'Türkiye\'nin İklimi, Bitki Örtüsü ve Nüfusu', status: 'todo' },
          { id: 'c3', title: 'Türkiye\'de Tarım, Hayvancılık ve Madenler', status: 'todo' },
          { id: 'c4', title: '1982 Anayasası ve Temel Haklar', status: 'todo' },
        ]
      }
    ],
    'YKS-Sayısal': [
      {
        id: 'yks-tyt-mat',
        category: 'TYT Temel',
        subject: 'TYT Matematik',
        topics: [
          { id: 'ym1', title: 'Temel Kavramlar ve Sayı Basamakları', status: 'done' },
          { id: 'ym2', title: 'Mutlak Değer, Üslü ve Köklü Sayılar', status: 'studying' },
          { id: 'ym3', title: 'Oran-Orantı ve Rutin Olmayan Problemler', status: 'todo' },
          { id: 'ym4', title: 'Kümeler, Fonksiyonlar ve Polinomlar', status: 'todo' },
        ]
      },
      {
        id: 'yks-ayt-mat',
        category: 'AYT Alan',
        subject: 'AYT Matematik',
        topics: [
          { id: 'am1', title: 'İkinci Dereceden Denklemler ve Parabol', status: 'todo' },
          { id: 'am2', title: 'Trigonometri ve Logaritma', status: 'todo' },
          { id: 'am3', title: 'Diziler, Limit, Türev ve İntegral', status: 'todo' },
        ]
      },
      {
        id: 'yks-fen',
        category: 'TYT & AYT',
        subject: 'Fizik, Kimya, Biyoloji',
        topics: [
          { id: 'f1', title: 'Fizik - Kuvvet, Hareket ve Elektrik', status: 'studying' },
          { id: 'f2', title: 'Kimya - Modern Atom Teorisi ve Organik Kimya', status: 'todo' },
          { id: 'f3', title: 'Biyoloji - İnsan Fizyolojisi (Sistemler)', status: 'todo' },
        ]
      }
    ],
    'YKS-Eşit Ağırlık': [
      {
        id: 'ea-turkce',
        category: 'TYT & AYT',
        subject: 'Türkçe & AYT Edebiyat',
        topics: [
          { id: 'eat1', title: 'TYT Paragraf ve Dil Bilgisi', status: 'studying' },
          { id: 'eat2', title: 'İslamiyet Öncesi ve Divan Edebiyatı', status: 'todo' },
          { id: 'eat3', title: 'Tanzimat, Servetifünun ve Cumhuriyet Edebiyatı', status: 'todo' },
        ]
      },
      {
        id: 'ea-mat',
        category: 'TYT & AYT',
        subject: 'Matematik (TYT - AYT)',
        topics: [
          { id: 'eam1', title: 'TYT İlk 12 Konu ve Problemler', status: 'studying' },
          { id: 'eam2', title: 'Fonksiyonlar, Polinomlar ve Logaritma', status: 'todo' },
          { id: 'eam3', title: 'Limit, Türev ve İntegral', status: 'todo' },
        ]
      }
    ],
    'YKS-Sözel': [
      {
        id: 'soz-edebiyat',
        category: 'AYT Alan',
        subject: 'Türk Dili ve Edebiyatı',
        topics: [
          { id: 'se1', title: 'Şiir Bilgisi ve Edebi Sanatlar', status: 'studying' },
          { id: 'se2', title: 'Halk Edebiyatı ve Divan Edebiyatı', status: 'todo' },
          { id: 'se3', title: 'Milli Edebiyat ve Cumhuriyet Dönemi', status: 'todo' },
        ]
      },
      {
        id: 'soz-tarih',
        category: 'AYT Alan',
        subject: 'Tarih-1 ve Tarih-2',
        topics: [
          { id: 'st1', title: 'İlk ve Orta Çağlarda Türk Dünyası', status: 'todo' },
          { id: 'st2', title: 'Osmanlı Devleti Siyasi Tarihi', status: 'todo' },
          { id: 'st3', title: 'Çağdaş Türk ve Dünya Tarihi', status: 'todo' },
        ]
      }
    ],
    'YKS-Dil': [
      {
        id: 'ydt-ing',
        category: 'YDT Alan',
        subject: 'İngilizce Dil Bilgisi & Okuma',
        topics: [
          { id: 'yd1', title: 'Tenses, Modals & Passive Voice', status: 'studying' },
          { id: 'yd2', title: 'Relative, Noun & Adverbial Clauses', status: 'todo' },
          { id: 'yd3', title: 'Reading Comprehension & Cloze Test', status: 'todo' },
        ]
      }
    ],
    'DGS': [
      {
        id: 'dgs-mat',
        category: 'Sayısal Bölüm',
        subject: 'Matematik & Sayısal Mantık',
        topics: [
          { id: 'dm1', title: 'Temel Kavramlar, Bölme-Bölünebilme', status: 'studying' },
          { id: 'dm2', title: 'Problemler (Yaş, Yüzde, Hız, Karışım)', status: 'todo' },
          { id: 'dm3', title: 'Sayısal Mantık ve Şekil Yeteneği', status: 'todo' },
        ]
      },
      {
        id: 'dgs-tur',
        category: 'Sözel Bölüm',
        subject: 'Türkçe & Sözel Mantık',
        topics: [
          { id: 'dt1', title: 'Paragrafta Anlam ve Anlatım Biçimleri', status: 'studying' },
          { id: 'dt2', title: 'Sözel Mantık Sıralama ve Eşleştirme', status: 'todo' },
        ]
      }
    ],
    'ALES': [
      {
        id: 'ales-soz',
        category: 'Sözel Yetenek',
        subject: 'Akademik Türkçe & Sözel Mantık',
        topics: [
          { id: 'as1', title: 'Çoklu Paragraf Soruları ve Kesin Yargı', status: 'studying' },
          { id: 'as2', title: 'İleri Düzey Sözel Mantık', status: 'todo' },
        ]
      },
      {
        id: 'ales-say',
        category: 'Sayısal Yetenek',
        subject: 'Matematik & Sayısal Mantık',
        topics: [
          { id: 'ay1', title: 'Denklem Kurma ve Tablo-Grafik Yorumlama', status: 'studying' },
          { id: 'ay2', title: 'Permütasyon, Kombinasyon, Olasılık', status: 'todo' },
        ]
      }
    ],
    'LGS': [
      {
        id: 'lgs-mat',
        category: 'Sayısal Bölüm',
        subject: 'Matematik',
        topics: [
          { id: 'lm1', title: 'Çarpanlar ve Katlar, Üslü İfadeler', status: 'done' },
          { id: 'lm2', title: 'Kareköklü İfadeler ve Veri Analizi', status: 'studying' },
          { id: 'lm3', title: 'Cebirsel İfadeler, Doğrusal Denklemler ve Eşitsizlikler', status: 'todo' },
        ]
      },
      {
        id: 'lgs-tur',
        category: 'Sözel Bölüm',
        subject: 'Türkçe & Fen Bilimleri',
        topics: [
          { id: 'lt1', title: 'Fiilimsiler, Cümlenin Ögeleri ve Sözel Mantık', status: 'studying' },
          { id: 'lt2', title: 'Mevsimler ve İklim, DNA ve Genetik Kod', status: 'todo' },
        ]
      }
    ]
  };

  return curriculumDatabase[key] || curriculumDatabase['KPSS'];
}
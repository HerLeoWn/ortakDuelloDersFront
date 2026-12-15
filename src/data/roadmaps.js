/**
 * DOSYA: src/data/roadmaps.js
 * AMAÇ: Sınav seçeneklerini, YKS alanlarını, sıfır emojili öğrenci unvanlarını ve
 *       Oturum (TYT/AYT/GY/GK) -> Ders -> Alt Konular hiyerarşisindeki yedek müfredatı tutar.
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

export const FUNNY_TITLES = [
  { id: 'coffee', label: 'Kahveyle Hayatta Kalan', iconName: 'Coffee' },
  { id: 'owl', label: 'Gece Baykuşu (02:00 Tayfa)', iconName: 'Moon' },
  { id: 'strategist', label: 'Şıklardan Giden Stratejist', iconName: 'Target' },
  { id: 'miracle', label: 'Son Gün Mucizesi Bekleyen', iconName: 'Flame' },
  { id: 'monster', label: 'Paragraf Canavarı', iconName: 'Brain' },
  { id: 'nap', label: '"5 Dk Uzaniyim" Deyip Uyuyan', iconName: 'BedDouble' },
];

const TYT_COMMON_COURSES = [
  {
    id: 'tyt-turkce',
    category: 'TYT',
    subject: 'Türkçe',
    topics: [
      { id: 'tyt-tr-1', title: 'Sözcükte Anlam', status: 'todo' },
      { id: 'tyt-tr-2', title: 'Cümlede Anlam', status: 'todo' },
      { id: 'tyt-tr-3', title: 'Paragrafta Anlam ve Yapı', status: 'todo' },
      { id: 'tyt-tr-4', title: 'Ses Bilgisi', status: 'todo' },
      { id: 'tyt-tr-5', title: 'Yazım Kuralları', status: 'todo' },
      { id: 'tyt-tr-6', title: 'Noktalama İşaretleri', status: 'todo' },
      { id: 'tyt-tr-7', title: 'Sözcükte Yapı ve Ekler', status: 'todo' },
      { id: 'tyt-tr-8', title: 'Sözcük Türleri (İsim, Sıfat, Zamir, Zarf, Fiil)', status: 'todo' },
      { id: 'tyt-tr-9', title: 'Cümlenin Ögeleri ve Cümle Türleri', status: 'todo' },
      { id: 'tyt-tr-10', title: 'Anlatım Bozuklukları', status: 'todo' },
    ]
  },
  {
    id: 'tyt-matematik',
    category: 'TYT',
    subject: 'Matematik',
    topics: [
      { id: 'tyt-m-1', title: 'Temel Kavramlar', status: 'todo' },
      { id: 'tyt-m-2', title: 'Sayı Basamakları ve Bölme-Bölünebilme', status: 'todo' },
      { id: 'tyt-m-3', title: 'EBOB - EKOK ve Rasyonel Sayılar', status: 'todo' },
      { id: 'tyt-m-4', title: 'Basit Eşitsizlikler ve Mutlak Değer', status: 'todo' },
      { id: 'tyt-m-5', title: 'Üslü Sayılar', status: 'todo' },
      { id: 'tyt-m-6', title: 'Köklü Sayılar', status: 'todo' },
      { id: 'tyt-m-7', title: 'Çarpanlara Ayırma ve Oran-Orantı', status: 'todo' },
      { id: 'tyt-m-8', title: 'Problemler (Sayı, Kesir, Yaş, Yüzde, Hız, Karışım)', status: 'todo' },
      { id: 'tyt-m-9', title: 'Kümeler, Fonksiyonlar ve Polinomlar', status: 'todo' },
      { id: 'tyt-m-10', title: 'Permütasyon, Kombinasyon, Olasılık ve Veri', status: 'todo' },
    ]
  },
  {
    id: 'tyt-fizik',
    category: 'TYT',
    subject: 'Fizik',
    topics: [
      { id: 'tyt-f-1', title: 'Fizik Bilimine Giriş ve Madde Özellikleri', status: 'todo' },
      { id: 'tyt-f-2', title: 'Hareket ve Kuvvet (Newton Yasaları)', status: 'todo' },
      { id: 'tyt-f-3', title: 'İş, Güç, Enerji ve Isı-Sıcaklık', status: 'todo' },
      { id: 'tyt-f-4', title: 'Elektrostatik ve Elektrik Akımı', status: 'todo' },
      { id: 'tyt-f-5', title: 'Basınç ve Kaldırma Kuvveti', status: 'todo' },
      { id: 'tyt-f-6', title: 'Dalgalar ve Optik', status: 'todo' },
    ]
  },
  {
    id: 'tyt-kimya',
    category: 'TYT',
    subject: 'Kimya',
    topics: [
      { id: 'tyt-k-1', title: 'Kimya Bilimi ve Atom Modelleri', status: 'todo' },
      { id: 'tyt-k-2', title: 'Periyodik Sistem ve Kimyasal Türler Arası Etkileşimler', status: 'todo' },
      { id: 'tyt-k-3', title: 'Maddenin Halleri ve Doğa-Kimya', status: 'todo' },
      { id: 'tyt-k-4', title: 'Kimyanın Temel Kanunları ve Mol Kavramı', status: 'todo' },
      { id: 'tyt-k-5', title: 'Karışımlar, Asitler-Bazlar-Tuzlar ve Kimya Her Yerde', status: 'todo' },
    ]
  },
  {
    id: 'tyt-biyoloji',
    category: 'TYT',
    subject: 'Biyoloji',
    topics: [
      { id: 'tyt-b-1', title: 'Yaşam Bilimi Biyoloji ve Canlıların Ortak Özellikleri', status: 'todo' },
      { id: 'tyt-b-2', title: 'Hücre ve Organeller', status: 'todo' },
      { id: 'tyt-b-3', title: 'Canlıların Sınıflandırılması', status: 'todo' },
      { id: 'tyt-b-4', title: 'Hücre Bölünmeleri (Mitoz ve Mayoz)', status: 'todo' },
      { id: 'tyt-b-5', title: 'Kalıtım ve Ekosistem Ekolojisi', status: 'todo' },
    ]
  },
  {
    id: 'tyt-tarih',
    category: 'TYT',
    subject: 'Tarih',
    topics: [
      { id: 'tyt-tar-1', title: 'Tarih ve Zaman & İlk Çağ Uygarlıkları', status: 'todo' },
      { id: 'tyt-tar-2', title: 'İlk Türk Devletleri ve İslam Tarihi', status: 'todo' },
      { id: 'tyt-tar-3', title: 'Türk-İslam Devletleri ve Türkiye Tarihi', status: 'todo' },
      { id: 'tyt-tar-4', title: 'Osmanlı Devleti Kuruluş, Yükselme ve Kültür-Medeniyet', status: 'todo' },
      { id: 'tyt-tar-5', title: 'Milli Mücadele ve Atatürk İlke-İnkılapları', status: 'todo' },
    ]
  },
  {
    id: 'tyt-cografya',
    category: 'TYT',
    subject: 'Coğrafya',
    topics: [
      { id: 'tyt-cog-1', title: 'Doğa ve İnsan & Dünya\'nın Şekli ve Hareketleri', status: 'todo' },
      { id: 'tyt-cog-2', title: 'Coğrafi Konum ve Harita Bilgisi', status: 'todo' },
      { id: 'tyt-cog-3', title: 'İklim Bilgisi ve Türkiye\'nin İklimi', status: 'todo' },
      { id: 'tyt-cog-4', title: 'İç ve Dış Kuvvetler, Nüfus ve Yerleşme', status: 'todo' },
      { id: 'tyt-cog-5', title: 'Bölgeler ve Doğal Afetler', status: 'todo' },
    ]
  },
  {
    id: 'tyt-felsefe',
    category: 'TYT',
    subject: 'Felsefe',
    topics: [
      { id: 'tyt-fel-1', title: 'Felsefeye Giriş ve Bilgi Felsefesi', status: 'todo' },
      { id: 'tyt-fel-2', title: 'Varlık, Ahlak, Sanat, Din ve Siyaset Felsefesi', status: 'todo' },
      { id: 'tyt-fel-3', title: 'MÖ 6. YY - MS 15. YY ve 15-19. YY Felsefesi', status: 'todo' },
    ]
  },
  {
    id: 'tyt-din',
    category: 'TYT',
    subject: 'Din Kültürü ve Ahlak Bilgisi',
    topics: [
      { id: 'tyt-din-1', title: 'Bilgi ve İnanç & İslam ve İbadet', status: 'todo' },
      { id: 'tyt-din-2', title: 'Ahlak ve Değerler & Hz. Muhammed ve Gençlik', status: 'todo' },
      { id: 'tyt-din-3', title: 'Din ve Hayat & İslam Düşüncesinde Yorumlar', status: 'todo' },
    ]
  }
];

export function generateRoadmap(exam, track = '') {
  const key = exam === 'YKS' ? `YKS-${track}` : exam;

  const templates = {
    'YKS-Sayısal': [
      ...TYT_COMMON_COURSES,
      {
        id: 'ayt-matematik',
        category: 'AYT',
        subject: 'AYT Matematik',
        topics: [
          { id: 'ayt-m-1', title: 'Polinomlar ve İkinci Dereceden Denklemler', status: 'todo' },
          { id: 'ayt-m-2', title: 'Parabol ve Eşitsizlikler', status: 'todo' },
          { id: 'ayt-m-3', title: 'Trigonometri', status: 'todo' },
          { id: 'ayt-m-4', title: 'Logaritma ve Diziler', status: 'todo' },
          { id: 'ayt-m-5', title: 'Limit ve Süreklilik', status: 'todo' },
          { id: 'ayt-m-6', title: 'Türev ve Uygulamaları', status: 'todo' },
          { id: 'ayt-m-7', title: 'İntegral ve Alan Hesabı', status: 'todo' },
        ]
      },
      {
        id: 'ayt-fizik',
        category: 'AYT',
        subject: 'AYT Fizik',
        topics: [
          { id: 'ayt-f-1', title: 'Vektörler, Bağıl Hareket ve Newton Hareket Yasaları', status: 'todo' },
          { id: 'ayt-f-2', title: 'Atışlar, İtme ve Çizgisel Momentum', status: 'todo' },
          { id: 'ayt-f-3', title: 'Tork, Denge ve Kütle Merkezi', status: 'todo' },
          { id: 'ayt-f-4', title: 'Elektrik Alan, Potansiyel ve Manyetizma', status: 'todo' },
          { id: 'ayt-f-5', title: 'Çembersel Hareket ve Basit Harmonik Hareket', status: 'todo' },
          { id: 'ayt-f-6', title: 'Dalga Mekaniği ve Modern Fizik', status: 'todo' },
        ]
      },
      {
        id: 'ayt-kimya',
        category: 'AYT',
        subject: 'AYT Kimya',
        topics: [
          { id: 'ayt-k-1', title: 'Modern Atom Teorisi ve Gazlar', status: 'todo' },
          { id: 'ayt-k-2', title: 'Sıvı Çözeltiler ve Kimyasal Tepkimelerde Enerji', status: 'todo' },
          { id: 'ayt-k-3', title: 'Kimyasal Tepkimelerde Hız ve Denge', status: 'todo' },
          { id: 'ayt-k-4', title: 'Kimya ve Elektrik (Elektrokimya)', status: 'todo' },
          { id: 'ayt-k-5', title: 'Karbon Kimyasına Giriş ve Organik Kimya', status: 'todo' },
        ]
      },
      {
        id: 'ayt-biyoloji',
        category: 'AYT',
        subject: 'AYT Biyoloji',
        topics: [
          { id: 'ayt-b-1', title: 'Sinir, Endokrin ve Duyu Organları', status: 'todo' },
          { id: 'ayt-b-2', title: 'Destek-Hareket, Sindirim, Dolaşım ve Solunum Sistemleri', status: 'todo' },
          { id: 'ayt-b-3', title: 'Üriner ve Üreme Sistemleri', status: 'todo' },
          { id: 'ayt-b-4', title: 'Komünite ve Popülasyon Ekolojisi', status: 'todo' },
          { id: 'ayt-b-5', title: 'Genden Proteine, Fotosentez ve Hücresel Solunum', status: 'todo' },
        ]
      }
    ],
    'YKS-Eşit Ağırlık': [
      ...TYT_COMMON_COURSES,
      {
        id: 'ayt-edebiyat',
        category: 'AYT',
        subject: 'Türk Dili ve Edebiyatı',
        topics: [
          { id: 'ayt-ed-1', title: 'Şiir Bilgisi ve Söz Sanatları', status: 'todo' },
          { id: 'ayt-ed-2', title: 'İslamiyet Öncesi ve Geçiş Dönemi Edebiyatı', status: 'todo' },
          { id: 'ayt-ed-3', title: 'Halk Edebiyatı ve Divan Edebiyatı', status: 'todo' },
          { id: 'ayt-ed-4', title: 'Tanzimat, Servetifünun ve Fecriati Edebiyatı', status: 'todo' },
          { id: 'ayt-ed-5', title: 'Milli Edebiyat ve Cumhuriyet Dönemi Edebiyatı', status: 'todo' },
        ]
      },
      {
        id: 'ayt-matematik-ea',
        category: 'AYT',
        subject: 'AYT Matematik',
        topics: [
          { id: 'ayt-mea-1', title: 'Polinomlar, Parabol ve İkinci Dereceden Denklemler', status: 'todo' },
          { id: 'ayt-mea-2', title: 'Trigonometri, Logaritma ve Diziler', status: 'todo' },
          { id: 'ayt-mea-3', title: 'Limit, Türev ve İntegral', status: 'todo' },
        ]
      },
      {
        id: 'ayt-tarih1',
        category: 'AYT',
        subject: 'Tarih-1',
        topics: [
          { id: 'ayt-t1-1', title: 'İlk ve Orta Çağlarda Türk Dünyası', status: 'todo' },
          { id: 'ayt-t1-2', title: 'Osmanlı Devleti Siyasi ve Kültür Tarihi', status: 'todo' },
          { id: 'ayt-t1-3', title: 'Milli Mücadele ve Atatürk İnkılapları', status: 'todo' },
        ]
      },
      {
        id: 'ayt-cografya1',
        category: 'AYT',
        subject: 'Coğrafya-1',
        topics: [
          { id: 'ayt-c1-1', title: 'Ekosistem ve Biyoçeşitlilik', status: 'todo' },
          { id: 'ayt-c1-2', title: 'Türkiye\'de Nüfus, Yerleşme ve Ekonomik Faaliyetler', status: 'todo' },
        ]
      }
    ],
    'YKS-Sözel': [
      ...TYT_COMMON_COURSES,
      {
        id: 'ayt-edebiyat-soz',
        category: 'AYT',
        subject: 'Türk Dili ve Edebiyatı',
        topics: [
          { id: 'soz-ed-1', title: 'Şiir Bilgisi, Halk ve Divan Edebiyatı', status: 'todo' },
          { id: 'soz-ed-2', title: 'Tanzimat, Servetifünun, Milli ve Cumhuriyet Edebiyatı', status: 'todo' },
        ]
      },
      {
        id: 'ayt-tarih-soz',
        category: 'AYT',
        subject: 'Tarih-1 ve Tarih-2',
        topics: [
          { id: 'soz-tar-1', title: 'İslam Tarihi ve Türk-İslam Devletleri', status: 'todo' },
          { id: 'soz-tar-2', title: 'Osmanlı Tarihi ve Çağdaş Türk-Dünya Tarihi', status: 'todo' },
        ]
      }
    ],
    'YKS-Dil': [
      ...TYT_COMMON_COURSES,
      {
        id: 'ydt-ingilizce',
        category: 'YDT',
        subject: 'İngilizce (YDT)',
        topics: [
          { id: 'ydt-1', title: 'Tenses, Modals & Active-Passive', status: 'todo' },
          { id: 'ydt-2', title: 'Relative, Noun & Adverbial Clauses', status: 'todo' },
          { id: 'ydt-3', title: 'Cloze Test, Reading Comprehension & Translation', status: 'todo' },
        ]
      }
    ],
    'KPSS': [
      {
        id: 'kpss-turkce',
        category: 'Genel Yetenek',
        subject: 'Türkçe',
        topics: [
          { id: 'kp-tr-1', title: 'Sözcükte ve Cümlede Anlam', status: 'todo' },
          { id: 'kp-tr-2', title: 'Paragrafta Anlam ve Yapı', status: 'todo' },
          { id: 'kp-tr-3', title: 'Ses Bilgisi, Yazım Kuralları ve Noktalama', status: 'todo' },
          { id: 'kp-tr-4', title: 'Sözcük Türleri, Cümlenin Ögeleri ve Anlatım Bozuklukları', status: 'todo' },
          { id: 'kp-tr-5', title: 'Sözel Mantık ve Muhakeme', status: 'todo' },
        ]
      },
      {
        id: 'kpss-mat',
        category: 'Genel Yetenek',
        subject: 'Matematik & Geometri',
        topics: [
          { id: 'kp-m-1', title: 'Temel Kavramlar, Bölme-Bölünebilme, EBOB-EKOK', status: 'todo' },
          { id: 'kp-m-2', title: 'Rasyonel, Üslü, Köklü Sayılar ve Mutlak Değer', status: 'todo' },
          { id: 'kp-m-3', title: 'Problemler (Sayı, Kesir, Yaş, Yüzde, Kar-Zarar, Hız)', status: 'todo' },
          { id: 'kp-m-4', title: 'Sayısal Mantık, Tablo-Grafik ve Temel Geometri', status: 'todo' },
        ]
      },
      {
        id: 'kpss-tarih',
        category: 'Genel Kültür',
        subject: 'Tarih',
        topics: [
          { id: 'kp-tar-1', title: 'İslamiyet Öncesi ve İlk Türk-İslam Devletleri', status: 'todo' },
          { id: 'kp-tar-2', title: 'Osmanlı Devleti Kültür-Medeniyet ve Siyasi Tarihi', status: 'todo' },
          { id: 'kp-tar-3', title: 'Kurtuluş Savaşı Hazırlık, Cepheler ve İnkılap Tarihi', status: 'todo' },
          { id: 'kp-tar-4', title: 'Çağdaş Türk ve Dünya Tarihi', status: 'todo' },
        ]
      },
      {
        id: 'kpss-cografya',
        category: 'Genel Kültür',
        subject: 'Coğrafya',
        topics: [
          { id: 'kp-cog-1', title: 'Türkiye\'nin Coğrafi Konumu ve Yer Şekilleri', status: 'todo' },
          { id: 'kp-cog-2', title: 'Türkiye\'nin İklimi, Bitki Örtüsü, Toprak ve Nüfusu', status: 'todo' },
          { id: 'kp-cog-3', title: 'Türkiye\'de Tarım, Hayvancılık, Madenler ve Ulaşım', status: 'todo' },
        ]
      },
      {
        id: 'kpss-vatandaslik',
        category: 'Genel Kültür',
        subject: 'Vatandaşlık & Güncel Bilgiler',
        topics: [
          { id: 'kp-vat-1', title: 'Hukukun Temel Kavramları ve Anayasa Tarihi', status: 'todo' },
          { id: 'kp-vat-2', title: '1982 Anayasası (Yasama, Yürütme, Yargı) ve İdare Hukuku', status: 'todo' },
        ]
      }
    ],
    'DGS': [
      {
        id: 'dgs-turkce',
        category: 'Sözel Bölüm',
        subject: 'Türkçe & Sözel Mantık',
        topics: [
          { id: 'dgs-tr-1', title: 'Sözcükte ve Cümlede Anlam', status: 'todo' },
          { id: 'dgs-tr-2', title: 'Paragraf ve Anlatım Biçimleri', status: 'todo' },
          { id: 'dgs-tr-3', title: 'Sözel Mantık Sıralama ve Eşleştirme', status: 'todo' },
        ]
      },
      {
        id: 'dgs-mat',
        category: 'Sayısal Bölüm',
        subject: 'Matematik & Sayısal Mantık',
        topics: [
          { id: 'dgs-m-1', title: 'Temel Kavramlar, Üslü-Köklü Sayılar, Mutlak Değer', status: 'todo' },
          { id: 'dgs-m-2', title: 'Problemler ve Sayısal Mantık', status: 'todo' },
        ]
      }
    ],
    'ALES': [
      {
        id: 'ales-sozel',
        category: 'Sözel Yetenek',
        subject: 'Türkçe & Sözel Mantık',
        topics: [
          { id: 'al-s-1', title: 'Paragrafta Kesin Yargı ve Çoklu Paragraf Soruları', status: 'todo' },
          { id: 'al-s-2', title: 'İleri Düzey Sözel Mantık Tabloları', status: 'todo' },
        ]
      },
      {
        id: 'ales-sayisal',
        category: 'Sayısal Yetenek',
        subject: 'Matematik & Sayısal Mantık',
        topics: [
          { id: 'al-m-1', title: 'Denklem Kurma, Problemler ve Grafik Yorumlama', status: 'todo' },
          { id: 'al-m-2', title: 'Sayısal Mantık ve Olasılık', status: 'todo' },
        ]
      }
    ],
    'LGS': [
      {
        id: 'lgs-turkce',
        category: 'Sözel Bölüm',
        subject: 'Türkçe',
        topics: [
          { id: 'lgs-tr-1', title: 'Fiilimsiler, Cümlenin Ögeleri ve Fiilde Çatı', status: 'todo' },
          { id: 'lgs-tr-2', title: 'Paragraf, Görsel Okuma ve Sözel Mantık', status: 'todo' },
        ]
      },
      {
        id: 'lgs-mat',
        category: 'Sayısal Bölüm',
        subject: 'Matematik',
        topics: [
          { id: 'lgs-m-1', title: 'Çarpanlar ve Katlar, Üslü ve Kareköklü İfadeler', status: 'todo' },
          { id: 'lgs-m-2', title: 'Cebirsel İfadeler, Doğrusal Denklemler ve Eşitsizlikler', status: 'todo' },
        ]
      },
      {
        id: 'lgs-fen',
        category: 'Sayısal Bölüm',
        subject: 'Fen Bilimleri',
        topics: [
          { id: 'lgs-f-1', title: 'Mevsimler ve İklim & DNA ve Genetik Kod', status: 'todo' },
          { id: 'lgs-f-2', title: 'Basınç, Madde ve Endüstri, Basit Makineler', status: 'todo' },
        ]
      }
    ]
  };

  return templates[key] || templates['KPSS'];
}
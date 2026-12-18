import React from 'react';
import { motion } from 'framer-motion';
import BrandLogo from './ui/BrandLogo';
import {
  Download, ArrowRight, Swords, Sparkles, BarChart3,
  Timer, PenTool, ShieldCheck, Monitor, Globe, CheckCircle2
} from 'lucide-react';

// .exe indirme bağlantını buradan tek satırda güncelleyebilirsin (ör: GitHub Releases linki)
const DOWNLOAD_URL = 'https://github.com/HerLeoWn/ortakDuelloDersFront/releases/latest/download/Lumen-Setup.exe';
const APP_VERSION = 'v1.0.0';

const FEATURES = [
  {
    icon: Swords,
    title: 'Canlı Soru Düellosu',
    desc: 'Arkadaşlarınla aynı odaya katıl, gerçek zamanlı soru çöz ve skorları anlık takip et.',
    color: 'text-indigo-400',
    bg: 'bg-indigo-500/10 border-indigo-500/20'
  },
  {
    icon: PenTool,
    title: 'Ortak Tuval & Notlar',
    desc: 'Soruları birlikte çizerek anlat, notlarını düzenli tut ve konu tekrarlarını hızlandır.',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/20'
  },
  {
    icon: BarChart3,
    title: 'Deneme & Net Analizi',
    desc: 'Denemelerini kaydet, zayıf derslerini otomatik gör ve haftalık gelişimini izle.',
    color: 'text-sky-400',
    bg: 'bg-sky-500/10 border-sky-500/20'
  },
  {
    icon: Sparkles,
    title: 'Kişisel Yol Haritası',
    desc: 'Hedef sınavına göre çalışma planı çıkar ve ilerlemeni tek ekrandan yönet.',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/20'
  },
  {
    icon: Timer,
    title: 'Odaklanma (Pomodoro)',
    desc: 'Dağılmadan çalışmak için zamanlayıcı ile ders ve mola bloklarını düzenle.',
    color: 'text-rose-400',
    bg: 'bg-rose-500/10 border-rose-500/20'
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }
  })
};

export default function LandingPage({ onOpenAuth }) {
  return (
    <div className="min-h-screen bg-[#0b0d12] text-slate-200 selection:bg-indigo-500/30">
      {/* ÜST MENÜ */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#0b0d12]/80 backdrop-blur-xl"
      >
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={34} />
            <span className="text-lg font-bold tracking-tight text-white">Lumen</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-400">
            <a href="#ozellikler" className="hover:text-white transition">Özellikler</a>
            <a href="#indir" className="hover:text-white transition">İndir</a>
            <a href="#nasil-calisir" className="hover:text-white transition">Nasıl Çalışır?</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white transition"
            >
              Giriş Yap
            </button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onOpenAuth('register')}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-lg shadow-indigo-600/20"
            >
              Ücretsiz Başla
            </motion.button>
          </div>
        </div>
      </motion.header>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[360px] bg-indigo-600/15 blur-[130px] pointer-events-none" />
        <div className="absolute top-10 right-1/4 w-[320px] h-[260px] bg-emerald-500/10 blur-[110px] pointer-events-none" />

        <div className="max-w-5xl mx-auto px-5 pt-20 pb-16 md:pt-28 md:pb-24 text-center relative">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0.05}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] font-medium text-indigo-300 mb-6"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{APP_VERSION} • Masaüstü & Web</span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0.12}
            className="text-4xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.1] max-w-3xl mx-auto"
          >
            Birlikte çalış,{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-sky-300 to-emerald-400 bg-clip-text text-transparent">
              canlı düelloyla
            </span>{' '}
            öne geç.
          </motion.h1>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0.2}
            className="mt-5 text-sm md:text-base text-slate-400 max-w-xl mx-auto leading-relaxed"
          >
            Lumen; ortak soru çözümü, anlık düello, deneme analizi ve kişisel yol haritasını tek bir sade masaüstü ve web deneyiminde buluşturur.
          </motion.p>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0.28}
            className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3"
          >
            <motion.a
              href={DOWNLOAD_URL}
              download="Lumen-Setup.exe"
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.97 }}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition shadow-xl shadow-indigo-600/25"
            >
              <Download className="w-4 h-4" />
              <span>Windows için İndir (.exe)</span>
            </motion.a>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onOpenAuth('register')}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-[#12151c] hover:bg-[#191d27] border border-white/[0.1] text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition"
            >
              <Globe className="w-4 h-4 text-emerald-400" />
              <span>Tarayıcıda Aç</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </motion.button>
          </motion.div>

          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={0.35}
            className="mt-4 text-[11px] text-slate-500"
          >
            Windows 10/11 (64-bit) uyumlu • Ücretsiz hesap
          </motion.p>
        </div>
      </section>

      {/* ÖZELLİKLER */}
      <section id="ozellikler" className="max-w-6xl mx-auto px-5 py-16">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          className="text-center mb-12"
        >
          <h2 className="text-2xl md:text-3xl font-bold text-white">Çalışma düzenin için gereken her şey</h2>
          <p className="text-sm text-slate-400 mt-2">Sade arayüz, hızlı akış ve gerçek zamanlı senkronizasyon.</p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f, index) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                custom={index * 0.07}
                whileHover={{ y: -4 }}
                className="p-6 rounded-2xl bg-[#12151c] border border-white/[0.06] hover:border-white/[0.14] transition-colors"
              >
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-4 ${f.bg}`}>
                  <Icon className={`w-5 h-5 ${f.color}`} />
                </div>
                <h3 className="text-base font-semibold text-white mb-1.5">{f.title}</h3>
                <p className="text-xs leading-relaxed text-slate-400">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* NASIL ÇALIŞIR */}
      <section id="nasil-calisir" className="max-w-5xl mx-auto px-5 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { step: '01', title: 'Hesabını Oluştur', desc: 'E-posta adresinle kayıt ol ve gelen 6 haneli kodla saniyeler içinde doğrula.' },
            { step: '02', title: 'Hedefini Seç', desc: 'Sınavını ve alanını belirle; kişisel yol haritan ve deneme analizlerin hazır olsun.' },
            { step: '03', title: 'İndir veya Başla', desc: 'Masaüstü uygulamasını kur ya da doğrudan tarayıcıdan arkadaşlarınla düelloya gir.' }
          ].map((item, index) => (
            <motion.div
              key={item.step}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              custom={index * 0.09}
              whileHover={{ y: -3 }}
              className="p-6 rounded-2xl bg-[#12151c]/70 border border-white/[0.06] hover:border-white/[0.12] transition-colors"
            >
              <div className="text-xs font-mono font-bold text-indigo-400 mb-2">{item.step}</div>
              <h3 className="text-sm font-semibold text-white mb-1.5">{item.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* İNDİRME MERKEZİ */}
      <section id="indir" className="max-w-6xl mx-auto px-5 py-16">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-8"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <span className="text-white font-semibold">Lumen</span>
            <span>/</span>
            <span>İndirme Merkezi</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-medium text-emerald-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Canlı Sürüm: {APP_VERSION}</span>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            custom={0.05}
            className="relative overflow-hidden rounded-3xl bg-[#12151c] border border-white/[0.08] p-7 md:p-8 flex flex-col justify-between"
          >
            <div className="absolute -top-24 -left-24 w-64 h-64 rounded-full bg-indigo-600/15 blur-[90px] pointer-events-none" />
            <div className="relative space-y-5">
              <div className="flex items-center gap-3">
                <BrandLogo size={42} />
                <div>
                  <div className="text-lg font-bold text-white leading-tight">Lumen</div>
                  <div className="text-xs text-slate-400">Desktop</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] text-slate-200 font-medium">
                  {APP_VERSION} • Windows 10/11 (64-bit)
                </span>
                <span className="px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 font-mono">
                  Lumen-Setup.exe
                </span>
              </div>

              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-white">Lumen'i Masaüstüne İndir</h2>
                <p className="text-xs text-slate-400 mt-1.5">
                  Direkt indirme, hızlı kurulum ve bulut senkronizasyonuyla kesintisiz çalış.
                </p>
              </div>

              <motion.a
                href={DOWNLOAD_URL}
                download="Lumen-Setup.exe"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition shadow-xl shadow-indigo-600/25"
              >
                <Download className="w-4 h-4" />
                <span>Windows için İndir (.exe)</span>
              </motion.a>

              <div className="pt-2 space-y-2.5">
                <div className="text-xs font-semibold text-white">Sürüm Notları ({APP_VERSION})</div>
                <ul className="space-y-2 text-xs text-slate-400">
                  {[
                    'Canlı soru düelloları & ortak çalışma odaları',
                    'Gelişmiş deneme & net analiz grafikleri',
                    'Odaklanma (Pomodoro) & kişisel yol haritası'
                  ].map((note) => (
                    <li key={note} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="relative pt-5 mt-6 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>Lumen Desktop • {APP_VERSION}</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400/90">
                <ShieldCheck className="w-3.5 h-3.5" /> GitHub Releases
              </span>
            </div>
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            custom={0.14}
            className="relative overflow-hidden rounded-3xl bg-[#12151c] border border-white/[0.08] p-7 md:p-8 flex flex-col justify-between"
          >
            <div className="absolute -bottom-24 -right-24 w-64 h-64 rounded-full bg-emerald-500/10 blur-[90px] pointer-events-none" />
            <div className="relative">
              <h3 className="text-xl font-bold text-white">Hızlı Kurulum Rehberi</h3>
              <p className="text-xs text-slate-400 mt-1 mb-6">
                Sadece 3 adımda masaüstünde çalışmaya başla.
              </p>

              <div className="space-y-3">
                {[
                  {
                    step: '01',
                    title: 'İndir',
                    desc: 'Soldaki butona tıklayarak Lumen-Setup.exe dosyasını bilgisayarına indir.',
                    icon: Download
                  },
                  {
                    step: '02',
                    title: 'Çalıştır',
                    desc: 'İndirilen dosyaya çift tıkla; Lumen arka planda birkaç saniyede otomatik kurulur.',
                    icon: Monitor
                  },
                  {
                    step: '03',
                    title: 'Başla',
                    desc: 'Masaüstündeki Lumen ikonuna tıkla; açılış ve güncelleme kontrolünden sonra hemen giriş yap.',
                    icon: Sparkles
                  }
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={item.step}
                      whileHover={{ x: 4 }}
                      transition={{ duration: 0.2 }}
                      className="p-4 rounded-2xl bg-[#0b0d12]/80 border border-white/[0.06] flex items-center gap-4"
                    >
                      <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-xs font-mono font-bold text-indigo-300 shrink-0">
                        {item.step}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-white">{item.title}</div>
                        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{item.desc}</p>
                      </div>
                      <Icon className="w-4 h-4 text-slate-500 shrink-0 hidden sm:block" />
                    </motion.div>
                  );
                })}
              </div>
            </div>

            <div className="relative mt-6 p-3.5 rounded-2xl bg-[#0b0d12]/70 border border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">Kurulum yapmak istemiyor musun?</span>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-1.5 font-semibold text-indigo-400 hover:text-indigo-300 transition"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Tarayıcıda devam et</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ALT BİLGİ */}
      <footer className="border-t border-white/[0.06] py-8">
        <div className="max-w-6xl mx-auto px-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <BrandLogo size={24} />
            <span className="font-semibold text-slate-300">Lumen</span>
            <span>•</span>
            <span>Canlı Ortak Çalışma & Soru Düellosu</span>
          </div>
          <div>© {new Date().getFullYear()} Lumen. Tüm hakları saklıdır.</div>
        </div>
      </footer>
    </div>
  );
}

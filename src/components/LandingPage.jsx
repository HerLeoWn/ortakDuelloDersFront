import React from 'react';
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
  {
    icon: ShieldCheck,
    title: 'Doğrulanmış Güvenli Hesap',
    desc: '6 haneli e-posta doğrulaması ve 2 aşamalı şifre sıfırlama ile hesabın güvende.',
    color: 'text-violet-400',
    bg: 'bg-violet-500/10 border-violet-500/20'
  }
];

export default function LandingPage({ onOpenAuth }) {
  return (
    <div className="min-h-screen bg-[#0b0d12] text-slate-200 selection:bg-indigo-500/30">
      {/* ÜST MENÜ */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#0b0d12]/80 backdrop-blur-xl">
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
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-lg shadow-indigo-600/20"
            >
              Ücretsiz Başla
            </button>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[360px] bg-indigo-600/15 blur-[130px] pointer-events-none" />
        <div className="absolute top-10 right-1/4 w-[320px] h-[260px] bg-emerald-500/10 blur-[110px] pointer-events-none" />

        <div className="max-w-5xl mx-auto px-5 pt-20 pb-16 md:pt-28 md:pb-24 text-center relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] font-medium text-indigo-300 mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>{APP_VERSION} • Masaüstü & Web</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.1] max-w-3xl mx-auto">
            Birlikte çalış,{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-sky-300 to-emerald-400 bg-clip-text text-transparent">
              canlı düelloyla
            </span>{' '}
            öne geç.
          </h1>

          <p className="mt-5 text-sm md:text-base text-slate-400 max-w-xl mx-auto leading-relaxed">
            Lumen; ortak soru çözümü, anlık düello, deneme analizi ve kişisel yol haritasını tek bir sade masaüstü ve web deneyiminde buluşturur.
          </p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={DOWNLOAD_URL}
              download="Lumen-Setup.exe"
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition shadow-xl shadow-indigo-600/25"
            >
              <Download className="w-4 h-4" />
              <span>Windows için İndir (.exe)</span>
            </a>

            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-[#12151c] hover:bg-[#191d27] border border-white/[0.1] text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 transition"
            >
              <Globe className="w-4 h-4 text-emerald-400" />
              <span>Tarayıcıda Aç</span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          <p className="mt-4 text-[11px] text-slate-500">
            Windows 10/11 (64-bit) uyumlu • Ücretsiz hesap
          </p>
        </div>
      </section>

      {/* ÖZELLİKLER */}
      <section id="ozellikler" className="max-w-6xl mx-auto px-5 py-16">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-white">Çalışma düzenin için gereken her şey</h2>
          <p className="text-sm text-slate-400 mt-2">Sade arayüz, hızlı akış ve gerçek zamanlı senkronizasyon.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-6 rounded-2xl bg-[#12151c] border border-white/[0.06] hover:border-white/[0.12] transition"
              >
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-4 ${f.bg}`}>
                  <Icon className={`w-5 h-5 ${f.color}`} />
                </div>
                <h3 className="text-base font-semibold text-white mb-1.5">{f.title}</h3>
                <p className="text-xs leading-relaxed text-slate-400">{f.desc}</p>
              </div>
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
          ].map((item) => (
            <div key={item.step} className="p-6 rounded-2xl bg-[#12151c]/70 border border-white/[0.06]">
              <div className="text-xs font-mono font-bold text-indigo-400 mb-2">{item.step}</div>
              <h3 className="text-sm font-semibold text-white mb-1.5">{item.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* İNDİRME KARTI */}
      <section id="indir" className="max-w-5xl mx-auto px-5 py-16">
        <div className="relative overflow-hidden rounded-3xl bg-[#12151c] border border-white/[0.08] p-8 md:p-12">
          <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-indigo-600/15 blur-[90px] pointer-events-none" />
          <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="space-y-3 max-w-lg">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
                <Monitor className="w-4 h-4" />
                <span>Lumen Desktop • {APP_VERSION}</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white">Lumen'i masaüstüne indir</h2>
              <p className="text-xs md:text-sm text-slate-400 leading-relaxed">
                Özel açılış ekranı, hızlı başlatma ve tam ekran çalışma odağıyla Windows bilgisayarında kesintisiz kullan.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Windows 10/11 (64-bit)</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Bulut senkronizasyonu</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 w-full md:w-auto shrink-0">
              <a
                href={DOWNLOAD_URL}
                target="_blank"
                rel="noreferrer"
                className="px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition shadow-lg shadow-indigo-600/20"
              >
                <Download className="w-4 h-4" />
                <span>İndir (.exe)</span>
              </a>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="px-7 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-200 text-xs font-semibold transition"
              >
                Zaten hesabım var, giriş yap
              </button>
            </div>
          </div>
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

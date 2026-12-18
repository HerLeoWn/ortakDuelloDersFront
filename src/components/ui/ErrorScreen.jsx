import React from 'react';
import { RefreshCw, Home, WifiOff, ServerCrash, SearchX, AlertTriangle } from 'lucide-react';
import BrandLogo from './BrandLogo';

const ERROR_META = {
  404: {
    Icon: SearchX,
    badge: '404 • Sayfa Bulunamadı',
    title: 'Aradığın sayfa burada değil',
    desc: 'Bağlantı değişmiş veya kaldırılmış olabilir. Ana ekrana dönüp çalışmaya devam edebilirsin.'
  },
  502: {
    Icon: ServerCrash,
    badge: '502 • Sunucuya Ulaşılamıyor',
    title: 'Sunucu şu an uyanıyor olabilir',
    desc: 'Bağlantı geçici olarak kesildi. Birkaç saniye bekleyip tekrar denersen büyük ihtimalle düzelir.'
  },
  503: {
    Icon: ServerCrash,
    badge: '503 • Servis Yoğun',
    title: 'Kısa bir bakım veya yoğunluk var',
    desc: 'Sunucu isteği şu an işleyemiyor. Birazdan tekrar deneyebilirsin.'
  },
  500: {
    Icon: AlertTriangle,
    badge: '500 • Beklenmeyen Hata',
    title: 'İşlem sırasında bir sorun çıktı',
    desc: 'Sayfayı yenileyip tekrar dene. Sorun devam ederse ana ekrana dönebilirsin.'
  },
  offline: {
    Icon: WifiOff,
    badge: 'Bağlantı Yok',
    title: 'İnternet bağlantın kopmuş görünüyor',
    desc: 'Çevrimdışı notların güvende. Bağlantı geldiğinde veriler otomatik eşitlenir.'
  }
};

export default function ErrorScreen({
  code = 404,
  title,
  message,
  onRetry,
  onGoHome
}) {
  const meta = ERROR_META[code] || ERROR_META[500];
  const Icon = meta.Icon;

  return (
    <div className="min-h-[80vh] w-full flex items-center justify-center p-6">
      <div className="relative w-full max-w-md bg-[#12151c] border border-white/[0.08] rounded-3xl p-8 text-center shadow-2xl overflow-hidden space-y-6">
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col items-center gap-4">
          <div className="opacity-80">
            <BrandLogo size={38} />
          </div>

          <div className="w-16 h-16 rounded-2xl bg-[#0b0d12] border border-white/10 flex items-center justify-center text-indigo-300 shadow-inner">
            <Icon className="w-7 h-7" />
          </div>

          <span className="text-[11px] font-mono uppercase tracking-wider px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-slate-300">
            {meta.badge}
          </span>
        </div>

        <div className="relative space-y-2">
          <h2 className="text-xl font-semibold text-white">
            {title || meta.title}
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
            {message || meta.desc}
          </p>
        </div>

        <div className="relative flex flex-wrap items-center justify-center gap-2.5 pt-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white text-slate-950 hover:bg-slate-200 px-4 py-2.5 rounded-xl transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Tekrar Dene</span>
            </button>
          )}
          <button
            type="button"
            onClick={onGoHome || (() => { window.location.href = '/'; })}
            className="inline-flex items-center gap-1.5 text-xs font-medium bg-[#0b0d12] hover:bg-white/[0.06] border border-white/10 text-slate-200 px-4 py-2.5 rounded-xl transition"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Ana Ekrana Dön</span>
          </button>
        </div>
      </div>
    </div>
  );
}

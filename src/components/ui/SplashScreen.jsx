import React from 'react';
import BrandLogo from './BrandLogo';

export default function SplashScreen({ message = 'Hazırlanıyor...', leaving = false }) {
  return (
    <div className={`fixed inset-0 z-[100] bg-[#0b0d12] flex flex-col items-center justify-center gap-5 select-none transition-opacity duration-500 ${leaving ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
      {/* Arka Plan Yumuşak Parlama */}
      <div className="relative flex items-center justify-center">
        <div className="absolute w-40 h-40 rounded-full bg-indigo-500/10 blur-3xl animate-pulse" />
        <div className="absolute w-32 h-32 rounded-full bg-emerald-500/10 blur-2xl animate-pulse" />
        <BrandLogo size={112} animated />
      </div>

      <div className="text-center space-y-1.5">
        <h1 className="text-lg font-semibold tracking-tight text-white">
          Biz Çalışıyoruz
        </h1>
        <p className="text-xs text-slate-400 animate-pulse">{message}</p>
      </div>

      {/* İnce Yükleme Çubuğu */}
      <div className="w-40 h-1 rounded-full bg-white/[0.06] overflow-hidden">
        <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 animate-bounce" />
      </div>
    </div>
  );
}

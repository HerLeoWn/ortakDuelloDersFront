import React, { useEffect, useState } from 'react';
import { Sparkles, BookOpenCheck, BrainCircuit, CheckCircle2 } from 'lucide-react';

const DEFAULT_STEPS = [
  'Seçtiğin derse göre konular taranıyor...',
  'Özgün sorular hazırlanıyor...',
  'Şıklar ve doğru cevaplar dengeleniyor...',
  'Deneme kitapçığın son kez kontrol ediliyor...'
];

export default function AiLoadingScreen({
  title = 'AI Deneme Hazırlanıyor',
  subtitle = 'Sınav formatına uygun sorular üretiliyor, lütfen bekleyin.',
  steps = DEFAULT_STEPS
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const stepTimer = setInterval(() => {
      setStepIdx((prev) => (prev + 1 < steps.length ? prev + 1 : prev));
    }, 2800);
    const secTimer = setInterval(() => {
      setElapsed((s) => s + 1);
    }, 1000);
    return () => {
      clearInterval(stepTimer);
      clearInterval(secTimer);
    };
  }, [steps.length]);

  const progress = Math.min(92, 18 + stepIdx * 22 + Math.min(elapsed * 2, 14));

  return (
    <div className="fixed inset-0 z-50 bg-[#0b0d12]/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#161920] border border-indigo-500/35 rounded-3xl p-7 shadow-2xl space-y-6 text-center">
        {/* Animasyonlu Merkez İkon */}
        <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-indigo-500/20" />
          <div className="absolute inset-0 rounded-full border-2 border-t-indigo-400 border-r-rose-400 border-b-transparent border-l-transparent animate-spin" />
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600/30 to-rose-500/30 border border-indigo-400/30 flex items-center justify-center animate-pulse">
            {stepIdx % 2 === 0 ? (
              <BrainCircuit className="w-6 h-6 text-indigo-300" />
            ) : (
              <BookOpenCheck className="w-6 h-6 text-rose-300" />
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{elapsed} sn</span>
          </div>
          <h3 className="text-lg font-bold text-white pt-1">{title}</h3>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>

        {/* İlerleme Çubuğu */}
        <div className="space-y-2">
          <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-rose-500 rounded-full transition-all duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Aşama Listesi */}
        <div className="space-y-2 text-left bg-slate-950/50 border border-slate-800/80 rounded-2xl p-4">
          {steps.map((label, idx) => {
            const done = idx < stepIdx;
            const active = idx === stepIdx;
            return (
              <div
                key={idx}
                className={`flex items-center gap-2.5 text-xs transition-all duration-300 ${
                  done ? 'text-emerald-400' : active ? 'text-white font-medium' : 'text-slate-600'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                ) : (
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ml-0.5 ${
                      active ? 'bg-indigo-400 animate-ping' : 'bg-slate-700'
                    }`}
                  />
                )}
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

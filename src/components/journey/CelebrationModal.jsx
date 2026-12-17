import React, { useEffect } from 'react';
import { Trophy, Sparkles, Flame, X } from 'lucide-react';
import { playNotifyChime } from '../../utils/sound';

const CONFETTI = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${8 + ((i * 17) % 84)}%`,
  delay: `${(i % 6) * 0.12}s`,
  color: ['#10b981', '#6366f1', '#f59e0b', '#f43f5e', '#38bdf8'][i % 5]
}));

export default function CelebrationModal({ dayLabel, streak, newBadge, onClose }) {
  useEffect(() => {
    try { playNotifyChime(); } catch {}
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-sm bg-[#161920] border border-emerald-500/40 rounded-3xl p-7 text-center overflow-hidden shadow-2xl space-y-5">
        {/* Konfeti Parçacıkları */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {CONFETTI.map((c) => (
            <span
              key={c.id}
              className="absolute top-0 w-2 h-2 rounded-full animate-bounce opacity-80"
              style={{
                left: c.left,
                backgroundColor: c.color,
                animationDelay: c.delay,
                animationDuration: '1.4s'
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800 z-10"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative z-10 w-20 h-20 mx-auto rounded-3xl bg-gradient-to-tr from-emerald-500/30 to-amber-500/30 border border-emerald-400/50 flex items-center justify-center animate-pulse">
          <Trophy className="w-10 h-10 text-amber-300" />
        </div>

        <div className="relative z-10 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Günlük Hedef Tamamlandı</span>
          </div>
          <h3 className="text-xl font-bold text-white pt-1">Tebrikler! {dayLabel} Bitti</h3>
          <p className="text-xs text-slate-400">
            Bugünkü tüm görevlerini tamamladın ve bir adım daha hedefe yaklaştın.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-3 text-xs">
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
            <div className="flex items-center justify-center gap-1 text-amber-400 font-bold text-base">
              <Flame className="w-4 h-4" />
              <span>{streak} Gün</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Çalışma Serisi</div>
          </div>
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
            <div className="text-emerald-400 font-bold text-base">+50 XP</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Kazanılan Puan</div>
          </div>
        </div>

        {newBadge && (
          <div className="relative z-10 bg-indigo-500/15 border border-indigo-500/40 rounded-2xl p-3 text-xs">
            <div className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider">Yeni Rozet Açıldı</div>
            <div className="text-sm font-bold text-white mt-0.5">{newBadge}</div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="relative z-10 w-full bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold py-3 rounded-2xl transition"
        >
          Harika, Devam Et
        </button>
      </div>
    </div>
  );
}

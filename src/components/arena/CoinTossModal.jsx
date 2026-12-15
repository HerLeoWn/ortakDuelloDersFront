/**
 * DOSYA: src/components/arena/CoinTossModal.jsx
 * AMAÇ: Sunucu üzerinde Yazı-Tura kurası çeker ve iki ekranda aynı anda sonucu gösterir.
 */

import React, { useState, useEffect } from 'react';
import { socket } from '../../services/socket';
import { Coins, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function CoinTossModal({
  roomId,
  currentUser,
  partnerUser,
  userTopic,
  partnerTopic,
  onCompleteToss
}) {
  const [userSide, setUserSide] = useState('Yazı');
  const [isFlipping, setIsFlipping] = useState(false);
  const [tossResult, setTossResult] = useState(null);

  useEffect(() => {
    const handleResult = (res) => {
      setIsFlipping(true);
      setTimeout(() => {
        setTossResult(res);
        setIsFlipping(false);
      }, 1200);
    };

    socket.on('coin_toss_result', handleResult);
    return () => socket.off('coin_toss_result', handleResult);
  }, []);

  const handleFlipCoin = () => {
    setIsFlipping(true);
    socket.emit('trigger_coin_toss', {
      roomId,
      callerId: currentUser.id,
      callerSide: userSide
    });
  };

  return (
    <div className="bg-[#161920] border border-indigo-500/40 rounded-3xl p-6 md:p-8 max-w-xl mx-auto text-center space-y-6 shadow-2xl">
      <div>
        <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
          Canlı Konu Öncelik Kurası
        </span>
        <h3 className="text-xl font-bold text-white mt-1">Önce Hangi Konuyu Çalışalım?</h3>
        <p className="text-xs text-slate-400 mt-1">
          Kazananın seçtiği ders <strong>1. Tur</strong> olarak hemen başlar, bitince otomatik <strong>2. Tur</strong> açılır.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 text-left">
        <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30">
          <div className="text-[11px] text-indigo-300 font-semibold">{currentUser.name} ({userSide})</div>
          <div className="text-xs font-bold text-white mt-1">{userTopic}</div>
        </div>
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30">
          <div className="text-[11px] text-rose-300 font-semibold">{partnerUser?.name}</div>
          <div className="text-xs font-bold text-white mt-1">{partnerTopic}</div>
        </div>
      </div>

      {!tossResult && (
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-3">
            {['Yazı', 'Tura'].map((side) => (
              <button
                key={side}
                type="button"
                disabled={isFlipping}
                onClick={() => setUserSide(side)}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold border transition ${
                  userSide === side
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                {side} Seç
              </button>
            ))}
          </div>

          <div className="py-3 flex justify-center">
            <div
              className={`w-20 h-20 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 text-slate-950 font-extrabold text-sm flex items-center justify-center shadow-xl border-4 border-amber-200 ${
                isFlipping ? 'animate-spin' : ''
              }`}
            >
              {isFlipping ? <Coins className="w-8 h-8" /> : userSide}
            </div>
          </div>

          <button
            type="button"
            disabled={isFlipping}
            onClick={handleFlipCoin}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isFlipping ? 'Para Havada Dönüyor...' : 'Yazı - Tura At!'}</span>
          </button>
        </div>
      )}

      {tossResult && (
        <div className="space-y-4">
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>Gelen: {tossResult.coinLanded} — Kazanan: {tossResult.winnerName}!</span>
            </div>
            <div className="text-xs text-slate-300 space-y-1">
              <div><strong>1. Tur (Şimdi):</strong> {tossResult.firstTopic}</div>
              <div><strong>2. Tur (Sonra):</strong> {tossResult.secondTopic}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onCompleteToss(tossResult)}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 transition"
          >
            <span>1. Tur ({tossResult.firstTopic}) Soru Yüklemeye Geç</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
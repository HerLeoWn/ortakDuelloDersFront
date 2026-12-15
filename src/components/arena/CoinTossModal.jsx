/**
 * DOSYA: src/components/arena/CoinTossModal.jsx
 * AMAÇ: İki kullanıcının seçtiği konuları canlı gösterir ve Yazı/Tura seçimini
 *       anlık senkronize eder (biri Yazı seçerse diğeri otomatik Tura olur).
 */

import React, { useState, useEffect } from 'react';
import { socket } from '../../services/socket';
import { Coins, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function CoinTossModal({
  roomId,
  roomData,
  currentUser,
  partnerUser,
  userTopic,
  partnerTopic,
  onCompleteToss
}) {
  const [isFlipping, setIsFlipping] = useState(false);
  const [tossResult, setTossResult] = useState(null);

  const myPlayer = roomData?.players?.[currentUser.id];
  const otherPlayer = roomData
    ? Object.values(roomData.players).find((p) => String(p.id) !== String(currentUser.id))
    : null;

  const mySide = myPlayer?.coinSide || 'Yazı';
  const otherSide = otherPlayer?.coinSide || (mySide === 'Yazı' ? 'Tura' : 'Yazı');
  const displayMyTopic = myPlayer?.topic || userTopic;
  const displayPartnerTopic = otherPlayer?.topic || partnerTopic;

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

  const handleSelectSide = (chosenSide) => {
    if (isFlipping) return;
    socket.emit('select_coin_side', {
      roomId,
      userId: currentUser.id,
      chosenSide
    });
  };

  const handleFlipCoin = () => {
    setIsFlipping(true);
    socket.emit('trigger_coin_toss', { roomId });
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

      {/* İki Tarafın Seçtiği Konular & Canlı Yazı/Tura Durumu */}
      <div className="grid grid-cols-2 gap-3 text-left">
        <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-indigo-300 font-semibold">{currentUser.name} (Sen)</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-600 text-white">
              {mySide}
            </span>
          </div>
          <div className="text-xs font-bold text-white pt-1">{displayMyTopic}</div>
        </div>

        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-rose-300 font-semibold">{partnerUser?.name}</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-600 text-white">
              {otherSide}
            </span>
          </div>
          <div className="text-xs font-bold text-white pt-1">{displayPartnerTopic}</div>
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
                onClick={() => handleSelectSide(side)}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold border transition ${
                  mySide === side
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-lg'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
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
              {isFlipping ? <Coins className="w-8 h-8" /> : mySide}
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
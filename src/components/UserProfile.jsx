/**
 * DOSYA: src/components/UserProfile.jsx
 * AMAÇ: Kullanıcının fotoğrafını, öğrenci modunu, mottosunu, PostgreSQL'den gelen
 *       gerçek istatistiklerine göre açılan rozetleri, dinamik 100 Soru Düellosu
 *       ilerleme çubuğunu ve geçmiş düello geçmişini gösterir.
 */

import React, { useRef, useState, useEffect } from 'react';
import { FUNNY_TITLES } from '../data/roadmaps';
import { apiRequest } from '../services/socket';
import {
  Camera, Sparkles, Award, Smile, Edit3,
  Coffee, Moon, Target, Flame, Brain, BedDouble,
  Users, Paintbrush, Trophy, History
} from 'lucide-react';

const TITLE_ICONS = { Coffee, Moon, Target, Flame, Brain, BedDouble };

export default function UserProfile({ userId, profile, onUpdateProfile }) {
  const fileInputRef = useRef(null);
  const [stats, setStats] = useState({ total_solved: 0, total_correct: 0, canvas_used_count: 0 });
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!userId) return;
    apiRequest(`/api/stats/${userId}`)
      .then((res) => {
        setStats(res.stats);
        setHistory(res.history || []);
      })
      .catch(console.error);
  }, [userId]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateProfile({ ...profile, avatarUrl: reader.result });
    };
    reader.readAsDataURL(file);
  };

  const ActiveTitleIcon = TITLE_ICONS[profile.funnyTitle?.iconName] || Coffee;

  // Gerçek veriye bağlı dinamik rozet koşulları
  const hasPartnerBadge = history.length >= 1;
  const hasCanvasBadge = stats.canvas_used_count >= 1;
  const hasHundredBadge = stats.total_solved >= 100;
  const hundredProgress = Math.min(100, stats.total_solved);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Üst Profil Kartı */}
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-indigo-600 to-rose-500 p-0.5 shadow-xl">
              <div className="w-full h-full rounded-[22px] bg-slate-900 overflow-hidden flex items-center justify-center">
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="Profil" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-bold text-white">{profile.name[0]}</span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-2 -right-2 bg-indigo-600 hover:bg-indigo-500 text-white p-2 rounded-xl shadow-lg border border-slate-900 transition"
              title="Profil Fotoğrafı Yükle"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </div>

          <div className="text-center sm:text-left flex-1 space-y-2">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h2 className="text-2xl font-bold text-white">{profile.name}</h2>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
                {profile.exam} {profile.track && `• ${profile.track}`}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20 px-3 py-1 rounded-xl">
              <ActiveTitleIcon className="w-3.5 h-3.5 text-amber-400" />
              <span>{profile.funnyTitle?.label}</span>
            </div>

            <p className="text-xs text-slate-400 italic pt-1">
              “{profile.motto}”
            </p>
          </div>
        </div>

        {/* Canlı İstatistik Özeti */}
        <div className="grid grid-cols-3 gap-3 mt-6 pt-6 border-t border-slate-800/80 text-center">
          <div className="bg-slate-900/70 rounded-2xl p-3">
            <div className="text-lg font-bold text-white">{history.length}</div>
            <div className="text-[11px] text-slate-400">Ortak Oturum</div>
          </div>
          <div className="bg-slate-900/70 rounded-2xl p-3">
            <div className="text-lg font-bold text-emerald-400">
              {stats.total_correct} / {stats.total_solved}
            </div>
            <div className="text-[11px] text-slate-400">Doğru / Çözülen</div>
          </div>
          <div className="bg-slate-900/70 rounded-2xl p-3">
            <div className="text-lg font-bold text-amber-400">{stats.canvas_used_count}</div>
            <div className="text-[11px] text-slate-400">Tuval Anlatımı</div>
          </div>
        </div>
      </div>

      {/* Öğrenci Modu Seçici */}
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-white font-semibold">
          <Smile className="w-5 h-5 text-amber-400" />
          <h3>Bugünkü Öğrenci Modunu Seç</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {FUNNY_TITLES.map((item) => {
            const IconComp = TITLE_ICONS[item.iconName] || Sparkles;
            const isSelected = profile.funnyTitle?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onUpdateProfile({ ...profile, funnyTitle: item })}
                className={`p-3.5 rounded-2xl border flex items-center gap-3 text-left text-xs font-medium transition ${
                  isSelected
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-200'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <IconComp className={`w-4 h-4 shrink-0 ${isSelected ? 'text-amber-400' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-400 mb-2">
            <Edit3 className="w-3.5 h-3.5" />
            <span>Masanın Üstüne Asılacak Sözün</span>
          </label>
          <input
            type="text"
            value={profile.motto}
            onChange={(e) => onUpdateProfile({ ...profile, motto: e.target.value })}
            placeholder="Masanın üstüne asılacak motivasyon sözünü yaz..."
            className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
          />
        </div>
      </div>

      {/* Dinamik Başarı Rozetleri */}
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6">
        <div className="flex items-center gap-2 text-white font-semibold mb-4">
          <Award className="w-5 h-5 text-emerald-400" />
          <h3>Ortak Çalışma Rozetleri</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
          {/* 1. Rozet: Soru Ortağı */}
          <div className={`p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col items-center justify-center ${!hasPartnerBadge && 'opacity-45'}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 ${
              hasPartnerBadge ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-800 text-slate-400'
            }`}>
              <Users className="w-5 h-5" />
            </div>
            <div className="text-xs font-semibold text-white">Soru Ortağı</div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {hasPartnerBadge ? 'Kazanıldı!' : 'İlk ortak testi bitir'}
            </div>
          </div>

          {/* 2. Rozet: Tuval Ustası */}
          <div className={`p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col items-center justify-center ${!hasCanvasBadge && 'opacity-45'}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 ${
              hasCanvasBadge ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'
            }`}>
              <Paintbrush className="w-5 h-5" />
            </div>
            <div className="text-xs font-semibold text-white">Tuval Ustası</div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {hasCanvasBadge ? 'Kazanıldı!' : 'Tuval açıp soru anlat'}
            </div>
          </div>

          {/* 3. Rozet: Dinamik 100 Soru Düellosu */}
          <div className={`p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col items-center justify-between ${!hasHundredBadge && 'opacity-75'}`}>
            <div className="flex flex-col items-center">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2 ${
                hasHundredBadge ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
              }`}>
                <Trophy className="w-5 h-5" />
              </div>
              <div className="text-xs font-semibold text-white">100 Soru Düellosu</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {hasHundredBadge ? 'Hedef Tamamlandı!' : `${hundredProgress} / 100 Soru`}
              </div>
            </div>

            <div className="w-full mt-3">
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${hundredProgress}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Geçmiş Ortak Düellolar */}
      {history.length > 0 && (
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-white font-semibold mb-2">
            <History className="w-5 h-5 text-indigo-400" />
            <h3>Son Ortak Çalışma Oturumları</h3>
          </div>
          {history.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs"
            >
              <div>
                <div className="font-semibold text-white">{item.topic_name}</div>
                <div className="text-slate-400 mt-0.5">
                  {item.player1_name} ({item.player1_score}) vs {item.player2_name} ({item.player2_score})
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 font-medium">
                {item.total_questions} Soru
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
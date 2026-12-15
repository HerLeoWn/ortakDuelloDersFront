/**
 * DOSYA: src/components/UserProfile.jsx
 * AMAÇ: Kullanıcının profil fotoğrafını, esprili öğrenci modunu (tamamen ikon tabanlı,
 *       sıfır emoji) ve çalışma mottosunu düzenlemesini sağlar.
 */

import React, { useRef } from 'react';
import { FUNNY_TITLES } from '../data/roadmaps';
import {
  Camera, Sparkles, Award, Smile, Edit3,
  Coffee, Moon, Target, Flame, Brain, BedDouble,
  Users, Paintbrush, Trophy
} from 'lucide-react';

const TITLE_ICONS = { Coffee, Moon, Target, Flame, Brain, BedDouble };

export default function UserProfile({ profile, onUpdateProfile }) {
  const fileInputRef = useRef(null);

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
      </div>

      {/* Öğrenci Modu Seçici (Sadece Lucide İkonları) */}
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
            className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
          />
        </div>
      </div>

      {/* Ortak Çalışma Rozetleri (Sıfır Emoji - Vektörel İkonlar) */}
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6">
        <div className="flex items-center gap-2 text-white font-semibold mb-4">
          <Award className="w-5 h-5 text-emerald-400" />
          <h3>Ortak Çalışma Rozetleri</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col items-center">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center mb-2">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-xs font-semibold text-white">Soru Ortağı</div>
            <div className="text-[11px] text-slate-400 mt-0.5">İlk ortak test çözüldü</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col items-center">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center mb-2">
              <Paintbrush className="w-5 h-5" />
            </div>
            <div className="text-xs font-semibold text-white">Tuval Ustası</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Çizerek soru anlattı</div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col items-center opacity-50">
            <div className="w-10 h-10 rounded-xl bg-slate-800 text-slate-400 flex items-center justify-center mb-2">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="text-xs font-semibold text-white">100 Soru Düellosu</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Kilitli (40/100)</div>
          </div>
        </div>
      </div>
    </div>
  );
}
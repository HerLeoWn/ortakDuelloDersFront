/**
 * DOSYA: src/components/ExamOnboarding.jsx
 * AMAÇ: Kullanıcı kayıt olduktan sonra sınav türünü (KPSS, YKS, DGS, ALES, LGS)
 *       ve YKS alanını (Sayısal, EA, Sözel, Dil) seçtirip otomatik roadmap oluşturur.
 */

import React, { useState } from 'react';
import { EXAM_OPTIONS, YKS_TRACKS, generateRoadmap } from '../data/roadmaps';
import {
  Compass, CheckCircle2, Sparkles, ArrowRight,
  Atom, Scale, BookOpen, Globe
} from 'lucide-react';

const TRACK_ICONS = { Atom, Scale, BookOpen, Globe };

export default function ExamOnboarding({ userName, onComplete }) {
  const [selectedExam, setSelectedExam] = useState(null);
  const [selectedTrack, setSelectedTrack] = useState('');

  const activeExamObj = EXAM_OPTIONS.find((e) => e.id === selectedExam);
  const canContinue = selectedExam && (!activeExamObj?.hasTrack || selectedTrack);

  const handleFinish = () => {
    const roadmap = generateRoadmap(selectedExam, selectedTrack);
    onComplete({ exam: selectedExam, track: selectedTrack, roadmap });
  };

  return (
    <div className="min-h-screen bg-[#0f1115] text-slate-200 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-10 shadow-2xl space-y-7">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full mb-3">
            <Compass className="w-3.5 h-3.5" />
            <span>Kişisel Yol Haritası Oluşturucu</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-white">
            Hoş geldin {userName}! Hangi sınava hazırlanıyorsun?
          </h1>
          <p className="text-sm text-slate-400 mt-1.5">
            Seçimine göre tüm derslerini ve alt konu ağaçlarını otomatik oluşturacağız.
          </p>
        </div>

        {/* Sınav Kartları */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {EXAM_OPTIONS.map((item) => {
            const isSelected = selectedExam === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedExam(item.id);
                  if (!item.hasTrack) setSelectedTrack('');
                }}
                className={`text-left p-4 rounded-2xl border transition relative ${
                  isSelected
                    ? 'bg-indigo-600/15 border-indigo-500 text-white shadow-lg shadow-indigo-500/10'
                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                {isSelected && (
                  <CheckCircle2 className="w-4 h-4 text-indigo-400 absolute top-3.5 right-3.5" />
                )}
                <div className="font-bold text-base mb-1">{item.label}</div>
                <div className="text-xs text-slate-400 leading-relaxed">{item.desc}</div>
              </button>
            );
          })}
        </div>

        {/* YKS Alan Seçimi (Sıfır Emoji - Lucide İkonlu) */}
        {activeExamObj?.hasTrack && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3">
            <label className="block text-xs font-semibold text-rose-400 uppercase tracking-wider">
              YKS Alanını Seç
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {YKS_TRACKS.map((tr) => {
                const IconComp = TRACK_ICONS[tr.iconName] || BookOpen;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => setSelectedTrack(tr.id)}
                    className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 transition ${
                      selectedTrack === tr.id
                        ? 'bg-rose-500/20 border-rose-500 text-white font-semibold'
                        : 'bg-[#161920] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <IconComp className="w-5 h-5 text-rose-400" />
                    <span className="text-xs">{tr.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {canContinue && (
          <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
              <div className="text-xs text-slate-300">
                <strong className="text-white">
                  {selectedExam} {selectedTrack && `(${selectedTrack})`}
                </strong>{' '}
                yol haritan ve ders alt başlıkların hazır!
              </div>
            </div>
            <button
              type="button"
              onClick={handleFinish}
              className="shrink-0 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-5 py-3 rounded-xl flex items-center gap-2 transition"
            >
              <span>Roadmap'i Oluştur</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
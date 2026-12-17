import React, { useState, useMemo } from 'react';
import {
  WEEK_DAYS,
  getDefaultExamDate,
  getDaysRemaining,
  getRoadmapSubjects,
  generateWeeklyStudyPlan
} from '../../utils/studyPlan';
import { CalendarDays, Clock, Coffee, Target, ChevronRight, ChevronLeft, Sparkles } from 'lucide-react';

const HOUR_OPTIONS = [
  { val: 1.5, title: '1.5 Saat', desc: 'Hafif ve düzenli tempo' },
  { val: 2, title: '2 Saat', desc: 'İş/okul sonrası ideal' },
  { val: 3, title: '3 Saat', desc: 'Dengeli sınav temposu' },
  { val: 4, title: '4 Saat', desc: 'Yoğun ilerleme' },
  { val: 5, title: '5 Saat', desc: 'Hızlı bitirme programı' },
  { val: 6, title: '6 Saat', desc: 'Tam gün kamp modu' }
];

export default function StudyWizard({ currentUser, initialPlan = null, onComplete, onCancel }) {
  const subjects = useMemo(() => getRoadmapSubjects(currentUser?.roadmap || []), [currentUser?.roadmap]);

  const [step, setStep] = useState(1);
  const [examDate, setExamDate] = useState(
    initialPlan?.examDate || getDefaultExamDate(currentUser?.exam)
  );
  const [dailyHours, setDailyHours] = useState(initialPlan?.dailyHours || 3);
  const [offDays, setOffDays] = useState(initialPlan?.offDays || [0]);
  const [prioritySubjects, setPrioritySubjects] = useState(initialPlan?.prioritySubjects || []);

  const daysLeft = getDaysRemaining(examDate);

  const toggleOffDay = (dayId) => {
    setOffDays((prev) => {
      if (prev.includes(dayId)) return prev.filter((d) => d !== dayId);
      if (prev.length >= 6) return prev; // En az 1 çalışma günü kalsın
      return [...prev, dayId];
    });
  };

  const togglePriority = (sub) => {
    setPrioritySubjects((prev) =>
      prev.includes(sub) ? prev.filter((s) => s !== sub) : prev.length < 3 ? [...prev, sub] : prev
    );
  };

  const handleFinish = () => {
    const plan = generateWeeklyStudyPlan({
      roadmap: currentUser?.roadmap || [],
      dailyHours,
      offDays,
      prioritySubjects,
      examDate
    });
    onComplete?.(plan);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6">
        {/* Üst İlerleme Çubuğu */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-indigo-400 uppercase tracking-wider">
              Kişisel Plan Sihirbazı • Adım {step} / 4
            </span>
            {onCancel && (
              <button type="button" onClick={onCancel} className="text-slate-500 hover:text-slate-300">
                Vazgeç
              </button>
            )}
          </div>
          <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-indigo-500 rounded-full transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        {/* ADIM 1: Sınav Tarihi */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Hedef Sınav Tarihin Nedir?</h2>
                <p className="text-xs text-slate-400">
                  {currentUser?.exam || 'Sınav'} için varsayılan 2027 tarihi seçildi, istersen değiştirebilirsin.
                </p>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl px-4 py-3 text-sm text-white outline-none"
              />
              {daysLeft !== null && (
                <div className="flex items-center justify-between text-xs bg-indigo-500/10 border border-indigo-500/25 rounded-xl px-4 py-3">
                  <span className="text-slate-300">Sınava kalan süre</span>
                  <span className="text-base font-bold text-indigo-300">{daysLeft} Gün</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ADIM 2: Günlük Süre */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Günde Ortalama Kaç Saat Ayırabilirsin?</h2>
                <p className="text-xs text-slate-400">Gerçekçi bir hedef seçmek sürekliliği artırır.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {HOUR_OPTIONS.map((opt) => {
                const active = dailyHours === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setDailyHours(opt.val)}
                    className={`p-4 rounded-2xl border text-left transition ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-500 text-white shadow-lg shadow-emerald-950/40'
                        : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-base font-bold">{opt.title}</div>
                    <div className="text-[11px] text-slate-400 mt-1">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ADIM 3: Tatil Günleri */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Coffee className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Hangi Günler Dinlenmek İstersin?</h2>
                <p className="text-xs text-slate-400">Seçtiğin günler plana tatil olarak eklenir. (En az 1 gün açık kalmalı)</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {WEEK_DAYS.map((day) => {
                const isOff = offDays.includes(day.id);
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => toggleOffDay(day.id)}
                    className={`py-3.5 px-3 rounded-2xl border text-center transition ${
                      isOff
                        ? 'bg-amber-500/15 border-amber-500/60 text-amber-300 font-bold'
                        : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-sm font-bold">{day.label}</div>
                    <div className="text-[10px] mt-0.5 opacity-80">{isOff ? 'Dinlenme' : 'Çalışma'}</div>
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-slate-400 bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-3 text-center">
              Haftada <strong className="text-white">{7 - offDays.length} gün</strong>, toplam{' '}
              <strong className="text-emerald-400">{((7 - offDays.length) * dailyHours).toFixed(1)} saat</strong> çalışma planlanacak.
            </div>
          </div>
        )}

        {/* ADIM 4: Öncelikli Dersler */}
        {step === 4 && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">En Çok Zorlandığın Dersler?</h2>
                <p className="text-xs text-slate-400">En fazla 3 ders seçebilirsin; programda öncelik verilir. (İsteğe bağlı)</p>
              </div>
            </div>

            {subjects.length === 0 ? (
              <div className="text-xs text-slate-400 bg-slate-900/70 border border-slate-800 rounded-2xl p-5 text-center">
                Yol haritanda henüz ders bulunamadı. Planını yine de oluşturabilirsin; dersler eklendikçe güncellenir.
              </div>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {subjects.map((sub) => {
                  const selected = prioritySubjects.includes(sub);
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => togglePriority(sub)}
                      className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition ${
                        selected
                          ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Alt Gezinme Butonları */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /><span>Geri</span>
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              <span>Devam Et</span><ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 text-white shadow-lg"
            >
              <Sparkles className="w-4 h-4" /><span>Planımı Oluştur</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

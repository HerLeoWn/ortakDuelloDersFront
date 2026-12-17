import React, { useState, useEffect, useMemo } from 'react';
import {
  getDaysRemaining,
  formatDateTR,
  loadJourneyState,
  saveJourneyState
} from '../../utils/studyPlan';
import StudyWizard from './StudyWizard';
import CelebrationModal from './CelebrationModal';
import {
  Flame, CalendarDays, Trophy, CheckCircle2, Circle, Coffee,
  Settings2, Star, Clock, Sparkles, Award
} from 'lucide-react';

const BADGE_RULES = [
  { id: 'first_day', label: 'İlk Kıvılcım', minDays: 1 },
  { id: 'streak_3', label: '3 Günlük Seri', minDays: 3 },
  { id: 'week_champ', label: 'Hafta Şampiyonu', minDays: 5 },
  { id: 'full_week', label: 'Eksiksiz Hafta', minDays: 6 }
];

const ZIGZAG_OFFSETS = ['ml-0', 'ml-12', 'ml-24', 'ml-12', 'ml-0', '-ml-12', 'ml-0'];

export default function StudyJourneyView({ currentUser, onNotify, onSyncTopicStatus }) {
  const userId = currentUser?.id;
  const [journey, setJourney] = useState(() => loadJourneyState(userId));
  const [editing, setEditing] = useState(false);
  const [selectedDayId, setSelectedDayId] = useState(() => new Date().getDay());
  const [celebration, setCelebration] = useState(null);

  useEffect(() => {
    const loaded = loadJourneyState(userId);
    setJourney(loaded);
  }, [userId]);

  const persist = (next) => {
    setJourney(next);
    saveJourneyState(userId, next);
  };

  const handleWizardComplete = (plan) => {
    const next = {
      ...plan,
      streak: journey?.streak || 0,
      xp: journey?.xp || 0,
      badges: journey?.badges || []
    };
    persist(next);
    setEditing(false);
    setSelectedDayId(new Date().getDay());
    onNotify?.('Kişisel çalışma yolculuğun oluşturuldu.');
  };

  const completedDaysCount = useMemo(() => {
    if (!journey?.weekPlan) return 0;
    return journey.weekPlan.filter(
      (d) => !d.isOffDay && d.tasks.length > 0 && d.tasks.every((t) => t.completed)
    ).length;
  }, [journey]);

  const swapTaskTopic = (e, dayId, taskId, currentSubject) => {
    e.stopPropagation();
    if (!journey) return;
    const candidates = [];
    for (const c of currentUser?.roadmap || []) {
      for (const t of c.topics || []) {
        if (t.status !== 'done' && c.subject !== currentSubject) {
          candidates.push({ topicId: t.id, topicTitle: t.title, subject: c.subject, category: c.category || '' });
        }
      }
    }
    if (candidates.length === 0) {
      onNotify?.('Değiştirilecek başka bekleyen konu kalmadı.');
      return;
    }
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    const nextWeekPlan = journey.weekPlan.map((day) => {
      if (day.dayId !== dayId) return day;
      return {
        ...day,
        tasks: day.tasks.map((t) =>
          t.id === taskId
            ? { ...t, subject: pick.subject, category: pick.category, topicId: pick.topicId, topicTitle: pick.topicTitle, completed: false }
            : t
        )
      };
    });
    persist({ ...journey, weekPlan: nextWeekPlan });
    onNotify?.(`Görev "${pick.subject}" olarak değiştirildi.`);
  };

  const toggleTask = (dayId, taskId) => {
    if (!journey) return;
    let justFinishedDay = null;

    const nextWeekPlan = journey.weekPlan.map((day) => {
      if (day.dayId !== dayId) return day;
      const wasAllDone = day.tasks.length > 0 && day.tasks.every((t) => t.completed);
      const nextTasks = day.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextDone = !t.completed;
        if (t.topicId) onSyncTopicStatus?.(t.topicId, nextDone ? 'done' : 'todo');
        return { ...t, completed: nextDone };
      });
      const nowAllDone = nextTasks.length > 0 && nextTasks.every((t) => t.completed);
      if (!wasAllDone && nowAllDone) justFinishedDay = day;
      return { ...day, tasks: nextTasks };
    });

    const nextCompletedCount = nextWeekPlan.filter(
      (d) => !d.isOffDay && d.tasks.length > 0 && d.tasks.every((t) => t.completed)
    ).length;

    let nextStreak = journey.streak || 0;
    let nextXp = journey.xp || 0;
    const prevBadges = Array.isArray(journey.badges) ? journey.badges : [];
    const nextBadges = [...prevBadges];
    let unlockedBadge = null;

    if (justFinishedDay) {
      nextStreak += 1;
      nextXp += 50;
      for (const rule of BADGE_RULES) {
        if (nextCompletedCount >= rule.minDays && !nextBadges.includes(rule.label)) {
          nextBadges.push(rule.label);
          unlockedBadge = rule.label;
          break;
        }
      }
      setCelebration({
        dayLabel: justFinishedDay.label,
        streak: nextStreak,
        newBadge: unlockedBadge
      });
    }

    persist({
      ...journey,
      weekPlan: nextWeekPlan,
      streak: nextStreak,
      xp: nextXp,
      badges: nextBadges
    });
  };

  if (!journey || editing) {
    return (
      <StudyWizard
        currentUser={currentUser}
        initialPlan={journey}
        onComplete={handleWizardComplete}
        onCancel={journey ? () => setEditing(false) : undefined}
      />
    );
  }

  const daysLeft = getDaysRemaining(journey.examDate);
  const selectedDay =
    journey.weekPlan.find((d) => d.dayId === selectedDayId) || journey.weekPlan[0];
  const todayId = new Date().getDay();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {celebration && (
        <CelebrationModal
          dayLabel={celebration.dayLabel}
          streak={celebration.streak}
          newBadge={celebration.newBadge}
          onClose={() => setCelebration(null)}
        />
      )}

      {/* Üst Bilgi Paneli (Geri Sayım, Seri, XP, Ayarlar) */}
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-indigo-500/15 border border-indigo-500/30 rounded-2xl px-4 py-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-300 uppercase">
              <CalendarDays className="w-3.5 h-3.5" />
              <span>{currentUser?.exam || 'Sınav'} Sayacı</span>
            </div>
            <div className="text-lg font-bold text-white leading-tight">
              {daysLeft !== null ? `${daysLeft} Gün Kaldı` : 'Tarih Yok'}
            </div>
            <div className="text-[10px] text-slate-400">{formatDateTR(journey.examDate)}</div>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl px-4 py-2.5 text-center">
            <div className="flex items-center gap-1 text-amber-400 font-bold text-base">
              <Flame className="w-4 h-4" />
              <span>{journey.streak || 0}</span>
            </div>
            <div className="text-[10px] text-slate-400">Seri</div>
          </div>

          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl px-4 py-2.5 text-center">
            <div className="flex items-center gap-1 text-emerald-400 font-bold text-base">
              <Sparkles className="w-4 h-4" />
              <span>{journey.xp || 0} XP</span>
            </div>
            <div className="text-[10px] text-slate-400">{completedDaysCount} Gün Bitti</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 px-3.5 py-2.5 rounded-xl"
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>Planı Düzenle</span>
        </button>
      </div>

      {/* Rozetler Şeridi */}
      <div className="bg-[#161920] border border-slate-800 rounded-2xl px-5 py-3 flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 mr-1">
          <Award className="w-4 h-4 text-amber-400" />
          Rozetler:
        </span>
        {BADGE_RULES.map((b) => {
          const earned = (journey.badges || []).includes(b.label);
          return (
            <span
              key={b.id}
              className={`text-[11px] font-semibold px-3 py-1 rounded-full border ${
                earned
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-slate-900 border-slate-800 text-slate-600'
              }`}
            >
              {earned ? '★ ' : ''}{b.label}
            </span>
          );
        })}
      </div>

      {/* Ana Alan: Duolingo Tarzı Yol + Seçili Günün Görev Kartı */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Kıvrımlı Haftalık Yol */}
        <div className="md:col-span-5 bg-[#161920] border border-slate-800 rounded-3xl p-6 flex flex-col items-center space-y-4">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Haftalık Çalışma Yolu ({journey.weeklyHours} Saat)
          </div>

          <div className="flex flex-col items-center gap-4 py-2 w-full">
            {journey.weekPlan.map((day, idx) => {
              const allDone = !day.isOffDay && day.tasks.length > 0 && day.tasks.every((t) => t.completed);
              const isSelected = day.dayId === selectedDay?.dayId;
              const isToday = day.dayId === todayId;
              const offset = ZIGZAG_OFFSETS[idx % ZIGZAG_OFFSETS.length];

              return (
                <div key={day.dayId} className={`flex flex-col items-center transition ${offset}`}>
                  <button
                    type="button"
                    onClick={() => setSelectedDayId(day.dayId)}
                    className={`relative w-16 h-16 rounded-full border-4 flex flex-col items-center justify-center transition-transform active:scale-95 ${
                      allDone
                        ? 'bg-emerald-600 border-emerald-300 text-white shadow-lg shadow-emerald-900/50'
                        : day.isOffDay
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        : isSelected
                        ? 'bg-indigo-600 border-indigo-300 text-white scale-110 shadow-lg shadow-indigo-900/60'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {isToday && !allDone && (
                      <span className="absolute -inset-1.5 rounded-full border-2 border-indigo-400/50 animate-ping pointer-events-none" />
                    )}
                    {allDone ? (
                      <Star className="w-6 h-6 fill-amber-300 text-amber-300" />
                    ) : day.isOffDay ? (
                      <Coffee className="w-5 h-5" />
                    ) : (
                      <span className="text-xs font-extrabold">{day.short}</span>
                    )}
                  </button>
                  <span className={`text-[11px] font-semibold mt-1.5 ${isSelected ? 'text-white' : 'text-slate-400'}`}>
                    {day.label} {isToday ? '(Bugün)' : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Seçili Günün Görev Kartı */}
        <div className="md:col-span-7 bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">
                {selectedDay.dayId === todayId ? 'Bugünkü Görevler' : 'Seçili Gün'}
              </span>
              <h3 className="text-xl font-bold text-white">{selectedDay.label}</h3>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-900 border border-slate-700 text-slate-200 px-3 py-1.5 rounded-xl">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>{selectedDay.isOffDay ? 'Tatil' : `${selectedDay.totalHours} Saat`}</span>
            </div>
          </div>

          {selectedDay.isOffDay ? (
            <div className="py-10 text-center space-y-2">
              <Coffee className="w-10 h-10 text-amber-400 mx-auto" />
              <h4 className="text-sm font-bold text-white">Bugün Dinlenme Günün</h4>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                Zihnini dinlendirmek de çalışmanın parçası. İstersen diğer günlere tıklayıp ön hazırlık yapabilirsin.
              </p>
            </div>
          ) : selectedDay.tasks.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Bu gün için görev bulunmuyor. Yol haritanda konu eklendiğinde planı düzenleyip yenileyebilirsin.
            </div>
          ) : (
            <div className="space-y-3">
              {selectedDay.tasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTask(selectedDay.dayId, task.id)}
                  className={`w-full text-left p-4 rounded-2xl border flex items-start justify-between gap-3 transition ${
                    task.completed
                      ? 'bg-emerald-950/30 border-emerald-500/40'
                      : 'bg-slate-900/90 border-slate-800 hover:border-indigo-500/50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-sm font-bold ${task.completed ? 'line-through text-emerald-300' : 'text-white'}`}>
                          {task.subject}
                        </span>
                        {task.isPriority && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">
                            Öncelikli
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{task.topicTitle}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="text-xs font-bold text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-1 rounded-lg">
                      {task.hours} sa
                    </span>
                    {!task.completed && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => swapTaskTopic(e, selectedDay.dayId, task.id, task.subject)}
                        className="text-[10px] font-semibold text-slate-400 hover:text-amber-300 underline underline-offset-2"
                      >
                        Değiştir
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {!selectedDay.isOffDay && selectedDay.tasks.length > 0 && selectedDay.tasks.every((t) => t.completed) && (
            <div className="flex items-center justify-center gap-2 text-xs font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3">
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>Bu günün tüm görevleri tamamlandı!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

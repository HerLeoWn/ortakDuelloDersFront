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
  Settings2, Star, Clock, Sparkles, Award, Compass, RefreshCw
} from 'lucide-react';

const BADGE_RULES = [
  { id: 'first_day', label: 'İlk Kıvılcım', minDays: 1 },
  { id: 'streak_3', label: '3 Günlük Seri', minDays: 3 },
  { id: 'week_champ', label: 'Hafta Şampiyonu', minDays: 5 },
  { id: 'full_week', label: 'Eksiksiz Hafta', minDays: 6 }
];

// Kıvrımlı haftalık patika için X koordinatları (%)
const X_PATTERN = [50, 74, 50, 26];
const STEP_Y = 122;

export default function StudyJourneyView({ currentUser, onNotify, onSyncTopicStatus }) {
  const userId = currentUser?.id;
  const [journey, setJourney] = useState(() => loadJourneyState(userId));
  const [editing, setEditing] = useState(false);
  const [selectedDayId, setSelectedDayId] = useState(() => new Date().getDay());
  const [celebration, setCelebration] = useState(null);

  useEffect(() => {
    setJourney(loadJourneyState(userId));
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
          candidates.push({
            topicId: t.id,
            topicTitle: t.title,
            subject: c.subject,
            category: c.category || ''
          });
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
            ? {
                ...t,
                subject: pick.subject,
                category: pick.category,
                topicId: pick.topicId,
                topicTitle: pick.topicTitle,
                completed: false
              }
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

  // Kıvrımlı SVG yolu hesaplama
  const nodes = journey.weekPlan.map((day, idx) => ({
    day,
    idx,
    x: X_PATTERN[idx % X_PATTERN.length],
    y: 58 + idx * STEP_Y
  }));
  const pathHeight = Math.max(220, nodes.length * STEP_Y + 24);
  const curveD = nodes.reduce((acc, node, i) => {
    if (i === 0) return `M ${node.x * 3.2} ${node.y}`;
    const prev = nodes[i - 1];
    const x1 = prev.x * 3.2;
    const y1 = prev.y;
    const x2 = node.x * 3.2;
    const y2 = node.y;
    const midY = (y1 + y2) / 2;
    return `${acc} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
  }, '');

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

      {/* Üst Bilgi Paneli */}
      <div className="bg-[#161920] border border-white/10 rounded-[28px] p-5 bg-gradient-to-r from-indigo-500/10 via-transparent to-emerald-500/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-indigo-500/15 border border-indigo-400/30 rounded-2xl px-4 py-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-300 uppercase">
              <CalendarDays className="w-3.5 h-3.5" />
              <span>{currentUser?.exam || 'Sınav'} Sayacı</span>
            </div>
            <div className="text-lg font-bold text-white leading-tight">
              {daysLeft !== null ? `${daysLeft} Gün Kaldı` : 'Tarih Yok'}
            </div>
            <div className="text-[10px] text-slate-400">{formatDateTR(journey.examDate)}</div>
          </div>

          <div className="bg-amber-500/10 border border-amber-400/30 rounded-2xl px-4 py-2.5 text-center">
            <div className="flex items-center gap-1 text-amber-400 font-bold text-base">
              <Flame className="w-4 h-4" />
              <span>{journey.streak || 0}</span>
            </div>
            <div className="text-[10px] text-slate-400">Seri</div>
          </div>

          <div className="bg-emerald-500/10 border border-emerald-400/30 rounded-2xl px-4 py-2.5 text-center">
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
          className="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 border border-slate-700 border-b-[3px] border-b-slate-950 active:translate-y-0.5 text-slate-200 px-4 py-2.5 rounded-xl transition"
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
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                  : 'bg-slate-900 border-slate-800 text-slate-600'
              }`}
            >
              {earned ? '★ ' : ''}{b.label}
            </span>
          );
        })}
      </div>

      {/* Ana Alan: Kıvrımlı Haftalık Patika + Seçili Günün Görev Kartı */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Kıvrımlı Haftalık Çalışma Patikası */}
        <div className="md:col-span-5 bg-[#161920] border border-white/10 rounded-[28px] p-5 flex flex-col items-center">
          <div className="w-full mb-2 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 px-4 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-indigo-300 shrink-0" />
              <span className="text-xs font-bold text-white">Haftalık Patikan</span>
            </div>
            <span className="text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 rounded-full">
              {journey.weeklyHours} sa
            </span>
          </div>

          <div className="relative mx-auto w-full max-w-[320px]" style={{ height: pathHeight }}>
            {nodes.length > 1 && (
              <svg
                viewBox={`0 0 320 ${pathHeight}`}
                className="absolute inset-0 w-full h-full pointer-events-none"
                preserveAspectRatio="none"
              >
                <path
                  d={curveD}
                  fill="none"
                  stroke="rgba(99, 102, 241, 0.14)"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d={curveD}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.35)"
                  strokeWidth="4"
                  strokeDasharray="8 10"
                  strokeLinecap="round"
                />
              </svg>
            )}

            {nodes.map(({ day, x, y }) => {
              const allDone = !day.isOffDay && day.tasks.length > 0 && day.tasks.every((t) => t.completed);
              const isSelected = day.dayId === selectedDay?.dayId;
              const isToday = day.dayId === todayId;

              return (
                <div
                  key={day.dayId}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                  style={{ left: `${x}%`, top: `${y}px` }}
                >
                  <div className="relative">
                    {isToday && !allDone && (
                      <span className="absolute -inset-2 rounded-full bg-indigo-500/25 animate-ping pointer-events-none" />
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedDayId(day.dayId)}
                      className={`relative w-[64px] h-[64px] rounded-full flex items-center justify-center transition-all duration-150 hover:-translate-y-0.5 active:translate-y-1 active:border-b-2 ${
                        allDone
                          ? 'bg-gradient-to-b from-emerald-400 to-emerald-500 border-b-[6px] border-emerald-700 text-white shadow-lg shadow-emerald-950/60'
                          : day.isOffDay
                          ? 'bg-gradient-to-b from-amber-400/25 to-amber-500/20 border-b-[6px] border-amber-700/60 text-amber-200'
                          : isSelected
                          ? 'bg-gradient-to-b from-indigo-400 to-indigo-600 border-b-[6px] border-indigo-800 text-white scale-105 shadow-lg shadow-indigo-950/70'
                          : 'bg-gradient-to-b from-slate-700 to-slate-800 border-b-[6px] border-slate-950 text-slate-200 hover:from-slate-600 hover:to-slate-700 shadow-lg shadow-black/40'
                      }`}
                    >
                      <span className="absolute top-1.5 w-9 h-2.5 rounded-full bg-white/25 pointer-events-none" />
                      {allDone ? (
                        <Star className="w-7 h-7 fill-amber-200 text-amber-100 drop-shadow" />
                      ) : day.isOffDay ? (
                        <Coffee className="w-6 h-6" />
                      ) : (
                        <span className="text-xs font-black tracking-tight">{day.short}</span>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedDayId(day.dayId)}
                    className={`mt-2 px-2.5 py-0.5 rounded-xl text-[11px] font-semibold border transition whitespace-nowrap ${
                      allDone
                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
                        : isSelected
                        ? 'bg-indigo-500/15 border-indigo-500/35 text-indigo-100'
                        : day.isOffDay
                        ? 'bg-amber-500/10 border-amber-500/20 text-amber-200'
                        : 'bg-slate-900/90 border-slate-800 text-slate-300'
                    }`}
                  >
                    {day.label} {isToday ? '• Bugün' : ''}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Seçili Günün Görev Kartı */}
        <div className="md:col-span-7 bg-[#161920] border border-white/10 rounded-[28px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider">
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
              <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                <Coffee className="w-8 h-8 text-amber-300" />
              </div>
              <h4 className="text-sm font-bold text-white pt-1">Bugün Dinlenme Günün</h4>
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
                  className={`w-full text-left p-4 rounded-2xl border-2 border-b-[4px] flex items-start justify-between gap-3 transition active:translate-y-0.5 ${
                    task.completed
                      ? 'bg-emerald-950/30 border-emerald-500/40 border-b-emerald-700/60'
                      : 'bg-slate-900/90 border-slate-800 border-b-slate-950 hover:border-indigo-500/50'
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
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300">
                            Öncelikli
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{task.topicTitle}</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className="text-xs font-bold text-indigo-200 bg-indigo-500/15 border border-indigo-400/30 px-2.5 py-1 rounded-xl">
                      {task.hours} sa
                    </span>
                    {!task.completed && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => swapTaskTopic(e, selectedDay.dayId, task.id, task.subject)}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-amber-300"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Değiştir
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {!selectedDay.isOffDay && selectedDay.tasks.length > 0 && selectedDay.tasks.every((t) => t.completed) && (
            <div className="flex items-center justify-center gap-2 text-xs font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-3">
              <Trophy className="w-4 h-4 text-amber-300" />
              <span>Bu günün tüm görevleri tamamlandı!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

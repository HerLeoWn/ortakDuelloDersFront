import React, { useState, useEffect, useMemo } from 'react';
import { apiRequest } from '../../services/socket';
import {
  getDaysRemaining,
  formatDateTR,
  loadJourneyState,
  saveJourneyState
} from '../../utils/studyPlan';
import StudyWizard from './StudyWizard';
import CelebrationModal from './CelebrationModal';
import {
  Flame, CalendarDays, Check, Coffee, Settings2,
  Clock, Sparkles, Award, RefreshCw, BookOpen,
  Zap, ArrowRight, Circle, CheckCircle2, ChevronRight, TrendingDown, Users
} from 'lucide-react';

const BADGE_RULES = [
  { id: 'first_day', label: 'İlk Kıvılcım', minDays: 1 },
  { id: 'streak_3', label: '3 Günlük Seri', minDays: 3 },
  { id: 'week_champ', label: 'Hafta Şampiyonu', minDays: 5 },
  { id: 'full_week', label: 'Eksiksiz Hafta', minDays: 6 }
];

export default function StudyJourneyView({
  currentUser,
  onNotify,
  onSyncTopicStatus,
  onOpenSubject,
  onStartQuickMock
}) {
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
    onNotify?.('Kişisel çalışma planın oluşturuldu.');
  };

  const [weakSubjectAlert, setWeakSubjectAlert] = useState(null);

  useEffect(() => {
    if (!userId) return;
    apiRequest(`/api/mock-exams/${userId}`)
      .then((res) => {
        const list = res.exams || [];
        if (list.length < 2) return;
        const bySubject = {};
        // list en yeniden eskiye gelir
        for (const ex of list) {
          for (const sub of Array.isArray(ex.subjects) ? ex.subjects : []) {
            if (!sub?.name) continue;
            if (!bySubject[sub.name]) bySubject[sub.name] = [];
            bySubject[sub.name].push(Number(sub.net) || 0);
          }
        }
        let worst = null;
        for (const [name, vals] of Object.entries(bySubject)) {
          if (vals.length < 2) continue;
          const delta = Number((vals[0] - vals[1]).toFixed(2));
          if (delta < 0 && (!worst || delta < worst.delta)) {
            worst = { name, last: vals[0], prev: vals[1], delta };
          }
        }
        setWeakSubjectAlert(worst);
      })
      .catch(() => {});
  }, [userId]);

  const prioritizeSubjectFromAlert = (subjectName) => {
    if (!journey) return;
    const prevPrio = Array.isArray(journey.prioritySubjects) ? journey.prioritySubjects : [];
    if (prevPrio.includes(subjectName)) {
      onNotify?.(`"${subjectName}" zaten öncelikli derslerinde.`);
      return;
    }
    const nextPrio = [...prevPrio, subjectName].slice(-3);
    persist({ ...journey, prioritySubjects: nextPrio });
    onNotify?.(`"${subjectName}" öncelikli derslerine eklendi.`);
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

  const postponeDayTasks = (dayId) => {
    if (!journey?.weekPlan) return;
    const list = journey.weekPlan;
    const fromIdx = list.findIndex((d) => d.dayId === dayId);
    if (fromIdx === -1) return;

    const pending = list[fromIdx].tasks.filter((t) => !t.completed);
    if (pending.length === 0) {
      onNotify?.('Kaydırılacak bekleyen görev yok.');
      return;
    }

    // Bir sonraki çalışma gününü bul (tatil günlerini atla)
    let targetIdx = -1;
    for (let step = 1; step < list.length; step++) {
      const idx = (fromIdx + step) % list.length;
      if (!list[idx].isOffDay) {
        targetIdx = idx;
        break;
      }
    }
    if (targetIdx === -1 || targetIdx === fromIdx) {
      onNotify?.('Kaydırılacak başka çalışma günü bulunamadı.');
      return;
    }

    const movedIds = new Set(pending.map((t) => t.id));
    const nextWeekPlan = list.map((day, idx) => {
      if (idx === fromIdx) {
        const remaining = day.tasks.filter((t) => !movedIds.has(t.id));
        const totalHours = Number(remaining.reduce((s, t) => s + (Number(t.hours) || 0), 0).toFixed(1));
        return { ...day, tasks: remaining, totalHours };
      }
      if (idx === targetIdx) {
        const merged = [
          ...day.tasks,
          ...pending.map((t) => ({ ...t, id: `${t.id}-m${Date.now().toString(36).slice(-3)}` }))
        ];
        const totalHours = Number(merged.reduce((s, t) => s + (Number(t.hours) || 0), 0).toFixed(1));
        return { ...day, tasks: merged, totalHours };
      }
      return day;
    });

    persist({ ...journey, weekPlan: nextWeekPlan });
    setSelectedDayId(list[targetIdx].dayId);
    onNotify?.(`${pending.length} görev ${list[targetIdx].label} gününe kaydırıldı.`);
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
  const hasPendingInSelected =
    !selectedDay.isOffDay && selectedDay.tasks.some((t) => !t.completed);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {celebration && (
        <CelebrationModal
          dayLabel={celebration.dayLabel}
          streak={celebration.streak}
          newBadge={celebration.newBadge}
          onClose={() => setCelebration(null)}
        />
      )}

      {/* Üst Özet Barı */}
      <div className="bg-[#12151c] border border-white/[0.08] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-[#0b0d12] border border-white/[0.07] rounded-xl px-4 py-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-slate-400">
              <CalendarDays className="w-3.5 h-3.5 text-indigo-400" />
              <span>{currentUser?.exam || 'Sınav'}</span>
            </div>
            <div className="text-base font-semibold text-white mt-0.5">
              {daysLeft !== null ? `${daysLeft} gün kaldı` : 'Tarih yok'}
            </div>
            <div className="text-[10px] text-slate-500">{formatDateTR(journey.examDate)}</div>
          </div>

          <div className="bg-[#0b0d12] border border-white/[0.07] rounded-xl px-4 py-2.5 min-w-[78px]">
            <div className="text-[10px] font-mono uppercase text-slate-400">Seri</div>
            <div className="flex items-center gap-1 text-base font-semibold text-amber-300 mt-0.5">
              <Flame className="w-3.5 h-3.5" />
              <span>{journey.streak || 0}</span>
            </div>
          </div>

          <div className="bg-[#0b0d12] border border-white/[0.07] rounded-xl px-4 py-2.5 min-w-[92px]">
            <div className="text-[10px] font-mono uppercase text-slate-400">Puan</div>
            <div className="flex items-center gap-1 text-base font-semibold text-emerald-300 mt-0.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{journey.xp || 0}</span>
            </div>
          </div>

          <div className="bg-[#0b0d12] border border-white/[0.07] rounded-xl px-4 py-2.5 min-w-[92px]">
            <div className="text-[10px] font-mono uppercase text-slate-400">Haftalık</div>
            <div className="text-base font-semibold text-slate-200 mt-0.5 font-mono">
              {journey.weeklyHours} sa
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex items-center gap-1.5 text-xs font-medium bg-white text-slate-950 hover:bg-slate-200 px-3.5 py-2 rounded-lg transition"
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>Planı Düzenle</span>
        </button>
      </div>

      {/* İnce Rozet Şeridi */}
      <div className="flex flex-wrap items-center gap-2 px-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase text-slate-500 mr-1">
          <Award className="w-3.5 h-3.5 text-amber-400" />
          Rozetler
        </span>
        {BADGE_RULES.map((b) => {
          const earned = (journey.badges || []).includes(b.label);
          return (
            <span
              key={b.id}
              className={`text-[11px] font-medium px-2.5 py-0.5 rounded-md border ${
                earned
                  ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                  : 'bg-transparent border-white/[0.06] text-slate-600'
              }`}
            >
              {b.label}
            </span>
          );
        })}
      </div>


      {/* Zayıf Ders Uyarısı (Son 2 Deneme Karşılaştırması) */}
      {weakSubjectAlert && (
        <div className="bg-rose-500/[0.06] border border-rose-400/25 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-400/25 flex items-center justify-center text-rose-300 shrink-0">
              <TrendingDown className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white">
                {weakSubjectAlert.name} netlerinde düşüş var ({weakSubjectAlert.delta} net)
              </div>
              <div className="text-[11px] text-slate-400">
                Önceki: {weakSubjectAlert.prev} net • Son: {weakSubjectAlert.last} net
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => prioritizeSubjectFromAlert(weakSubjectAlert.name)}
              className="text-[11px] font-medium px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 transition"
            >
              Önceliğe Al
            </button>
            <button
              type="button"
              onClick={() => onStartQuickMock?.(weakSubjectAlert.name)}
              className="text-[11px] font-medium px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-rose-100 transition"
            >
              10 Soru Çöz
            </button>
          </div>
        </div>
      )}

      {/* Ortak Haftalık Özet */}
      <div className="bg-[#12151c] border border-white/[0.06] rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <Users className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>
            Bu hafta <strong className="text-white">{completedDaysCount} gün</strong> tamamlandı • Hedef{' '}
            <strong className="text-white">{journey.weeklyHours} saat</strong>
          </span>
        </div>
        <span className="text-[11px] text-slate-500">
          {completedDaysCount >= 5
            ? 'Ritim çok iyi, aynı çizgide devam.'
            : completedDaysCount > 0
            ? 'Küçük adımlarla seri büyüyor.'
            : 'Bugünkü ilk görevi tamamlayıp seriyi başlat.'}
        </span>
      </div>

      {/* Ana Grid: Dikey Haftalık Timeline + Günlük Görev Kartı */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Sol: Haftalık Dikey Timeline */}
        <div className="md:col-span-5 bg-[#12151c] border border-white/[0.08] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <span className="text-xs font-semibold text-white">Haftalık Akış</span>
            <span className="text-[11px] font-mono text-slate-400">{completedDaysCount} gün bitti</span>
          </div>

          <div className="relative pl-1">
            <div className="absolute left-[15px] top-4 bottom-4 w-px bg-gradient-to-b from-white/15 via-white/10 to-transparent pointer-events-none" />

            <div className="space-y-2">
              {journey.weekPlan.map((day) => {
                const allDone = !day.isOffDay && day.tasks.length > 0 && day.tasks.every((t) => t.completed);
                const doneTasks = day.tasks.filter((t) => t.completed).length;
                const isSelected = day.dayId === selectedDay?.dayId;
                const isToday = day.dayId === todayId;

                return (
                  <div key={day.dayId} className="relative flex items-center gap-3 group">
                    <div
                      className={`relative z-10 w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition ${
                        allDone
                          ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                          : day.isOffDay
                          ? 'bg-amber-500/10 border-amber-400/30 text-amber-300'
                          : isSelected
                          ? 'bg-indigo-500/20 border-indigo-400/60 text-indigo-200 ring-4 ring-indigo-500/10'
                          : 'bg-[#0b0d12] border-white/10 text-slate-400'
                      }`}
                    >
                      {allDone ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : day.isOffDay ? (
                        <Coffee className="w-3.5 h-3.5" />
                      ) : (
                        <span className="text-[10px] font-mono font-semibold">{day.short}</span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedDayId(day.dayId)}
                      className={`flex-1 px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-left transition ${
                        isSelected
                          ? 'bg-white/[0.06] border-white/20 text-white'
                          : 'bg-[#0b0d12] border-white/[0.06] text-slate-300 hover:border-white/15 hover:text-white'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-medium flex items-center gap-1.5">
                          <span>{day.label}</span>
                          {isToday && (
                            <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                              Bugün
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {day.isOffDay
                            ? 'Dinlenme günü'
                            : day.tasks.length === 0
                            ? 'Görev yok'
                            : `${doneTasks}/${day.tasks.length} görev • ${day.totalHours} sa`}
                        </div>
                      </div>
                      <ChevronRight className={`w-3.5 h-3.5 transition ${isSelected ? 'text-white' : 'text-slate-600'}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sağ: Seçili Günün Görev Kartı */}
        <div className="md:col-span-7 bg-[#12151c] border border-white/[0.08] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-3.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                {selectedDay.dayId === todayId ? 'Bugünkü Plan' : 'Seçili Gün'}
              </div>
              <h3 className="text-lg font-semibold text-white">{selectedDay.label}</h3>
            </div>

            <div className="flex items-center gap-2">
              {hasPendingInSelected && (
                <button
                  type="button"
                  onClick={() => postponeDayTasks(selectedDay.dayId)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-[#0b0d12] hover:bg-amber-500/10 border border-white/10 hover:border-amber-400/40 text-slate-300 hover:text-amber-200 px-3 py-1.5 rounded-lg transition"
                >
                  <ArrowRight className="w-3 h-3" />
                  <span>Kaydır</span>
                </button>
              )}
              <span className="inline-flex items-center gap-1 text-[11px] font-mono bg-[#0b0d12] border border-white/[0.07] text-slate-300 px-2.5 py-1.5 rounded-lg">
                <Clock className="w-3 h-3 text-emerald-400" />
                {selectedDay.isOffDay ? 'Tatil' : `${selectedDay.totalHours} sa`}
              </span>
            </div>
          </div>

          {selectedDay.isOffDay ? (
            <div className="py-12 text-center space-y-2 border border-dashed border-white/[0.08] rounded-xl">
              <Coffee className="w-7 h-7 text-amber-300/80 mx-auto" />
              <div className="text-sm font-medium text-white">Dinlenme Günü</div>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Bugün ara veriyorsun. İstersen soldan diğer günleri seçip görevleri önceden görebilirsin.
              </p>
            </div>
          ) : selectedDay.tasks.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 border border-dashed border-white/[0.08] rounded-xl">
              Bu gün için bekleyen görev kalmadı.
            </div>
          ) : (
            <div className="space-y-2.5">
              {selectedDay.tasks.map((task) => (
                <div
                  key={task.id}
                  className={`p-4 rounded-xl border transition space-y-3 ${
                    task.completed
                      ? 'bg-white/[0.02] border-emerald-500/20'
                      : 'bg-[#0b0d12] border-white/[0.07] hover:border-white/15'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleTask(selectedDay.dayId, task.id)}
                      className="flex items-start gap-3 text-left flex-1 min-w-0"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4.5 h-4.5 text-slate-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-sm font-medium ${task.completed ? 'line-through text-slate-500' : 'text-white'}`}>
                            {task.subject}
                          </span>
                          {task.isPriority && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-400/20">
                              Öncelik
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">{task.topicTitle}</p>
                      </div>
                    </button>

                    <span className="text-[11px] font-mono text-slate-300 bg-white/[0.04] border border-white/[0.07] px-2 py-0.5 rounded-md shrink-0">
                      {task.hours} sa
                    </span>
                  </div>

                  {/* Direkt Aksiyon Köprüsü */}
                  <div className="flex flex-wrap items-center gap-1.5 pl-7">
                    <button
                      type="button"
                      onClick={() => onOpenSubject?.(task.subject)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-slate-200 transition"
                    >
                      <BookOpen className="w-3 h-3 text-indigo-300" />
                      <span>Konuyu Aç</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartQuickMock?.(task.subject)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-indigo-500/15 border border-white/[0.08] hover:border-indigo-400/35 text-slate-200 transition"
                    >
                      <Zap className="w-3 h-3 text-amber-300" />
                      <span>10 Soru Çöz</span>
                    </button>

                    {!task.completed && (
                      <button
                        type="button"
                        onClick={(e) => swapTaskTopic(e, selectedDay.dayId, task.id, task.subject)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/[0.05] transition ml-auto"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Değiştir</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

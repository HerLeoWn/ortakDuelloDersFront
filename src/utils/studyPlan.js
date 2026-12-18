export const WEEK_DAYS = [
  { id: 1, short: 'Pzt', label: 'Pazartesi' },
  { id: 2, short: 'Sal', label: 'Salı' },
  { id: 3, short: 'Çar', label: 'Çarşamba' },
  { id: 4, short: 'Per', label: 'Perşembe' },
  { id: 5, short: 'Cum', label: 'Cuma' },
  { id: 6, short: 'Cmt', label: 'Cumartesi' },
  { id: 0, short: 'Paz', label: 'Pazar' }
];

export function getDefaultExamDate(exam = 'KPSS') {
  const ex = String(exam || '').toUpperCase();
  if (ex.includes('YKS')) return '2027-06-19';
  if (ex.includes('DGS')) return '2027-07-18';
  if (ex.includes('KPSS')) return '2027-09-12';
  if (ex.includes('ALES')) return '2027-04-18';
  if (ex.includes('LGS')) return '2027-06-13';
  return '2027-06-20';
}

export function getDaysRemaining(targetDateStr) {
  if (!targetDateStr) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(`${targetDateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.max(0, Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
}

export function formatDateTR(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function getRoadmapSubjects(roadmap = []) {
  const seen = new Set();
  const list = [];
  for (const course of roadmap) {
    if (!course?.subject) continue;
    const key = course.subject.trim();
    if (!seen.has(key)) {
      seen.add(key);
      list.push(key);
    }
  }
  return list;
}

/**
 * Sıfır token, tamamen algoritmik haftalık çalışma planı üretici.
 * Tamamlanmamış konuları öncelikli derslere daha fazla ağırlık vererek günlere dağıtır.
 */
export function generateWeeklyStudyPlan({
  roadmap = [],
  dailyHours = 3,
  offDays = [0],
  prioritySubjects = [],
  examDate = ''
}) {
  const daysLeft = getDaysRemaining(examDate);
  const studyDays = WEEK_DAYS.filter((d) => !offDays.includes(d.id));
  const activeStudyDays = studyDays.length > 0 ? studyDays : [WEEK_DAYS[0]];

  // Tamamlanmamış konuları ders bazında grupla
  const pendingBySubject = {};
  for (const course of roadmap) {
    const subject = course?.subject;
    if (!subject) continue;
    const todos = (course.topics || []).filter((t) => t.status !== 'done');
    if (todos.length > 0) {
      if (!pendingBySubject[subject]) pendingBySubject[subject] = [];
      todos.forEach((t) => {
        pendingBySubject[subject].push({
          topicId: t.id,
          topicTitle: t.title,
          category: course.category || '',
          subject
        });
      });
    }
  }

  const subjectKeys = Object.keys(pendingBySubject);

  // Ağırlıklı ders sırası (öncelikli dersler 2 kat daha sık görünür)
  const weightedSubjects = [];
  subjectKeys.forEach((sub) => {
    const weight = prioritySubjects.includes(sub) ? 2 : 1;
    for (let i = 0; i < weight; i++) weightedSubjects.push(sub);
  });

  // Günlük slot sayısı: <=2 saat -> 1 ders, <=4 saat -> 2 ders, >4 saat -> 3 ders
  const slotsPerDay = dailyHours <= 1 ? 1 : dailyHours < 4 ? 2 : 3;
  const cursorBySubject = {};
  subjectKeys.forEach((s) => { cursorBySubject[s] = 0; });

  // Planı oluşturulan günden (bugünden) başlayarak konuları sırayla dağıt
  const todayId = new Date().getDay();
  const startIdx = Math.max(0, WEEK_DAYS.findIndex((d) => d.id === todayId));
  const rotatedDays = [...WEEK_DAYS.slice(startIdx), ...WEEK_DAYS.slice(0, startIdx)];

  let weightIdx = 0;
  const generatedByDayId = {};
  rotatedDays.forEach((day) => {
    const isOffDay = offDays.includes(day.id);
    if (isOffDay || weightedSubjects.length === 0) {
      generatedByDayId[day.id] = {
        dayId: day.id,
        short: day.short,
        label: day.label,
        isOffDay,
        totalHours: isOffDay ? 0 : dailyHours,
        tasks: []
      };
      return;
    }

    const picked = [];
    const usedToday = new Set();
    let guard = 0;
    while (picked.length < slotsPerDay && guard < weightedSubjects.length * 2) {
      const sub = weightedSubjects[weightIdx % weightedSubjects.length];
      weightIdx += 1;
      guard += 1;
      if (usedToday.has(sub) && subjectKeys.length >= slotsPerDay) continue;
      usedToday.add(sub);
      picked.push(sub);
    }

    const baseHour = Number((dailyHours / picked.length).toFixed(1));
    const tasks = picked.map((sub, i) => {
      const list = pendingBySubject[sub] || [];
      const cur = cursorBySubject[sub] || 0;
      const topic = list.length > 0 ? list[cur % list.length] : null;
      cursorBySubject[sub] = cur + 1;
      const halfStep = Math.round((dailyHours / picked.length) * 2) / 2;
      const hours = i === picked.length - 1
        ? Math.max(0.5, Number((dailyHours - halfStep * (picked.length - 1)).toFixed(1)))
        : Math.max(0.5, halfStep);

      return {
        id: `d${day.id}-t${i}-${topic?.topicId || sub}`,
        subject: sub,
        category: topic?.category || '',
        topicId: topic?.topicId || null,
        topicTitle: topic?.topicTitle || `${sub} Genel Tekrar`,
        hours: Math.max(0.5, hours),
        isPriority: prioritySubjects.includes(sub),
        completed: false
      };
    });

    generatedByDayId[day.id] = {
      dayId: day.id,
      short: day.short,
      label: day.label,
      isOffDay: false,
      totalHours: dailyHours,
      tasks
    };
  });

  // Arayüzde haftalık görünümü Pzt -> Paz düzeninde koru
  const weekPlan = WEEK_DAYS.map((d) => generatedByDayId[d.id]);

  return {
    createdAt: new Date().toISOString(),
    examDate,
    daysLeft,
    dailyHours,
    offDays,
    prioritySubjects,
    weeklyHours: Number((dailyHours * activeStudyDays.length).toFixed(1)),
    weekPlan
  };
}

const storageKey = (userId) => `biz_calisiyoruz_journey_v1_${userId || 'guest'}`;

export function loadJourneyState(userId) {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveJourneyState(userId, state) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(state));
  } catch (err) {
    console.error('Journey state kaydedilemedi:', err);
  }
}

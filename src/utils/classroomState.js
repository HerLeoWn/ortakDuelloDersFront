export function createClassroomSession({ sessionId, topic, presenterId, locksAt = null }) {
  return {
    sessionId,
    topic,
    presenterId,
    locksAt,
    phase: 'prep', // 'prep' | 'live' | 'qna' | 'later_review' | 'quiz' | 'summary'
    prePoolQuestions: [], // { id, source: 'manual'|'bank'|'ai', stem, options, answerIndex, explanation, authorId }
    questionPool: [],     // { id, userId, userName, topicTag, askedAt, text, status: 'pending'|'active'|'resolved' }
    groupedCards: [],     // { groupKey, topicTag, count, items, resolvedFor: [], laterUserIds: [] }
    laterQueue: [],       // { groupKey, topicTag, text, userIds, resolved: false }
    activeMicUserId: null,
    quizDraft: [],
    quizApproved: false,
  };
}

export function addPrePoolQuestion(session, q) {
  return {
    ...session,
    prePoolQuestions: [...session.prePoolQuestions, q],
  };
}

export function addPoolQuestion(session, item) {
  const entry = {
    id: item.id || `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    askedAt: item.askedAt || new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
    status: 'pending',
    ...item,
  };
  return {
    ...session,
    questionPool: [...session.questionPool, entry],
  };
}

export function groupQuestionsByMajority(session) {
  const map = new Map();
  for (const q of session.questionPool) {
    const key = (q.topicTag || q.text || 'genel').trim().toLowerCase().slice(0, 40);
    if (!map.has(key)) {
      map.set(key, {
        groupKey: key,
        topicTag: q.topicTag || q.text,
        count: 0,
        items: [],
        resolvedFor: [],
        laterUserIds: [],
      });
    }
    const g = map.get(key);
    g.items.push(q);
    g.count = g.items.length;
  }
  const groupedCards = Array.from(map.values()).sort((a, b) => b.count - a.count);
  return { ...session, groupedCards };
}

export function resolveCardWithAttendance(session, groupKey, understoodUserIds = [], participantIds = []) {
  const laterSet = new Set(session.laterQueue.flatMap((x) => x.userIds));
  let targetCard = null;

  const groupedCards = session.groupedCards.map((card) => {
    if (card.groupKey !== groupKey) return card;
    const missing = participantIds.filter((uid) => !understoodUserIds.includes(uid));
    targetCard = { ...card, resolvedFor: understoodUserIds, laterUserIds: missing };
    return targetCard;
  });

  const laterQueue = [...session.laterQueue];
  if (targetCard && targetCard.laterUserIds.length > 0) {
    const existingIdx = laterQueue.findIndex((x) => x.groupKey === groupKey);
    if (existingIdx >= 0) {
      const merged = Array.from(new Set([...laterQueue[existingIdx].userIds, ...targetCard.laterUserIds]));
      laterQueue[existingIdx] = { ...laterQueue[existingIdx], userIds: merged };
    } else {
      laterQueue.push({
        groupKey,
        topicTag: targetCard.topicTag,
        text: targetCard.items[0]?.text || targetCard.topicTag,
        userIds: targetCard.laterUserIds,
        resolved: false,
      });
    }
  }

  return {
    ...session,
    groupedCards,
    laterQueue,
    activeMicUserId: null,
  };
}

export function canStartQuiz(session) {
  const allLaterResolved = session.laterQueue.every((item) => item.resolved);
  return allLaterResolved && session.quizApproved && session.quizDraft.length > 0;
}

import React, { useState } from 'react';
import { Mic, MicOff, Users, CheckCircle2, Clock, BookOpen, ShieldCheck } from 'lucide-react';
import {
  addPrePoolQuestion,
  addPoolQuestion,
  groupQuestionsByMajority,
  resolveCardWithAttendance,
  canStartQuiz,
} from '../../utils/classroomState';
import { CLASSROOM_EVENTS, emitClassroomEvent } from '../../services/classroomSocket';

export default function ClassroomModePanel({
  roomId,
  session,
  onChangeSession,
  currentUser,
  participants = [],
}) {
  const [questionText, setQuestionText] = useState('');
  const [topicTag, setTopicTag] = useState(session?.topic || '');
  const [preStem, setPreStem] = useState('');
  const [preSource, setPreSource] = useState('manual');

  if (!session) return null;

  const isPresenter = session.presenterId === currentUser?.id;
  const effectiveParticipants = participants.length > 0 ? participants : (currentUser ? [currentUser] : []);
  const participantIds = effectiveParticipants.map((p) => p.id);

  const handleAddPrePool = (e) => {
    e.preventDefault();
    if (!preStem.trim()) return;
    const q = {
      id: `pre_${Date.now()}`,
      source: preSource,
      stem: preStem.trim(),
      options: ['A', 'B', 'C', 'D'],
      answerIndex: 0,
      explanation: '',
      authorId: currentUser?.id,
    };
    const next = addPrePoolQuestion(session, q);
    onChangeSession(next);
    emitClassroomEvent(CLASSROOM_EVENTS.PREPOOL_ADD, { roomId, question: q });
    setPreStem('');
  };

  const handleSubmitQuestion = (e) => {
    e.preventDefault();
    if (!questionText.trim()) return;
    const next = addPoolQuestion(session, {
      userId: currentUser?.id,
      userName: currentUser?.name || 'Öğrenci',
      topicTag: topicTag.trim() || session.topic,
      text: questionText.trim(),
    });
    onChangeSession(next);
    emitClassroomEvent(CLASSROOM_EVENTS.QUESTION_SUBMIT, {
      roomId,
      userId: currentUser?.id,
      userName: currentUser?.name,
      topicTag: topicTag.trim() || session.topic,
      text: questionText.trim(),
    });
    setQuestionText('');
  };

  const handleGroup = () => {
    const next = groupQuestionsByMajority(session);
    onChangeSession(next);
    emitClassroomEvent(CLASSROOM_EVENTS.GROUP_QUESTIONS, { roomId });
  };

  const handleGrantMic = (userId) => {
    if (!isPresenter) return;
    onChangeSession({ ...session, activeMicUserId: userId });
    emitClassroomEvent(CLASSROOM_EVENTS.MIC_GRANT, { roomId, userId });
  };

  const handleAckUnderstood = (groupKey) => {
    const card = session.groupedCards.find((c) => c.groupKey === groupKey);
    const prevResolved = card?.resolvedFor || [];
    const nextResolved = Array.from(new Set([...prevResolved, currentUser?.id]));
    const next = resolveCardWithAttendance(session, groupKey, nextResolved, participantIds);
    onChangeSession(next);
    emitClassroomEvent(CLASSROOM_EVENTS.ACK_UNDERSTOOD, { roomId, groupKey, userId: currentUser?.id });
  };

  const handleResolveLater = (index) => {
    if (!isPresenter) return;
    const laterQueue = session.laterQueue.map((item, idx) =>
      idx === index ? { ...item, resolved: true } : item
    );
    const next = { ...session, laterQueue };
    onChangeSession(next);
    emitClassroomEvent(CLASSROOM_EVENTS.LATER_RESOLVE, { roomId, index });
  };

  const handleApproveQuiz = () => {
    if (!isPresenter) return;
    const draft = session.quizDraft.length
      ? session.quizDraft
      : session.prePoolQuestions.slice(0, 10);
    const next = { ...session, quizDraft: draft, quizApproved: true };
    onChangeSession(next);
    emitClassroomEvent(CLASSROOM_EVENTS.QUIZ_APPROVE, { roomId, count: draft.length });
  };

  const quizReady = canStartQuiz(session);

  return (
    <div className="space-y-4 rounded-xl border border-slate-700/70 bg-slate-900/80 p-4 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-amber-400" />
          <span className="font-semibold">Sınıf Modu (Beta) — {session.topic}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Users className="h-4 w-4" />
          <span>{effectiveParticipants.length} kişi</span>
          {session.activeMicUserId ? (
            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
              <Mic className="h-3.5 w-3.5" /> Söz açık
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-slate-400">
              <MicOff className="h-3.5 w-3.5" /> Kapalı
            </span>
          )}
        </div>
      </div>

      {/* 1. Ön-Havuz */}
      <form onSubmit={handleAddPrePool} className="space-y-2">
        <div className="text-xs font-medium text-slate-300">
          Ön-Havuz Soru Yükleme ({session.prePoolQuestions.length} soru hazır)
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={preSource}
            onChange={(e) => setPreSource(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs"
          >
            <option value="manual">Manuel</option>
            <option value="bank">Soru Bankası</option>
            <option value="ai">Yapay Zeka</option>
          </select>
          <input
            value={preStem}
            onChange={(e) => setPreStem(e.target.value)}
            placeholder="Ders öncesi deneme sorusu ekle..."
            className="min-w-[200px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium hover:bg-indigo-500"
          >
            Havuzla
          </button>
        </div>
      </form>

      {/* 2. Sorum Var */}
      <form onSubmit={handleSubmitQuestion} className="space-y-2">
        <div className="text-xs font-medium text-slate-300">
          Anlatım Sırası Soru Havuzu ({session.questionPool.length} kayıt)
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={topicTag}
            onChange={(e) => setTopicTag(e.target.value)}
            placeholder="Alt başlık (örn. mecaz)"
            className="w-40 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs"
          />
          <input
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder="Sorum Var: anlamadığın yeri yaz..."
            className="min-w-[200px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
          >
            Sorum Var
          </button>
          {isPresenter && (
            <button
              type="button"
              onClick={handleGroup}
              className="rounded-lg border border-slate-600 px-3 py-1.5 text-xs hover:bg-slate-800"
            >
              Çoğunluğa Göre Grupla
            </button>
          )}
        </div>
      </form>

      {/* 3. Gruplanmış Q&A */}
      {session.groupedCards.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-300">Çoğunluk Öncelikli Q&A</div>
          {session.groupedCards.map((card) => (
            <div
              key={card.groupKey}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-xs"
            >
              <div>
                <span className="font-semibold text-amber-300">{card.count} kişi</span>{' '}
                <span>{card.topicTag}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {isPresenter && card.items[0]?.userId && (
                  <button
                    type="button"
                    onClick={() => handleGrantMic(card.items[0].userId)}
                    className="rounded bg-emerald-600/80 px-2 py-1 hover:bg-emerald-600"
                  >
                    Mikrofon İzni Ver
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleAckUnderstood(card.groupKey)}
                  className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 hover:bg-slate-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Anladım
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Sonradan Kuyruğu */}
      {session.laterQueue.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-rose-300">
            <Clock className="h-3.5 w-3.5" /> Sonradan Kuyruğu (Deneme Öncesi Tekrar)
          </div>
          {session.laterQueue.map((item, idx) => (
            <div
              key={item.groupKey}
              className="flex items-center justify-between rounded-lg border border-rose-500/30 bg-rose-950/20 px-3 py-2 text-xs"
            >
              <span>
                {item.topicTag} — {item.userIds.length} kişi bekliyor{' '}
                {item.resolved ? '(Tamam)' : '(Açık)'}
              </span>
              {isPresenter && !item.resolved && (
                <button
                  type="button"
                  onClick={() => handleResolveLater(idx)}
                  className="rounded bg-rose-600 px-2 py-1 hover:bg-rose-500"
                >
                  Tekrarı Kapat
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 5. Mini Deneme Kilidi */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-xs">
        <div className="flex items-center gap-1.5 text-slate-300">
          <ShieldCheck className="h-4 w-4 text-indigo-400" />
          <span>
            Mini Deneme Durumu:{' '}
            {quizReady ? 'Açılabilir (Sonradan kuyruğu tamam)' : 'Kilitli (Önce Sonradan tekrarları + onay)'}
          </span>
        </div>
        {isPresenter && (
          <button
            type="button"
            onClick={handleApproveQuiz}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 font-medium hover:bg-emerald-500"
          >
            Taslağı Onayla ({session.prePoolQuestions.length} soru)
          </button>
        )}
      </div>
    </div>
  );
}

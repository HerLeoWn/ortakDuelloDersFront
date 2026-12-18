import React, { useState, useEffect, useMemo } from 'react';
import { apiRequest } from '../../services/socket';
import { RotateCcw, Check, Eye, CalendarClock, Sparkles } from 'lucide-react';

const INTERVAL_DAYS = [1, 3, 7, 14];
const srKey = (userId) => `biz_sr_schedule_v1_${userId || 'guest'}`;

function loadSchedule(userId) {
  try {
    const raw = localStorage.getItem(srKey(userId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveSchedule(userId, data) {
  try {
    localStorage.setItem(srKey(userId), JSON.stringify(data));
  } catch {}
}

export default function SpacedRepetitionBox({ userId }) {
  const [notes, setNotes] = useState([]);
  const [schedule, setSchedule] = useState(() => loadSchedule(userId));
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    setSchedule(loadSchedule(userId));
    if (!userId) return;
    apiRequest(`/api/notes/${userId}`)
      .then((res) => setNotes(res.notes || []))
      .catch(() => {});
  }, [userId]);

  const now = Date.now();

  const dueNotes = useMemo(() => {
    return notes.filter((n) => {
      const entry = schedule[n.id];
      if (!entry) return true; // Hiç tekrar edilmemişse bugün tekrar edilsin
      return entry.nextReviewAt <= now;
    });
  }, [notes, schedule, now]);

  const currentNote = dueNotes[0] || null;
  const currentEntry = currentNote ? schedule[currentNote.id] || { level: 0 } : null;

  const markReview = (remembered) => {
    if (!currentNote) return;
    const prevLevel = currentEntry?.level || 0;
    const nextLevel = remembered
      ? Math.min(INTERVAL_DAYS.length - 1, prevLevel + 1)
      : 0;
    const days = remembered ? INTERVAL_DAYS[nextLevel] : 1;
    const next = {
      ...schedule,
      [currentNote.id]: {
        level: nextLevel,
        lastReviewedAt: Date.now(),
        nextReviewAt: Date.now() + days * 24 * 60 * 60 * 1000
      }
    };
    setSchedule(next);
    saveSchedule(userId, next);
    setShowAnswer(false);
  };

  if (notes.length === 0) return null;

  return (
    <div className="bg-[#12151c] border border-white/[0.08] rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-semibold text-white">Aralıklı Tekrar Kutusu</span>
          <span className="text-[10px] font-mono text-slate-500">1 • 3 • 7 • 14 gün</span>
        </div>
        <span className={`text-[11px] font-mono px-2 py-0.5 rounded-md border ${
          dueNotes.length > 0
            ? 'bg-amber-500/10 border-amber-400/30 text-amber-300'
            : 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
        }`}>
          {dueNotes.length > 0 ? `${dueNotes.length} soru bekliyor` : 'Bugün tamamlandı'}
        </span>
      </div>

      {!currentNote ? (
        <div className="py-5 text-center space-y-1">
          <Sparkles className="w-5 h-5 text-emerald-400 mx-auto" />
          <div className="text-xs font-medium text-white">Tekrar edilmesi gereken soru kalmadı.</div>
          <p className="text-[11px] text-slate-500">Günü geldiğinde burada otomatik sıraya girer.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>{currentNote.subject_group || 'Genel'} {currentNote.topic_title ? `• ${currentNote.topic_title}` : ''}</span>
            <span>Aşama {Math.min(4, (currentEntry?.level || 0) + 1)}/4</span>
          </div>

          <div className="bg-[#0b0d12] border border-white/[0.07] rounded-xl p-4 space-y-3">
            <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
              {currentNote.question_text}
            </p>

            {showAnswer && (
              <div className="pt-3 border-t border-white/[0.06] space-y-1">
                <div className="text-xs text-emerald-400 font-semibold">
                  Doğru Cevap: {currentNote.correct_answer}
                </div>
                {currentNote.user_note && (
                  <div className="text-[11px] text-slate-400 italic">Not: {currentNote.user_note}</div>
                )}
              </div>
            )}
          </div>

          {!showAnswer ? (
            <button
              type="button"
              onClick={() => setShowAnswer(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium bg-white text-slate-950 hover:bg-slate-200 px-4 py-2 rounded-lg transition"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Cevabı Göster</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => markReview(false)}
                className="inline-flex items-center gap-1.5 text-xs font-medium bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 px-3.5 py-2 rounded-lg transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Hatırlamadım (1 gün)</span>
              </button>
              <button
                type="button"
                onClick={() => markReview(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-200 px-3.5 py-2 rounded-lg transition"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Hatırladım ({INTERVAL_DAYS[Math.min(INTERVAL_DAYS.length - 1, (currentEntry?.level || 0) + 1)]} gün)</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

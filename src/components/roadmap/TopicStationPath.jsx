import React, { useState, useEffect, useMemo } from 'react';
import { apiRequest } from '../../services/socket';
import {
  Check, Clock, StickyNote, AlertCircle, X, Save,
  ChevronRight, BookOpen, CheckCircle2, Circle
} from 'lucide-react';

const noteKey = (userId, topicId) => `biz_topic_note_${userId || 'guest'}_${topicId}`;

export default function TopicStationPath({
  userId,
  subject,
  topics = [],
  onChangeStatus
}) {
  const [activeTopic, setActiveTopic] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [allWrongNotes, setAllWrongNotes] = useState([]);
  const [savedNotice, setSavedNotice] = useState(false);
  const [filter, setFilter] = useState('all'); // all | pending | noted | wrong

  useEffect(() => {
    if (!userId) return;
    apiRequest(`/api/notes/${userId}`)
      .then((res) => setAllWrongNotes(res.notes || []))
      .catch(() => {});
  }, [userId]);

  const openStation = (topic) => {
    setActiveTopic(topic);
    setSavedNotice(false);
    try {
      setNoteDraft(localStorage.getItem(noteKey(userId, topic.id)) || '');
    } catch {
      setNoteDraft('');
    }
  };

  const handleSaveNote = () => {
    if (!activeTopic) return;
    try {
      localStorage.setItem(noteKey(userId, activeTopic.id), noteDraft.trim());
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1600);
    } catch {}
  };

  const hasLocalNote = (topicId) => {
    try {
      return Boolean((localStorage.getItem(noteKey(userId, topicId)) || '').trim());
    } catch {
      return false;
    }
  };

  const getWrongCountForTopic = (topicTitle = '') => {
    const t = topicTitle.toLowerCase();
    return allWrongNotes.filter(
      (n) =>
        (n.topic_title || '').toLowerCase().includes(t) ||
        (t.length > 4 && (n.subject_group || '').toLowerCase().includes(t))
    ).length;
  };

  const activeWrongQuestions = useMemo(() => {
    if (!activeTopic) return [];
    const t = (activeTopic.title || '').toLowerCase();
    const s = (subject || '').toLowerCase();
    return allWrongNotes.filter((n) => {
      const nt = (n.topic_title || '').toLowerCase();
      const ns = (n.subject_group || '').toLowerCase();
      return nt.includes(t) || (nt && t.includes(nt)) || (s && ns.includes(s) && nt === t);
    });
  }, [activeTopic, allWrongNotes, subject]);

  const doneCount = topics.filter((t) => t.status === 'done').length;

  const filteredTopics = useMemo(() => {
    return topics.filter((topic) => {
      if (filter === 'pending') return topic.status !== 'done';
      if (filter === 'noted') return hasLocalNote(topic.id);
      if (filter === 'wrong') return getWrongCountForTopic(topic.title) > 0;
      return true;
    });
  }, [topics, filter, allWrongNotes]);

  return (
    <div className="space-y-4">
      {/* Minimalist Üst Filtre & Sayaç */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.06]">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `Tümü (${topics.length})` },
            { id: 'pending', label: `Kalan (${topics.length - doneCount})` },
            { id: 'noted', label: 'Notlu' },
            { id: 'wrong', label: 'Yanlışlı' }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1 rounded-lg text-[11px] font-medium transition border ${
                filter === f.id
                  ? 'bg-white text-slate-950 border-white'
                  : 'bg-transparent text-slate-400 border-white/[0.07] hover:text-white hover:border-white/15'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <span className="text-[11px] font-mono text-slate-400">
          {doneCount}/{topics.length} tamamlandı
        </span>
      </div>

      {/* Modern Dikey Timeline */}
      {filteredTopics.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-white/[0.08] rounded-2xl">
          Bu filtrede gösterilecek konu yok.
        </div>
      ) : (
        <div className="relative pl-1">
          {/* Arka Dikey Çizgi */}
          <div className="absolute left-[15px] top-4 bottom-4 w-px bg-gradient-to-b from-white/15 via-white/10 to-transparent pointer-events-none" />

          <div className="space-y-2.5">
            {filteredTopics.map((topic) => {
              const originalIdx = topics.findIndex((t) => t.id === topic.id);
              const isDone = topic.status === 'done';
              const isStudying = topic.status === 'studying';
              const wrongCount = getWrongCountForTopic(topic.title);
              const noted = hasLocalNote(topic.id);

              return (
                <div key={topic.id} className="relative flex items-center gap-3.5 group">
                  {/* Düğüm */}
                  <button
                    type="button"
                    onClick={() =>
                      onChangeStatus?.(
                        topic.id,
                        isDone ? 'todo' : isStudying ? 'done' : 'studying'
                      )
                    }
                    title="Durumu hızlı değiştir"
                    className={`relative z-10 w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition ${
                      isDone
                        ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                        : isStudying
                        ? 'bg-indigo-500/20 border-indigo-400/60 text-indigo-200 ring-4 ring-indigo-500/10'
                        : 'bg-[#11141b] border-white/10 text-slate-500 hover:border-white/30 hover:text-slate-200'
                    }`}
                  >
                    {isDone ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : isStudying ? (
                      <Clock className="w-3.5 h-3.5" />
                    ) : (
                      <span className="text-[11px] font-mono">{originalIdx + 1}</span>
                    )}
                  </button>

                  {/* Kart */}
                  <button
                    type="button"
                    onClick={() => openStation(topic)}
                    className={`flex-1 min-w-0 px-4 py-3 rounded-xl border flex items-center justify-between gap-3 text-left transition ${
                      isDone
                        ? 'bg-white/[0.02] border-white/[0.05] hover:border-emerald-500/30'
                        : isStudying
                        ? 'bg-indigo-500/[0.06] border-indigo-400/25 hover:border-indigo-400/45'
                        : 'bg-[#11141b] border-white/[0.07] hover:bg-[#171b24] hover:border-white/15'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-[13px] font-medium truncate ${
                          isDone
                            ? 'text-slate-500 line-through decoration-slate-600'
                            : isStudying
                            ? 'text-white'
                            : 'text-slate-200 group-hover:text-white'
                        }`}
                      >
                        {topic.title}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-[10px]">
                        <span
                          className={
                            isDone
                              ? 'text-emerald-400/80'
                              : isStudying
                              ? 'text-indigo-300'
                              : 'text-slate-500'
                          }
                        >
                          {isDone ? 'Tamamlandı' : isStudying ? 'Çalışılıyor' : 'Sırada'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {noted && (
                        <span
                          title="Kişisel notun var"
                          className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-sky-500/10 border border-sky-400/20 text-sky-300"
                        >
                          <StickyNote className="w-3 h-3" />
                        </span>
                      )}
                      {wrongCount > 0 && (
                        <span
                          title={`${wrongCount} yanlış soru`}
                          className="inline-flex items-center gap-1 px-2 h-6 rounded-lg bg-rose-500/10 border border-rose-400/25 text-rose-300 text-[10px] font-mono font-semibold"
                        >
                          <AlertCircle className="w-3 h-3" />
                          {wrongCount}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-300 group-hover:translate-x-0.5 transition" />
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sade & Modern Detay Paneli */}
      {activeTopic && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveTopic(null)}
        >
          <div
            className="w-full max-w-lg max-h-[85vh] bg-[#12151c] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-white/[0.07] flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  <BookOpen className="w-3 h-3" />
                  <span>{subject}</span>
                </div>
                <h3 className="text-base font-semibold text-white leading-snug">{activeTopic.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTopic(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Segmented Durum Seçici */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0b0d12] border border-white/[0.07]">
                {[
                  { id: 'todo', label: 'Sırada', Icon: Circle },
                  { id: 'studying', label: 'Çalışılıyor', Icon: Clock },
                  { id: 'done', label: 'Tamamlandı', Icon: CheckCircle2 }
                ].map(({ id, label, Icon }) => {
                  const selected = activeTopic.status === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        onChangeStatus?.(activeTopic.id, id);
                        setActiveTopic((prev) => (prev ? { ...prev, status: id } : prev));
                      }}
                      className={`py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition ${
                        selected
                          ? id === 'done'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                            : id === 'studying'
                            ? 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30'
                            : 'bg-white/10 text-white border border-white/10'
                          : 'text-slate-500 hover:text-slate-300 border border-transparent'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Kişisel Not */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300">
                    <StickyNote className="w-3.5 h-3.5 text-sky-400" />
                    <span>Konu Notum</span>
                  </label>
                  {savedNotice && (
                    <span className="text-[11px] text-emerald-400 font-medium">Kaydedildi</span>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Formül, püf noktası veya kısa özet..."
                  className="w-full bg-[#0b0d12] border border-white/[0.08] focus:border-white/25 rounded-xl p-3 text-xs text-slate-100 outline-none resize-none"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveNote}
                    className="inline-flex items-center gap-1.5 bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold px-3.5 py-2 rounded-lg transition"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Kaydet</span>
                  </button>
                </div>
              </div>

              {/* Yanlış Sorular */}
              <div className="space-y-2.5 pt-3 border-t border-white/[0.06]">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Kayıtlı Yanlış Sorular ({activeWrongQuestions.length})</span>
                </div>

                {activeWrongQuestions.length === 0 ? (
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Bu konuyla eşleşen yanlış soru kaydı yok. Düelloda kaydettiğin sorular otomatik burada listelenir.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {activeWrongQuestions.map((n) => (
                      <div key={n.id} className="bg-[#0b0d12] border border-white/[0.07] rounded-xl p-3 space-y-1">
                        <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">{n.question_text}</p>
                        <div className="text-[11px] text-emerald-400 font-medium">
                          Doğru: {n.correct_answer}
                        </div>
                        {n.user_note && (
                          <div className="text-[11px] text-slate-400 italic">{n.user_note}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

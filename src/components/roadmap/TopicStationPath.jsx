import React, { useState, useEffect, useMemo } from 'react';
import { apiRequest } from '../../services/socket';
import {
  CheckCircle2, Circle, Clock, Star, StickyNote, AlertCircle,
  X, Save, BookOpen, Sparkles, Compass
} from 'lucide-react';

// Kıvrımlı patika için X koordinatları (yüzde olarak)
const X_PATTERN = [50, 74, 50, 26];
const STEP_Y = 128;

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
      setTimeout(() => setSavedNotice(false), 1800);
    } catch {}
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

  const hasLocalNote = (topicId) => {
    try {
      return Boolean((localStorage.getItem(noteKey(userId, topicId)) || '').trim());
    } catch {
      return false;
    }
  };

  // Düğümler arası kıvrımlı SVG yolu hesaplama
  const nodes = topics.map((topic, idx) => ({
    topic,
    idx,
    x: X_PATTERN[idx % X_PATTERN.length],
    y: 64 + idx * STEP_Y
  }));

  const pathHeight = Math.max(200, nodes.length * STEP_Y + 32);
  const doneCount = topics.filter((t) => t.status === 'done').length;

  const curveD = nodes.reduce((acc, node, i) => {
    if (i === 0) return `M ${node.x * 3.6} ${node.y}`;
    const prev = nodes[i - 1];
    const x1 = prev.x * 3.6;
    const y1 = prev.y;
    const x2 = node.x * 3.6;
    const y2 = node.y;
    const midY = (y1 + y2) / 2;
    return `${acc} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
  }, '');

  return (
    <div className="py-2">
      {/* Dostane Üst Karşılama Şeridi */}
      <div className="mb-4 rounded-2xl bg-gradient-to-r from-indigo-500/10 via-sky-500/10 to-emerald-500/10 border border-white/10 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-300 shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-white">
              {doneCount === topics.length && topics.length > 0
                ? 'Tüm durakları tamamladın, efsane iş!'
                : doneCount > 0
                ? 'Harika gidiyorsun, adım adım ilerliyoruz!'
                : 'Hazırsan ilk duraktan başlayalım'}
            </div>
            <div className="text-[11px] text-slate-400">
              İstasyonlara dokun, notunu al ve yanlışlarını gözden geçir.
            </div>
          </div>
        </div>
        <span className="text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/25 px-2.5 py-1 rounded-full shrink-0">
          {doneCount}/{topics.length}
        </span>
      </div>

      {/* Kıvrımlı Patika Alanı */}
      <div className="relative mx-auto w-full max-w-[360px]" style={{ height: pathHeight }}>
        {/* Arka Plan SVG Yolu */}
        {nodes.length > 1 && (
          <svg
            viewBox={`0 0 360 ${pathHeight}`}
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
          >
            {/* Yumuşak alt gölge yolu */}
            <path
              d={curveD}
              fill="none"
              stroke="rgba(99, 102, 241, 0.14)"
              strokeWidth="12"
              strokeLinecap="round"
            />
            {/* Kesikli patika çizgisi */}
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

        {/* İstasyon Düğümleri */}
        {nodes.map(({ topic, idx, x, y }) => {
          const isDone = topic.status === 'done';
          const isStudying = topic.status === 'studying';
          const wrongCount = getWrongCountForTopic(topic.title);
          const noted = hasLocalNote(topic.id);

          // Konu etiketi her zaman düğümün içeriye bakan tarafında dursun ki taşmasın
          const alignRight = x < 45;
          const alignLeft = x > 55;

          return (
            <div
              key={topic.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              style={{ left: `${x}%`, top: `${y}px` }}
            >
              <div className="relative group">
                {/* Çalışılıyor ise yumuşak hale */}
                {isStudying && (
                  <span className="absolute -inset-2 rounded-full bg-indigo-500/20 animate-ping pointer-events-none" />
                )}

                <button
                  type="button"
                  onClick={() => openStation(topic)}
                  className={`relative w-[68px] h-[68px] rounded-full flex items-center justify-center transition-all duration-150 hover:-translate-y-0.5 active:translate-y-1 active:border-b-2 ${
                    isDone
                      ? 'bg-gradient-to-b from-emerald-400 to-emerald-500 border-b-[6px] border-emerald-700 text-white shadow-lg shadow-emerald-950/60'
                      : isStudying
                      ? 'bg-gradient-to-b from-indigo-400 to-indigo-600 border-b-[6px] border-indigo-800 text-white shadow-lg shadow-indigo-950/70'
                      : 'bg-gradient-to-b from-slate-700 to-slate-800 border-b-[6px] border-slate-950 text-slate-200 hover:from-slate-600 hover:to-slate-700 shadow-lg shadow-black/40'
                  }`}
                >
                  {/* Üst parlama efekti */}
                  <span className="absolute top-1.5 w-10 h-3 rounded-full bg-white/25 pointer-events-none" />

                  {isDone ? (
                    <Star className="w-7 h-7 fill-amber-200 text-amber-100 drop-shadow" />
                  ) : isStudying ? (
                    <Sparkles className="w-6 h-6 text-white drop-shadow" />
                  ) : (
                    <span className="text-base font-black tracking-tight">{idx + 1}</span>
                  )}
                </button>

                {/* Not rozeti */}
                {noted && (
                  <span
                    title="Bu konuda notun var"
                    className="absolute -top-1 -left-1 w-6 h-6 rounded-full bg-sky-500 border-2 border-[#161920] text-white flex items-center justify-center shadow"
                  >
                    <StickyNote className="w-3 h-3" />
                  </span>
                )}

                {/* Yanlış soru rozeti */}
                {wrongCount > 0 && (
                  <span
                    title={`${wrongCount} yanlış soru`}
                    className="absolute -top-1 -right-1 min-w-[22px] h-6 px-1.5 rounded-full bg-rose-500 border-2 border-[#161920] text-white text-[10px] font-black flex items-center justify-center shadow"
                  >
                    {wrongCount}
                  </span>
                )}
              </div>

              {/* Yumuşak Konu Etiketi */}
              <button
                type="button"
                onClick={() => openStation(topic)}
                className={`mt-2.5 max-w-[148px] px-2.5 py-1 rounded-xl text-[11px] font-semibold leading-tight text-center backdrop-blur-sm border transition ${
                  alignRight ? 'translate-x-1' : alignLeft ? '-translate-x-1' : ''
                } ${
                  isDone
                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
                    : isStudying
                    ? 'bg-indigo-500/15 border-indigo-500/35 text-indigo-100'
                    : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {topic.title}
              </button>
            </div>
          );
        })}
      </div>

      {/* İstasyon Detay Modalı */}
      {activeTopic && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveTopic(null)}
        >
          <div
            className="w-full max-w-lg max-h-[85vh] bg-[#161920] border border-white/10 rounded-[28px] shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 bg-gradient-to-r from-indigo-500/10 via-transparent to-emerald-500/10 border-b border-slate-800 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-300 uppercase tracking-wider">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{subject} Durağı</span>
                </div>
                <h3 className="text-lg font-bold text-white leading-snug">{activeTopic.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTopic(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Durum Seçici */}
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'todo', label: 'Sırada', Icon: Circle, cls: 'bg-slate-800 border-slate-600 text-white' },
                  { id: 'studying', label: 'Çalışılıyor', Icon: Clock, cls: 'bg-indigo-500/20 border-indigo-400/60 text-indigo-200' },
                  { id: 'done', label: 'Tamamlandı', Icon: CheckCircle2, cls: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200' }
                ].map(({ id, label, Icon, cls }) => {
                  const selected = activeTopic.status === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        onChangeStatus?.(activeTopic.id, id);
                        setActiveTopic((prev) => (prev ? { ...prev, status: id } : prev));
                      }}
                      className={`py-2.5 px-2 rounded-2xl border-2 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                        selected ? cls : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Konu Notu */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                    <StickyNote className="w-4 h-4" />
                    <span>Bu Konuya Özel Notum</span>
                  </div>
                  {savedNotice && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                      <Sparkles className="w-3 h-3" /> Kaydedildi
                    </span>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Aklında kalmasını istediğin kısa bir not veya kural yaz..."
                  className="w-full bg-slate-950/90 border border-slate-800 focus:border-sky-500 rounded-xl p-3 text-xs text-slate-100 outline-none resize-none"
                />
                <button
                  type="button"
                  onClick={handleSaveNote}
                  className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 border-b-[3px] border-sky-800 active:translate-y-0.5 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Notu Kaydet</span>
                </button>
              </div>

              {/* Yanlış Sorular Kutucuğu */}
              <div className="bg-rose-950/20 border border-rose-500/25 rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                  <AlertCircle className="w-4 h-4" />
                  <span>Bu Konudaki Yanlış Sorularım ({activeWrongQuestions.length})</span>
                </div>

                {activeWrongQuestions.length === 0 ? (
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Henüz bu konuyla eşleşen bir yanlış soru yok. Düelloda takıldığın soruları
                    “Notlarıma Kaydet” ile eklediğinde otomatik olarak burada görünecek.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {activeWrongQuestions.map((n) => (
                      <div key={n.id} className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-1.5">
                        <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">{n.question_text}</p>
                        <div className="text-[11px] text-emerald-400 font-semibold">
                          Doğru Cevap: {n.correct_answer}
                        </div>
                        {n.user_note && (
                          <div className="text-[11px] text-slate-400 italic">Not: {n.user_note}</div>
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

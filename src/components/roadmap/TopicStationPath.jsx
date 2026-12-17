import React, { useState, useEffect, useMemo } from 'react';
import { apiRequest } from '../../services/socket';
import {
  CheckCircle2, Circle, Clock, Star, StickyNote, AlertCircle,
  X, Save, BookOpen, Sparkles
} from 'lucide-react';

const OFFSETS = ['ml-0', 'ml-10', 'ml-20', 'ml-10', 'ml-0', '-ml-10', 'ml-0'];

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

  // Kullanıcının Notlarım (yanlış sorular) listesini bir kez çek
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

  return (
    <div className="py-4">
      {/* Duolingo Tarzı Dikey Kıvrımlı İstasyon Yolu */}
      <div className="flex flex-col items-center gap-5 py-2">
        {topics.map((topic, idx) => {
          const isDone = topic.status === 'done';
          const isStudying = topic.status === 'studying';
          const wrongCount = getWrongCountForTopic(topic.title);
          const noted = hasLocalNote(topic.id);
          const offset = OFFSETS[idx % OFFSETS.length];

          return (
            <div key={topic.id} className={`flex flex-col items-center transition ${offset}`}>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => openStation(topic)}
                  className={`relative w-16 h-16 rounded-full border-4 flex items-center justify-center transition-transform active:scale-95 ${
                    isDone
                      ? 'bg-emerald-600 border-emerald-300 text-white shadow-lg shadow-emerald-950/60'
                      : isStudying
                      ? 'bg-indigo-600 border-indigo-300 text-white scale-105 shadow-lg shadow-indigo-950/60'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  {isStudying && (
                    <span className="absolute -inset-1.5 rounded-full border-2 border-indigo-400/50 animate-ping pointer-events-none" />
                  )}
                  {isDone ? (
                    <Star className="w-6 h-6 fill-amber-300 text-amber-300" />
                  ) : isStudying ? (
                    <Clock className="w-6 h-6" />
                  ) : (
                    <span className="text-sm font-extrabold">{idx + 1}</span>
                  )}
                </button>

                {/* Not varsa küçük mavi rozet */}
                {noted && (
                  <span
                    title="Bu konuda notun var"
                    className="absolute -top-1 -left-1 w-5 h-5 rounded-full bg-sky-500 border-2 border-[#161920] text-white flex items-center justify-center"
                  >
                    <StickyNote className="w-2.5 h-2.5" />
                  </span>
                )}

                {/* Yanlış soru varsa kırmızı sayaç rozeti */}
                {wrongCount > 0 && (
                  <span
                    title={`${wrongCount} yanlış soru kaydı`}
                    className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 border-2 border-[#161920] text-white text-[10px] font-bold flex items-center justify-center"
                  >
                    {wrongCount}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => openStation(topic)}
                className={`mt-2 max-w-[180px] text-center text-xs font-semibold leading-snug hover:text-white transition ${
                  isDone ? 'text-emerald-300' : isStudying ? 'text-indigo-300' : 'text-slate-300'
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
            className="w-full max-w-lg max-h-[85vh] bg-[#161920] border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Üst Başlık */}
            <div className="p-5 border-b border-slate-800 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-400 uppercase tracking-wider">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{subject} İstasyonu</span>
                </div>
                <h3 className="text-lg font-bold text-white leading-snug">{activeTopic.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTopic(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Durum Seçici */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'todo', label: 'Sırada', Icon: Circle, cls: 'border-slate-700 text-slate-300' },
                  { id: 'studying', label: 'Çalışılıyor', Icon: Clock, cls: 'border-indigo-500/60 bg-indigo-500/15 text-indigo-300' },
                  { id: 'done', label: 'Tamamlandı', Icon: CheckCircle2, cls: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300' }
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
                      className={`py-2.5 px-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                        selected ? cls : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* İstasyona Özel Not Alanı */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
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
                  placeholder="Önemli formüller, unuttuğun kurallar veya kısa özetini buraya yaz..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl p-3 text-xs text-slate-100 outline-none resize-none"
                />
                <button
                  type="button"
                  onClick={handleSaveNote}
                  className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Notu Kaydet</span>
                </button>
              </div>

              {/* İlgili Yanlış Sorular Kutucuğu */}
              <div className="bg-rose-950/20 border border-rose-500/30 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                    <AlertCircle className="w-4 h-4" />
                    <span>Bu Konudaki Yanlış Sorularım ({activeWrongQuestions.length})</span>
                  </div>
                </div>

                {activeWrongQuestions.length === 0 ? (
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Bu konu başlığıyla eşleşen kayıtlı yanlış soru henüz yok. Düelloda takıldığın soruları
                    “Notlarıma Kaydet” ile eklediğinde otomatik olarak burada listelenir.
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

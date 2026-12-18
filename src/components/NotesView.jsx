import React, { useState, useEffect, useMemo } from 'react';
import { apiRequest } from '../services/socket';
import SpacedRepetitionBox from './notes/SpacedRepetitionBox';
import {
  BookmarkCheck, FolderOpen, ChevronDown, ChevronRight, Trash2,
  CheckCircle2, UserCheck, Search, Play, RotateCcw, ArrowLeft, Eye, XCircle
} from 'lucide-react';

export default function NotesView({ userId }) {
  const [notes, setNotes] = useState([]);
  const [openGroups, setOpenGroups] = useState({});
  const [searchQuery, setSearchQuery] = useState('');

  // Tekrar Çöz Modu State'leri
  const [reviewGroup, setReviewGroup] = useState(null);
  const [reviewItems, setReviewItems] = useState([]);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewStats, setReviewStats] = useState({ remembered: 0, retry: 0 });
  const [reviewDone, setReviewDone] = useState(false);

  useEffect(() => {
    if (!userId) return;
    apiRequest(`/api/notes/${userId}`)
      .then((res) => {
        const fetched = res.notes || [];
        setNotes(fetched);
        if (fetched.length > 0) setOpenGroups({ [fetched[0].subject_group]: true });
      })
      .catch(console.error);
  }, [userId]);

  const handleDeleteNote = async (noteId) => {
    try {
      await apiRequest(`/api/notes/${noteId}`, { method: 'DELETE' });
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    } catch (err) {
      console.error(err);
    }
  };

  const startReview = (groupName, items) => {
    setReviewGroup(groupName);
    setReviewItems(items);
    setReviewIdx(0);
    setRevealed(false);
    setReviewStats({ remembered: 0, retry: 0 });
    setReviewDone(false);
  };

  const handleMarkReview = (isRemembered) => {
    setReviewStats((s) => ({
      remembered: s.remembered + (isRemembered ? 1 : 0),
      retry: s.retry + (isRemembered ? 0 : 1)
    }));
    if (reviewIdx < reviewItems.length - 1) {
      setReviewIdx((i) => i + 1);
      setRevealed(false);
    } else {
      setReviewDone(true);
    }
  };

  const groupedNotes = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const filtered = notes.filter((n) =>
      n.question_text.toLowerCase().includes(q) ||
      n.user_note.toLowerCase().includes(q) ||
      n.subject_group.toLowerCase().includes(q)
    );
    return filtered.reduce((acc, item) => {
      const g = item.subject_group || 'Genel Notlar';
      if (!acc[g]) acc[g] = [];
      acc[g].push(item);
      return acc;
    }, {});
  }, [notes, searchQuery]);

  // Tekrar Çöz Ekranı
  if (reviewGroup && reviewItems.length > 0) {
    const current = reviewItems[reviewIdx];
    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="bg-[#161920] border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">Tekrar Çöz Modu</span>
            <h3 className="text-base font-bold text-white">{reviewGroup} ({reviewIdx + 1} / {reviewItems.length})</h3>
          </div>
          <button
            type="button"
            onClick={() => setReviewGroup(null)}
            className="inline-flex items-center gap-1.5 text-xs bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 px-3.5 py-2 rounded-xl"
          >
            <ArrowLeft className="w-3.5 h-3.5" /><span>Notlara Dön</span>
          </button>
        </div>

        {reviewDone ? (
          <div className="bg-[#161920] border border-emerald-500/40 rounded-3xl p-8 text-center space-y-5">
            <h2 className="text-2xl font-bold text-white">Tekrar Oturumu Tamamlandı</h2>
            <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4">
                <div className="text-2xl font-bold text-emerald-400">{reviewStats.remembered}</div>
                <div className="text-xs text-slate-400 mt-1">Hatırladım</div>
              </div>
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4">
                <div className="text-2xl font-bold text-amber-400">{reviewStats.retry}</div>
                <div className="text-xs text-slate-400 mt-1">Tekrar Bak</div>
              </div>
            </div>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => startReview(reviewGroup, reviewItems)}
                className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-5 py-2.5 rounded-xl"
              >
                <RotateCcw className="w-3.5 h-3.5" /><span>Baştan Çöz</span>
              </button>
              <button
                type="button"
                onClick={() => setReviewGroup(null)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-5 py-2.5 rounded-xl"
              >
                Klasöre Dön
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-5">
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-slate-800 text-slate-300">
              {current.topic_title}
            </span>
            <p className="text-sm md:text-base text-slate-100 leading-relaxed whitespace-pre-line">
              {current.question_text}
            </p>

            {!revealed ? (
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold py-3.5 rounded-2xl inline-flex items-center justify-center gap-2 transition"
              >
                <Eye className="w-4 h-4" /><span>Cevabı ve Çözüm Notunu Göster</span>
              </button>
            ) : (
              <div className="space-y-4 pt-2 border-t border-slate-800">
                <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2.5 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Doğru Cevap: <strong>{current.correct_answer}</strong></span>
                </div>
                <div className="bg-slate-900 border border-indigo-500/25 rounded-xl p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-400">
                    <UserCheck className="w-3.5 h-3.5" /><span>Çözüm Notu ({current.explained_by})</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{current.user_note}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleMarkReview(false)}
                    className="bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold py-3 rounded-xl inline-flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" /><span>Tekrar Bakacağım</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMarkReview(true)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-3 rounded-xl inline-flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" /><span>Hatırladım / Öğrendim</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  const groupNames = Object.keys(groupedNotes);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <BookmarkCheck className="w-4 h-4" /><span>Kişisel Hata ve Öğrenme Defteri</span>
          </div>
          <h2 className="text-xl font-bold text-white">Notlarım ({notes.length})</h2>
          <p className="text-xs text-slate-400 mt-0.5">Klasör bazlı yanlışlarını tek tıkla tekrar çözebilirsin.</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Notlarda ara..."
            className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl py-2 pl-10 pr-4 text-xs text-white outline-none"
          />
        </div>
      </div>

      {groupNames.length === 0 ? (
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-10 text-center space-y-2">
          <FolderOpen className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-300">Henüz Kayıtlı Notun Yok</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Düelloda takıldığın soruları “Notlarıma Kaydet” ile buraya ekleyebilirsin.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupNames.map((group) => {
            const isOpen = !!openGroups[group];
            const items = groupedNotes[group];
            return (
              <div key={group} className="bg-[#161920] border border-slate-800 rounded-2xl overflow-hidden">
      <SpacedRepetitionBox userId={userId} />
                <div className="p-5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-900/50 transition">
                  <button
                    type="button"
                    onClick={() => setOpenGroups((p) => ({ ...p, [group]: !p[group] }))}
                    className="flex items-center gap-3 text-left flex-1"
                  >
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">{group}</h3>
                      <span className="text-xs text-slate-400">{items.length} kayıtlı soru notu</span>
                    </div>
                  </button>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => startReview(group, items)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 px-3 py-1.5 rounded-xl transition"
                    >
                      <Play className="w-3.5 h-3.5" /><span>Tekrar Çöz</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenGroups((p) => ({ ...p, [group]: !p[group] }))}
                      className="p-1 text-slate-400"
                    >
                      {isOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-slate-800/80 bg-slate-950/40 p-4 space-y-3">
                    {items.map((note) => (
                      <div key={note.id} className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-slate-800 text-slate-300">
                            {note.topic_title}
                          </span>
                          <button type="button" onClick={() => handleDeleteNote(note.id)} className="text-slate-500 hover:text-rose-400">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs md:text-sm text-slate-200 leading-relaxed whitespace-pre-line">{note.question_text}</p>
                        <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-xl">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Doğru Cevap: <strong>{note.correct_answer}</strong></span>
                        </div>
                        <div className="bg-[#161920] border border-indigo-500/25 rounded-xl p-3 space-y-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-400">
                            <UserCheck className="w-3.5 h-3.5" /><span>Çözüm Notu ({note.explained_by})</span>
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">{note.user_note}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * DOSYA: src/components/NotesView.jsx
 * AMAÇ: Kullanıcının ortak çalışma sırasında kaydettiği soruları ve çözümleri
 *       ders başlıkları altında gruplandırarak düzenli ve temiz bir şekilde sunar.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { apiRequest } from '../services/socket';
import {
  BookmarkCheck, FolderOpen, ChevronDown, ChevronRight,
  Trash2, CheckCircle2, UserCheck, Search
} from 'lucide-react';

export default function NotesView({ userId }) {
  const [notes, setNotes] = useState([]);
  const [openGroups, setOpenGroups] = useState({});
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!userId) return;
    apiRequest(`/api/notes/${userId}`)
      .then((res) => {
        const fetched = res.notes || [];
        setNotes(fetched);
        // İlk grubu varsayılan açık bırak
        if (fetched.length > 0) {
          setOpenGroups({ [fetched[0].subject_group]: true });
        }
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

  // Notları ders adına (subject_group) göre gruplandır
  const groupedNotes = useMemo(() => {
    const filtered = notes.filter(
      (n) =>
        n.question_text.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.user_note.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.subject_group.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return filtered.reduce((acc, item) => {
      const group = item.subject_group || 'Genel Notlar';
      if (!acc[group]) acc[group] = [];
      acc[group].push(item);
      return acc;
    }, {});
  }, [notes, searchQuery]);

  const groupNames = Object.keys(groupedNotes);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Üst Başlık ve Arama Çubuğu */}
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <BookmarkCheck className="w-4 h-4" />
            <span>Kişisel Hata ve Öğrenme Defteri</span>
          </div>
          <h2 className="text-xl font-bold text-white">Notlarım ({notes.length})</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Düellolarda takıldığın ve çözümünü öğrendiğin sorular derslere göre otomatik gruplandırılır.
          </p>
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

      {/* Gruplandırılmış Not Klasörleri */}
      {groupNames.length === 0 ? (
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-10 text-center space-y-2">
          <FolderOpen className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-300">Henüz Kayıtlı Notun Yok</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Ortak ders sırasında bilemediğin soruları arkadaşın anlattıktan sonra “Notlarıma Kaydet” butonuna basarak buraya ekleyebilirsin.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupNames.map((group) => {
            const isOpen = !!openGroups[group];
            const items = groupedNotes[group];

            return (
              <div
                key={group}
                className="bg-[#161920] border border-slate-800 rounded-2xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenGroups((prev) => ({ ...prev, [group]: !prev[group] }))}
                  className="w-full p-5 flex items-center justify-between text-left hover:bg-slate-900/50 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">{group}</h3>
                      <span className="text-xs text-slate-400">{items.length} kayıtlı soru notu</span>
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-5 h-5 text-slate-400" />
                  )}
                </button>

                {isOpen && (
                  <div className="border-t border-slate-800/80 bg-slate-950/40 p-4 space-y-3">
                    {items.map((note) => (
                      <div
                        key={note.id}
                        className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-slate-800 text-slate-300">
                            {note.topic_title}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(note.id)}
                            className="text-slate-500 hover:text-rose-400 transition"
                            title="Notu Sil"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="text-xs md:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                          {note.question_text}
                        </p>

                        <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-xl">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Doğru Cevap: <strong>{note.correct_answer}</strong></span>
                        </div>

                        <div className="bg-[#161920] border border-indigo-500/25 rounded-xl p-3 space-y-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-400">
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Çözüm Notu ({note.explained_by})</span>
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {note.user_note}
                          </p>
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
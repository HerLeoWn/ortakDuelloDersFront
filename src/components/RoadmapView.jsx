/**
 * DOSYA: src/components/RoadmapView.jsx
 * AMAÇ: Kullanıcının sınav müfredatını dinamik gösterir, yeni konu ekleme/silme
 *       ve genel tamamlanma yüzdesini canlı olarak hesaplar.
 */

import React, { useState } from 'react';
import {
  ChevronDown, ChevronRight, CheckCircle2,
  Circle, BookOpen, RefreshCw, Plus, Trash2
} from 'lucide-react';

export default function RoadmapView({
  exam,
  track,
  roadmap,
  onToggleTopic,
  onAddTopic,
  onDeleteTopic,
  onChangeExam
}) {
  const [openSubjects, setOpenSubjects] = useState([roadmap[0]?.id]);
  const [newTopicInputs, setNewTopicInputs] = useState({});

  const toggleAccordion = (subjectId) => {
    setOpenSubjects((prev) =>
      prev.includes(subjectId) ? prev.filter((id) => id !== subjectId) : [...prev, subjectId]
    );
  };

  // Genel ilerleme hesaplama
  const allTopics = roadmap.flatMap((c) => c.topics || []);
  const completedTopics = allTopics.filter((t) => t.status === 'done').length;
  const overallPercent = allTopics.length > 0 ? Math.round((completedTopics / allTopics.length) * 100) : 0;

  const handleAddSubmit = (e, courseId) => {
    e.preventDefault();
    const title = (newTopicInputs[courseId] || '').trim();
    if (!title) return;
    onAddTopic(courseId, title);
    setNewTopicInputs((prev) => ({ ...prev, [courseId]: '' }));
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Üst Özet & Genel İlerleme Kartı */}
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">
              {exam} {track && `(${track})`} Yol Haritan
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Derslerin üzerine tıklayarak alt konuları yönetebilir veya kendi özel başlığını ekleyebilirsin.
            </p>
          </div>

          <button
            type="button"
            onClick={onChangeExam}
            className="inline-flex items-center gap-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-indigo-400 border border-slate-800 px-3.5 py-2 rounded-xl transition self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sınavı Değiştir</span>
          </button>
        </div>

        {/* Dinamik Genel İlerleme Çubuğu */}
        <div className="pt-2">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-400">Genel Müfredat İlerlemesi</span>
            <span className="font-semibold text-emerald-400">
              {completedTopics} / {allTopics.length} Konu (%{overallPercent})
            </span>
          </div>
          <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Dersler & Dropdown Alt Konu Listesi */}
      <div className="space-y-3">
        {roadmap.map((course, index) => {
          const isOpen = openSubjects.includes(course.id);
          const doneCount = course.topics.filter((t) => t.status === 'done').length;
          const totalCount = course.topics.length;
          const progressPercent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

          return (
            <div
              key={course.id}
              className="bg-[#161920] border border-slate-800 rounded-2xl overflow-hidden transition"
            >
              <button
                type="button"
                onClick={() => toggleAccordion(course.id)}
                className="w-full p-5 flex items-center justify-between text-left hover:bg-slate-900/50 transition"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-xs">
                    {index + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-indigo-400">{course.category}</span>
                      <span className="text-[11px] text-slate-500">• {doneCount}/{totalCount} Konu</span>
                    </div>
                    <h3 className="text-base font-bold text-white mt-0.5">{course.subject}</h3>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline-block text-xs font-medium text-slate-400 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                    %{progressPercent}
                  </span>
                  {isOpen ? (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-5 h-5 text-slate-400" />
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="border-t border-slate-800/80 bg-slate-950/40 p-3.5 space-y-2.5">
                  {course.topics.map((topic) => (
                    <div
                      key={topic.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 hover:border-slate-700 transition group"
                    >
                      <div
                        onClick={() => onToggleTopic(course.id, topic.id)}
                        className="flex items-center gap-3 flex-1 cursor-pointer"
                      >
                        {topic.status === 'done' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                        {topic.status === 'studying' && <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />}
                        {topic.status === 'todo' && <Circle className="w-4 h-4 text-slate-600 shrink-0" />}
                        <span
                          className={`text-xs md:text-sm ${
                            topic.status === 'done' ? 'line-through text-slate-500' : 'text-slate-200'
                          }`}
                        >
                          {topic.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleTopic(course.id, topic.id)}
                          className={`text-[11px] px-2.5 py-0.5 rounded-md font-medium shrink-0 ${
                            topic.status === 'done'
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : topic.status === 'studying'
                              ? 'bg-amber-500/10 text-amber-400'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {topic.status === 'done' ? 'Tamamlandı' : topic.status === 'studying' ? 'Çalışılıyor' : 'Sırada'}
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteTopic(course.id, topic.id)}
                          className="p-1 text-slate-600 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition"
                          title="Konuyu Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Yeni Özel Alt Konu Ekleme Formu */}
                  <form onSubmit={(e) => handleAddSubmit(e, course.id)} className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newTopicInputs[course.id] || ''}
                      onChange={(e) =>
                        setNewTopicInputs((prev) => ({ ...prev, [course.id]: e.target.value }))
                      }
                      placeholder={`${course.subject} için yeni konu başlığı ekle...`}
                      className="flex-1 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none"
                    />
                    <button
                      type="submit"
                      className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Ekle</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
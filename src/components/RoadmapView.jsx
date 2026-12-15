/**
 * DOSYA: src/components/RoadmapView.jsx
 * AMAÇ: Müfredatı 3 katmanlı düzenli yapıda sunar:
 *       1) Oturum / Bölüm (TYT, AYT, Genel Yetenek, Genel Kültür vb.)
 *       2) Dersler (Türkçe, Matematik, Fizik, Kimya, Biyoloji, Felsefe, Din...)
 *       3) Alt Konular (Paragraf, Sözcükte Anlam, Üslü Sayılar...)
 */

import React, { useState, useMemo } from 'react';
import {
  ChevronDown, ChevronRight, CheckCircle2,
  Circle, BookOpen, RefreshCw, Plus, Trash2, Layers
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
  // Oturumları (TYT, AYT, Genel Yetenek, Genel Kültür vb.) grupla
  const groupedByCategory = useMemo(() => {
    return (roadmap || []).reduce((acc, course) => {
      const cat = course.category || 'Dersler';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(course);
      return acc;
    }, {});
  }, [roadmap]);

  const categories = Object.keys(groupedByCategory);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [openSubjects, setOpenSubjects] = useState({});
  const [newTopicInputs, setNewTopicInputs] = useState({});

  const toggleSubject = (subjectId) => {
    setOpenSubjects((prev) => ({ ...prev, [subjectId]: !prev[subjectId] }));
  };

  // Genel ilerleme hesaplama
  const allTopics = (roadmap || []).flatMap((c) => c.topics || []);
  const completedTopics = allTopics.filter((t) => t.status === 'done').length;
  const overallPercent = allTopics.length > 0 ? Math.round((completedTopics / allTopics.length) * 100) : 0;

  const handleAddSubmit = (e, courseId) => {
    e.preventDefault();
    const title = (newTopicInputs[courseId] || '').trim();
    if (!title) return;
    onAddTopic(courseId, title);
    setNewTopicInputs((prev) => ({ ...prev, [courseId]: '' }));
  };

  const visibleCategories = selectedCategory === 'ALL'
    ? categories
    : categories.filter((c) => c === selectedCategory);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Üst Başlık ve Genel İlerleme */}
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">
              {exam} {track && `(${track})`} Yol Haritan
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Oturum ve ders bazlı gruplandırılmış konu ağacı. Derse tıklayarak alt başlıkları açabilirsin.
            </p>
          </div>

          <button
            type="button"
            onClick={onChangeExam}
            className="inline-flex items-center gap-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-indigo-400 border border-slate-800 px-3.5 py-2 rounded-xl transition self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sınavı Yeniden Oluştur</span>
          </button>
        </div>

        {/* Genel İlerleme Barı */}
        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-400">Toplam Müfredat İlerlemesi</span>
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

        {/* Oturum Sekmeleri (Tümü | TYT | AYT vb.) */}
        {categories.length > 1 && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800/80">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                selectedCategory === 'ALL'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Tümü ({categories.length} Oturum)
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 3 KATMANLI HİYERARŞİ: OTURUM -> DERSLER -> ALT KONULAR */}
      {visibleCategories.map((categoryName) => {
        const courses = groupedByCategory[categoryName] || [];

        return (
          <div key={categoryName} className="space-y-3">
            {/* 1. Katman: Oturum / Bölüm Başlığı (TYT, AYT, Genel Yetenek vb.) */}
            <div className="flex items-center gap-2 px-1 pt-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-300">
                {categoryName}
              </h3>
              <div className="h-px flex-1 bg-slate-800/80 ml-2" />
            </div>

            {/* 2. Katman: Dersler (Türkçe, Matematik, Fizik, Kimya, Biyoloji...) */}
            {courses.map((course) => {
              const isOpen = !!openSubjects[course.id];
              const doneCount = (course.topics || []).filter((t) => t.status === 'done').length;
              const totalCount = (course.topics || []).length;
              const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

              return (
                <div
                  key={course.id}
                  className="bg-[#161920] border border-slate-800 rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleSubject(course.id)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-900/50 transition"
                  >
                    <div className="flex items-center gap-3">
                      <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                      <div>
                        <span className="text-sm md:text-base font-bold text-white block">
                          {course.subject}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {doneCount} / {totalCount} alt konu tamamlandı
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-slate-300 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                        %{percent}
                      </span>
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {/* 3. Katman: Alt Konular (Paragraf, Sözcükte Anlam, Üslü Sayılar...) */}
                  {isOpen && (
                    <div className="border-t border-slate-800/80 bg-slate-950/50 p-3.5 pl-6 space-y-2">
                      {(course.topics || []).map((topic) => (
                        <div
                          key={topic.id}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 hover:border-slate-700 transition group"
                        >
                          <div
                            onClick={() => onToggleTopic(course.id, topic.id)}
                            className="flex items-center gap-2.5 flex-1 cursor-pointer"
                          >
                            <span className="text-slate-600 font-mono text-xs select-none">—</span>
                            {topic.status === 'done' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                            {topic.status === 'studying' && <Circle className="w-4 h-4 text-amber-400 shrink-0" />}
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

                      <form onSubmit={(e) => handleAddSubmit(e, course.id)} className="flex gap-2 pt-1.5">
                        <input
                          type="text"
                          value={newTopicInputs[course.id] || ''}
                          onChange={(e) =>
                            setNewTopicInputs((prev) => ({ ...prev, [course.id]: e.target.value }))
                          }
                          placeholder={`${course.subject} için alt konu ekle...`}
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
        );
      })}
    </div>
  );
}
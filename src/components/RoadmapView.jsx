import React, { useState, useMemo } from 'react';
import {
  ChevronDown, ChevronRight, CheckCircle2, Circle, BookOpen,
  RefreshCw, Plus, Trash2, Layers, List, Map
} from 'lucide-react';
import TopicStationPath from './roadmap/TopicStationPath';

export default function RoadmapView({
  userId,
  exam,
  track,
  roadmap,
  onToggleTopic,
  onAddTopic,
  onDeleteTopic,
  onChangeExam
}) {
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
  const [viewMode, setViewMode] = useState('station'); // 'station' | 'list'
  const [openSubjects, setOpenSubjects] = useState({});
  const [newTopicInputs, setNewTopicInputs] = useState({});

  const toggleSubject = (subjectId) => {
    setOpenSubjects((prev) => ({ ...prev, [subjectId]: !prev[subjectId] }));
  };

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

  // İstasyon modalından doğrudan durum seçilince mevcut onToggleTopic sırasını bozmadan ilerlet
  const handleStationStatus = (course, topicId, targetStatus) => {
    const topic = (course.topics || []).find((t) => t.id === topicId);
    if (!topic || topic.status === targetStatus) return;
    const order = ['todo', 'studying', 'done'];
    const curIdx = Math.max(0, order.indexOf(topic.status));
    const tgtIdx = Math.max(0, order.indexOf(targetStatus));
    const steps = (tgtIdx - curIdx + 3) % 3;
    for (let i = 0; i < steps; i++) {
      onToggleTopic(course.id, topicId);
    }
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
              Derse tıklayarak konuları aç; istasyon görünümünde her konuya özel not ve yanlış sorularını gör.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* İstasyon / Liste Geçişi */}
            <div className="inline-flex bg-slate-900 border border-slate-800 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setViewMode('station')}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition ${
                  viewMode === 'station' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>İstasyon</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition ${
                  viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Liste</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onChangeExam}
              className="inline-flex items-center gap-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-indigo-400 border border-slate-800 px-3 py-2 rounded-xl transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Yeniden Oluştur</span>
            </button>
          </div>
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

        {/* Oturum Sekmeleri */}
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

      {/* OTURUM -> DERSLER -> ALT KONULAR */}
      {visibleCategories.map((categoryName) => {
        const courses = groupedByCategory[categoryName] || [];

        return (
          <div key={categoryName} className="space-y-3">
            <div className="flex items-center gap-2 px-1 pt-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-300">
                {categoryName}
              </h3>
              <div className="h-px flex-1 bg-slate-800/80 ml-2" />
            </div>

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

                  {isOpen && (
                    <div className="border-t border-slate-800/80 bg-slate-950/50 p-4 space-y-3">
                      {viewMode === 'station' ? (
                        <TopicStationPath
                          userId={userId}
                          subject={course.subject}
                          topics={course.topics || []}
                          onChangeStatus={(topicId, nextStatus) =>
                            handleStationStatus(course, topicId, nextStatus)
                          }
                        />
                      ) : (
                        <div className="space-y-2 pl-2">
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
                        </div>
                      )}

                      <form onSubmit={(e) => handleAddSubmit(e, course.id)} className="flex gap-2 pt-2 border-t border-slate-800/60">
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

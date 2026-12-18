import React, { useState, useMemo, useEffect } from 'react';
import {
  ChevronRight, CheckCircle2, Circle, BookOpen, ArrowLeft,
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
  onChangeExam,
  initialSubject,
  onClearInitialSubject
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
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [viewMode, setViewMode] = useState('station'); // 'station' | 'list'
  const [newTopicTitle, setNewTopicTitle] = useState('');

  useEffect(() => {
    if (!initialSubject) return;
    const match = (roadmap || []).find((c) =>
      (c.subject || '').toLowerCase() === initialSubject.toLowerCase()
    );
    if (match) setSelectedCourseId(match.id);
    onClearInitialSubject?.();
  }, [initialSubject, roadmap]);

  const selectedCourse = useMemo(
    () => (roadmap || []).find((c) => c.id === selectedCourseId) || null,
    [roadmap, selectedCourseId]
  );

  const allTopics = (roadmap || []).flatMap((c) => c.topics || []);
  const completedTopics = allTopics.filter((t) => t.status === 'done').length;
  const overallPercent = allTopics.length > 0 ? Math.round((completedTopics / allTopics.length) * 100) : 0;

  const handleAddSubmit = (e, courseId) => {
    e.preventDefault();
    const title = newTopicTitle.trim();
    if (!title) return;
    onAddTopic(courseId, title);
    setNewTopicTitle('');
  };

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

  // AYRI DERS SAYFASI (Bir derse tıklandığında tam sayfa açılır)
  if (selectedCourse) {
    const topics = selectedCourse.topics || [];
    const doneCount = topics.filter((t) => t.status === 'done').length;
    const percent = topics.length > 0 ? Math.round((doneCount / topics.length) * 100) : 0;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedCourseId(null);
                setNewTopicTitle('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 px-3.5 py-2 rounded-xl transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Derslere Dön</span>
            </button>

            <div className="inline-flex bg-slate-900 border border-slate-800 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setViewMode('station')}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition ${
                  viewMode === 'station' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>İstasyon</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition ${
                  viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Liste</span>
              </button>
            </div>
          </div>

          <div className="space-y-1">
            {selectedCourse.category && (
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 rounded-full">
                {selectedCourse.category}
              </span>
            )}
            <h2 className="text-2xl font-bold text-white">{selectedCourse.subject}</h2>
            <p className="text-xs text-slate-400">
              İstasyonlara tıklayarak durumunu değiştirebilir, özel not ekleyebilir ve varsa yanlış sorularını görebilirsin.
            </p>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-slate-400">Ders İlerlemesi</span>
              <span className="font-semibold text-emerald-400">
                {doneCount} / {topics.length} alt konu (%{percent})
              </span>
            </div>
            <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-5 md:p-6 space-y-5">
          {viewMode === 'station' ? (
            <TopicStationPath
              userId={userId}
              subject={selectedCourse.subject}
              topics={topics}
              onChangeStatus={(topicId, nextStatus) =>
                handleStationStatus(selectedCourse, topicId, nextStatus)
              }
            />
          ) : (
            <div className="space-y-2">
              {topics.map((topic) => (
                <div
                  key={topic.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 hover:border-slate-700 transition group"
                >
                  <div
                    onClick={() => onToggleTopic(selectedCourse.id, topic.id)}
                    className="flex items-center gap-2.5 flex-1 cursor-pointer"
                  >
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
                      onClick={() => onToggleTopic(selectedCourse.id, topic.id)}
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
                      onClick={() => onDeleteTopic(selectedCourse.id, topic.id)}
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

          <form
            onSubmit={(e) => handleAddSubmit(e, selectedCourse.id)}
            className="flex gap-2 pt-4 border-t border-slate-800/80"
          >
            <input
              type="text"
              value={newTopicTitle}
              onChange={(e) => setNewTopicTitle(e.target.value)}
              placeholder={`${selectedCourse.subject} için yeni alt konu ekle...`}
              className="flex-1 bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-xs text-white outline-none"
            />
            <button
              type="submit"
              className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ekle</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ANA ROADMAP EKRANI (Ders Kartları)
  const visibleCategories = selectedCategory === 'ALL'
    ? categories
    : categories.filter((c) => c === selectedCategory);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">
              {exam} {track && `(${track})`} Yol Haritan
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Bir derse tıklayarak o dersin istasyon sayfasına geçebilirsin.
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
              const doneCount = (course.topics || []).filter((t) => t.status === 'done').length;
              const totalCount = (course.topics || []).length;
              const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => setSelectedCourseId(course.id)}
                  className="w-full bg-[#161920] hover:bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 rounded-2xl px-5 py-4 flex items-center justify-between text-left transition group"
                >
                  <div className="flex items-center gap-3">
                    <BookOpen className="w-4 h-4 text-indigo-400 shrink-0" />
                    <div>
                      <span className="text-sm md:text-base font-bold text-white block group-hover:text-indigo-200 transition">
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
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition" />
                  </div>
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/**
 * DOSYA: src/components/RoadmapView.jsx
 * AMAÇ: Kullanıcının seçtiği sınava (KPSS, YKS, DGS, ALES, LGS) ait dersleri listeler.
 *       Bir derse tıklandığında Dropdown (açılır menü) ile o dersin alt konularını gösterir.
 */

import React, { useState } from 'react';
import {
  ChevronDown, ChevronRight, CheckCircle2,
  Circle, BookOpen, RefreshCw
} from 'lucide-react';

export default function RoadmapView({ exam, track, roadmap, onToggleTopic, onChangeExam }) {
  // Açık olan derslerin ID listesi (Varsayılan olarak ilk ders açık gelir)
  const [openSubjects, setOpenSubjects] = useState([roadmap[0]?.id]);

  const toggleAccordion = (subjectId) => {
    setOpenSubjects((prev) =>
      prev.includes(subjectId) ? prev.filter((id) => id !== subjectId) : [...prev, subjectId]
    );
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Başlık Kartı */}
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">
            {exam} {track && `(${track})`} Yol Haritan
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Alt konuları görmek için derslerin üzerine tıkla, bitirdiğin konuları işaretle.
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

      {/* Dersler & Dropdown Alt Konu Listesi */}
      <div className="space-y-3">
        {roadmap.map((course, index) => {
          const isOpen = openSubjects.includes(course.id);
          const doneCount = course.topics.filter((t) => t.status === 'done').length;
          const totalCount = course.topics.length;
          const progressPercent = Math.round((doneCount / totalCount) * 100);

          return (
            <div
              key={course.id}
              className="bg-[#161920] border border-slate-800 rounded-2xl overflow-hidden transition"
            >
              {/* Ders Başlığı (Tıklanabilir Dropdown Tetikleyici) */}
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

              {/* Açılır Alt Konular Listesi */}
              {isOpen && (
                <div className="border-t border-slate-800/80 bg-slate-950/40 p-3.5 space-y-2">
                  {course.topics.map((topic) => (
                    <div
                      key={topic.id}
                      onClick={() => onToggleTopic(course.id, topic.id)}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 hover:border-slate-700 cursor-pointer transition"
                    >
                      <div className="flex items-center gap-3">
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

                      <span
                        className={`text-[11px] px-2.5 py-0.5 rounded-md font-medium shrink-0 ${
                          topic.status === 'done'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : topic.status === 'studying'
                            ? 'bg-amber-500/10 text-amber-400'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {topic.status === 'done' ? 'Tamamlandı' : topic.status === 'studying' ? 'Çalışılıyor' : 'Sırada'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
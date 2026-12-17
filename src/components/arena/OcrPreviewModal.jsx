import React from 'react';
import { X, Trash2, CheckCircle2, Edit3 } from 'lucide-react';

export default function OcrPreviewModal({ questions, onChange, onClose }) {
  const letters = ['A', 'B', 'C', 'D', 'E'];

  const updateQuestion = (idx, patch) => {
    onChange(questions.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIdx, optIdx, val) => {
    const nextOpts = [...(questions[qIdx].options || [])];
    nextOpts[optIdx] = val;
    updateQuestion(qIdx, { options: nextOpts });
  };

  const deleteQuestion = (idx) => {
    onChange(questions.filter((_, i) => i !== idx));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#161920] border border-slate-700 rounded-3xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-indigo-400" />
            <h3 className="text-base font-bold text-white">
              Taranan Soruları Kontrol Et ve Düzenle ({questions.length})
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
          {questions.length === 0 ? (
            <div className="text-center py-10 text-xs text-slate-500">
              Düzenlenecek soru kalmadı. Pencereyi kapatıp yeni sayfa yükleyebilirsin.
            </div>
          ) : (
            questions.map((q, qIdx) => (
              <div key={q.id || qIdx} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-400">Soru {qIdx + 1}</span>
                  <button
                    type="button"
                    onClick={() => deleteQuestion(qIdx)}
                    className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="w-3.5 h-3.5" /><span>Sil</span>
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={q.text}
                  onChange={(e) => updateQuestion(qIdx, { text: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl p-3 text-xs text-white outline-none"
                />

                <div className="space-y-2">
                  {(q.options || []).map((opt, optIdx) => {
                    const isCorrect = q.correctIndex === optIdx;
                    return (
                      <div key={optIdx} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateQuestion(qIdx, { correctIndex: optIdx })}
                          title="Doğru şık olarak işaretle"
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 text-xs font-bold transition ${
                            isCorrect
                              ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
                              : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          {isCorrect ? <CheckCircle2 className="w-4 h-4" /> : letters[optIdx] || optIdx + 1}
                        </button>
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                          className="flex-1 bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-lg px-3 py-1.5 text-xs text-slate-200 outline-none"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl"
          >
            Değişiklikleri Kaydet ve Kapat
          </button>
        </div>
      </div>
    </div>
  );
}

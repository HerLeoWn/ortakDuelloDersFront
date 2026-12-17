import React, { useState, useEffect, useRef } from 'react';
import { apiRequest } from '../services/socket';
import { playPomodoroAlarm } from '../utils/sound';
import { FileBarChart2, Sparkles, Plus, Trash2, Clock, CheckCircle2, Loader2, ArrowLeft } from 'lucide-react';

export default function MockExamsView({ currentUser, onNotify }) {
  const [exams, setExams] = useState([]);
  const [tab, setTab] = useState('list'); // 'list' | 'manual' | 'ai_exam' | 'ai_result'
  const [title, setTitle] = useState('');
  const [subjects, setSubjects] = useState([
    { name: 'Türkçe', correct: 0, wrong: 0, blank: 0 },
    { name: 'Matematik', correct: 0, wrong: 0, blank: 0 },
  ]);

  // AI Süreli Deneme state'leri
  const [aiCount, setAiCount] = useState(12);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiExam, setAiExam] = useState(null);
  const [aiAnswers, setAiAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [aiSummary, setAiSummary] = useState(null);
  const timerRef = useRef(null);

  const loadExams = () => {
    if (!currentUser?.id) return;
    apiRequest(`/api/mock-exams/${currentUser.id}`)
      .then((res) => setExams(res.exams || []))
      .catch(console.error);
  };

  useEffect(() => { loadExams(); }, [currentUser?.id]);

  useEffect(() => {
    if (tab !== 'ai_exam' || timeLeft <= 0) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          playPomodoroAlarm();
          finishAiExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [tab, timeLeft > 0]);

  const handleSaveManual = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await apiRequest('/api/mock-exams/record', {
        method: 'POST',
        body: JSON.stringify({
          userId: currentUser.id,
          title: title.trim(),
          examType: currentUser.track ? `${currentUser.exam} (${currentUser.track})` : currentUser.exam,
          source: 'manual',
          subjects
        })
      });
      setTitle('');
      loadExams();
      setTab('list');
      onNotify?.('Deneme sonucu kaydedildi.');
    } catch (err) {
      onNotify?.(err.message);
    }
  };

  const handleStartAiExam = async () => {
    setLoadingAi(true);
    try {
      const data = await apiRequest('/api/mock-exams/generate-ai', {
        method: 'POST',
        body: JSON.stringify({ exam: currentUser.exam, track: currentUser.track, questionCount: aiCount })
      });
      setAiExam(data);
      setAiAnswers({});
      setTimeLeft((data.durationMinutes || 15) * 60);
      setTab('ai_exam');
    } catch (err) {
      onNotify?.(err.message || 'AI deneme oluşturulamadı.');
    } finally {
      setLoadingAi(false);
    }
  };

  const finishAiExam = async () => {
    if (!aiExam) return;
    if (timerRef.current) clearInterval(timerRef.current);
    const subjectMap = {};
    aiExam.questions.forEach((q, idx) => {
      const key = `${q.section ? q.section + ' ' : ''}${q.subject || 'Genel'}`;
      if (!subjectMap[key]) subjectMap[key] = { name: key, correct: 0, wrong: 0, blank: 0 };
      const chosen = aiAnswers[idx];
      if (chosen === undefined) subjectMap[key].blank += 1;
      else if (chosen === q.correctIndex) subjectMap[key].correct += 1;
      else subjectMap[key].wrong += 1;
    });

    const subjectArr = Object.values(subjectMap);
    try {
      const res = await apiRequest('/api/mock-exams/record', {
        method: 'POST',
        body: JSON.stringify({
          userId: currentUser.id, title: aiExam.title, examType: aiExam.examType,
          source: 'ai', durationMinutes: aiExam.durationMinutes, subjects: subjectArr
        })
      });
      setAiSummary({ saved: res.exam, subjects: subjectArr });
      loadExams();
      setTab('ai_result');
    } catch (err) {
      setAiSummary({ subjects: subjectArr });
      setTab('ai_result');
    }
  };

  const handleDelete = async (id) => {
    await apiRequest(`/api/mock-exams/${id}`, { method: 'DELETE' }).catch(console.error);
    loadExams();
  };

  const fmtTime = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  if (tab === 'ai_exam' && aiExam) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="bg-[#161920] border border-indigo-500/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 sticky top-16 z-20">
          <div>
            <h3 className="text-sm font-bold text-white">{aiExam.title}</h3>
            <span className="text-xs text-slate-400">{Object.keys(aiAnswers).length} / {aiExam.questions.length} soru işaretlendi</span>
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold inline-flex items-center gap-1.5 ${timeLeft < 60 ? 'bg-rose-500/20 text-rose-300' : 'bg-indigo-500/15 text-indigo-300'}`}>
              <Clock className="w-3.5 h-3.5" />{fmtTime(timeLeft)}
            </span>
            <button type="button" onClick={finishAiExam} className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-xl">
              Denemeyi Bitir
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {aiExam.questions.map((q, idx) => (
            <div key={idx} className="bg-[#161920] border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-indigo-400">
                <span>Soru {idx + 1}</span>
                <span>• {q.section} {q.subject}</span>
                {q.topic && <span className="text-slate-500">({q.topic})</span>}
              </div>
              <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-line">{q.text}</p>
              <div className="space-y-2">
                {(q.options || []).map((opt, optIdx) => (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => setAiAnswers((prev) => ({ ...prev, [idx]: optIdx }))}
                    className={`w-full text-left p-3 rounded-xl border text-xs md:text-sm transition ${
                      aiAnswers[idx] === optIdx
                        ? 'bg-indigo-600/25 border-indigo-500 text-white font-medium'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'ai_result' && aiExam && aiSummary) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="bg-[#161920] border border-emerald-500/40 rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">AI Deneme Sonuç Karnesi</h2>
              <p className="text-xs text-slate-400">{aiExam.title}</p>
            </div>
            <button type="button" onClick={() => setTab('list')} className="inline-flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 px-3.5 py-2 rounded-xl text-white">
              <ArrowLeft className="w-3.5 h-3.5" /><span>Denemelere Dön</span>
            </button>
          </div>
          {aiSummary.saved && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
              <div className="bg-slate-900 rounded-xl p-3"><div className="text-lg font-bold text-emerald-400">{aiSummary.saved.total_correct}</div><div className="text-slate-400">Doğru</div></div>
              <div className="bg-slate-900 rounded-xl p-3"><div className="text-lg font-bold text-rose-400">{aiSummary.saved.total_wrong}</div><div className="text-slate-400">Yanlış</div></div>
              <div className="bg-slate-900 rounded-xl p-3"><div className="text-lg font-bold text-slate-300">{aiSummary.saved.total_blank}</div><div className="text-slate-400">Boş</div></div>
              <div className="bg-indigo-500/15 border border-indigo-500/30 rounded-xl p-3"><div className="text-lg font-bold text-indigo-300">{aiSummary.saved.total_net}</div><div className="text-slate-300">Toplam Net</div></div>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {aiExam.questions.map((q, idx) => {
            const chosen = aiAnswers[idx];
            const ok = chosen === q.correctIndex;
            return (
              <div key={idx} className={`border rounded-2xl p-4 space-y-2 ${ok ? 'bg-emerald-950/25 border-emerald-500/40' : 'bg-rose-950/25 border-rose-500/40'}`}>
                <div className="text-xs font-bold text-white">Soru {idx + 1}: {chosen === undefined ? 'Boş' : ok ? 'Doğru' : 'Yanlış'}</div>
                <p className="text-xs text-slate-200">{q.text}</p>
                <div className="text-xs text-emerald-300">Doğru Cevap: <strong>{q.options[q.correctIndex]}</strong></div>
                {q.explanation && <div className="text-xs text-slate-300 bg-slate-950/50 p-2.5 rounded-xl">{q.explanation}</div>}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileBarChart2 className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-xl font-bold text-white">Deneme Net Takip & AI Deneme</h2>
              <p className="text-xs text-slate-400">Otomatik net hesabı (D - Y/4) ve {currentUser.exam} {currentUser.track} için süreli yapay zeka denemeleri.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select value={aiCount} onChange={(e) => setAiCount(Number(e.target.value))} className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white outline-none">
              <option value={8}>8 Soru</option>
              <option value={12}>12 Soru</option>
              <option value={20}>20 Soru</option>
            </select>
            <button type="button" disabled={loadingAi} onClick={handleStartAiExam} className="bg-gradient-to-r from-indigo-600 to-rose-500 text-white text-xs font-bold px-4 py-2 rounded-xl inline-flex items-center gap-1.5">
              {loadingAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>AI Süreli Deneme Başlat</span>
            </button>
            <button type="button" onClick={() => setTab(tab === 'manual' ? 'list' : 'manual')} className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" /><span>{tab === 'manual' ? 'Listeye Dön' : 'Net Ekle'}</span>
            </button>
          </div>
        </div>
      </div>

      {tab === 'manual' && (
        <form onSubmit={handleSaveManual} className="bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-4">
          <input required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Deneme adı (Örn: Genel Deneme 1)" className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none" />
          <div className="space-y-2.5">
            {subjects.map((s, idx) => {
              const net = ((Number(s.correct) || 0) - (Number(s.wrong) || 0) / 4).toFixed(2);
              return (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input value={s.name} onChange={(e) => setSubjects((p) => p.map((x, i) => i === idx ? { ...x, name: e.target.value } : x))} placeholder="Ders" className="col-span-4 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white" />
                  <input type="number" min="0" value={s.correct} onChange={(e) => setSubjects((p) => p.map((x, i) => i === idx ? { ...x, correct: e.target.value } : x))} placeholder="D" className="col-span-2 bg-slate-900 border border-slate-800 rounded-xl px-2 py-2 text-xs text-emerald-400 text-center" />
                  <input type="number" min="0" value={s.wrong} onChange={(e) => setSubjects((p) => p.map((x, i) => i === idx ? { ...x, wrong: e.target.value } : x))} placeholder="Y" className="col-span-2 bg-slate-900 border border-slate-800 rounded-xl px-2 py-2 text-xs text-rose-400 text-center" />
                  <input type="number" min="0" value={s.blank} onChange={(e) => setSubjects((p) => p.map((x, i) => i === idx ? { ...x, blank: e.target.value } : x))} placeholder="B" className="col-span-2 bg-slate-900 border border-slate-800 rounded-xl px-2 py-2 text-xs text-slate-300 text-center" />
                  <span className="col-span-2 text-xs font-bold text-indigo-300 text-right">{net} N</span>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between pt-2">
            <button type="button" onClick={() => setSubjects((p) => [...p, { name: '', correct: 0, wrong: 0, blank: 0 }])} className="text-xs text-indigo-400 hover:underline">+ Ders Satırı Ekle</button>
            <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl">Denemeyi Kaydet</button>
          </div>
        </form>
      )}

      {tab === 'list' && (
        <div className="space-y-3">
          {exams.length === 0 ? (
            <div className="bg-[#161920] border border-slate-800 rounded-3xl p-10 text-center text-xs text-slate-500">
              Henüz kayıtlı deneme yok. Yukarıdan manuel net ekleyebilir veya AI Süreli Deneme başlatabilirsin.
            </div>
          ) : (
            exams.map((ex) => (
              <div key={ex.id} className="bg-[#161920] border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{ex.title}</h3>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 uppercase">{ex.source === 'ai' ? 'AI' : 'Manuel'}</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {ex.total_correct} Doğru • {ex.total_wrong} Yanlış • {ex.total_blank} Boş
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl">
                    {ex.total_net} Net
                  </span>
                  <button type="button" onClick={() => handleDelete(ex.id)} className="text-slate-500 hover:text-rose-400">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

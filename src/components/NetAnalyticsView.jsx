import React, { useState, useEffect, useMemo } from 'react';
import { apiRequest } from '../services/socket';
import { TrendingUp, TrendingDown, Minus, BarChart3, Activity } from 'lucide-react';

function LineChart({ points = [], color = '#818cf8' }) {
  if (points.length === 0) return null;
  const w = 640, h = 210, padX = 36, padY = 24;
  const vals = points.map((p) => p.value);
  const minVal = Math.min(...vals, 0);
  const maxVal = Math.max(...vals, minVal + 1);
  const range = maxVal - minVal || 1;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? w / 2 : padX + (i / (points.length - 1)) * (w - padX * 2);
    const y = h - padY - ((p.value - minVal) / range) * (h - padY * 2);
    return { ...p, x, y };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPath = coords.length > 1
    ? `M ${coords[0].x},${h - padY} L ${coords.map((c) => `${c.x},${c.y}`).join(' L ')} L ${coords[coords.length - 1].x},${h - padY} Z`
    : '';

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[420px] h-52">
        {[0, 0.5, 1].map((t) => {
          const y = h - padY - t * (h - padY * 2);
          const lbl = (minVal + t * range).toFixed(1);
          return (
            <g key={t}>
              <line x1={padX} y1={y} x2={w - padX} y2={y} stroke="#1e293b" strokeDasharray="4 4" />
              <text x={padX - 8} y={y + 4} textAnchor="end" fill="#64748b" fontSize="10">{lbl}</text>
            </g>
          );
        })}
        {areaPath && <path d={areaPath} fill={color} fillOpacity="0.12" />}
        {coords.length > 1 && <polyline fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" points={polyline} />}
        {coords.map((c, idx) => (
          <g key={idx}>
            <circle cx={c.x} cy={c.y} r="4.5" fill="#0f1115" stroke={color} strokeWidth="2.5" />
            <text x={c.x} y={c.y - 10} textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="bold">{c.value}</text>
            <text x={c.x} y={h - 6} textAnchor="middle" fill="#64748b" fontSize="9">{c.label}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function NetAnalyticsView({ currentUser }) {
  const [exams, setExams] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('ALL');

  useEffect(() => {
    if (!currentUser?.id) return;
    apiRequest(`/api/mock-exams/${currentUser.id}`)
      .then((res) => setExams((res.exams || []).slice().reverse())) // Eskiden yeniye sırala
      .catch(console.error);
  }, [currentUser?.id]);

  const subjectNames = useMemo(() => {
    const set = new Set();
    exams.forEach((ex) => {
      (Array.isArray(ex.subjects) ? ex.subjects : []).forEach((s) => {
        if (s?.name) set.add(s.name);
      });
    });
    return Array.from(set);
  }, [exams]);

  const chartPoints = useMemo(() => {
    if (selectedSubject === 'ALL') {
      return exams.map((ex, i) => ({
        label: new Date(ex.taken_at).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' }) || `D${i + 1}`,
        value: Number(ex.total_net) || 0,
        title: ex.title
      }));
    }
    return exams
      .map((ex, i) => {
        const found = (Array.isArray(ex.subjects) ? ex.subjects : []).find((s) => s.name === selectedSubject);
        if (!found) return null;
        return {
          label: new Date(ex.taken_at).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' }) || `D${i + 1}`,
          value: Number(found.net) || 0,
          title: ex.title
        };
      })
      .filter(Boolean);
  }, [exams, selectedSubject]);

  const lastVal = chartPoints.length > 0 ? chartPoints[chartPoints.length - 1].value : 0;
  const prevVal = chartPoints.length > 1 ? chartPoints[chartPoints.length - 2].value : null;
  const diff = prevVal !== null ? Number((lastVal - prevVal).toFixed(2)) : null;
  const avgVal = chartPoints.length > 0
    ? (chartPoints.reduce((a, b) => a + b.value, 0) / chartPoints.length).toFixed(2)
    : '0.00';
  const bestVal = chartPoints.length > 0 ? Math.max(...chartPoints.map((p) => p.value)).toFixed(2) : '0.00';

  const subjectSummary = useMemo(() => {
    return subjectNames.map((name) => {
      const vals = exams
        .map((ex) => (Array.isArray(ex.subjects) ? ex.subjects : []).find((s) => s.name === name))
        .filter(Boolean)
        .map((s) => Number(s.net) || 0);
      const last = vals[vals.length - 1] ?? 0;
      const prev = vals.length > 1 ? vals[vals.length - 2] : null;
      return { name, count: vals.length, last, delta: prev !== null ? Number((last - prev).toFixed(2)) : null };
    });
  }, [exams, subjectNames]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-5 h-5 text-indigo-400" />
          <div>
            <h2 className="text-xl font-bold text-white">Net Analizi & Gelişim Grafiği</h2>
            <p className="text-xs text-slate-400">Denemelerdeki toplam ve ders bazlı artış/azalış trendlerin.</p>
          </div>
        </div>

        <select
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white outline-none"
        >
          <option value="ALL">Tüm Denemeler (Toplam Net)</option>
          {subjectNames.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </div>

      {chartPoints.length === 0 ? (
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-10 text-center space-y-2">
          <Activity className="w-9 h-9 text-slate-600 mx-auto" />
          <div className="text-sm font-semibold text-slate-300">Henüz Grafik Verisi Yok</div>
          <p className="text-xs text-slate-500">Denemeler & Netler sekmesinden deneme çözdüğünde veya net girdiğinde grafik otomatik oluşur.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#161920] border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400">Son Net</div>
              <div className="text-2xl font-bold text-white mt-1">{lastVal}</div>
            </div>
            <div className="bg-[#161920] border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400">Son Değişim</div>
              <div className={`text-xl font-bold mt-1.5 inline-flex items-center gap-1 ${
                diff === null || diff === 0 ? 'text-slate-400' : diff > 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}>
                {diff === null ? '-' : diff > 0 ? <><TrendingUp className="w-4 h-4" />+{diff}</> : diff < 0 ? <><TrendingDown className="w-4 h-4" />{diff}</> : <><Minus className="w-4 h-4" />0</>}
              </div>
            </div>
            <div className="bg-[#161920] border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400">Ortalama</div>
              <div className="text-2xl font-bold text-indigo-300 mt-1">{avgVal}</div>
            </div>
            <div className="bg-[#161920] border border-slate-800 rounded-2xl p-4">
              <div className="text-[11px] text-slate-400">En Yüksek</div>
              <div className="text-2xl font-bold text-emerald-400 mt-1">{bestVal}</div>
            </div>
          </div>

          <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-white">
              {selectedSubject === 'ALL' ? 'Toplam Net Gelişimi' : `${selectedSubject} Net Gelişimi`}
            </h3>
            <LineChart points={chartPoints} color={selectedSubject === 'ALL' ? '#818cf8' : '#34d399'} />
          </div>

          {subjectSummary.length > 0 && (
            <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-3">
              <h3 className="text-sm font-bold text-white mb-2">Ders Bazlı Son Durum</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {subjectSummary.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setSelectedSubject(s.name)}
                    className={`p-4 rounded-2xl border text-left flex items-center justify-between transition ${
                      selectedSubject === s.name
                        ? 'bg-indigo-600/15 border-indigo-500/40'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{s.name}</div>
                      <div className="text-[11px] text-slate-400">{s.count} deneme kaydı</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-white">{s.last} Net</div>
                      {s.delta !== null && (
                        <div className={`text-[11px] font-semibold ${s.delta > 0 ? 'text-emerald-400' : s.delta < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                          {s.delta > 0 ? `+${s.delta}` : s.delta}
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

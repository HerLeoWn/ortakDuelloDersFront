import React, { useState, useEffect, useRef } from 'react';
import { playNotifyChime } from '../../utils/sound';
import { Timer, RotateCcw } from 'lucide-react';

const MODES = [
  { id: 'off', label: 'Kapalı', limit: 0 },
  { id: '45', label: '45 sn', limit: 45 },
  { id: '60', label: '60 sn', limit: 60 },
  { id: '90', label: '90 sn', limit: 90 },
  { id: 'up', label: 'Kronometre', limit: -1 },
];

export default function QuestionTimerBar({ questionKey, isPaused }) {
  const [modeId, setModeId] = useState('off');
  const [seconds, setSeconds] = useState(0);
  const [timeUp, setTimeUp] = useState(false);
  const timerRef = useRef(null);

  const activeMode = MODES.find((m) => m.id === modeId) || MODES[0];

  useEffect(() => {
    setTimeUp(false);
    setSeconds(activeMode.limit > 0 ? activeMode.limit : 0);
  }, [questionKey, modeId]);

  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (modeId === 'off' || isPaused) return;

    timerRef.current = setInterval(() => {
      setSeconds((prev) => {
        if (activeMode.limit > 0) {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setTimeUp(true);
            playNotifyChime();
            return 0;
          }
          return prev - 1;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [modeId, isPaused, questionKey, activeMode.limit]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div className="bg-[#161920] border border-slate-800 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Timer className={`w-4 h-4 ${timeUp ? 'text-rose-400 animate-pulse' : 'text-indigo-400'}`} />
        <span className="font-medium text-slate-300">Soru Sayacı:</span>
        <div className="flex flex-wrap gap-1">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeId(m.id)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition ${
                modeId === m.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {modeId !== 'off' && (
        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-lg font-mono text-xs font-bold border ${
              timeUp
                ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                : activeMode.limit > 0 && seconds <= 10
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-slate-900 border-slate-700 text-emerald-300'
            }`}
          >
            {timeUp ? 'Süre Doldu' : `${mins}:${secs}`}
          </span>
          <button
            type="button"
            onClick={() => {
              setTimeUp(false);
              setSeconds(activeMode.limit > 0 ? activeMode.limit : 0);
            }}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white"
            title="Sayacı Sıfırla"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { socket } from '../services/socket';
import { playPomodoroAlarm, startBreakMusic, stopBreakMusic } from '../utils/sound';
import { Timer, Play, Pause, RotateCcw, Coffee, BookOpen, Volume2, VolumeX, Users } from 'lucide-react';

const PRESETS = [
  { id: 'classic', label: '25 / 5', focus: 25, brk: 5 },
  { id: 'deep', label: '50 / 10', focus: 50, brk: 10 },
];

export default function FocusRoom({ currentUser, friends, onNotify, soundEnabled, onToggleSound }) {
  const [preset, setPreset] = useState(PRESETS[0]);
  const [mode, setMode] = useState('focus'); // 'focus' | 'break'
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [completedSessions, setCompletedSessions] = useState(0);
  const [focusStates, setFocusStates] = useState([]);
  const timerRef = useRef(null);

  useEffect(() => {
    const onFocusUpdate = (list) => setFocusStates(list || []);
    socket.on('focus_states_update', onFocusUpdate);
    return () => {
      socket.off('focus_states_update', onFocusUpdate);
      stopBreakMusic();
    };
  }, []);

  // Canlı durum bilgisini arkadaşlara bildir
  useEffect(() => {
    if (!currentUser?.id) return;
    if (isRunning) {
      socket.emit('update_focus_status', {
        userId: currentUser.id,
        userName: currentUser.name,
        mode,
        task: taskTitle.trim() || 'Genel Çalışma',
        minutesLeft: Math.ceil(secondsLeft / 60),
      });
    } else {
      socket.emit('clear_focus_status', { userId: currentUser.id });
    }
  }, [isRunning, mode, taskTitle, currentUser?.id, currentUser?.name, Math.ceil(secondsLeft / 60)]);

  // Molada soft arka plan müziği çal
  useEffect(() => {
    if (isRunning && mode === 'break' && soundEnabled) startBreakMusic();
    else stopBreakMusic();
  }, [isRunning, mode, soundEnabled]);

  useEffect(() => {
    if (!isRunning) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          playPomodoroAlarm();
          if (mode === 'focus') {
            setCompletedSessions((c) => c + 1);
            setMode('break');
            onNotify?.('Çalışma süresi bitti! Mola başladı.');
            return preset.brk * 60;
          } else {
            setMode('focus');
            onNotify?.('Mola bitti! Yeni odak turu başladı.');
            return preset.focus * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [isRunning, mode, preset, onNotify]);

  const applyPreset = (p) => {
    setIsRunning(false);
    stopBreakMusic();
    setPreset(p);
    setMode('focus');
    setSecondsLeft(p.focus * 60);
  };

  const switchMode = (nextMode) => {
    setIsRunning(false);
    stopBreakMusic();
    setMode(nextMode);
    setSecondsLeft((nextMode === 'focus' ? preset.focus : preset.brk) * 60);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const friendIds = friends.map((f) => String(f.id));
  const activeFriends = focusStates.filter((s) => friendIds.includes(String(s.userId)));

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Timer className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-xl font-bold text-white">Ortak Pomodoro & Odaklanma</h2>
              <p className="text-xs text-slate-400">Süre bittiğinde sesli uyarı alırsın, molada soft ambiyans çalar.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-700 px-3 py-2 rounded-xl text-slate-300"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            <span>{soundEnabled ? 'Ses Açık' : 'Ses Kapalı'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  preset.id === p.id
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                }`}
              >
                {p.label} dk
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => switchMode('focus')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border ${
                mode === 'focus' ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300' : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /><span>Çalışma</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode('break')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border ${
                mode === 'break' ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              <Coffee className="w-3.5 h-3.5" /><span>Mola</span>
            </button>
          </div>
        </div>

        <div className={`rounded-3xl border py-10 text-center space-y-4 transition ${
          mode === 'break' ? 'bg-emerald-950/25 border-emerald-500/30' : 'bg-slate-950/60 border-slate-800'
        }`}>
          <span className={`text-xs font-bold uppercase tracking-wider ${mode === 'break' ? 'text-emerald-400' : 'text-indigo-400'}`}>
            {mode === 'break' ? 'Dinlenme Molası' : 'Odaklanma Süresi'}
          </span>
          <div className="text-6xl md:text-7xl font-mono font-bold text-white tracking-wider">
            {mins}:{secs}
          </div>
          <div className="max-w-xs mx-auto px-4">
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Şu an ne çalışıyorsun? (Örn: Tarih Tekrar)"
              className="w-full bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-3.5 py-2 text-xs text-center text-white outline-none"
            />
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className={`px-7 py-3 rounded-2xl text-sm font-bold text-white inline-flex items-center gap-2 transition ${
                isRunning ? 'bg-amber-600 hover:bg-amber-500' : 'bg-indigo-600 hover:bg-indigo-500'
              }`}
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isRunning ? 'Duraklat' : 'Başlat'}</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode(mode)}
              className="p-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300"
              title="Sıfırla"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
          <div className="text-xs text-slate-500">Bugün tamamlanan odak turu: <strong className="text-slate-300">{completedSessions}</strong></div>
        </div>
      </div>

      <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Users className="w-4 h-4 text-emerald-400" />
          <span>Şu An Odaklanan Arkadaşların ({activeFriends.length})</span>
        </div>
        {activeFriends.length === 0 ? (
          <div className="text-xs text-slate-500 bg-slate-900/50 border border-slate-800/70 rounded-2xl p-4 text-center">
            Şu an aktif Pomodoro başlatmış bir arkadaşın yok.
          </div>
        ) : (
          activeFriends.map((f) => (
            <div key={f.userId} className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-xs">
              <div>
                <div className="font-bold text-white">{f.userName}</div>
                <div className="text-slate-400 mt-0.5">{f.task}</div>
              </div>
              <span className={`px-3 py-1 rounded-full font-semibold ${
                f.mode === 'break' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-indigo-500/15 text-indigo-300'
              }`}>
                {f.mode === 'break' ? 'Molada' : 'Çalışıyor'} • {f.minutesLeft} dk
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

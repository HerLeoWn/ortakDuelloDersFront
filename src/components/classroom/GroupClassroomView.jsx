import React, { useState, useEffect, useRef, useMemo } from 'react';
import { socket, apiRequest, apiUpload } from '../../services/socket';
import {
  Users, CalendarClock, Sparkles, Shuffle, CheckCircle2, XCircle, Clock,
  HelpCircle, MessageSquare, Mic, MicOff, UploadCloud, Plus, Award,
  Loader2, EyeOff, ArrowRight, Eraser, PenTool, Type, Minus, MoveUpRight,
  Square, Circle, Undo2, Download, Trash2, Trophy
} from 'lucide-react';

const SUBJECT_TOPICS = {
  Türkçe: ['Sözcükte Anlam', 'Cümlede Anlam', 'Paragrafta Ana Düşünce', 'Ses Bilgisi', 'Yazım Kuralları', 'Noktalama İşaretleri', 'Sözcük Türleri', 'Cümlenin Ögeleri', 'Anlatım Bozuklukları', 'Fiilimsiler'],
  Matematik: ['Temel Kavramlar', 'Sayı Basamakları', 'Bölme - Bölünebilme', 'Rasyonel Sayılar', 'Basit Eşitsizlikler', 'Mutlak Değer', 'Üslü Sayılar', 'Köklü Sayılar', 'Oran - Orantı', 'Problemler'],
  Fizik: ['Fizik Bilimine Giriş', 'Madde ve Özellikleri', 'Hareket ve Kuvvet', 'İş, Güç ve Enerji', 'Isı ve Sıcaklık', 'Elektrostatik', 'Elektrik Akımı', 'Optik', 'Dalgalar', 'Basınç'],
  Kimya: ['Kimya Bilimi', 'Atom ve Periyodik Sistem', 'Kimyasal Türler', 'Maddenin Halleri', 'Doğa ve Kimya', 'Kimyasal Hesaplamalar', 'Karışımlar', 'Asitler ve Bazlar', 'Kimya Her Yerde'],
  Biyoloji: ['Yaşam Bilimi', 'Hücre', 'Canlıların Sınıflandırılması', 'Hücre Bölünmeleri', 'Kalıtım', 'Ekosistem Ekolojisi'],
  Tarih: ['İlk ve Orta Çağlarda Türk Dünyası', 'İslamiyet Öncesi Türk Tarihi', 'Türk-İslam Devletleri', 'Osmanlı Kültür ve Medeniyeti', 'Osmanlı Dağılma Dönemi', 'Kurtuluş Savaşı Hazırlık', 'Atatürk İlkeleri ve İnkılap'],
  Coğrafya: ['Türkiye Coğrafi Konumu', 'Yer Şekilleri', 'İklim ve Bitki Örtüsü', 'Nüfus ve Yerleşme', 'Tarım ve Hayvancılık', 'Madenler ve Enerji', 'Ulaşım ve Ticaret'],
  Felsefe: ['Felsefeyi Tanıma', 'Bilgi Felsefesi', 'Varlık Felsefesi', 'Ahlak Felsefesi', 'Sanat Felsefesi', 'Din Felsefesi', 'Siyaset Felsefesi'],
};

const SUBJECTS = Object.keys(SUBJECT_TOPICS);

function SmartBoard({ roomId, canDraw }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const startRef = useRef(null);
  const lastRef = useRef(null);
  const snapshotRef = useRef(null);
  const historyRef = useRef([]);

  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#38bdf8');
  const [lineWidth, setLineWidth] = useState(3);
  const [bgMode, setBgMode] = useState('grid');
  const [textInputPos, setTextInputPos] = useState(null);
  const [textValue, setTextValue] = useState('');

  const drawBackground = (ctx, w, h, mode) => {
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, w, h);
    if (mode === 'grid') {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y <= h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    } else if (mode === 'lined') {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      for (let y = 36; y <= h; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    }
  };

  const applyAction = (ctx, action) => {
    if (!action) return;
    if (action.type === 'segment') {
      ctx.save();
      ctx.strokeStyle = action.tool === 'eraser' ? '#0d1117' : action.color;
      ctx.lineWidth = action.tool === 'eraser' ? action.lineWidth * 4 : action.lineWidth;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(action.x0, action.y0); ctx.lineTo(action.x1, action.y1); ctx.stroke();
      ctx.restore();
    } else if (action.type === 'shape') {
      ctx.save();
      ctx.strokeStyle = action.color; ctx.lineWidth = action.lineWidth; ctx.lineCap = 'round';
      ctx.beginPath();
      if (action.tool === 'line') { ctx.moveTo(action.x0, action.y0); ctx.lineTo(action.x1, action.y1); }
      else if (action.tool === 'arrow') {
        ctx.moveTo(action.x0, action.y0); ctx.lineTo(action.x1, action.y1);
        const angle = Math.atan2(action.y1 - action.y0, action.x1 - action.x0);
        const head = 12 + action.lineWidth;
        ctx.lineTo(action.x1 - head * Math.cos(angle - Math.PI / 6), action.y1 - head * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(action.x1, action.y1);
        ctx.lineTo(action.x1 - head * Math.cos(angle + Math.PI / 6), action.y1 - head * Math.sin(angle + Math.PI / 6));
      } else if (action.tool === 'rect') {
        ctx.strokeRect(action.x0, action.y0, action.x1 - action.x0, action.y1 - action.y0);
      } else if (action.tool === 'circle') {
        const rx = (action.x1 - action.x0) / 2; const ry = (action.y1 - action.y0) / 2;
        ctx.ellipse(action.x0 + rx, action.y0 + ry, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
      }
      ctx.stroke(); ctx.restore();
    } else if (action.type === 'text') {
      ctx.save(); ctx.fillStyle = action.color;
      ctx.font = `600 ${16 + action.lineWidth * 2}px Inter, sans-serif`;
      ctx.fillText(action.text, action.x, action.y); ctx.restore();
    } else if (action.type === 'bg') {
      drawBackground(ctx, ctx.canvas.width, ctx.canvas.height, action.mode);
    } else if (action.type === 'snapshot' && action.dataUrl) {
      const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0); img.src = action.dataUrl;
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) drawBackground(canvas.getContext('2d'), canvas.width, canvas.height, bgMode);
    const onAction = (action) => { const c = canvasRef.current; if (c) applyAction(c.getContext('2d'), action); };
    const onClear = () => { const c = canvasRef.current; if (c) drawBackground(c.getContext('2d'), c.width, c.height, bgMode); };
    socket.on('classroom:canvas_action', onAction);
    socket.on('classroom:canvas_clear', onClear);
    return () => {
      socket.off('classroom:canvas_action', onAction);
      socket.off('classroom:canvas_clear', onClear);
    };
  }, [bgMode]);

  const pushHistory = () => {
    const c = canvasRef.current; if (!c) return;
    historyRef.current.push(c.toDataURL());
    if (historyRef.current.length > 20) historyRef.current.shift();
  };
  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (canvasRef.current.width / rect.width), y: (e.clientY - rect.top) * (canvasRef.current.height / rect.height) };
  };
  const handleDown = (e) => {
    if (!canDraw) return;
    const pos = getPos(e);
    if (tool === 'text') { setTextInputPos(pos); setTextValue(''); return; }
    pushHistory(); drawingRef.current = true; startRef.current = pos; lastRef.current = pos;
    if (['line', 'arrow', 'rect', 'circle'].includes(tool)) {
      snapshotRef.current = canvasRef.current.getContext('2d').getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };
  const handleMove = (e) => {
    if (!canDraw || !drawingRef.current) return;
    const cur = getPos(e); const ctx = canvasRef.current.getContext('2d');
    if (tool === 'pen' || tool === 'eraser') {
      const action = { type: 'segment', tool, x0: lastRef.current.x, y0: lastRef.current.y, x1: cur.x, y1: cur.y, color, lineWidth };
      applyAction(ctx, action); socket.emit('classroom:canvas_action', { roomId, action }); lastRef.current = cur;
    } else if (snapshotRef.current) {
      ctx.putImageData(snapshotRef.current, 0, 0);
      applyAction(ctx, { type: 'shape', tool, x0: startRef.current.x, y0: startRef.current.y, x1: cur.x, y1: cur.y, color, lineWidth });
    }
  };
  const handleUp = (e) => {
    if (!drawingRef.current) return;
    if (['line', 'arrow', 'rect', 'circle'].includes(tool) && startRef.current) {
      const cur = getPos(e);
      socket.emit('classroom:canvas_action', { roomId, action: { type: 'shape', tool, x0: startRef.current.x, y0: startRef.current.y, x1: cur.x, y1: cur.y, color, lineWidth } });
    }
    drawingRef.current = false; startRef.current = null; lastRef.current = null; snapshotRef.current = null;
  };
  const handleCommitText = () => {
    if (!textInputPos || !textValue.trim()) { setTextInputPos(null); return; }
    pushHistory();
    const action = { type: 'text', x: textInputPos.x, y: textInputPos.y, text: textValue.trim(), color, lineWidth };
    applyAction(canvasRef.current.getContext('2d'), action);
    socket.emit('classroom:canvas_action', { roomId, action });
    setTextInputPos(null); setTextValue('');
  };
  const handleUndo = () => {
    if (!canDraw || historyRef.current.length === 0) return;
    const prevUrl = historyRef.current.pop();
    const ctx = canvasRef.current.getContext('2d');
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height); ctx.drawImage(img, 0, 0);
      socket.emit('classroom:canvas_action', { roomId, action: { type: 'snapshot', dataUrl: prevUrl } });
    };
    img.src = prevUrl;
  };
  const handleChangeBg = (mode) => {
    setBgMode(mode);
    const c = canvasRef.current; if (c) drawBackground(c.getContext('2d'), c.width, c.height, mode);
    if (canDraw) socket.emit('classroom:canvas_action', { roomId, action: { type: 'bg', mode } });
  };
  const handleDownload = () => {
    const link = document.createElement('a'); link.download = 'lumen-tahta.png';
    link.href = canvasRef.current.toDataURL('image/png'); link.click();
  };

  const tools = [
    { id: 'pen', label: 'Kalem', Icon: PenTool }, { id: 'eraser', label: 'Silgi', Icon: Eraser },
    { id: 'text', label: 'Metin', Icon: Type }, { id: 'line', label: 'Çizgi', Icon: Minus },
    { id: 'arrow', label: 'Ok', Icon: MoveUpRight }, { id: 'rect', label: 'Kutu', Icon: Square },
    { id: 'circle', label: 'Daire', Icon: Circle },
  ];

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/70 border border-slate-800 rounded-2xl p-2.5">
        {canDraw ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              {tools.map(({ id, label, Icon }) => (
                <button key={id} type="button" title={label} onClick={() => setTool(id)} className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition ${tool === id ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'}`}>
                  <Icon className="w-3.5 h-3.5" /><span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {['#38bdf8', '#f8fafc', '#4ade80', '#fbbf24', '#f87171'].map((c) => (
                <button key={c} type="button" onClick={() => setColor(c)} style={{ backgroundColor: c }} className={`w-5 h-5 rounded-full border-2 ${color === c ? 'border-white scale-110' : 'border-transparent'}`} />
              ))}
              <select value={lineWidth} onChange={(e) => setLineWidth(Number(e.target.value))} className="bg-slate-950 border border-slate-800 text-[11px] text-white rounded-lg px-2 py-1">
                <option value={2}>İnce</option><option value={4}>Orta</option><option value={7}>Kalın</option>
              </select>
              <select value={bgMode} onChange={(e) => handleChangeBg(e.target.value)} className="bg-slate-950 border border-slate-800 text-[11px] text-white rounded-lg px-2 py-1">
                <option value="blank">Düz</option><option value="grid">Kareli</option><option value="lined">Çizgili</option>
              </select>
              <button type="button" onClick={handleUndo} title="Geri Al" className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"><Undo2 className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={handleDownload} title="PNG İndir" className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"><Download className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => socket.emit('classroom:canvas_clear', { roomId })} className="px-2.5 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 text-rose-300 text-[11px] font-semibold">Temizle</button>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between w-full text-xs text-slate-400 px-1">
            <span>Akıllı Tahta (Canlı izleniyor)</span>
            <button type="button" onClick={handleDownload} className="inline-flex items-center gap-1 text-slate-300 hover:text-white"><Download className="w-3.5 h-3.5" /> PNG Kaydet</button>
          </div>
        )}
      </div>
      <div className="relative">
        <canvas ref={canvasRef} width={1100} height={540} onPointerDown={handleDown} onPointerMove={handleMove} onPointerUp={handleUp} onPointerLeave={handleUp} className={`w-full rounded-2xl border border-slate-700 bg-[#0d1117] touch-none ${canDraw ? (tool === 'text' ? 'cursor-text' : 'cursor-crosshair') : 'cursor-default'}`} />
        {textInputPos && canDraw && (
          <div className="absolute inset-x-4 bottom-4 flex gap-2 bg-slate-900/95 border border-indigo-500/50 rounded-xl p-2.5">
            <input autoFocus value={textValue} onChange={(e) => setTextValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleCommitText()} placeholder="Tahtaya eklenecek metni yazıp Enter bas..." className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white outline-none" />
            <button type="button" onClick={handleCommitText} className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold">Ekle</button>
            <button type="button" onClick={() => setTextInputPos(null)} className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs">İptal</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GroupClassroomView({ currentUser, friends = [], onlineUserIds = [], activeRoomId, onSetActiveRoomId, onNotify }) {
  const [session, setSession] = useState(null);
  const [groupTitle, setGroupTitle] = useState('Akşam Çalışma Grubu');
  const [scheduledTime, setScheduledTime] = useState('21:00');
  const [studyMinutes, setStudyMinutes] = useState(25);
  const [presentMinutes, setPresentMinutes] = useState(10);
  const [myVote, setMyVote] = useState('Türkçe');
  const [selectedInviteIds, setSelectedInviteIds] = useState([]);

  const [spinText, setSpinText] = useState('');
  const [showSpin, setShowSpin] = useState(false);

  const [manualStem, setManualStem] = useState('');
  const [manualOpts, setManualOpts] = useState(['', '', '', '', '']);
  const [manualCorrect, setManualCorrect] = useState(0);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  const [micOn, setMicOn] = useState(true);
  const [showNotUnderstoodBox, setShowNotUnderstoodBox] = useState(false);
  const [doubtText, setDoubtText] = useState('');
  const [isFinishingLesson, setIsFinishingLesson] = useState(false);
  const [draftOption, setDraftOption] = useState(null);

  const [elapsedSec, setElapsedSec] = useState(0);
  const warnedRef = useRef({});
  const lastQuestionKeyRef = useRef("");

  useEffect(() => {
    const onSync = (next) => {
      setSession(next);
      if (next?.phase === 'lottery') {
        setShowSpin(true);
        const pool = SUBJECT_TOPICS[next.winningSubject] || SUBJECT_TOPICS.Türkçe;
        let t = 0;
        const iv = setInterval(() => {
          t += 1;
          setSpinText(pool[Math.floor(Math.random() * pool.length)]);
          if (t >= 14) { clearInterval(iv); setShowSpin(false); }
        }, 100);
      }
      if (next?.phase === 'quiz') {
        const qKey = `${next.quizState?.topic || ""}_${next.quizState?.currentIdx ?? -1}`;
        if (lastQuestionKeyRef.current !== qKey) {
          lastQuestionKeyRef.current = qKey;
          setDraftOption(null);
        }
      } else {
        lastQuestionKeyRef.current = "";
      }
    };
    const onCancelled = () => {
      setSession(null);
      onSetActiveRoomId?.(null);
      onNotify?.('Grup oturumu iptal edildi.');
    };
    const onGhostSaved = () => onNotify?.('Sorun hayalet kutuya kaydedildi. Anlatım bitince açılacak.');
    const onNotAllReady = ({ readyCount, totalCount } = {}) => onNotify?.(`Tüm katılımcılar hazır değil (${readyCount}/${totalCount}). Herkes "Anlatmaya Hazırım" dediğinde başlayabilirsiniz.`);

    socket.on('classroom:session_sync', onSync);
    socket.on('classroom:group_cancelled', onCancelled);
    socket.on('classroom:ghost_saved', onGhostSaved);
    socket.on('classroom:not_all_ready', onNotAllReady);
    if (activeRoomId) socket.emit('classroom:join_room', { roomId: activeRoomId });

    return () => {
      socket.off('classroom:session_sync', onSync);
      socket.off('classroom:group_cancelled', onCancelled);
      socket.off('classroom:ghost_saved', onGhostSaved);
      socket.off('classroom:not_all_ready', onNotAllReady);
    };
  }, [activeRoomId, currentUser?.id, onNotify, onSetActiveRoomId]);

  useEffect(() => {
    if (!session || !['prep', 'live'].includes(session.phase)) return;
    const iv = setInterval(() => {
      const sec = Math.floor((Date.now() - (session.phaseStartedAt || Date.now())) / 1000);
      setElapsedSec(sec);
      const total = (session.phase === 'prep' ? session.studyMinutes : session.presentMinutes) * 60;
      const left = total - sec;
      const key = `${session.phase}_${session.phaseStartedAt}`;
      if (left <= 300 && left > 290 && !warnedRef.current[`${key}_5m`]) {
        warnedRef.current[`${key}_5m`] = true;
        onNotify?.(session.phase === 'prep' ? 'Dersi anlatmana 5 dakika kaldı, testlerini yüklemeyi unutma!' : 'Anlatım sürenin son 5 dakikası!');
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [session, onNotify]);

  const acceptedParticipants = useMemo(() => (session?.participants || []).filter((p) => p.status === 'accepted'), [session]);
  const myParticipant = useMemo(() => (session?.participants || []).find((p) => String(p.id) === String(currentUser?.id)), [session, currentUser?.id]);
  const isHost = session && String(session.hostId) === String(currentUser?.id);
  const activePresenter = acceptedParticipants[session?.activePresenterIdx || 0] || null;
  const isMePresenting = activePresenter && String(activePresenter.id) === String(currentUser?.id);
  const isLastPresenter = acceptedParticipants.length > 0 && (session?.activePresenterIdx || 0) >= acceptedParticipants.length - 1;

  const formatTimer = (totalSec) => {
    const rem = Math.max(0, totalSec);
    return `${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;
  };

  const handleCancelGroup = () => {
    if (session?.roomId) socket.emit('classroom:cancel_group', { roomId: session.roomId });
    setSession(null);
    onSetActiveRoomId?.(null);
  };

  const renderCancelBar = () => (
    <div className="flex justify-end mb-2">
      <button type="button" onClick={handleCancelGroup} className="inline-flex items-center gap-1.5 text-xs text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 px-3 py-1.5 rounded-xl transition">
        <Trash2 className="w-3.5 h-3.5" />
        <span>Grubu İptal Et / Çık</span>
      </button>
    </div>
  );

  // 1. KURULUM
  if (!session) {
    return (
      <div className="max-w-4xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div>
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">Grup Sınıfı & Öğretmen Modu</span>
          <h1 className="text-2xl font-bold text-white mt-1">Yeni Çalışma Grubu & Randevu Oluştur</h1>
          <p className="text-xs text-slate-400 mt-1">Seçtiğin arkadaşlarına anlık onay daveti gider. Onaylar geldikten sonra kura ve süreler başlar.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-xs"><span className="text-slate-400">Grup Adı</span><input value={groupTitle} onChange={(e) => setGroupTitle(e.target.value)} className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-white outline-none focus:border-indigo-500" /></label>
          <label className="space-y-1.5 text-xs"><span className="text-slate-400">Randevu Saati</span><input type="time" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-white outline-none focus:border-indigo-500" /></label>
          <label className="space-y-1.5 text-xs"><span className="text-slate-400">Çalışma Süresi (dk)</span><input type="number" min={5} max={120} value={studyMinutes} onChange={(e) => setStudyMinutes(Number(e.target.value))} className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-white outline-none focus:border-indigo-500" /></label>
          <label className="space-y-1.5 text-xs"><span className="text-slate-400">Anlatım Süresi (dk)</span><input type="number" min={3} max={60} value={presentMinutes} onChange={(e) => setPresentMinutes(Number(e.target.value))} className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-white outline-none focus:border-indigo-500" /></label>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-300">Senin Ders Tercihin</span>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((subj) => (
              <button key={subj} type="button" onClick={() => setMyVote(subj)} className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${myVote === subj ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-900 text-slate-300 border-slate-800'}`}>{subj}</button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-2"><Users className="w-4 h-4 text-indigo-400" /> Davet Edilecek Arkadaşlar ({selectedInviteIds.length} seçili)</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {friends.filter((f) => String(f.id) !== String(currentUser.id)).map((f) => {
              const online = onlineUserIds.some((id) => String(id) === String(f.id));
              const picked = selectedInviteIds.includes(f.id);
              return (
                <button key={f.id} type="button" onClick={() => setSelectedInviteIds((prev) => prev.includes(f.id) ? prev.filter((id) => id !== f.id) : [...prev, f.id])} className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs transition ${picked ? 'bg-indigo-600/20 border-indigo-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>
                  <span className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${online ? 'bg-emerald-400 shadow-sm shadow-emerald-400/60' : 'bg-slate-600'}`} />
                    <span>{f.name}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${online ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                      {online ? 'Çevrimiçi' : 'Çevrimdışı'}
                    </span>
                  </span>
                  {picked && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
                </button>
              );
            })}
          </div>
        </div>

        <button type="button" onClick={() => {
          const newRoomId = `grp_${currentUser.id}_${Date.now()}`;
          const invitedUsers = friends.filter((f) => selectedInviteIds.includes(f.id)).map((f) => ({ id: f.id, name: f.name }));
          onSetActiveRoomId?.(newRoomId);
          socket.emit('classroom:create_group', { roomId: newRoomId, hostId: currentUser.id, hostName: currentUser.name, title: groupTitle, scheduledTime, studyMinutes, presentMinutes, initialSubject: myVote, invitedUsers });
          onNotify?.(invitedUsers.length > 0 ? `${invitedUsers.length} arkadaşına canlı randevu daveti gönderildi.` : 'Grup oluşturuldu.');
        }} className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm py-3.5 rounded-2xl transition">
          <CalendarClock className="w-4 h-4" /><span>Grubu Aç ve Randevu Davetlerini Gönder</span>
        </button>
      </div>
    );
  }

  // 2. LOBİ
  if (session.phase === 'lobby') {
    const waitingCount = session.participants.filter((p) => p.status === 'pending').length;
    return (
      <div className="max-w-4xl mx-auto">
        {renderCancelBar()}
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div><span className="text-xs font-semibold text-emerald-400">Randevu Saati: {session.scheduledTime}</span><h2 className="text-xl font-bold text-white mt-0.5">{session.title}</h2></div>
            <span className="text-xs bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-slate-300">{acceptedParticipants.length} Onayladı • {waitingCount} Bekleniyor</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {session.participants.map((p) => (
              <div key={p.id} className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-2xl px-4 py-3 text-xs">
                <div><p className="font-bold text-white">{p.name}{p.role === 'host' ? ' (Kurucu)' : ''}</p><p className="text-[11px] text-slate-400 mt-0.5">Oy: {p.vote || 'Bekleniyor'}</p></div>
                {p.status === 'accepted' && <span className="inline-flex items-center gap-1 text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg"><CheckCircle2 className="w-3.5 h-3.5" /> Onayladı</span>}
                {p.status === 'pending' && <span className="inline-flex items-center gap-1 text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-lg"><Clock className="w-3.5 h-3.5" /> Bekleniyor</span>}
                {p.status === 'declined' && <span className="inline-flex items-center gap-1 text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded-lg"><XCircle className="w-3.5 h-3.5" /> Reddetti</span>}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((subj) => (
              <button key={subj} type="button" onClick={() => { setMyVote(subj); socket.emit('classroom:vote_subject', { roomId: session.roomId, userId: currentUser.id, subject: subj }); }} className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${myParticipant?.vote === subj ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-900 text-slate-400 border-slate-800'}`}>{subj}</button>
            ))}
          </div>
          {isHost ? (
            <button type="button" onClick={() => socket.emit('classroom:start_lottery', { roomId: session.roomId, subjectTopics: SUBJECT_TOPICS })} className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm py-3.5 rounded-2xl transition">
              <Shuffle className="w-4 h-4" /><span>{waitingCount > 0 ? `Onaylayanlarla Kurayı Başlat (${acceptedParticipants.length} kişi)` : 'Oylamayı Bitir & Konu Kurasını Çek'}</span>
            </button>
          ) : (
            <div className="text-center text-xs text-slate-400 py-3 bg-slate-900/60 border border-slate-800 rounded-xl">Kurucunun ({session.hostName}) kurayı başlatması bekleniyor...</div>
          )}
        </div>
      </div>
    );
  }

  // 3. KURA
  if (session.phase === 'lottery') {
    return (
      <div className="max-w-3xl mx-auto">
        {renderCancelBar()}
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6 text-center">
          <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">Seçilen Ders: {session.winningSubject}</span>
          {showSpin ? (
            <div className="py-12 space-y-4">
              <Shuffle className="w-10 h-10 text-indigo-400 animate-spin mx-auto" />
              <div className="text-2xl font-bold text-white bg-slate-900 border border-indigo-500/40 rounded-2xl py-5 px-6 inline-block min-w-[260px]">{spinText}</div>
            </div>
          ) : (
            <div className="space-y-4 text-left">
              <h2 className="text-xl font-bold text-white text-center">Kura Sonuçları & Süre Planı</h2>
              {acceptedParticipants.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-4">
                  <div><p className="text-sm font-bold text-white">{p.name}</p><p className="text-xs text-indigo-400 mt-0.5">{session.winningSubject} — {p.topic}</p></div>
                  <div className="flex gap-2 text-[11px]"><span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300">Çalışma: {session.studyMinutes} dk</span><span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400">Anlatım: {session.presentMinutes} dk</span></div>
                </div>
              ))}
              <button type="button" onClick={() => socket.emit('classroom:set_phase', { roomId: session.roomId, phase: 'prep' })} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm py-3.5 rounded-2xl">Hazırlık ve Soru Ekleme Ekranına Geç</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. HAZIRLIK & SORU EKLEME ("Anlatmaya Hazırım" tıklanmadan "Canlı Anlatımı Başlat" kilitli!)
  if (session.phase === 'prep') {
    const prepLeft = session.studyMinutes * 60 - elapsedSec;
    const isMyReady = !!myParticipant?.ready;
    const readyCount = acceptedParticipants.filter((p) => !!p.ready).length;
    const allReady = acceptedParticipants.length > 0 && readyCount === acceptedParticipants.length;
    return (
      <div className="max-w-4xl mx-auto">
        {renderCancelBar()}
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div><span className="text-xs font-semibold text-indigo-400">Senin Konun</span><h2 className="text-xl font-bold text-white">{session.winningSubject} — {myParticipant?.topic}</h2></div>
            <div className="flex items-center gap-2 text-xs">
              <span className="bg-amber-500/10 text-amber-300 border border-amber-500/20 px-3 py-1.5 rounded-xl font-semibold">Kalan: {formatTimer(prepLeft)}</span>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-xl font-semibold">Soru: {myParticipant?.questions?.length || 0}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
              <h3 className="text-xs font-bold text-white flex items-center gap-2"><Sparkles className="w-4 h-4 text-indigo-400" /> Yapay Zeka ile Soru Üret</h3>
              <div className="flex gap-2">
                <button type="button" disabled={isGeneratingAi} onClick={async () => {
                  setIsGeneratingAi(true);
                  try {
                    const data = await apiRequest('/api/ocr/generate', { method: 'POST', body: JSON.stringify({ ownerName: currentUser.name, topicName: `${session.winningSubject} - ${myParticipant?.topic}`, count: 5 }) });
                    socket.emit('classroom:add_questions', { roomId: session.roomId, userId: currentUser.id, questions: data.questions || [] });
                    onNotify?.(`${(data.questions || []).length} özgün soru havuza eklendi.`);
                  } finally { setIsGeneratingAi(false); }
                }} className="flex-1 bg-indigo-600/20 border border-indigo-500/30 text-indigo-200 text-xs font-semibold py-2.5 rounded-xl">{isGeneratingAi ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : '+5 Soru'}</button>
                <button type="button" disabled={isGeneratingAi} onClick={async () => {
                  setIsGeneratingAi(true);
                  try {
                    const data = await apiRequest('/api/ocr/generate', { method: 'POST', body: JSON.stringify({ ownerName: currentUser.name, topicName: `${session.winningSubject} - ${myParticipant?.topic}`, count: 10 }) });
                    socket.emit('classroom:add_questions', { roomId: session.roomId, userId: currentUser.id, questions: data.questions || [] });
                    onNotify?.(`${(data.questions || []).length} özgün soru havuza eklendi.`);
                  } finally { setIsGeneratingAi(false); }
                }} className="flex-1 bg-indigo-600 text-white text-xs font-semibold py-2.5 rounded-xl">+10 Soru</button>
              </div>
            </div>
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
              <h3 className="text-xs font-bold text-white flex items-center gap-2"><UploadCloud className="w-4 h-4 text-emerald-400" /> Test Kitabından Yükle</h3>
              <label className="block border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-xl p-3.5 text-center cursor-pointer text-xs text-slate-300">
                {isScanning ? 'Taranıyor...' : 'Fotoğraf Seç (Çoklu)'}
                <input type="file" multiple accept="image/*" onChange={async (e) => {
                  const files = Array.from(e.target.files || []); if (!files.length) return;
                  setIsScanning(true);
                  try {
                    const fd = new FormData(); files.forEach((f) => fd.append('pages', f));
                    fd.append('ownerName', currentUser.name); fd.append('topicName', `${session.winningSubject} - ${myParticipant?.topic}`);
                    const data = await apiUpload('/api/ocr/scan-pages', fd);
                    socket.emit('classroom:add_questions', { roomId: session.roomId, userId: currentUser.id, questions: data.questions || [] });
                  } finally { setIsScanning(false); e.target.value = ''; }
                }} className="hidden" />
              </label>
            </div>
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-white flex items-center gap-2"><Plus className="w-4 h-4 text-amber-400" /> Kendi Sorunu Yaz</h3>
            <textarea value={manualStem} onChange={(e) => setManualStem(e.target.value)} placeholder="Soru metni..." rows={2} className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-white" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {manualOpts.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input type="radio" name="correctOpt" checked={manualCorrect === idx} onChange={() => setManualCorrect(idx)} />
                  <input value={opt} onChange={(e) => setManualOpts((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))} placeholder={`${String.fromCharCode(65 + idx)} şıkkı`} className="flex-1 rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs text-white" />
                </div>
              ))}
            </div>
            <button type="button" onClick={() => {
              if (!manualStem.trim()) return;
              const opts = manualOpts.map((o, i) => `${String.fromCharCode(65 + i)}) ${o.trim() || `Seçenek ${i + 1}`}`);
              socket.emit('classroom:add_questions', { roomId: session.roomId, userId: currentUser.id, questions: [{ id: `m_${Date.now()}`, text: manualStem.trim(), options: opts, correctIndex: manualCorrect, explanation: `Doğru cevap ${String.fromCharCode(65 + manualCorrect)} seçeneğidir.` }] });
              setManualStem(''); setManualOpts(['', '', '', '', '']);
            }} className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold">Soruyu Havuza Ekle</button>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">Katılımcı Hazırlık Durumu</span>
              <span className={`font-bold ${allReady ? 'text-emerald-400' : 'text-amber-300'}`}>{readyCount} / {acceptedParticipants.length} Hazır</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {acceptedParticipants.map((p) => (
                <span key={p.id} className={`inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg border ${p.ready ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-slate-950 text-slate-400 border-slate-800'}`}>
                  {p.ready ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                  {p.name}: {p.ready ? 'Hazır' : 'Hazırlanıyor'}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => socket.emit('classroom:mark_ready', { roomId: session.roomId, userId: currentUser.id })}
              className={`flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 font-bold text-sm py-3.5 rounded-2xl border-2 transition ${isMyReady ? 'bg-emerald-600 text-white border-emerald-400 shadow-lg shadow-emerald-600/20' : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 shadow-lg shadow-amber-500/20'}`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isMyReady ? 'Anlatmaya Hazırsın!' : 'Anlatmaya Hazırım'}</span>
            </button>
            {isHost && (
              <button
                type="button"
                disabled={!allReady}
                onClick={() => socket.emit('classroom:set_phase', { roomId: session.roomId, phase: 'live', activePresenterIdx: 0 })}
                className="flex-1 min-w-[200px] bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-bold text-sm py-3.5 rounded-2xl transition"
              >
                {allReady ? 'Canlı Anlatımı Başlat' : `Diğer Katılımcılar Bekleniyor (${readyCount}/${acceptedParticipants.length})`}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 5. CANLI ANLATIM
  if (session.phase === 'live') {
    const liveLeft = session.presentMinutes * 60 - elapsedSec;
    return (
      <div className="max-w-6xl mx-auto">
        {renderCancelBar()}
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-5 md:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5"><Mic className="w-3.5 h-3.5" /> Anlatıcı: {activePresenter?.name} {isMePresenting ? '(Sen)' : ''}</span>
              <h2 className="text-xl font-bold text-white mt-0.5">{session.winningSubject} — {activePresenter?.topic}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="bg-amber-500/10 text-amber-300 border border-amber-500/20 px-3 py-1.5 rounded-xl font-semibold">Süre: {formatTimer(liveLeft)}</span>
              <button type="button" onClick={() => setMicOn((v) => !v)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold ${micOn ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/15 border-rose-500/30 text-rose-300'}`}>{micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}{micOn ? 'Mikrofon Açık' : 'Kapalı'}</button>
              <span className="inline-flex items-center gap-1.5 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-slate-400"><EyeOff className="w-3.5 h-3.5" /> Hayalet kutu gizli</span>
            </div>
          </div>

          <SmartBoard roomId={session.roomId} canDraw={isMePresenting} />

          {!isMePresenting ? (
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-300">Takıldığın bir nokta olursa yaz; anlatım bölünmesin diye ders bitince toplu açılır.</p>
                <button type="button" onClick={() => setShowNotUnderstoodBox((v) => !v)} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 text-amber-300 font-bold text-xs"><HelpCircle className="w-4 h-4" /> Anlamadım (Not İlet)</button>
              </div>
              {showNotUnderstoodBox && (
                <div className="flex gap-2">
                  <input value={doubtText} onChange={(e) => setDoubtText(e.target.value)} placeholder="Anlamadığın yeri kısaca yaz..." className="flex-1 rounded-xl bg-slate-950 border border-amber-500/40 px-3 py-2 text-xs text-white" />
                  <button type="button" onClick={() => { if (!doubtText.trim()) return; socket.emit('classroom:ghost_doubt', { roomId: session.roomId, userId: currentUser.id, userName: currentUser.name, topic: activePresenter?.topic || '', text: doubtText.trim() }); setDoubtText(''); setShowNotUnderstoodBox(false); }} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold">İlet</button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex justify-end pt-1">
              <button type="button" disabled={isFinishingLesson} onClick={async () => {
                setIsFinishingLesson(true);
                try {
                  const doubts = await new Promise((resolve) => {
                    socket.emit('classroom:get_doubts', { roomId: session.roomId }, (serverDoubts) => resolve(Array.isArray(serverDoubts) ? serverDoubts : []));
                  });
                  let grouped = [];
                  if (doubts.length > 0) {
                    const res = await apiRequest('/api/ocr/group-doubts', { method: 'POST', body: JSON.stringify({ doubts }) });
                    grouped = res.groups || [];
                  }
                  socket.emit('classroom:finish_lesson', { roomId: session.roomId, groupedDoubts: grouped });
                } finally { setIsFinishingLesson(false); }
              }} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold">
                {isFinishingLesson && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isLastPresenter ? 'Dersi Bitir ve Soruları Grupla' : 'Dersi Bitir ve Soruları Cevapla'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 6. SORU-CEVAP PANELİ -> "Sorular Cevaplandı" butonu doğrudan bu konunun mini testine götürür
  if (session.phase === 'qna') {
    const groups = session.groupedDoubts || [];
    return (
      <div className="max-w-4xl mx-auto">
        {renderCancelBar()}
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
          <div>
            <span className="text-xs font-semibold text-amber-400">Ders Bitti • {activePresenter?.topic}</span>
            <h2 className="text-xl font-bold text-white mt-0.5">{isLastPresenter ? 'AI Tarafından Gruplanmış Sorular' : 'Gelen Soruları Cevapla'}</h2>
          </div>

          {groups.length === 0 ? (
            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-6 text-center text-xs text-emerald-300">Bu anlatımdan hayalet kutuya soru gelmedi. Mini teste geçebilirsiniz.</div>
          ) : (
            <div className="space-y-3">
              {groups.map((g) => (
                <div key={g.id} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-white flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5 text-amber-400" /> {g.topic || activePresenter?.topic}<span className="ml-1 px-2 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300">{g.count} kişi sordu</span></span>
                    <span className="text-[11px] text-slate-400">Anladım: {(g.understoodIds || []).length} • Anlamadım: {(g.notUnderstoodIds || []).length}</span>
                  </div>
                  <p className="text-sm text-slate-100 font-medium">{g.title}</p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => socket.emit('classroom:doubt_feedback', { roomId: session.roomId, groupId: g.id, userId: currentUser.id, understood: true })} className="px-3.5 py-1.5 rounded-xl bg-emerald-600/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">Anladım</button>
                    <button type="button" onClick={() => socket.emit('classroom:doubt_feedback', { roomId: session.roomId, groupId: g.id, userId: currentUser.id, understood: false })} className="px-3.5 py-1.5 rounded-xl bg-rose-600/20 text-rose-300 text-xs font-semibold border border-rose-500/30">Hâlâ Anlamadım</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button type="button" onClick={() => socket.emit('classroom:start_mini_quiz', { roomId: session.roomId })} className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm py-3.5 rounded-2xl">
            <span>Sorular Cevaplandı → {activePresenter?.topic} Mini Testine Geç</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // 7. SENKRONİZE MİNİ TEST (eşit ilerleme + canlı durum)
  if (session.phase === 'quiz') {
    const qs = session.quizState;
    const q = qs?.questions?.[qs.currentIdx];
    const answers = qs?.answers || {};
    const myAnswer = answers[String(currentUser?.id)];
    const allAnswered = acceptedParticipants.every((p) => answers[String(p.id)] !== undefined);
    const iConfirmedNext = (qs?.nextConfirmedIds || []).includes(String(currentUser?.id));

    if (!q) return null;

    return (
      <div className="max-w-3xl mx-auto">
        {renderCancelBar()}
        <div className="bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span className="font-semibold text-indigo-400">{qs.topic} Mini Testi ({qs.presenterName})</span>
            <span>Soru {qs.currentIdx + 1} / {qs.questions.length}</span>
          </div>

          {/* Katılımcıların canlı cevap durumu */}
          <div className="flex flex-wrap gap-2">
            {acceptedParticipants.map((p) => {
              const pAns = answers[String(p.id)];
              return (
                <span key={p.id} className={`inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg border ${pAns !== undefined ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' : 'bg-slate-900 text-slate-400 border-slate-800'}`}>
                  {pAns !== undefined ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                  {p.name}: {pAns !== undefined ? 'Cevapladı' : 'Bekleniyor'}
                </span>
              );
            })}
          </div>

          <p className="text-sm font-medium text-white leading-relaxed">{q.text}</p>

          <div className="space-y-2">
            {q.options.map((opt, idx) => {
              const isSelected = myAnswer !== undefined ? myAnswer === idx : draftOption === idx;
              const isCorrect = idx === q.correctIndex;
              let cls = 'bg-slate-900 border-slate-800 text-slate-200 hover:border-indigo-500';
              if (allAnswered && isCorrect) cls = 'bg-emerald-500/15 border-emerald-500 text-emerald-300';
              else if (allAnswered && isSelected && !isCorrect) cls = 'bg-rose-500/15 border-rose-500 text-rose-300';
              else if (isSelected) cls = 'bg-indigo-600/20 border-indigo-500 text-white';
              return (
                <button key={idx} type="button" disabled={myAnswer !== undefined} onClick={() => setDraftOption(idx)} className={`w-full text-left px-4 py-3 rounded-xl border text-xs transition ${cls}`}>{opt}</button>
              );
            })}
          </div>

          {allAnswered && (
            <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-2xl p-4 text-xs text-indigo-200">
              <strong>Doğru Cevap & Açıklama:</strong> {q.explanation}
            </div>
          )}

          <div className="flex justify-end gap-2">
            {myAnswer === undefined ? (
              <button type="button" disabled={draftOption === null} onClick={() => socket.emit('classroom:quiz_answer', { roomId: session.roomId, userId: currentUser.id, optionIdx: draftOption })} className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold">Cevabı Onayla</button>
            ) : !allAnswered ? (
              <span className="text-xs text-amber-300 py-2">Diğer katılımcıların cevabı bekleniyor...</span>
            ) : (
              <button type="button" disabled={iConfirmedNext} onClick={() => socket.emit('classroom:quiz_next', { roomId: session.roomId, userId: currentUser.id })} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold">
                {iConfirmedNext ? 'Diğerleri Bekleniyor...' : qs.currentIdx < qs.questions.length - 1 ? 'Sonraki Soruya Geç' : isLastPresenter ? 'Sonuçları Gör' : 'Sıradaki Anlatıcıya Geç'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 8. SONUÇ & KONU BAZLI İSTATİSTİK PANELİ
  return (
    <div className="max-w-3xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
      <div className="text-center space-y-2">
        <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
        <h2 className="text-2xl font-bold text-white">Konu Bazlı Performans & Tekrar Önerileri</h2>
        <p className="text-xs text-slate-400">{session.title} • {session.winningSubject}</p>
      </div>

      <div className="space-y-4">
        {acceptedParticipants.map((p) => {
          const entries = Object.entries(p.topicStats || {});
          const weakTopics = entries
            .filter(([, st]) => {
              const total = (st.correct || 0) + (st.wrong || 0);
              return total > 0 && (st.correct || 0) / total < 0.6;
            })
            .map(([topic]) => topic);

          return (
            <div key={p.id} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                <p className="text-sm font-bold text-white">{p.name}</p>
                <span className="text-[11px] text-slate-400">Anlattığı konu: {p.topic || "-"}</span>
              </div>

              {entries.length === 0 ? (
                <p className="text-xs text-slate-500">Bu oturumda çözülmüş mini test kaydı bulunamadı.</p>
              ) : (
                <div className="space-y-2">
                  {entries.map(([topic, st]) => {
                    const correct = st.correct || 0;
                    const wrong = st.wrong || 0;
                    const total = correct + wrong;
                    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
                    return (
                      <div key={topic} className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/70 border border-slate-800/70 rounded-xl px-3.5 py-2.5 text-xs">
                        <span className="font-semibold text-slate-200">{topic}</span>
                        <div className="flex items-center gap-3 font-semibold">
                          <span className="text-emerald-400">{correct} Doğru</span>
                          <span className="text-rose-400">{wrong} Yanlış</span>
                          <span className={`px-2 py-0.5 rounded-lg ${pct >= 60 ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>%{pct}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {weakTopics.length > 0 && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-2.5 text-xs text-amber-200">
                  <strong>Öneri:</strong> {weakTopics.join(", ")} {weakTopics.length === 1 ? "konusuna" : "konularına"} tekrardan çalışmanı öneririm.
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button type="button" onClick={handleCancelGroup} className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold">
        Yeni Grup Çalışması Başlat
      </button>
    </div>
  );
}

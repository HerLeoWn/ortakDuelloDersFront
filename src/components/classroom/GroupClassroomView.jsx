import React, { useState, useEffect, useRef, useMemo } from 'react';
import { socket, apiRequest, apiUpload } from '../../services/socket';
import {
  Users, CalendarClock, Sparkles, Shuffle, CheckCircle2, XCircle, Clock,
  HelpCircle, MessageSquare, Mic, MicOff, UploadCloud, Plus, Play, Award,
  Loader2, EyeOff, ArrowRight, Eraser, PenTool, Type, Minus, MoveUpRight, Square, Circle, Undo2, Download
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

  const [tool, setTool] = useState("pen"); // pen | eraser | line | arrow | rect | circle | text
  const [color, setColor] = useState("#38bdf8");
  const [lineWidth, setLineWidth] = useState(3);
  const [bgMode, setBgMode] = useState("grid"); // blank | grid | lined
  const [textInputPos, setTextInputPos] = useState(null);
  const [textValue, setTextValue] = useState("");

  const drawBackground = (ctx, w, h, mode) => {
    ctx.fillStyle = "#0d1117";
    ctx.fillRect(0, 0, w, h);
    if (mode === "grid") {
      ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= w; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      for (let y = 0; y <= h; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    } else if (mode === "lined") {
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.lineWidth = 1;
      for (let y = 36; y <= h; y += 36) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    }
  };

  const applyAction = (ctx, action) => {
    if (!action) return;
    if (action.type === "segment") {
      ctx.save();
      ctx.strokeStyle = action.tool === "eraser" ? "#0d1117" : action.color;
      ctx.lineWidth = action.tool === "eraser" ? action.lineWidth * 4 : action.lineWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(action.x0, action.y0);
      ctx.lineTo(action.x1, action.y1);
      ctx.stroke();
      ctx.restore();
    } else if (action.type === "shape") {
      ctx.save();
      ctx.strokeStyle = action.color;
      ctx.lineWidth = action.lineWidth;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (action.tool === "line") {
        ctx.moveTo(action.x0, action.y0);
        ctx.lineTo(action.x1, action.y1);
      } else if (action.tool === "arrow") {
        ctx.moveTo(action.x0, action.y0);
        ctx.lineTo(action.x1, action.y1);
        const angle = Math.atan2(action.y1 - action.y0, action.x1 - action.x0);
        const head = 12 + action.lineWidth;
        ctx.lineTo(action.x1 - head * Math.cos(angle - Math.PI / 6), action.y1 - head * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(action.x1, action.y1);
        ctx.lineTo(action.x1 - head * Math.cos(angle + Math.PI / 6), action.y1 - head * Math.sin(angle + Math.PI / 6));
      } else if (action.tool === "rect") {
        ctx.strokeRect(action.x0, action.y0, action.x1 - action.x0, action.y1 - action.y0);
      } else if (action.tool === "circle") {
        const rx = (action.x1 - action.x0) / 2;
        const ry = (action.y1 - action.y0) / 2;
        ctx.ellipse(action.x0 + rx, action.y0 + ry, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.restore();
    } else if (action.type === "text") {
      ctx.save();
      ctx.fillStyle = action.color;
      ctx.font = "600 " + (16 + action.lineWidth * 2) + "px Inter, sans-serif";
      ctx.fillText(action.text, action.x, action.y);
      ctx.restore();
    } else if (action.type === "bg") {
      drawBackground(ctx, ctx.canvas.width, ctx.canvas.height, action.mode);
    } else if (action.type === "snapshot" && action.dataUrl) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = action.dataUrl;
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      drawBackground(canvas.getContext("2d"), canvas.width, canvas.height, bgMode);
    }
    const onAction = (action) => {
      const c = canvasRef.current;
      if (!c) return;
      applyAction(c.getContext("2d"), action);
    };
    const onClear = () => {
      const c = canvasRef.current;
      if (!c) return;
      drawBackground(c.getContext("2d"), c.width, c.height, bgMode);
    };
    socket.on("classroom:canvas_action", onAction);
    socket.on("classroom:canvas_clear", onClear);
    return () => {
      socket.off("classroom:canvas_action", onAction);
      socket.off("classroom:canvas_clear", onClear);
    };
  }, [bgMode]);

  const pushHistory = () => {
    const c = canvasRef.current;
    if (!c) return;
    historyRef.current.push(c.toDataURL());
    if (historyRef.current.length > 20) historyRef.current.shift();
  };

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvasRef.current.width / rect.width),
      y: (e.clientY - rect.top) * (canvasRef.current.height / rect.height),
    };
  };

  const handleDown = (e) => {
    if (!canDraw) return;
    const pos = getPos(e);
    if (tool === "text") {
      setTextInputPos(pos);
      setTextValue("");
      return;
    }
    pushHistory();
    drawingRef.current = true;
    startRef.current = pos;
    lastRef.current = pos;
    if (["line", "arrow", "rect", "circle"].includes(tool)) {
      const ctx = canvasRef.current.getContext("2d");
      snapshotRef.current = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  const handleMove = (e) => {
    if (!canDraw || !drawingRef.current) return;
    const cur = getPos(e);
    const ctx = canvasRef.current.getContext("2d");
    if (tool === "pen" || tool === "eraser") {
      const action = { type: "segment", tool, x0: lastRef.current.x, y0: lastRef.current.y, x1: cur.x, y1: cur.y, color, lineWidth };
      applyAction(ctx, action);
      socket.emit("classroom:canvas_action", { roomId, action });
      lastRef.current = cur;
    } else if (snapshotRef.current) {
      ctx.putImageData(snapshotRef.current, 0, 0);
      applyAction(ctx, { type: "shape", tool, x0: startRef.current.x, y0: startRef.current.y, x1: cur.x, y1: cur.y, color, lineWidth });
    }
  };

  const handleUp = (e) => {
    if (!drawingRef.current) return;
    if (["line", "arrow", "rect", "circle"].includes(tool) && startRef.current) {
      const cur = getPos(e);
      const action = { type: "shape", tool, x0: startRef.current.x, y0: startRef.current.y, x1: cur.x, y1: cur.y, color, lineWidth };
      socket.emit("classroom:canvas_action", { roomId, action });
    }
    drawingRef.current = false;
    startRef.current = null;
    lastRef.current = null;
    snapshotRef.current = null;
  };

  const handleCommitText = () => {
    if (!textInputPos || !textValue.trim()) {
      setTextInputPos(null);
      return;
    }
    pushHistory();
    const action = { type: "text", x: textInputPos.x, y: textInputPos.y, text: textValue.trim(), color, lineWidth };
    applyAction(canvasRef.current.getContext("2d"), action);
    socket.emit("classroom:canvas_action", { roomId, action });
    setTextInputPos(null);
    setTextValue("");
  };

  const handleUndo = () => {
    if (!canDraw || historyRef.current.length === 0) return;
    const prevUrl = historyRef.current.pop();
    const ctx = canvasRef.current.getContext("2d");
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      ctx.drawImage(img, 0, 0);
      socket.emit("classroom:canvas_action", { roomId, action: { type: "snapshot", dataUrl: prevUrl } });
    };
    img.src = prevUrl;
  };

  const handleChangeBg = (mode) => {
    setBgMode(mode);
    const c = canvasRef.current;
    if (c) drawBackground(c.getContext("2d"), c.width, c.height, mode);
    if (canDraw) socket.emit("classroom:canvas_action", { roomId, action: { type: "bg", mode } });
  };

  const handleDownload = () => {
    const link = document.createElement("a");
    link.download = "lumen-tahta.png";
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
  };

  const tools = [
    { id: "pen", label: "Kalem", Icon: PenTool },
    { id: "eraser", label: "Silgi", Icon: Eraser },
    { id: "text", label: "Metin", Icon: Type },
    { id: "line", label: "Çizgi", Icon: Minus },
    { id: "arrow", label: "Ok", Icon: MoveUpRight },
    { id: "rect", label: "Kutu", Icon: Square },
    { id: "circle", label: "Daire", Icon: Circle },
  ];

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/70 border border-slate-800 rounded-2xl p-2.5">
        {canDraw ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              {tools.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => setTool(id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition ${tool === id ? "bg-indigo-600 text-white border-indigo-500" : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700"}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {["#38bdf8", "#f8fafc", "#4ade80", "#fbbf24", "#f87171"].map((c) => (
                <button key={c} type="button" onClick={() => setColor(c)} style={{ backgroundColor: c }} className={`w-5 h-5 rounded-full border-2 ${color === c ? "border-white scale-110" : "border-transparent"}`} />
              ))}
              <select value={lineWidth} onChange={(e) => setLineWidth(Number(e.target.value))} className="bg-slate-950 border border-slate-800 text-[11px] text-white rounded-lg px-2 py-1">
                <option value={2}>İnce</option>
                <option value={4}>Orta</option>
                <option value={7}>Kalın</option>
              </select>
              <select value={bgMode} onChange={(e) => handleChangeBg(e.target.value)} className="bg-slate-950 border border-slate-800 text-[11px] text-white rounded-lg px-2 py-1">
                <option value="blank">Düz</option>
                <option value="grid">Kareli</option>
                <option value="lined">Çizgili</option>
              </select>
              <button type="button" onClick={handleUndo} title="Geri Al" className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"><Undo2 className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={handleDownload} title="PNG İndir" className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"><Download className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => socket.emit("classroom:canvas_clear", { roomId })} className="px-2.5 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 text-rose-300 text-[11px] font-semibold">Temizle</button>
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
        <canvas
          ref={canvasRef}
          width={1100}
          height={540}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerLeave={handleUp}
          className={`w-full rounded-2xl border border-slate-700 bg-[#0d1117] touch-none ${canDraw ? (tool === "text" ? "cursor-text" : "cursor-crosshair") : "cursor-default"}`}
        />
        {textInputPos && canDraw && (
          <div className="absolute inset-x-4 bottom-4 flex gap-2 bg-slate-900/95 border border-indigo-500/50 rounded-xl p-2.5">
            <input
              autoFocus
              value={textValue}
              onChange={(e) => setTextValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCommitText()}
              placeholder="Tahtaya eklenecek metni/formülü yazıp Enter bas..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white outline-none"
            />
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

  // Kura animasyonu
  const [spinText, setSpinText] = useState('');
  const [showSpin, setShowSpin] = useState(false);

  // Soru ekleme
  const [manualStem, setManualStem] = useState('');
  const [manualOpts, setManualOpts] = useState(['', '', '', '', '']);
  const [manualCorrect, setManualCorrect] = useState(0);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  // Canlı anlatım & hayalet kutu
  const [micOn, setMicOn] = useState(true);
  const [showNotUnderstoodBox, setShowNotUnderstoodBox] = useState(false);
  const [doubtText, setDoubtText] = useState('');
  const [isFinishingLesson, setIsFinishingLesson] = useState(false);

  // Test
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizSelected, setQuizSelected] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});

  // Geri sayım ve tatlı hatırlatıcı toastlar
  const [elapsedSec, setElapsedSec] = useState(0);
  const warnedRef = useRef({});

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
          if (t >= 14) {
            clearInterval(iv);
            setShowSpin(false);
          }
        }, 100);
      }
    };
    const onGhostSaved = () => {
      onNotify?.('Sorun hayalet kutuya kaydedildi. Anlatım bitince açılacak.');
    };

    socket.on('classroom:session_sync', onSync);
    socket.on('classroom:ghost_saved', onGhostSaved);
    if (activeRoomId) {
      socket.emit('classroom:join_room', { roomId: activeRoomId });
    }
    return () => {
      socket.off('classroom:session_sync', onSync);
      socket.off('classroom:ghost_saved', onGhostSaved);
    };
  }, [activeRoomId, onNotify]);

  // Süre sayacı & nazik hatırlatıcılar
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
        onNotify?.(session.phase === 'prep'
          ? 'Dersi anlatmana 5 dakika kaldı, testlerini yüklemeyi unutma!'
          : 'Anlatım sürenin son 5 dakikası!');
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [session, onNotify]);

  const acceptedParticipants = useMemo(
    () => (session?.participants || []).filter((p) => p.status === 'accepted'),
    [session]
  );
  const myParticipant = useMemo(
    () => (session?.participants || []).find((p) => String(p.id) === String(currentUser?.id)),
    [session, currentUser?.id]
  );
  const isHost = session && String(session.hostId) === String(currentUser?.id);
  const activePresenter = acceptedParticipants[session?.activePresenterIdx || 0] || null;
  const isMePresenting = activePresenter && String(activePresenter.id) === String(currentUser?.id);

  const allQuizQuestions = useMemo(
    () => acceptedParticipants.flatMap((p) => (p.questions || []).map((q) => ({ ...q, author: p.name, topic: p.topic }))),
    [acceptedParticipants]
  );

  const toggleInvite = (fid) => {
    setSelectedInviteIds((prev) => prev.includes(fid) ? prev.filter((id) => id !== fid) : [...prev, fid]);
  };

  const handleCreateGroup = () => {
    const newRoomId = `grp_${currentUser.id}_${Date.now()}`;
    const invitedUsers = friends.filter((f) => selectedInviteIds.includes(f.id)).map((f) => ({ id: f.id, name: f.name }));
    onSetActiveRoomId?.(newRoomId);
    socket.emit('classroom:create_group', {
      roomId: newRoomId,
      hostId: currentUser.id,
      hostName: currentUser.name,
      title: groupTitle,
      scheduledTime,
      studyMinutes,
      presentMinutes,
      initialSubject: myVote,
      invitedUsers,
    });
    onNotify?.(invitedUsers.length > 0 ? `${invitedUsers.length} arkadaşına canlı randevu daveti gönderildi.` : 'Grup oluşturuldu.');
  };

  const handleVote = (subj) => {
    setMyVote(subj);
    if (session) socket.emit('classroom:vote_subject', { roomId: session.roomId, userId: currentUser.id, subject: subj });
  };

  const handleStartLottery = () => {
    socket.emit('classroom:start_lottery', { roomId: session.roomId, subjectTopics: SUBJECT_TOPICS });
  };

  const handleAiGenerate = async (count) => {
    if (!myParticipant || isGeneratingAi) return;
    setIsGeneratingAi(true);
    try {
      const data = await apiRequest('/api/ocr/generate', {
        method: 'POST',
        body: JSON.stringify({ ownerName: currentUser.name, topicName: `${session.winningSubject} - ${myParticipant.topic}`, count }),
      });
      socket.emit('classroom:add_questions', { roomId: session.roomId, userId: currentUser.id, questions: data.questions || [] });
      onNotify?.(`${(data.questions || []).length} soru havuza eklendi.`);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleUploadPages = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !myParticipant) return;
    setIsScanning(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('pages', f));
      fd.append('ownerName', currentUser.name);
      fd.append('topicName', `${session.winningSubject} - ${myParticipant.topic}`);
      const data = await apiUpload('/api/ocr/scan-pages', fd);
      socket.emit('classroom:add_questions', { roomId: session.roomId, userId: currentUser.id, questions: data.questions || [] });
    } finally {
      setIsScanning(false);
      e.target.value = '';
    }
  };

  const handleAddManualQuestion = () => {
    if (!manualStem.trim()) return;
    const opts = manualOpts.map((o, i) => `${String.fromCharCode(65 + i)}) ${o.trim() || `Seçenek ${i + 1}`}`);
    socket.emit('classroom:add_questions', {
      roomId: session.roomId,
      userId: currentUser.id,
      questions: [{ id: `m_${Date.now()}`, text: manualStem.trim(), options: opts, correctIndex: manualCorrect, explanation: `Doğru cevap ${String.fromCharCode(65 + manualCorrect)} seçeneğidir.` }],
    });
    setManualStem('');
    setManualOpts(['', '', '', '', '']);
  };

  const handleSendGhostDoubt = () => {
    if (!doubtText.trim()) return;
    socket.emit('classroom:ghost_doubt', {
      roomId: session.roomId,
      userId: currentUser.id,
      userName: currentUser.name,
      topic: activePresenter?.topic || '',
      text: doubtText.trim(),
    });
    setDoubtText('');
    setShowNotUnderstoodBox(false);
  };

  const handleFinishLesson = async () => {
    setIsFinishingLesson(true);
    try {
      const doubts = await new Promise((resolve) => {
        socket.emit('classroom:get_doubts', { roomId: session.roomId }, (serverDoubts) => {
          resolve(Array.isArray(serverDoubts) ? serverDoubts : []);
        });
      });
      let grouped = [];
      if (doubts.length > 0) {
        const res = await apiRequest('/api/ocr/group-doubts', {
          method: 'POST',
          body: JSON.stringify({ doubts }),
        });
        grouped = res.groups || [];
      }
      socket.emit('classroom:finish_lesson', { roomId: session.roomId, groupedDoubts: grouped });
    } finally {
      setIsFinishingLesson(false);
    }
  };

  const formatTimer = (totalSec) => {
    const rem = Math.max(0, totalSec);
    const m = String(Math.floor(rem / 60)).padStart(2, '0');
    const s = String(rem % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  // 1. KURULUM EKRANI (henüz aktif grup yok)
  if (!session) {
    return (
      <div className="max-w-4xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div>
          <span className="text-xs font-semibold text-indigo-400 uppercase tracking-wider">Grup Sınıfı & Öğretmen Modu</span>
          <h1 className="text-2xl font-bold text-white mt-1">Yeni Çalışma Grubu & Randevu Oluştur</h1>
          <p className="text-xs text-slate-400 mt-1">Seçtiğin arkadaşlarına anlık onay daveti gider. Onaylar geldikten sonra kura ve süreler başlar.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-xs">
            <span className="text-slate-400">Grup Adı</span>
            <input value={groupTitle} onChange={(e) => setGroupTitle(e.target.value)} className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-white outline-none focus:border-indigo-500" />
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="text-slate-400">Randevu Saati</span>
            <input type="time" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-white outline-none focus:border-indigo-500" />
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="text-slate-400">Çalışma Süresi (dk)</span>
            <input type="number" min={5} max={120} value={studyMinutes} onChange={(e) => setStudyMinutes(Number(e.target.value))} className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-white outline-none focus:border-indigo-500" />
          </label>
          <label className="space-y-1.5 text-xs">
            <span className="text-slate-400">Anlatım Süresi (dk)</span>
            <input type="number" min={3} max={60} value={presentMinutes} onChange={(e) => setPresentMinutes(Number(e.target.value))} className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 text-white outline-none focus:border-indigo-500" />
          </label>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-300">Senin Ders Tercihin</span>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((subj) => (
              <button key={subj} type="button" onClick={() => setMyVote(subj)} className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${myVote === subj ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-900 text-slate-300 border-slate-800'}`}>
                {subj}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-400" /> Davet Edilecek Arkadaşlar ({selectedInviteIds.length} seçili)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {friends.filter((f) => String(f.id) !== String(currentUser.id)).map((f) => {
              const online = onlineUserIds.includes(f.id);
              const picked = selectedInviteIds.includes(f.id);
              return (
                <button key={f.id} type="button" onClick={() => toggleInvite(f.id)} className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs transition ${picked ? 'bg-indigo-600/20 border-indigo-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>
                  <span className="flex items-center gap-2"><span className={`w-2 h-2 rounded-full ${online ? 'bg-emerald-400' : 'bg-slate-600'}`} />{f.name}</span>
                  {picked && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
                </button>
              );
            })}
          </div>
        </div>

        <button type="button" onClick={handleCreateGroup} className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm py-3.5 rounded-2xl transition">
          <CalendarClock className="w-4 h-4" />
          <span>Grubu Aç ve Randevu Davetlerini Gönder</span>
        </button>
      </div>
    );
  }

  // 2. LOBİ & CANLI KATILIMCI ONAY ŞEMASI
  if (session.phase === 'lobby') {
    const waitingCount = session.participants.filter((p) => p.status === 'pending').length;
    return (
      <div className="max-w-4xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-semibold text-emerald-400">Randevu Saati: {session.scheduledTime}</span>
            <h2 className="text-xl font-bold text-white mt-0.5">{session.title}</h2>
          </div>
          <span className="text-xs bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-slate-300">
            {acceptedParticipants.length} Onayladı • {waitingCount} Bekleniyor
          </span>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-bold text-slate-300">Katılımcı Durum Şeması</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {session.participants.map((p) => (
              <div key={p.id} className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-2xl px-4 py-3 text-xs">
                <div>
                  <p className="font-bold text-white">{p.name}{p.role === 'host' ? ' (Kurucu)' : ''}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Oy: {p.vote || 'Bekleniyor'}</p>
                </div>
                {p.status === 'accepted' && <span className="inline-flex items-center gap-1 text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg"><CheckCircle2 className="w-3.5 h-3.5" /> Onayladı</span>}
                {p.status === 'pending' && <span className="inline-flex items-center gap-1 text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-lg"><Clock className="w-3.5 h-3.5" /> Bekleniyor</span>}
                {p.status === 'declined' && <span className="inline-flex items-center gap-1 text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded-lg"><XCircle className="w-3.5 h-3.5" /> Reddetti</span>}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-300">Ders Oyu Seç / Değiştir</span>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((subj) => (
              <button key={subj} type="button" onClick={() => handleVote(subj)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${myParticipant?.vote === subj ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-900 text-slate-400 border-slate-800'}`}>
                {subj}
              </button>
            ))}
          </div>
        </div>

        {isHost ? (
          <button
            type="button"
            disabled={acceptedParticipants.length < 1}
            onClick={handleStartLottery}
            className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-sm py-3.5 rounded-2xl transition"
          >
            <Shuffle className="w-4 h-4" />
            <span>{waitingCount > 0 ? `Onaylayanlarla Kurayı Başlat (${acceptedParticipants.length} kişi)` : 'Oylamayı Bitir & Konu Kurasını Çek'}</span>
          </button>
        ) : (
          <div className="text-center text-xs text-slate-400 py-3 bg-slate-900/60 border border-slate-800 rounded-xl">
            Kurucunun ({session.hostName}) kurayı başlatması bekleniyor...
          </div>
        )}
      </div>
    );
  }

  // 3. KURA SONUÇLARI
  if (session.phase === 'lottery') {
    return (
      <div className="max-w-3xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6 text-center">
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
                <div>
                  <p className="text-sm font-bold text-white">{p.name}</p>
                  <p className="text-xs text-indigo-400 mt-0.5">{session.winningSubject} — {p.topic}</p>
                </div>
                <div className="flex gap-2 text-[11px]">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300">Çalışma: {session.studyMinutes} dk</span>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400">Anlatım: {session.presentMinutes} dk</span>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => socket.emit('classroom:set_phase', { roomId: session.roomId, phase: 'prep' })} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm py-3.5 rounded-2xl">
              Hazırlık ve Soru Ekleme Ekranına Geç
            </button>
          </div>
        )}
      </div>
    );
  }

  // 4. HAZIRLIK & 3'LÜ SORU EKLEME
  if (session.phase === 'prep') {
    const prepLeft = session.studyMinutes * 60 - elapsedSec;
    return (
      <div className="max-w-4xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-semibold text-indigo-400">Senin Konun</span>
            <h2 className="text-xl font-bold text-white">{session.winningSubject} — {myParticipant?.topic}</h2>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="bg-amber-500/10 text-amber-300 border border-amber-500/20 px-3 py-1.5 rounded-xl font-semibold">Kalan: {formatTimer(prepLeft)}</span>
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-xl font-semibold">Soru: {myParticipant?.questions?.length || 0}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-white flex items-center gap-2"><Sparkles className="w-4 h-4 text-indigo-400" /> Yapay Zeka ile Soru Üret</h3>
            <div className="flex gap-2">
              <button type="button" disabled={isGeneratingAi} onClick={() => handleAiGenerate(5)} className="flex-1 bg-indigo-600/20 border border-indigo-500/30 text-indigo-200 text-xs font-semibold py-2.5 rounded-xl">{isGeneratingAi ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : '+5 Soru'}</button>
              <button type="button" disabled={isGeneratingAi} onClick={() => handleAiGenerate(10)} className="flex-1 bg-indigo-600 text-white text-xs font-semibold py-2.5 rounded-xl">+10 Soru</button>
            </div>
          </div>
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-white flex items-center gap-2"><UploadCloud className="w-4 h-4 text-emerald-400" /> Test Kitabından Yükle</h3>
            <label className="block border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-xl p-3.5 text-center cursor-pointer text-xs text-slate-300">
              {isScanning ? 'Taranıyor...' : 'Fotoğraf Seç (Çoklu)'}
              <input type="file" multiple accept="image/*" onChange={handleUploadPages} className="hidden" />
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
          <button type="button" onClick={handleAddManualQuestion} className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold">Soruyu Havuza Ekle</button>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => socket.emit('classroom:mark_ready', { roomId: session.roomId, userId: currentUser.id })} className="flex-1 bg-indigo-600/20 border border-indigo-500/40 text-indigo-200 font-bold text-xs py-3.5 rounded-2xl">
            {myParticipant?.ready ? 'Hazırsın!' : 'Anlatmaya Hazırım'}
          </button>
          {isHost && (
            <button type="button" onClick={() => socket.emit('classroom:set_phase', { roomId: session.roomId, phase: 'live', activePresenterIdx: 0 })} className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm py-3.5 rounded-2xl">
              Canlı Anlatımı Başlat ({allQuizQuestions.length} soru)
            </button>
          )}
        </div>
      </div>
    );
  }

  // 5. CANLI ANLATIM: ANLATICI = AKILLI TAHTA | DİNLEYİCİ = İZLE + HAYALET "ANLAMADIM"
  if (session.phase === 'live') {
    const liveLeft = session.presentMinutes * 60 - elapsedSec;
    return (
      <div className="max-w-6xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-5 md:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5" /> Anlatıcı: {activePresenter?.name} {isMePresenting ? '(Sen)' : ''}
            </span>
            <h2 className="text-xl font-bold text-white mt-0.5">{session.winningSubject} — {activePresenter?.topic}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="bg-amber-500/10 text-amber-300 border border-amber-500/20 px-3 py-1.5 rounded-xl font-semibold">Süre: {formatTimer(liveLeft)}</span>
            <button type="button" onClick={() => setMicOn((v) => !v)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold ${micOn ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/15 border-rose-500/30 text-rose-300'}`}>
              {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
              {micOn ? 'Mikrofon Açık' : 'Kapalı'}
            </button>
            <span className="inline-flex items-center gap-1.5 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-slate-400">
              <EyeOff className="w-3.5 h-3.5" /> Hayalet kutu gizli
            </span>
          </div>
        </div>

        {/* Büyük Akıllı Tahta */}
        <SmartBoard roomId={session.roomId} canDraw={isMePresenting} />

        {/* Alt Alan: Anlatıcıda sadece kontrol butonları, Dinleyicide "Anlamadım" */}
        {!isMePresenting ? (
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-300">Takıldığın bir nokta olursa yaz; anlatım bölünmesin diye ders bitince toplu açılır.</p>
              <button type="button" onClick={() => setShowNotUnderstoodBox((v) => !v)} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 text-amber-300 font-bold text-xs">
                <HelpCircle className="w-4 h-4" /> Anlamadım (Not İlet)
              </button>
            </div>
            {showNotUnderstoodBox && (
              <div className="flex gap-2">
                <input value={doubtText} onChange={(e) => setDoubtText(e.target.value)} placeholder="Anlamadığın yeri kısaca yaz..." className="flex-1 rounded-xl bg-slate-950 border border-amber-500/40 px-3 py-2 text-xs text-white" />
                <button type="button" onClick={handleSendGhostDoubt} className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold">İlet</button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {(session.activePresenterIdx || 0) < acceptedParticipants.length - 1 ? (
              <button type="button" onClick={() => socket.emit('classroom:set_phase', { roomId: session.roomId, phase: 'live', activePresenterIdx: (session.activePresenterIdx || 0) + 1 })} className="px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold">
                Sıradaki Anlatıcıya Geç
              </button>
            ) : <div />}
            <button type="button" disabled={isFinishingLesson} onClick={handleFinishLesson} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold">
              {isFinishingLesson && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Dersi Bitir ve Soruları Grupla</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  // 6. SOHBET & AI GRUPLANMIŞ SORULAR PANELİ
  if (session.phase === 'qna') {
    const groups = session.groupedDoubts || [];
    const needsExtra = groups.filter((g) => (g.notUnderstoodIds || []).length > 0);
    return (
      <div className="max-w-4xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6">
        <div>
          <span className="text-xs font-semibold text-amber-400">Ders Bitti • Sohbet & Soru-Cevap Paneli</span>
          <h2 className="text-xl font-bold text-white mt-0.5">AI Tarafından Gruplanmış Sorular</h2>
          <p className="text-xs text-slate-400 mt-1">Aynı veya benzer sorular tek kart altında toplandı. Çoğunluk anladıktan sonra hâlâ anlamayanlar ekstra tekrara alınır.</p>
        </div>

        {groups.length === 0 ? (
          <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-2xl p-6 text-center text-xs text-emerald-300">
            Hayalet kutuya soru gelmedi! Doğrudan ortak teste geçebilirsiniz.
          </div>
        ) : (
          <div className="space-y-3">
            {groups.map((g) => (
              <div key={g.id} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-amber-400" /> {g.topic || 'Genel'}
                    <span className="ml-1 px-2 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300">{g.count} kişi sordu</span>
                  </span>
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

        <button type="button" onClick={() => socket.emit('classroom:set_phase', { roomId: session.roomId, phase: needsExtra.length > 0 ? 'extra_review' : 'quiz' })} className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm py-3.5 rounded-2xl">
          <span>{needsExtra.length > 0 ? `Ekstra Tekrara Geç (${needsExtra.length})` : 'Ortak Teste Geç'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // 7. EKSTRA TEKRAR
  if (session.phase === 'extra_review') {
    const needsExtra = (session.groupedDoubts || []).filter((g) => (g.notUnderstoodIds || []).length > 0);
    return (
      <div className="max-w-3xl mx-auto bg-[#161920] border border-amber-500/30 rounded-3xl p-6 md:p-8 space-y-5">
        <h2 className="text-xl font-bold text-white">Ekstra Tekrar Kuyruğu</h2>
        <div className="space-y-2.5">
          {needsExtra.map((g) => (
            <div key={g.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-amber-300">{g.topic} • {g.count} kişi</p>
              <p className="text-sm text-white mt-1">{g.title}</p>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => socket.emit('classroom:set_phase', { roomId: session.roomId, phase: 'quiz' })} className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm py-3.5 rounded-2xl">
          <Play className="w-4 h-4" /> Tekrar Tamamlandı, Teste Başla
        </button>
      </div>
    );
  }

  // 8. ORTAK TEST
  const q = allQuizQuestions[quizIdx];
  if (!q) {
    return (
      <div className="max-w-lg mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-8 text-center space-y-4">
        <Award className="w-10 h-10 text-emerald-400 mx-auto" />
        <h2 className="text-xl font-bold text-white">Grup Çalışması Tamamlandı!</h2>
        <button type="button" onClick={() => { setSession(null); onSetActiveRoomId?.(null); }} className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">Yeni Grup Kur</button>
      </div>
    );
  }
  const answered = quizAnswers[quizIdx] !== undefined;
  return (
    <div className="max-w-3xl mx-auto bg-[#161920] border border-slate-800 rounded-3xl p-6 md:p-8 space-y-5">
      <div className="flex justify-between text-xs text-slate-400">
        <span>{q.topic} ({q.author})</span>
        <span>Soru {quizIdx + 1} / {allQuizQuestions.length}</span>
      </div>
      <p className="text-sm font-medium text-white leading-relaxed">{q.text}</p>
      <div className="space-y-2">
        {q.options.map((opt, idx) => {
          const isPicked = quizSelected === idx;
          const isCorrect = idx === q.correctIndex;
          let cls = 'bg-slate-900 border-slate-800 text-slate-200 hover:border-indigo-500';
          if (answered && isCorrect) cls = 'bg-emerald-500/15 border-emerald-500 text-emerald-300';
          else if (answered && isPicked && !isCorrect) cls = 'bg-rose-500/15 border-rose-500 text-rose-300';
          else if (isPicked) cls = 'bg-indigo-600/20 border-indigo-500 text-white';
          return (
            <button key={idx} type="button" disabled={answered} onClick={() => setQuizSelected(idx)} className={`w-full text-left px-4 py-3 rounded-xl border text-xs transition ${cls}`}>
              {opt}
            </button>
          );
        })}
      </div>
      {answered && <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-2xl p-4 text-xs text-indigo-200"><strong>Açıklama:</strong> {q.explanation}</div>}
      <div className="flex justify-end gap-2">
        {!answered ? (
          <button type="button" disabled={quizSelected === null} onClick={() => setQuizAnswers((p) => ({ ...p, [quizIdx]: quizSelected }))} className="px-5 py-2.5 rounded-xl bg-indigo-600 disabled:opacity-50 text-white text-xs font-bold">Cevabı Onayla</button>
        ) : quizIdx < allQuizQuestions.length - 1 ? (
          <button type="button" onClick={() => { setQuizIdx((i) => i + 1); setQuizSelected(null); }} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">Sonraki Soru</button>
        ) : (
          <button type="button" onClick={() => { setSession(null); onSetActiveRoomId?.(null); }} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">Bitir ve Başa Dön</button>
        )}
      </div>
    </div>
  );
}

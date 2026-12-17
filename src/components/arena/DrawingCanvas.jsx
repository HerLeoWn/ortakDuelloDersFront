import React, { useRef, useState, useEffect } from 'react';
import { socket } from '../../services/socket';
import { Trash2, Paintbrush, Eye, EyeOff, Eraser } from 'lucide-react';

const COLORS = ['#6366f1', '#f43f5e', '#10b981', '#f59e0b', '#e2e8f0'];

export default function DrawingCanvas({ roomId, questionText = '', questionImage = '' }) {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#f59e0b');
  const [lineWidth, setLineWidth] = useState(3);
  const [isEraser, setIsEraser] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);
  const lastPosRef = useRef({ x: 0, y: 0 });

  const drawSegment = (x0, y0, x1, y1, strokeColor, width, erase) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    if (erase) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = strokeColor;
    }
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.restore();
  };

  useEffect(() => {
    const onDrawSync = (d) => drawSegment(d.x0, d.y0, d.x1, d.y1, d.color, d.width, d.erase);
    const onClearSync = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    };

    socket.on('canvas_draw_sync', onDrawSync);
    socket.on('canvas_clear_sync', onClearSync);
    return () => {
      socket.off('canvas_draw_sync', onDrawSync);
      socket.off('canvas_clear_sync', onClearSync);
    };
  }, []);

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const handleStart = (e) => {
    setIsDrawing(true);
    lastPosRef.current = getCoords(e);
  };

  const handleMove = (e) => {
    if (!isDrawing) return;
    const pos = getCoords(e);
    const prev = lastPosRef.current;
    const w = isEraser ? 18 : lineWidth;
    drawSegment(prev.x, prev.y, pos.x, pos.y, color, w, isEraser);
    socket.emit('canvas_draw_event', {
      roomId,
      drawData: { x0: prev.x, y0: prev.y, x1: pos.x, y1: pos.y, color, width: w, erase: isEraser }
    });
    lastPosRef.current = pos;
  };

  const handleEnd = () => setIsDrawing(false);

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    socket.emit('canvas_clear_event', { roomId });
  };

  return (
    <div className="bg-[#161920] border border-slate-800 rounded-3xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Paintbrush className="w-4 h-4 text-amber-400" />
          <span>Canlı Çözüm Tuvali</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => { setColor(c); setIsEraser(false); }}
              className={`w-5 h-5 rounded-full border-2 transition ${
                !isEraser && color === c ? 'border-white scale-110' : 'border-transparent'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}

          <select
            value={lineWidth}
            onChange={(e) => setLineWidth(Number(e.target.value))}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-white outline-none"
          >
            <option value={2}>İnce</option>
            <option value={4}>Orta</option>
            <option value={7}>Kalın</option>
          </select>

          <button
            type="button"
            onClick={() => setIsEraser((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-[11px] inline-flex items-center gap-1 border ${
              isEraser
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" /><span>Silgi</span>
          </button>

          {(questionText || questionImage) && (
            <button
              type="button"
              onClick={() => setShowOverlay((v) => !v)}
              className="px-2.5 py-1 rounded-lg text-[11px] inline-flex items-center gap-1 bg-slate-900 border border-slate-700 text-indigo-300 hover:bg-slate-800"
            >
              {showOverlay ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{showOverlay ? 'Soruyu Gizle' : 'Soruyu Göster'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleClear}
            className="px-2.5 py-1 rounded-lg text-[11px] inline-flex items-center gap-1 bg-rose-500/15 border border-rose-500/30 text-rose-300 hover:bg-rose-500/25"
          >
            <Trash2 className="w-3.5 h-3.5" /><span>Temizle</span>
          </button>
        </div>
      </div>

      {/* Şeffaf Çizim Katmanı + Altında Opsiyonel Soru / Görsel Katmanı */}
      <div className="relative w-full h-72 md:h-80 rounded-2xl overflow-hidden bg-slate-950 border border-slate-800">
        {showOverlay && (
          <div className="absolute inset-0 p-4 overflow-hidden pointer-events-none select-none flex items-center justify-center">
            {questionImage ? (
              <img
                src={questionImage}
                alt="Soru arka planı"
                className="max-w-full max-h-full object-contain opacity-35"
              />
            ) : (
              <p className="text-xs md:text-sm text-slate-400/50 leading-relaxed whitespace-pre-line text-left w-full">
                {questionText}
              </p>
            )}
          </div>
        )}

        <canvas
          ref={canvasRef}
          width={900}
          height={420}
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
          className="relative z-10 w-full h-full cursor-crosshair touch-none"
        />
      </div>
    </div>
  );
}

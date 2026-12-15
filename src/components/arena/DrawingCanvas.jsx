/**
 * DOSYA: src/components/arena/DrawingCanvas.jsx
 * AMAÇ: Soru altında açılan interaktif çizim tahtasıdır. Yapılan her çizim, kutu ve metin
 *       Socket.io üzerinden karşı tarafın ekranındaki tuvale canlı olarak yansır.
 */

import React, { useRef, useState, useEffect } from 'react';
import { socket } from '../../services/socket';
import { PenTool, Paintbrush, Square, Type, Eraser, Trash2, Check, X } from 'lucide-react';

export default function DrawingCanvas({ roomId }) {
  const canvasRef = useRef(null);
  const textInputRef = useRef(null);

  const [tool, setTool] = useState('pen');
  const [brushColor, setBrushColor] = useState('#34d399');
  const [isDrawing, setIsDrawing] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [snapshot, setSnapshot] = useState(null);
  const [textBox, setTextBox] = useState({ visible: false, x: 0, y: 0, value: '' });

  const drawGridBackground = (ctx, width, height) => {
    ctx.fillStyle = '#0f1115';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 28) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }
    for (let y = 0; y < height; y += 28) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = canvas.offsetWidth;
    canvas.height = 300;
    drawGridBackground(canvas.getContext('2d'), canvas.width, canvas.height);

    // Karşı taraftan gelen çizimleri canlı çiz
    const handleRemoteDraw = (data) => {
      const ctx = canvas.getContext('2d');
      if (data.type === 'stroke') {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = data.alpha || 1;
        ctx.lineWidth = data.lineWidth || 3;
        ctx.strokeStyle = data.color;
        ctx.beginPath();
        ctx.moveTo(data.from.x, data.from.y);
        ctx.lineTo(data.to.x, data.to.y);
        ctx.stroke();
        ctx.restore();
      } else if (data.type === 'rect') {
        ctx.save();
        ctx.strokeStyle = data.color;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(data.x, data.y, data.w, data.h);
        ctx.restore();
      } else if (data.type === 'text') {
        ctx.save();
        ctx.font = '600 15px Inter, system-ui, sans-serif';
        ctx.fillStyle = data.color;
        ctx.fillText(data.text, data.x, data.y);
        ctx.restore();
      }
    };

    const handleRemoteClear = () => {
      drawGridBackground(canvas.getContext('2d'), canvas.width, canvas.height);
    };

    socket.on('canvas_draw_sync', handleRemoteDraw);
    socket.on('canvas_clear_sync', handleRemoteClear);

    return () => {
      socket.off('canvas_draw_sync', handleRemoteDraw);
      socket.off('canvas_clear_sync', handleRemoteClear);
    };
  }, []);

  useEffect(() => {
    if (textBox.visible) {
      setTimeout(() => textInputRef.current?.focus(), 10);
    }
  }, [textBox.visible]);

  const getCoords = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const commitTextToCanvas = () => {
    if (textBox.value.trim() && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      const text = textBox.value.trim();
      const drawY = textBox.y + 14;
      ctx.font = '600 15px Inter, system-ui, sans-serif';
      ctx.fillStyle = brushColor;
      ctx.fillText(text, textBox.x, drawY);

      if (roomId) {
        socket.emit('canvas_draw_event', {
          roomId,
          drawData: { type: 'text', text, x: textBox.x, y: drawY, color: brushColor }
        });
      }
    }
    setTextBox({ visible: false, x: 0, y: 0, value: '' });
  };

  const handleDown = (e) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getCoords(e);

    if (tool === 'text') {
      if (textBox.visible && textBox.value.trim()) commitTextToCanvas();
      const safeX = Math.min(pos.x, canvas.width - 210);
      const safeY = Math.min(pos.y, canvas.height - 44);
      setTextBox({ visible: true, x: Math.max(8, safeX), y: Math.max(8, safeY), value: '' });
      return;
    }

    setIsDrawing(true);
    setStartPos(pos);
    setLastPos(pos);
    setSnapshot(ctx.getImageData(0, 0, canvas.width, canvas.height));
  };

  const handleMove = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getCoords(e);

    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      const alpha = tool === 'highlighter' ? 0.35 : 1;
      const lineWidth = tool === 'eraser' ? 22 : tool === 'highlighter' ? 16 : 3;
      const color = tool === 'eraser' ? '#0f1115' : brushColor;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = alpha;
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(lastPos.x, lastPos.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.restore();

      if (roomId) {
        socket.emit('canvas_draw_event', {
          roomId,
          drawData: { type: 'stroke', from: lastPos, to: pos, color, lineWidth, alpha }
        });
      }
      setLastPos(pos);
    } else if (tool === 'rect' && snapshot) {
      ctx.putImageData(snapshot, 0, 0);
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(startPos.x, startPos.y, pos.x - startPos.x, pos.y - startPos.y);
    }
  };

  const handleUp = (e) => {
    if (isDrawing && tool === 'rect' && roomId && canvasRef.current) {
      const pos = e.changedTouches
        ? {
            x: e.changedTouches[0].clientX - canvasRef.current.getBoundingClientRect().left,
            y: e.changedTouches[0].clientY - canvasRef.current.getBoundingClientRect().top
          }
        : getCoords(e);

      socket.emit('canvas_draw_event', {
        roomId,
        drawData: {
          type: 'rect',
          x: startPos.x,
          y: startPos.y,
          w: pos.x - startPos.x,
          h: pos.y - startPos.y,
          color: brushColor
        }
      });
    }
    setIsDrawing(false);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setTextBox({ visible: false, x: 0, y: 0, value: '' });
    drawGridBackground(canvas.getContext('2d'), canvas.width, canvas.height);
    if (roomId) socket.emit('canvas_clear_event', { roomId });
  };

  return (
    <div className="bg-[#161920] border border-amber-500/40 rounded-3xl p-4 md:p-5 space-y-3 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'pen', label: 'Kalem', Icon: PenTool },
            { id: 'highlighter', label: 'Fosforlu', Icon: Paintbrush },
            { id: 'rect', label: 'Kutu', Icon: Square },
            { id: 'text', label: 'Metin', Icon: Type },
            { id: 'eraser', label: 'Silgi', Icon: Eraser },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (textBox.visible) commitTextToCanvas();
                setTool(id);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 transition ${
                tool === id ? 'bg-indigo-600 text-white font-semibold' : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {['#34d399', '#fb7185', '#fbbf24', '#60a5fa', '#ffffff'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setBrushColor(c)}
              className={`w-6 h-6 rounded-full border-2 transition ${
                brushColor === c ? 'border-white scale-110' : 'border-transparent'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="ml-2 p-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
            title="Tuvali Temizle"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          onMouseDown={handleDown}
          onMouseMove={handleMove}
          onMouseUp={handleUp}
          onMouseLeave={() => setIsDrawing(false)}
          onTouchStart={handleDown}
          onTouchMove={handleMove}
          onTouchEnd={handleUp}
          className={`w-full h-[300px] rounded-2xl border border-slate-800 touch-none ${
            tool === 'text' ? 'cursor-text' : 'cursor-crosshair'
          }`}
        />

        {textBox.visible && (
          <div
            style={{ left: `${textBox.x}px`, top: `${textBox.y}px` }}
            className="absolute z-20 flex items-center gap-1 bg-[#161920]/95 backdrop-blur-md border border-indigo-500 rounded-xl p-1 shadow-2xl"
          >
            <input
              ref={textInputRef}
              type="text"
              value={textBox.value}
              onChange={(e) => setTextBox((prev) => ({ ...prev, value: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitTextToCanvas();
                } else if (e.key === 'Escape') {
                  setTextBox({ visible: false, x: 0, y: 0, value: '' });
                }
              }}
              placeholder="Notunu yaz + Enter..."
              style={{ color: brushColor }}
              className="bg-slate-900/90 text-xs font-semibold px-2.5 py-1.5 rounded-lg outline-none w-44 placeholder:text-slate-500"
            />
            <button
              type="button"
              onClick={commitTextToCanvas}
              className="p-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTextBox({ visible: false, x: 0, y: 0, value: '' })}
              className="p-1.5 rounded-lg bg-rose-600/20 text-rose-400 hover:bg-rose-600/30"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
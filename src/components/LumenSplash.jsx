import React, { useEffect, useRef, useState } from 'react';
import './LumenSplash.css';

const SUBJECTS = [
  { title: 'Edebiyat', x: 150, y: 68,  tx: 190,  ty: 112,  d: '0.08s', path: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5V4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5z' },
  { title: 'Fizik',    x: 88,  y: 180, tx: 252,  ty: 0,    d: '0.15s', path: 'M12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M2 12c2.5-4.5 17.5-4.5 20 0-2.5 4.5-17.5 4.5-20 0z' },
  { title: 'Kimya',    x: 150, y: 292, tx: 190,  ty: -112, d: '0.22s', path: 'M10 2v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V2M8 2h8M8 14h8' },
  { title: 'Matematik',x: 340, y: 316, tx: 0,    ty: -136, d: '0.29s', path: 'M4 7h16M8 7v11M16 7v9c0 1.5 1 2 2.5 2' },
  { title: 'Coğrafya', x: 530, y: 292, tx: -190, ty: -112, d: '0.36s', path: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3a14 14 0 0 1 0 18' },
  { title: 'Geometri', x: 592, y: 180, tx: -252, ty: 0,    d: '0.43s', path: 'M12 3l6 18M12 3L6 21M8 14h8M12 2v2' },
  { title: 'Müzik',    x: 530, y: 68,  tx: -190, ty: 112,  d: '0.50s', path: 'M9 18V5l12-2v13M9 10l12-2M6 18a3 3 0 1 0 0 .01M18 16a3 3 0 1 0 0 .01' },
  { title: 'Teknoloji',x: 340, y: 44,  tx: 0,    ty: 136,  d: '0.57s', path: 'M7 7h10v10H7zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3' }
];

export default function LumenSplash({ statusText = 'SUNUCUYA BAĞLANILIYOR...', onFinish }) {
  const [leaving, setLeaving] = useState(false);
  const dialRef = useRef(null);

  useEffect(() => {
    const g = dialRef.current;
    if (g && g.childNodes.length <= 3) {
      const NS = 'http://www.w3.org/2000/svg';
      for (let i = 0; i < 72; i++) {
        const angle = (i * 5 * Math.PI) / 180;
        const r1 = i % 6 === 0 ? 90 : 95;
        const r2 = 101;
        const line = document.createElementNS(NS, 'line');
        line.setAttribute('x1', (340 + Math.cos(angle) * r1).toFixed(2));
        line.setAttribute('y1', (180 + Math.sin(angle) * r1).toFixed(2));
        line.setAttribute('x2', (340 + Math.cos(angle) * r2).toFixed(2));
        line.setAttribute('y2', (180 + Math.sin(angle) * r2).toFixed(2));
        line.setAttribute('stroke', i % 6 === 0 ? '#38bdf8' : '#64748b');
        line.setAttribute('stroke-width', i % 6 === 0 ? '1.3' : '0.8');
        line.setAttribute('stroke-opacity', i % 6 === 0 ? '0.9' : '0.45');
        g.appendChild(line);
      }
    }

    const t1 = setTimeout(() => setLeaving(true), 2950);
    const t2 = setTimeout(() => onFinish?.(), 3550);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onFinish]);

  return (
    <div className={`lumen-splash ${leaving ? 'is-leaving' : ''}`} aria-hidden="true">
      <div className="lumen-opt-stage">
        <div className="lumen-glow-halo" />
        <svg className="lumen-opt-svg" viewBox="0 0 680 360">
          <defs>
            <linearGradient id="lumenBeamCyan" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#38bdf8" stopOpacity="1" />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity="1" />
            </linearGradient>
            <linearGradient id="lumenRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#a78bfa" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
          </defs>

          <g stroke="url(#lumenBeamCyan)" strokeWidth="1.4" fill="none">
            {SUBJECTS.map((s) => (
              <line key={s.title} className="lumen-beam" x1={s.x} y1={s.y} x2="340" y2="180" />
            ))}
          </g>

          <g className="lumen-hex-cage" stroke="#38bdf8" strokeWidth="1" fill="none">
            <polygon points="340,98 411,139 411,221 340,262 269,221 269,139" strokeOpacity="0.7" />
            <polygon points="340,118 394,149 394,211 340,242 286,211 286,149" stroke="#a78bfa" strokeOpacity="0.55" />
            <line x1="340" y1="98" x2="340" y2="262" strokeOpacity="0.28" strokeDasharray="3 4" />
            <line x1="269" y1="139" x2="411" y2="221" strokeOpacity="0.28" strokeDasharray="3 4" />
            <line x1="411" y1="139" x2="269" y2="221" strokeOpacity="0.28" strokeDasharray="3 4" />
          </g>

          <g className="lumen-dial-ring" ref={dialRef}>
            <circle cx="340" cy="180" r="102" fill="none" stroke="url(#lumenRingGrad)" strokeWidth="1.5" strokeOpacity="0.85" />
            <circle cx="340" cy="180" r="88"  fill="none" stroke="#38bdf8" strokeWidth="0.8" strokeDasharray="2 6" strokeOpacity="0.5" />
            <circle cx="340" cy="180" r="116" fill="none" stroke="#94a3b8" strokeWidth="0.6" strokeOpacity="0.28" />
          </g>
        </svg>

        {SUBJECTS.map((s) => (
          <div
            key={s.title}
            className="lumen-disc-node"
            style={{ left: s.x, top: s.y, '--d': s.d, '--tx': `${s.tx}px`, '--ty': `${s.ty}px` }}
            title={s.title}
          >
            <svg viewBox="0 0 24 24">
              <path d={s.path} />
            </svg>
          </div>
        ))}

        <img className="lumen-opt-logo" src="./icon.png" alt="Lumen" />
      </div>

      <div className="lumen-opt-caption">
        <div className="lumen-opt-brand">L U M E N</div>
        <div className="lumen-opt-bar"><span /></div>
        <div className="lumen-opt-sub">{statusText}</div>
      </div>
    </div>
  );
}

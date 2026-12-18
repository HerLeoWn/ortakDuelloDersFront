import React from 'react';

export default function BrandLogo({
  size = 40,
  animated = false,
  className = ''
}) {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {animated && (
        <style>{`
          @keyframes bc-wing-left {
            0%, 100% { transform: translateX(0) rotate(0deg); opacity: 0.92; }
            50% { transform: translateX(-1.5px) rotate(-1.6deg); opacity: 1; }
          }
          @keyframes bc-wing-right {
            0%, 100% { transform: translateX(0) rotate(0deg); opacity: 0.92; }
            50% { transform: translateX(1.5px) rotate(1.6deg); opacity: 1; }
          }
          @keyframes bc-spark-pulse {
            0%, 100% { transform: translateY(0) scale(0.95); opacity: 0.85; }
            50% { transform: translateY(-2.5px) scale(1.06); opacity: 1; }
          }
          .bc-anim-left {
            transform-origin: 50px 84px;
            animation: bc-wing-left 2.4s ease-in-out infinite;
          }
          .bc-anim-right {
            transform-origin: 50px 84px;
            animation: bc-wing-right 2.4s ease-in-out infinite;
          }
          .bc-anim-spark {
            transform-origin: 50px 30px;
            animation: bc-spark-pulse 2s ease-in-out infinite;
          }
        `}</style>
      )}

      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={animated ? 'drop-shadow-[0_0_18px_rgba(99,102,241,0.35)]' : ''}
      >
        {/* Sol Kitap Kanadı (Indigo) */}
        <g className={animated ? 'bc-anim-left' : ''}>
          <path
            d="M49 84C42 71 29 66 18 66L10 41C23 41 37 46 47 59L49 84Z"
            stroke="#6366F1"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <path
            d="M15 36C28 36 41 42 48 54"
            stroke="#6366F1"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>

        {/* Sağ Kitap Kanadı (Emerald) */}
        <g className={animated ? 'bc-anim-right' : ''}>
          <path
            d="M51 84C58 71 71 66 82 66L90 41C77 41 63 46 53 59L51 84Z"
            stroke="#10B981"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
          <path
            d="M85 36C72 36 59 42 52 54"
            stroke="#10B981"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>

        {/* Orta Kıvılcım (Çift Renkli) */}
        <g className={animated ? 'bc-anim-spark' : ''}>
          <path
            d="M50 14C48 26 42 32 32 34C42 36 48 42 50 54V14Z"
            fill="none"
            stroke="#6366F1"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <path
            d="M50 14C52 26 58 32 68 34C58 36 52 42 50 54V14Z"
            fill="none"
            stroke="#10B981"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}

import React from 'react';

export default function BrandLogo({ size = 32, className = '' }) {
  return (
    <img
      src="/icon.png?v=2"
      alt="Lumen"
      width={size}
      height={size}
      className={`object-contain rounded-lg select-none ${className}`}
      draggable={false}
    />
  );
}

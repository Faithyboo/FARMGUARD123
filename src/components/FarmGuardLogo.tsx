import React from 'react';

export function FarmGuardLogo({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="FarmGuard">
      <defs>
        <linearGradient id="farmguard-leaf" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#16a34a" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="farmguard-gold" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fbbf24" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="#ffffff" />
      <path d="M12 43c8-1 12-8 18-8 8 0 11 6 22 4v11H12Z" fill="url(#farmguard-leaf)" />
      <path d="M10 31c7 0 10-5 16-5s9 5 16 5 10-5 12-5v7c-5 0-7 5-13 5s-10-5-16-5-9 5-15 5Z" fill="#dcfce7" />
      <circle cx="45" cy="19" r="8" fill="url(#farmguard-gold)" />
      <path d="M21 42c1-15 7-22 17-25-2 8-7 14-17 18M29 42c2-10 7-15 14-17-2 7-7 12-14 14" fill="none" stroke="#fff" strokeWidth="2.7" strokeLinecap="round" />
      <path d="M16 48h34" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

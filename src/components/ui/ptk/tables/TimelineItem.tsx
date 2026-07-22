'use client';
// src/components/ui/ptk/tables/TimelineItem.tsx
// Single item in a vertical timeline. Wrap multiple in <div className="ptk-timeline">.

import React from 'react';

interface TimelineItemProps {
  title: string;
  description?: string;
  time?: string;
  muted?: boolean;
  isLast?: boolean;
  children?: React.ReactNode;
  className?: string;
}

export function TimelineItem({
  title,
  description,
  time,
  muted = false,
  isLast = false,
  children,
  className = '',
}: TimelineItemProps) {
  return (
    <div className={['ptk-timeline__item', className].filter(Boolean).join(' ')}>
      <div className="ptk-timeline__left">
        <span className={['ptk-timeline__dot', muted ? 'ptk-timeline__dot--muted' : ''].filter(Boolean).join(' ')} />
        {!isLast && <span className="ptk-timeline__line" />}
      </div>
      <div className="ptk-timeline__body">
        <p className="ptk-timeline__title">{title}</p>
        {description && <p className="ptk-timeline__desc">{description}</p>}
        {children}
      </div>
      {time && <span className="ptk-timeline__time">{time}</span>}
    </div>
  );
}

// ── Timeline container ────────────────────────────────────────────────────────

export function Timeline({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={['ptk-timeline', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

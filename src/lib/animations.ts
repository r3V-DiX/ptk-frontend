// src/lib/animations.ts
// Helpers for inline staggered entrance animations.
// All pages import from here — keeps animation timings consistent.

import type React from 'react';

/**
 * Returns an inline style for a staggered entrance animation.
 * Use on list items, cards, table rows.
 *
 * @example
 * <div style={staggerIn(index)}>...</div>
 * <div style={staggerIn(index, 'fade-in', 30)}>...</div>
 */
export function staggerIn(
    index:     number,
    type:      'slide-up' | 'fade-in' | 'scale-in' = 'slide-up',
    baseDelay: number = 50,
): React.CSSProperties {
    return {
        animationName:           `ptk-${type}`,
        animationDuration:       '300ms',
        animationTimingFunction: 'ease-out',
        animationFillMode:       'both',
        animationDelay:          `${index * baseDelay}ms`,
    };
}

/**
 * Returns an inline style for a single entrance animation (no stagger).
 *
 * @example
 * <div style={enterIn('slide-down')}>...</div>
 * <div style={enterIn('fade-in', 500, 100)}>...</div>
 */
export function enterIn(
    type:     'slide-up' | 'slide-down' | 'fade-in' | 'scale-in' = 'fade-in',
    duration: number = 300,
    delay:    number = 0,
): React.CSSProperties {
    return {
        animationName:           `ptk-${type}`,
        animationDuration:       `${duration}ms`,
        animationTimingFunction: 'ease-out',
        animationFillMode:       'both',
        animationDelay:          delay > 0 ? `${delay}ms` : undefined,
    };
}

/**
 * Hover lift effect for cards. Apply to onMouseEnter/onMouseLeave.
 *
 * @example
 * onMouseEnter={e => hoverLift(e, true)}
 * onMouseLeave={e => hoverLift(e, false)}
 */
export function hoverLift(e: React.MouseEvent, entering: boolean): void {
    const el = e.currentTarget as HTMLElement;
    if (entering) {
        el.style.transform   = 'translateY(-2px)';
        el.style.boxShadow   = '0 4px 16px rgba(0,0,0,0.3)';
        el.style.borderColor = 'var(--border-strong)';
    } else {
        el.style.transform   = 'translateY(0)';
        el.style.boxShadow   = 'none';
        el.style.borderColor = 'var(--border-default)';
    }
}

/**
 * Button press feedback. Apply to onMouseDown/onMouseUp.
 *
 * @example
 * onMouseDown={e => pressDown(e)}
 * onMouseUp={e =>   pressDown(e, false)}
 */
export function pressDown(e: React.MouseEvent, pressing: boolean = true): void {
    (e.currentTarget as HTMLElement).style.transform = pressing ? 'scale(0.97)' : 'scale(1)';
}
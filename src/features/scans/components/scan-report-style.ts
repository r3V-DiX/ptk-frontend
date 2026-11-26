// src/features/scans/components/scan-report-style.ts
// Typed helpers for the CSS custom properties used by scan-report.css.

import type { CSSProperties } from 'react';

type CssVars = Record<`--${string}`, string | number>;

/** Inline custom properties, typed so no `any` cast is needed at call sites. */
export function cssVars(vars: CssVars): CSSProperties {
    return vars as CSSProperties;
}

/** Stagger index for the page-open reveal (`.sr-rv`). */
export function stagger(index: number): CSSProperties {
    return cssVars({ '--d': index });
}

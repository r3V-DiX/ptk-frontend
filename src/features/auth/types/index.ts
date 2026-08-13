// src/features/auth/types/index.ts
// Shared types for the authentication layout foundation (Sprint FI-A1).
// Auth feature types follow the same shape used by other features
// (assets/types, targets/types): a single types barrel per module.

import type { ReactNode } from 'react';

/** The two authentication shell frames — AU-3 §3.3 / AU-4 §4.1.
 *  `split` = brand panel + task panel (welcome/login/register).
 *  `centered` = focused task column (verification, recovery, onboarding). */
export type AuthShellMode = 'split' | 'centered';

/** Common surface props shared by every auth layout component. */
export interface AuthLayoutSurfaceProps {
  /** Merged onto the surface element (token-only Tailwind utilities). */
  className?: string;
  /** Render children — the screen content this surface frames. */
  children?: ReactNode;
}

// Auth V2 API types (FI-A3.0) — mirror ptk-backend/app/api/v2/auth/schemas.py
export * from './v2';

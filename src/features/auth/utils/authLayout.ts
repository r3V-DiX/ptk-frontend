// src/features/auth/utils/authLayout.ts
// Central place for the auth layout rules — AU-3 §3.8 / AU-4 §4.4.
// The 440px task column is the fixed measure every auth screen works
// inside; components consume this constant so the rule lives in one
// file rather than being repeated across layout components.

/** The 440px task column: fluid below 440px, centered via mx-auto. */
export const AUTH_COLUMN_CLASS = 'mx-auto w-full max-w-[440px]';

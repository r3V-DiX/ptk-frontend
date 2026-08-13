// src/lib/cn.ts
// Minimal className joiner in the shadcn `cn` style. The project has no
// clsx/tailwind-merge dependency, so this tiny helper stays dependency-free:
// it filters falsy parts and joins the rest with spaces.

export type CnValue = string | number | false | null | undefined;

export function cn(...parts: CnValue[]): string {
  return parts.filter((p): p is string => typeof p === 'string' && p.length > 0).join(' ');
}

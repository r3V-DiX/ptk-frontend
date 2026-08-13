'use client';

// ─── FloatingCopilot ──────────────────────────────────────────────────────────
// Persistent AI entry point (mobile-friendly FAB). Renders only while the
// drawer is closed so it never competes with the open drawer's surface.
// Styling lives in shell.css (.sh-floating-copilot) — token-driven.

import { Sparkles } from 'lucide-react';
import { useShellStore } from '@/lib/store/shellStore';

export function FloatingCopilot() {
  const { copilotOpen, toggleCopilot } = useShellStore();

  if (copilotOpen) return null;

  return (
    <button
      type="button"
      className="sh-floating-copilot"
      onClick={toggleCopilot}
      title="AI Security Copilot — ask about your attack surface"
      aria-label="Open AI Security Copilot"
      aria-haspopup="dialog"
      aria-expanded={copilotOpen}
    >
      <Sparkles size={16} strokeWidth={2} />
      <span className="sh-floating-copilot__label">Ask Copilot</span>
    </button>
  );
}

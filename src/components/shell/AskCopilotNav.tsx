'use client';

// ─── AskCopilotNav ────────────────────────────────────────────────────────────
// Navbar entry point for the AI Security Copilot. Sits in the topnav where the
// Configuration workspace switcher used to live, and opens the existing
// CopilotDrawer as a simple dropdown anchored directly beneath this button —
// no fixed sidebar, no full-page chat. Not rendered inside the Admin Portal.

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { useShellStore } from '@/lib/store/shellStore';
import { CopilotDrawer } from './CopilotDrawer';

export function AskCopilotNav() {
  const pathname = usePathname();
  const { copilotOpen, toggleCopilot, closeCopilot } = useShellStore();
  const wrapRef = useRef<HTMLDivElement>(null);

  // Click outside the trigger/dropdown closes it; clicks inside stay open.
  useEffect(() => {
    const onMouse = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) closeCopilot();
    };
    if (copilotOpen) {
      document.addEventListener('mousedown', onMouse);
    }
    return () => document.removeEventListener('mousedown', onMouse);
  }, [copilotOpen, closeCopilot]);

  // Ask Copilot is not available inside the Admin Portal.
  const isAdmin = pathname?.startsWith('/admin');
  if (isAdmin) return null;

  return (
    <div ref={wrapRef} className="sh-copilot-trigger-wrap">
      <button
        type="button"
        className="sh-copilot-pill"
        onClick={toggleCopilot}
        aria-haspopup="dialog"
        aria-expanded={copilotOpen}
        aria-label="Ask Copilot — AI Security Assistant"
        title="Ask Copilot — AI Security Assistant"
      >
        <Sparkles size={14} strokeWidth={2} />
        <span className="sh-copilot-label">Ask Copilot</span>
      </button>

      <CopilotDrawer />
    </div>
  );
}

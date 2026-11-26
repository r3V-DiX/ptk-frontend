'use client';

// ─── AskCopilotNav ────────────────────────────────────────────────────────────
// Navbar entry point for the AI Security Copilot. Sits in the topnav where the
// Configuration workspace switcher used to live, and opens the existing
// CopilotDrawer as a simple dropdown anchored directly beneath this button —
// no fixed sidebar, no full-page chat. Not rendered inside the Admin Portal.

import { usePathname } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { useShellStore } from '@/lib/store/shellStore';
import { CopilotDrawer } from './CopilotDrawer';

export function AskCopilotNav() {
  const pathname = usePathname();
  const { copilotOpen, toggleCopilot } = useShellStore();

  // Ask Copilot is not available inside the Admin Portal.
  const isAdmin = pathname?.startsWith('/admin');
  if (isAdmin) return null;

  return (
    <div className="sh-copilot-trigger-wrap">
      <button
        type="button"
        className="sh-copilot-pill px-2 xl:px-2.5"
        onClick={toggleCopilot}
        aria-haspopup="dialog"
        aria-expanded={copilotOpen}
        aria-label="Ask Copilot — AI Security Assistant"
        title="Ask Copilot — AI Security Assistant"
      >
        <Sparkles size={14} strokeWidth={2} className="flex-shrink-0" />
        <span className="sh-copilot-label hidden xl:inline">Ask Copilot</span>
      </button>

      <CopilotDrawer />
    </div>
  );
}


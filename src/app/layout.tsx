// src/app/layout.tsx

import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { ThemeProvider } from '@/lib/theme/ThemeProvider';
import { AuthProvider } from '@/contexts/auth-context';
import { QueryProvider } from '@/lib/query/QueryProvider';
import { KeyboardProvider } from '@/lib/keyboard/KeyboardProvider';
import { DialogProvider } from '@/lib/dialog/DialogProvider';
import { ToastProvider } from '@/contexts/toast-context';
import { WebSocketProvider } from '@/contexts/websocket-context';
import { CurrencyProvider } from '@/contexts/currency-context';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { TelemetryInitializer } from '@/components/TelemetryInitializer';
// globals.css already @imports themes.css — don't import themes.css here too
import './globals.css';

export const metadata: Metadata = {
  title: 'Pentoolkit',
  description: 'Security scanning platform',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const headersList = await headers();
  const nonce = headersList.get('x-nonce') ?? undefined;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        {/* Theme init — runs before paint to prevent a light/dark flash.
            Mirrors ThemeProvider's resolve logic; dark is the CSS :root default,
            light is [data-theme="light"] on <html>. This script is the only
            writer of data-theme before React hydrates. */}
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('ptk-theme');if(t==='system'||!t){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}var r=document.documentElement;if(t==='light'){r.setAttribute('data-theme','light');r.classList.remove('dark');}else{r.removeAttribute('data-theme');r.classList.add('dark');}}catch(e){}})();`,
          }}
        />
        {/* Context-switch bridge — if a Personal/Org switch just reloaded the page,
            flag <html> before first paint so globals.css can paint a themed cover
            (no white flash) until ContextSwitchOverlay mounts and takes over. */}
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var r=sessionStorage.getItem('ptk_ctx_switch');if(!r)return;var h=JSON.parse(r);if(h&&h.ts&&Date.now()-h.ts<15000)document.documentElement.setAttribute('data-ctxsw','1');}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <QueryProvider>
          <ThemeProvider>
            <CurrencyProvider>
              <KeyboardProvider>
                <AuthProvider>
                  <WebSocketProvider>
                    <DialogProvider>
                      <ToastProvider>
                        <TelemetryInitializer />
                        {children}
                        <OfflineBanner />
                      </ToastProvider>
                    </DialogProvider>
                  </WebSocketProvider>
                </AuthProvider>
              </KeyboardProvider>
            </CurrencyProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
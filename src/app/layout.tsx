// src/app/layout.tsx

import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { ThemeProvider } from '@/lib/theme/ThemeProvider';
import { AuthProvider } from '@/contexts/auth-context';
import { QueryProvider } from '@/lib/query/QueryProvider';
import { KeyboardProvider } from '@/lib/keyboard/KeyboardProvider';
import { DialogProvider } from '@/lib/dialog/DialogProvider';
// globals.css already @imports themes.css — don't import themes.css here too
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
  weight: ['300', '400', '500', '600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'Pentoolkit',
  description: 'Security scanning platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Font variables must be on both <html> AND <body> so that var(--font-inter)
  // resolves correctly for all elements including portals mounted on body.
  const fontClasses = `${inter.variable} ${jetbrainsMono.variable}`;

  // <html> carries NO static data-theme: the pre-paint theme script below is the
  // single owner of that attribute (it must run before first paint to avoid a
  // light/dark flash). Because that script mutates an attribute that the server
  // render can't predict (stored/OS theme), suppressHydrationWarning is the
  // documented React mechanism for this exact case — a hardcoded `data-theme`
  // here caused a hydration mismatch on every page load for dark-theme users
  // (SSR "light" vs pre-paint DOM "none").
  return (
    <html lang="en" className={fontClasses} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
        {/* Theme init — runs before paint to prevent a light/dark flash.
            Mirrors ThemeProvider's resolve logic; dark is the CSS :root default,
            light is [data-theme="light"] on <html>. This script is the only
            writer of data-theme before React hydrates. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('ptk-theme');if(t==='system'||!t){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}var r=document.documentElement;if(t==='light'){r.setAttribute('data-theme','light');}else{r.removeAttribute('data-theme');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className={fontClasses}>
        <QueryProvider>
          <ThemeProvider>
            <KeyboardProvider>
              <AuthProvider>
                <DialogProvider>
                  {children}
                </DialogProvider>
              </AuthProvider>
            </KeyboardProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
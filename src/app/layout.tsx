// src/app/layout.tsx

import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { ThemeProvider } from '@/lib/theme/ThemeProvider';
import { AuthProvider } from '@/contexts/auth-context';
import { QueryProvider } from '@/lib/query/QueryProvider';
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

  return (
    <html lang="en" className={fontClasses} data-theme="light">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className={fontClasses}>
        <QueryProvider>
          <ThemeProvider>
            <AuthProvider>
              {children}
            </AuthProvider>
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
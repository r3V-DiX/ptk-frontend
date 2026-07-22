'use client';
// src/app/dashboard/reports/studio/[id]/layout.tsx
// Override the app-shell-main padding so the Studio can fill the viewport edge-to-edge.

import React, { useEffect } from 'react';

export default function StudioLayout({ children }: { children: React.ReactNode }) {
    useEffect(() => {
        const main = document.querySelector<HTMLElement>('.app-shell-main');
        if (!main) return;
        const original = main.style.padding;
        main.style.padding = '0';
        main.style.overflow = 'hidden';
        return () => {
            main.style.padding = original;
            main.style.overflow = '';
        };
    }, []);

    return <>{children}</>;
}

// Path: src/contexts/auth-context.tsx
// Auth Context — provides useAuth() to the entire app

'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { useAuth as useAuthHook, UseAuthReturn } from '@/features/auth/hooks/use-auth';

// ============================================
// CONTEXT
// ============================================

const AuthContext = createContext<UseAuthReturn | undefined>(undefined);

// ============================================
// PROVIDER
// ============================================

export function AuthProvider({ children }: { children: ReactNode }) {
    const auth = useAuthHook();
    return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

// ============================================
// HOOK
// ============================================

export function useAuth(): UseAuthReturn {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

export default AuthContext;
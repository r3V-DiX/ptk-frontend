// Path: src/app/admin/users/_components/UserTechnicalDetails.tsx
// Authoritative Pentoolkit V2 Collapsible Low-Level Identity & IAM Specifications (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Lock } from 'lucide-react';

export function UserTechnicalDetails() {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div className="rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] overflow-hidden shadow-2xs">
      <button
        type="button"
        onClick={() => setShowDetails(!showDetails)}
        className="w-full px-6 py-3.5 flex items-center justify-between text-xs font-bold text-[#475569] hover:text-[#172033] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2">
          <Lock size={14} className="text-[#5B4BDB]" />
          <span>Technical Specifications &amp; IAM Cryptography Controls</span>
        </span>
        {showDetails ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>

      {showDetails && (
        <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
          <div>
            <span className="text-[10px] uppercase text-[#64748B] block font-bold">
              Auth Token Algorithm
            </span>
            <span className="text-[#172033] font-semibold">JWT HMAC-SHA256</span>
          </div>
          <div>
            <span className="text-[10px] uppercase text-[#64748B] block font-bold">
              Password Derivation
            </span>
            <span className="text-[#172033] font-semibold">Argon2id (m=65536, t=3, p=4)</span>
          </div>
          <div>
            <span className="text-[10px] uppercase text-[#64748B] block font-bold">
              Session Revocation
            </span>
            <span className="text-[#172033] font-semibold">Redis Blacklist DB 0</span>
          </div>
          <div>
            <span className="text-[10px] uppercase text-[#64748B] block font-bold">
              Privilege Isolation
            </span>
            <span className="text-[#172033] font-semibold">PostgreSQL RLS &amp; Scopes</span>
          </div>
        </div>
      )}
    </div>
  );
}

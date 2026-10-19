'use client';

/**
 * src/features/onboarding/components/PlanShieldShowcase.tsx
 *
 * Isometric 3D glassy Pentoolkit shield graphic with ambient purple/blue
 * glow and orbital geometry matching mockup (media_1792391110865.png).
 * Strictly under 160 lines.
 */

import React from 'react';

export function PlanShieldShowcase() {
  return (
    <div className="relative w-64 h-80 lg:w-72 lg:h-80 flex items-center justify-center select-none pointer-events-none">
      {/* 1. Ambient Background Glows */}
      <div className="absolute inset-0 bg-radial from-indigo-500/20 via-purple-500/10 to-transparent blur-3xl rounded-full" />
      <div className="absolute w-56 h-56 bg-radial from-blue-400/25 via-indigo-500/15 to-transparent blur-2xl rounded-full animate-pulse" />

      {/* 2. Ethereal Orbit Rings */}
      <div className="absolute w-60 h-60 rounded-full border border-indigo-300/40 dark:border-indigo-500/20 transform rotate-45 scale-y-50" />
      <div className="absolute w-68 h-68 rounded-full border border-purple-300/30 dark:border-purple-500/15 transform -rotate-12 scale-y-45" />

      {/* 3. Floating Ethereal Spheres / Nodes */}
      <div className="absolute bottom-12 -left-2 w-4 h-4 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-400 shadow-lg shadow-purple-500/40 ring-2 ring-white/60" />
      <div className="absolute top-12 right-0 w-3 h-3 rounded-full bg-gradient-to-tr from-indigo-500 to-blue-400 shadow-md shadow-indigo-500/40 ring-1 ring-white/50" />
      <div className="absolute bottom-20 right-6 w-2 h-2 rounded-full bg-indigo-400/80 shadow-xs" />

      {/* 4. Glassy 3D Isometric Shield */}
      <div className="relative z-10 w-48 h-56 lg:w-52 lg:h-60 flex items-center justify-center transform perspective-1000 rotate-y-[-12deg] rotate-x-[8deg] transition-transform duration-700 hover:rotate-y-0 hover:rotate-x-0">
        <svg
          viewBox="0 0 240 280"
          className="w-full h-full drop-shadow-[0_25px_35px_rgba(79,70,229,0.3)] filter"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Outer Shield Glass Gradient */}
            <linearGradient id="shieldGlass" x1="0" y1="0" x2="240" y2="280" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
              <stop offset="30%" stopColor="#EEF2FF" stopOpacity="0.5" />
              <stop offset="70%" stopColor="#C7D2FE" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#818CF8" stopOpacity="0.4" />
            </linearGradient>

            {/* Inner Brand Gradient */}
            <linearGradient id="brandGrad" x1="60" y1="50" x2="180" y2="220" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="50%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#3730A3" />
            </linearGradient>

            {/* Specular Edge Highlights */}
            <linearGradient id="edgeHighlight" x1="0" y1="0" x2="240" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#C7D2FE" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.2" />
            </linearGradient>

            {/* Internal Core Gradient */}
            <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#818CF8" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#4F46E5" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Isometric Shield Back Face / Depth Shadow */}
          <path
            d="M120 18 L218 64 V160 C218 214 172 254 120 274 C68 254 22 214 22 160 V64 L120 18 Z"
            fill="url(#coreGlow)"
          />

          {/* Outer Glassy Facet Bevel */}
          <path
            d="M120 12 L224 60 V162 C224 220 176 262 120 282 C64 262 16 220 16 162 V60 L120 12 Z"
            fill="url(#shieldGlass)"
            stroke="url(#edgeHighlight)"
            strokeWidth="3.5"
            className="backdrop-blur-md"
          />

          {/* Inner Recessed Frame */}
          <path
            d="M120 32 L202 70 V154 C202 200 164 236 120 254 C76 236 38 200 38 154 V70 L120 32 Z"
            fill="#ffffff"
            fillOpacity="0.25"
            stroke="#ffffff"
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />

          {/* Pentoolkit "P" Monogram Icon inside Shield */}
          <g transform="translate(68, 62) scale(1.5)">
            {/* Hexagonal P Shape */}
            <path
              d="M34 4 L62 20 V52 L34 68 L6 52 V20 L34 4 Z"
              fill="url(#brandGrad)"
              className="drop-shadow-md"
            />
            {/* Inner P Cutout */}
            <path
              d="M34 16 L48 24 V44 L34 52 L20 44 V24 L34 16 Z"
              fill="#ffffff"
              fillOpacity="0.95"
            />
            {/* Inner Stem */}
            <path
              d="M28 28 H38 C42 28 44 30 44 34 C44 38 42 40 38 40 H28 V28 Z"
              fill="url(#brandGrad)"
            />
            <path
              d="M28 28 V46"
              stroke="url(#brandGrad)"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>

          {/* Top-Right Glass Sheen Specular Line */}
          <path
            d="M120 18 L214 62"
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
        </svg>
      </div>
    </div>
  );
}

export default PlanShieldShowcase;

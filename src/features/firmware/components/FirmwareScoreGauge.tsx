'use client';

import React from 'react';
import { ShieldCheck, ShieldAlert, Award, Activity, Sparkles, TrendingUp } from 'lucide-react';

interface FirmwareScoreGaugeProps {
  score?: number;
  grade?: string;
  postureStatus?: string;
  riskScore?: number;
  size?: 'sm' | 'md' | 'lg';
  showRiskCompanion?: boolean;
}

export function FirmwareScoreGauge({
  score = 100.0,
  grade = 'A+',
  postureStatus = 'Hardened Leader',
  riskScore = 0.0,
  size = 'md',
  showRiskCompanion = true,
}: FirmwareScoreGaugeProps) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const normalizedGrade = (grade || 'A+').toUpperCase();

  // Dimensions & SVG settings based on size
  const config = {
    sm: { dimension: 130, radius: 48, strokeWidth: 8, fontSize: 'text-2xl', gradeSize: 'text-2xl', subSize: 'text-[10px]' },
    md: { dimension: 180, radius: 68, strokeWidth: 10, fontSize: 'text-3xl', gradeSize: 'text-4xl', subSize: 'text-xs' },
    lg: { dimension: 220, radius: 86, strokeWidth: 13, fontSize: 'text-4xl', gradeSize: 'text-5xl', subSize: 'text-sm' },
  }[size];

  const circumference = 2 * Math.PI * config.radius;
  // Use a 270-degree arc gauge (3/4 of a circle)
  const arcLength = circumference * 0.75;
  const strokeDashoffset = arcLength - (safeScore / 100) * arcLength;

  // Grade color theme
  const getGradeTheme = () => {
    switch (normalizedGrade) {
      case 'A+':
        return {
          gradientId: 'gaugeGradAPlus',
          from: '#10b981',
          to: '#06b6d4',
          textClass: 'text-emerald-400',
          bgBadge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
          glow: 'shadow-emerald-500/20',
          desc: 'Hardened Leader',
        };
      case 'A':
        return {
          gradientId: 'gaugeGradA',
          from: '#10b981',
          to: '#22c55e',
          textClass: 'text-emerald-400',
          bgBadge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
          glow: 'shadow-emerald-500/20',
          desc: 'Strong Posture',
        };
      case 'B':
        return {
          gradientId: 'gaugeGradB',
          from: '#3b82f6',
          to: '#6366f1',
          textClass: 'text-indigo-400',
          bgBadge: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
          glow: 'shadow-indigo-500/20',
          desc: 'Acceptable',
        };
      case 'C':
        return {
          gradientId: 'gaugeGradC',
          from: '#f59e0b',
          to: '#ea580c',
          textClass: 'text-amber-400',
          bgBadge: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
          glow: 'shadow-amber-500/20',
          desc: 'Moderate Risk',
        };
      case 'D':
        return {
          gradientId: 'gaugeGradD',
          from: '#f97316',
          to: '#e11d48',
          textClass: 'text-orange-400',
          bgBadge: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
          glow: 'shadow-orange-500/20',
          desc: 'Elevated Risk',
        };
      case 'F':
      default:
        return {
          gradientId: 'gaugeGradF',
          from: '#ef4444',
          to: '#be123c',
          textClass: 'text-rose-400',
          bgBadge: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
          glow: 'shadow-rose-500/20',
          desc: 'Critical Failure',
        };
    }
  };

  const theme = getGradeTheme();
  const displayStatus = postureStatus || theme.desc;

  return (
    <div className="flex flex-col items-center justify-center p-2 select-none">
      {/* SVG Arc Gauge */}
      <div className="relative flex items-center justify-center" style={{ width: config.dimension, height: config.dimension }}>
        <svg
          className="w-full h-full transform rotate-[135deg]"
          viewBox={`0 0 ${config.dimension} ${config.dimension}`}
        >
          <defs>
            <linearGradient id={theme.gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={theme.from} />
              <stop offset="100%" stopColor={theme.to} />
            </linearGradient>
            <filter id="gaugeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor={theme.from} floodOpacity="0.4" />
            </filter>
          </defs>

          {/* Background Track Arc */}
          <circle
            cx={config.dimension / 2}
            cy={config.dimension / 2}
            r={config.radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={config.strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeLinecap="round"
            className="text-[var(--bg-elevated)] opacity-60"
          />

          {/* Active Score Arc */}
          <circle
            cx={config.dimension / 2}
            cy={config.dimension / 2}
            r={config.radius}
            fill="none"
            stroke={`url(#${theme.gradientId})`}
            strokeWidth={config.strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            filter="url(#gaugeGlow)"
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        {/* Inner Content (Grade & Score) */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`font-black tracking-tighter ${config.gradeSize} ${theme.textClass} drop-shadow-xs`}>
            {normalizedGrade}
          </span>
          <div className="flex items-baseline gap-0.5 mt-0.5">
            <span className="font-extrabold text-sm sm:text-base text-[var(--text-primary)] font-mono tabular-nums">
              {safeScore.toFixed(1)}
            </span>
            <span className="text-[10px] sm:text-xs text-[var(--text-muted)] font-mono">/100</span>
          </div>
        </div>
      </div>

      {/* Posture Status Badge */}
      <div className="mt-3 flex flex-col items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-xs ${theme.bgBadge}`}
        >
          {safeScore >= 85 ? (
            <ShieldCheck size={13} className="shrink-0" />
          ) : (
            <ShieldAlert size={13} className="shrink-0" />
          )}
          <span>{displayStatus}</span>
        </span>

        {/* Risk Companion Indicator */}
        {showRiskCompanion && (
          <span className="text-[11px] font-mono text-[var(--text-muted)] flex items-center gap-1">
            <span>Risk Index:</span>
            <strong className="text-[var(--text-secondary)] font-bold">{riskScore ?? (100.0 - safeScore).toFixed(1)}</strong>
            <span className="text-[10px] text-[var(--text-muted)]">/ 100</span>
          </span>
        )}
      </div>
    </div>
  );
}

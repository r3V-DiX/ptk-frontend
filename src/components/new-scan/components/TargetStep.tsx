// src/components/new-scan/components/TargetStep.tsx

import React from 'react';
import { ScanMode } from './ModeSwitcher';
import { TargetInputWithDropdown } from './PresetPicker';
import BulkTargetsInput from './BulkTargetsInput';

interface TargetStepProps {
    mode:                ScanMode;
    target:              string;
    setTarget:           (v: string) => void;
    targets:             string;
    setTargets:          (v: string) => void;
    error:               string | null;
    clearError:          () => void;
    onTargetSelect?:     (host: string, id: string) => void;
    targetPlaceholder?:  string;
    targetHint?:         string;
}

export default function TargetStep({
    mode, target, setTarget, targets, setTargets, error, clearError, onTargetSelect,
    targetPlaceholder, targetHint,
}: TargetStepProps) {
    const isBulk = mode === 'bulk';

    return (
        <div style={{
            flex:           1,
            display:        'flex',
            alignItems:     'flex-start',
            justifyContent: 'center',
            padding:        'clamp(24px, 5vw, 48px) clamp(16px, 6vw, 48px)',
            overflowY:      'auto',
        }}>
            <div style={{ width: '100%', maxWidth: 580 }}>

                {/* Heading */}
                <h2 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 6px 0', fontFamily: 'var(--font-sans)' }}>
                    {isBulk ? 'Enter your targets' : 'Enter your target'}
                </h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '0 0 24px 0', fontFamily: 'var(--font-sans)' }}>
                    {isBulk
                        ? 'Paste targets or upload a .txt file — one per line.'
                        : targetHint ?? 'Domain, IP address, or CIDR range'}
                </p>

                {/* Input */}
                {isBulk
                    ? <BulkTargetsInput value={targets} onChange={setTargets} error={error} onClear={clearError} />
                    : <TargetInputWithDropdown value={target} onChange={setTarget} error={error} onClear={clearError} onTargetSelect={onTargetSelect} placeholder={targetPlaceholder} />
                }
            </div>
        </div>
    );
}

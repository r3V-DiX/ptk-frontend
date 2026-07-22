'use client';
// src/features/reports/components/BrandingPanel.tsx
// Organization branding configuration — logo, colors, header/footer, watermark.

import React from 'react';
import { Palette, Type, ImageIcon, Shield } from 'lucide-react';
import type { ReportBranding } from '../types';

interface Props {
    branding:   ReportBranding;
    onChange:   (patch: Partial<ReportBranding>) => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-sans)' }}>
                {label}
            </label>
            {children}
        </div>
    );
}

function TextInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
    return (
        <input
            type="text"
            value={value}
            onChange={e => onChange(e.target.value)}
            placeholder={placeholder}
            style={{
                height: 32, padding: '0 10px', fontSize: 12,
                fontFamily: 'var(--font-sans)', backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                color: 'var(--text-primary)', outline: 'none', width: '100%', boxSizing: 'border-box',
            }}
        />
    );
}

function ColorInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
                type="color"
                value={value}
                onChange={e => onChange(e.target.value)}
                style={{ width: 32, height: 32, border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', padding: 2, cursor: 'pointer', backgroundColor: 'var(--bg-elevated)' }}
            />
            <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{value}</span>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{label}</span>
        </div>
    );
}

const CONFIDENTIALITY_OPTIONS: { value: ReportBranding['confidentiality']; label: string }[] = [
    { value: 'confidential', label: 'Confidential'  },
    { value: 'restricted',   label: 'Restricted'    },
    { value: 'internal',     label: 'Internal Only' },
    { value: 'public',       label: 'Public'        },
    { value: '',             label: 'None'          },
];

export function BrandingPanel({ branding, onChange }: Props) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '2px 0' }}>

            {/* Identity */}
            <Section icon={<Type size={13} />} label="Organization">
                <Field label="Company Name">
                    <TextInput value={branding.company_name} onChange={v => onChange({ company_name: v })} placeholder="Your company" />
                </Field>
                <Field label="Client Name">
                    <TextInput value={branding.client_name} onChange={v => onChange({ client_name: v })} placeholder="Client organization" />
                </Field>
            </Section>

            {/* Logos */}
            <Section icon={<ImageIcon size={13} />} label="Logos">
                <Field label="Company Logo URL">
                    <TextInput value={branding.company_logo_url} onChange={v => onChange({ company_logo_url: v })} placeholder="https://…/logo.png" />
                </Field>
                <Field label="Client Logo URL">
                    <TextInput value={branding.client_logo_url} onChange={v => onChange({ client_logo_url: v })} placeholder="https://…/client-logo.png" />
                </Field>
                {(branding.company_logo_url || branding.client_logo_url) && (
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 10px', backgroundColor: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {branding.company_logo_url && <img src={branding.company_logo_url} alt="Company logo preview" style={{ height: 28, objectFit: 'contain' }} onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {branding.client_logo_url && <img src={branding.client_logo_url} alt="Client logo preview" style={{ height: 28, objectFit: 'contain' }} onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
                    </div>
                )}
            </Section>

            {/* Colors */}
            <Section icon={<Palette size={13} />} label="Colors">
                <Field label="Primary Color">
                    <ColorInput value={branding.primary_color} onChange={v => onChange({ primary_color: v })} label="Main brand color" />
                </Field>
                <Field label="Accent Color">
                    <ColorInput value={branding.accent_color} onChange={v => onChange({ accent_color: v })} label="Highlight color" />
                </Field>
                <Field label="Cover Background">
                    <ColorInput value={branding.cover_bg_color} onChange={v => onChange({ cover_bg_color: v })} label="Cover page background" />
                </Field>
            </Section>

            {/* Document */}
            <Section icon={<Type size={13} />} label="Document Text">
                <Field label="Header Text">
                    <TextInput value={branding.header_text} onChange={v => onChange({ header_text: v })} placeholder="Report header line" />
                </Field>
                <Field label="Footer Text">
                    <TextInput value={branding.footer_text} onChange={v => onChange({ footer_text: v })} placeholder="Confidential — prepared by…" />
                </Field>
                <Field label="Watermark">
                    <TextInput value={branding.watermark} onChange={v => onChange({ watermark: v })} placeholder="CONFIDENTIAL" />
                </Field>
            </Section>

            {/* Confidentiality */}
            <Section icon={<Shield size={13} />} label="Confidentiality">
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {CONFIDENTIALITY_OPTIONS.map(opt => {
                        const active = branding.confidentiality === opt.value;
                        return (
                            <button
                                key={opt.value}
                                onClick={() => onChange({ confidentiality: opt.value })}
                                style={{
                                    padding: '4px 10px', height: 28,
                                    fontSize: 11, fontWeight: active ? 600 : 500,
                                    color: active ? 'var(--text-inverse)' : 'var(--text-secondary)',
                                    backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                                    border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                    borderRadius: 'var(--radius-sm)',
                                    cursor: 'pointer', fontFamily: 'var(--font-sans)',
                                    transition: 'all 120ms ease',
                                }}>
                                {opt.label || 'None'}
                            </button>
                        );
                    })}
                </div>
            </Section>
        </div>
    );
}

function Section({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingBottom: 6, borderBottom: '1px solid var(--border-subtle)' }}>
                <span style={{ color: 'var(--accent-primary)' }}>{icon}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-sans)' }}>{label}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {children}
            </div>
        </div>
    );
}

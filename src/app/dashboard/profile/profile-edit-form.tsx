'use client';
// src/app/dashboard/profile/profile-edit-form.tsx
// Authoritative Pentoolkit V2 Profile Edit Form

import React, { useState } from 'react';
import { User, Phone, Mail, Loader2, Check } from 'lucide-react';
import { authService } from '@/features/auth/services/auth.service';
import { useToast } from '@/contexts/toast-context';
import type { useAuth } from '@/contexts/auth-context';

interface ProfileEditFormProps {
  user: NonNullable<ReturnType<typeof useAuth>['user']>;
  onUserUpdated: () => Promise<void>;
}

export function ProfileEditForm({ user, onUserUpdated }: ProfileEditFormProps) {
  const { success, error: toastError } = useToast();

  const [firstName, setFirstName] = useState(user.firstName ?? '');
  const [lastName, setLastName] = useState(user.lastName ?? '');
  const [phone, setPhone] = useState(user.phone ?? '');
  const [saving, setSaving] = useState(false);

  const isUnchanged =
    firstName.trim() === (user.firstName ?? '') &&
    lastName.trim() === (user.lastName ?? '') &&
    phone.trim() === (user.phone ?? '');

  const isValid = firstName.trim().length > 0 && lastName.trim().length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || isUnchanged) return;

    setSaving(true);
    try {
      await authService.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      });
      await onUserUpdated();
      success('Profile updated successfully');
    } catch (err: unknown) {
      const ex = err as { error?: { detail?: string; message?: string }; message?: string };
      toastError(ex?.error?.detail ?? ex?.error?.message ?? ex?.message ?? 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs space-y-5">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <User size={16} className="text-indigo-400" />
          <span>Personal Information</span>
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
          Update your profile display name and contact details
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)] block">
              First Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="First name"
              autoComplete="given-name"
              className="w-full h-9 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-indigo-500 text-xs text-[var(--text-primary)] outline-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)] block">
              Last Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Last name"
              autoComplete="family-name"
              className="w-full h-9 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-indigo-500 text-xs text-[var(--text-primary)] outline-none transition-colors"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[var(--text-secondary)] block">
            Phone Number
          </label>
          <div className="relative">
            <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (555) 000-0000"
              autoComplete="tel"
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-indigo-500 text-xs text-[var(--text-primary)] outline-none transition-colors"
            />
          </div>
          <p className="text-[11px] text-[var(--text-muted)] m-0">
            Optional — used for critical security incident alerts.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[var(--text-secondary)] block">
            Email Address
          </label>
          <div className="relative">
            <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="email"
              value={user.email}
              disabled
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] font-mono outline-none cursor-not-allowed opacity-80"
            />
          </div>
          <p className="text-[11px] text-[var(--text-muted)] m-0">
            Primary email cannot be modified directly. Contact your workspace administrator to change it.
          </p>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving || !isValid || isUnchanged}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-sm shadow-indigo-500/20"
          >
            {saving ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                <span>Saving Changes…</span>
              </>
            ) : (
              <>
                <Check size={14} />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

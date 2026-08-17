/**
 * src/lib/auth/emailDomain.ts
 *
 * Domain validation utility to differentiate between public/consumer email
 * provider domains (e.g. gmail.com, yahoo.com) and corporate/business domains.
 */

export const PUBLIC_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'ymail.com',
  'rocketmail.com',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'proton.me',
  'protonmail.com',
  'pm.me',
  'zoho.com',
  'zohomail.com',
  'aol.com',
  'aim.com',
  'mail.com',
  'gmx.com',
  'gmx.net',
  'yandex.com',
  'yandex.ru',
  'tutanota.com',
  'tutamail.com',
  'fastmail.com',
  'hushmail.com',
  'inbox.com',
]);

export function isPublicEmailDomain(email?: string | null): boolean {
  if (!email || typeof email !== 'string' || !email.includes('@')) return false;
  const domain = email.split('@')[1]?.toLowerCase().trim();
  return domain ? PUBLIC_EMAIL_DOMAINS.has(domain) : false;
}

export function getEmailDomain(email?: string | null): string {
  if (!email || typeof email !== 'string' || !email.includes('@')) return '';
  return email.split('@')[1]?.toLowerCase().trim() || '';
}

// Path: src/features/targets/lib/static-otp.ts
// Static OTP rules for Basic credentials: a fixed numeric code, 4 to 10 digits, optional.

export const OTP_MIN_LENGTH = 4;
export const OTP_MAX_LENGTH = 10;

/** Keeps digits only and caps the length, so pasted text can never exceed the limit. */
export function sanitizeOtp(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, OTP_MAX_LENGTH);
}

/** An empty OTP is valid (the field is optional). A non-empty one must be 4 to 10 digits. */
export function otpError(value: string): string | null {
  if (value === '') return null;
  return /^\d+$/.test(value) && value.length >= OTP_MIN_LENGTH && value.length <= OTP_MAX_LENGTH
    ? null
    : `Enter ${OTP_MIN_LENGTH} to ${OTP_MAX_LENGTH} digits.`;
}

// safe-text.ts - display-only sanitising for strings that come from scan output
// (hosts, services, tool names, tech versions).
//
// React already escapes text nodes, so this is not about HTML injection. It strips characters that
// can make a value *look* different from what it is: control characters, zero-width characters and
// Unicode bidi override/isolate marks. It is applied to what is shown; URLs are always built from the
// raw value with encodeURIComponent.

const UNSAFE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200B-\u200F\u2028\u2029\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

export function safeText(value: unknown, max = 256): string {
    const s = typeof value === 'string' ? value : value == null ? '' : String(value);
    const clean = s.replace(UNSAFE, '');
    return clean.length > max ? `${clean.slice(0, max - 1)}...` : clean;
}

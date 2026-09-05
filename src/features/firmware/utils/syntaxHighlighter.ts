/**
 * src/features/firmware/utils/syntaxHighlighter.ts
 *
 * Fast, zero-dependency token-based syntax lexer & colorizer for firmware
 * extracted files (Shell scripts, Linux configs, C/C++, JSON, YAML).
 */

export type SupportedLanguage = 'shell' | 'config' | 'c' | 'json' | 'yaml' | 'plaintext';

/**
 * Detects language from filepath or filename
 */
export function detectLanguage(filepath: string): SupportedLanguage {
  const lower = filepath.toLowerCase();
  const filename = lower.split('/').pop() || '';

  if (
    lower.endsWith('.sh') ||
    lower.endsWith('.bash') ||
    lower.endsWith('.init') ||
    lower.endsWith('.ash') ||
    filename === 'inittab' ||
    filename === 'rc.local' ||
    filename === 'rc.common' ||
    filename.startsWith('rc.') ||
    filename.startsWith('S') && /^\d{2}/.test(filename.slice(1)) ||
    filename.startsWith('K') && /^\d{2}/.test(filename.slice(1))
  ) {
    return 'shell';
  }

  if (
    lower.endsWith('.conf') ||
    lower.endsWith('.ini') ||
    lower.endsWith('.cfg') ||
    lower.endsWith('.config') ||
    filename === 'passwd' ||
    filename === 'shadow' ||
    filename === 'group' ||
    filename === 'hosts' ||
    filename === 'resolv.conf' ||
    filename === 'fstab' ||
    filename === 'exports' ||
    filename === 'sysctl.conf' ||
    lower.includes('/etc/config/')
  ) {
    return 'config';
  }

  if (
    lower.endsWith('.c') ||
    lower.endsWith('.h') ||
    lower.endsWith('.cpp') ||
    lower.endsWith('.hpp') ||
    lower.endsWith('.cc')
  ) {
    return 'c';
  }

  if (lower.endsWith('.json')) {
    return 'json';
  }

  if (lower.endsWith('.yaml') || lower.endsWith('.yml')) {
    return 'yaml';
  }

  return 'plaintext';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Highlights a line of shell script
 */
function highlightShellLine(line: string): string {
  // If line is a comment
  const trimmed = line.trimStart();
  if (trimmed.startsWith('#')) {
    const leadingSpaces = line.slice(0, line.length - trimmed.length);
    return `${escapeHtml(leadingSpaces)}<span class="text-gray-500 italic">${escapeHtml(trimmed)}</span>`;
  }

  // Tokens: Strings, Variables, Keywords, Builtins, Comments
  return escapeHtml(line)
    // Inline comments
    .replace(/(#.*)$/, '<span class="text-gray-500 italic">$1</span>')
    // Double-quoted strings
    .replace(/(&quot;.*?&quot;)/g, '<span class="text-emerald-400">$1</span>')
    // Single-quoted strings
    .replace(/(&#039;.*?&#039;)/g, '<span class="text-emerald-400">$1</span>')
    // Variables: $VAR, ${VAR}, $1, $?
    .replace(/(\$\{?[a-zA-Z_0-9\?#@\*\$]+\}?)/g, '<span class="text-amber-400 font-semibold">$1</span>')
    // Keywords
    .replace(
      /\b(if|then|else|elif|fi|case|esac|for|while|until|do|done|in|function|return|exit|export|local|source|shift|trap)\b/g,
      '<span class="text-purple-400 font-bold">$1</span>'
    )
    // Shell builtins & common commands
    .replace(
      /\b(echo|printf|cat|grep|egrep|sed|awk|cut|head|tail|chmod|chown|mkdir|rm|cp|mv|touch|ln|insmod|rmmod|modprobe|lsmod|busybox|nvram|uci|iptables|ip|ifconfig|route|ping|kill|killall|sleep|test)\b/g,
      '<span class="text-cyan-400 font-medium">$1</span>'
    );
}

/**
 * Highlights a line of Linux configuration (/etc/passwd, /etc/shadow, .conf, .ini)
 */
function highlightConfigLine(line: string, filepath: string): string {
  const lower = filepath.toLowerCase();
  const filename = lower.split('/').pop() || '';

  // Passwd / Shadow line
  if (filename === 'passwd' || filename === 'shadow') {
    const parts = line.split(':');
    if (parts.length >= 4) {
      const user = `<span class="text-indigo-400 font-bold">${escapeHtml(parts[0])}</span>`;
      const hashOrPw =
        parts[1] === 'x' || parts[1] === '*' || parts[1] === '!'
          ? `<span class="text-gray-500">${escapeHtml(parts[1])}</span>`
          : `<span class="text-rose-400 font-bold bg-rose-500/10 px-1 rounded">${escapeHtml(parts[1])}</span>`;
      const rest = parts.slice(2).map((p) => escapeHtml(p)).join('<span class="text-gray-600">:</span>');
      return `${user}<span class="text-gray-600">:</span>${hashOrPw}<span class="text-gray-600">:</span>${rest}`;
    }
  }

  // Comments
  const trimmed = line.trimStart();
  if (trimmed.startsWith('#') || trimmed.startsWith(';')) {
    const leadingSpaces = line.slice(0, line.length - trimmed.length);
    return `${escapeHtml(leadingSpaces)}<span class="text-gray-500 italic">${escapeHtml(trimmed)}</span>`;
  }

  // Section header: [section]
  if (/^\s*\[.+\]/.test(line)) {
    return `<span class="text-amber-400 font-bold">${escapeHtml(line)}</span>`;
  }

  // Key = Value or Key : Value
  const eqIdx = line.indexOf('=');
  const colonIdx = line.indexOf(':');
  const sepIdx = eqIdx !== -1 ? eqIdx : colonIdx;

  if (sepIdx > 0) {
    const key = line.slice(0, sepIdx);
    const sep = line[sepIdx];
    const val = line.slice(sepIdx + 1);

    const keyHtml = `<span class="text-indigo-400 font-medium">${escapeHtml(key)}</span>`;
    const sepHtml = `<span class="text-gray-500">${escapeHtml(sep)}</span>`;
    const valHtml = `<span class="text-emerald-400">${escapeHtml(val)}</span>`;
    return `${keyHtml}${sepHtml}${valHtml}`;
  }

  return escapeHtml(line);
}

/**
 * Highlights a line of C / C++ source
 */
function highlightCLine(line: string): string {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//')) {
    const leadingSpaces = line.slice(0, line.length - trimmed.length);
    return `${escapeHtml(leadingSpaces)}<span class="text-gray-500 italic">${escapeHtml(trimmed)}</span>`;
  }

  if (trimmed.startsWith('#')) {
    return `<span class="text-rose-400 font-semibold">${escapeHtml(line)}</span>`;
  }

  return escapeHtml(line)
    .replace(/(&quot;.*?&quot;)/g, '<span class="text-emerald-400">$1</span>')
    .replace(/(&#039;.*?&#039;)/g, '<span class="text-emerald-400">$1</span>')
    .replace(
      /\b(int|char|void|float|double|long|short|unsigned|signed|size_t|uint8_t|uint16_t|uint32_t|uint64_t|int8_t|int16_t|int32_t|int64_t|struct|union|enum|typedef|static|const|volatile|extern|auto|register)\b/g,
      '<span class="text-blue-400 font-bold">$1</span>'
    )
    .replace(
      /\b(return|if|else|while|for|do|switch|case|default|break|continue|goto|sizeof|NULL|true|false)\b/g,
      '<span class="text-purple-400 font-bold">$1</span>'
    );
}

/**
 * Highlights a line of JSON / YAML
 */
function highlightJsonYamlLine(line: string, lang: 'json' | 'yaml'): string {
  return escapeHtml(line)
    // Key: "key": or key:
    .replace(/(&quot;[^&]+&quot;)(?=\s*:)/g, '<span class="text-indigo-400 font-medium">$1</span>')
    .replace(/^(\s*[a-zA-Z0-9_-]+)(?=:)/g, '<span class="text-indigo-400 font-medium">$1</span>')
    // String values
    .replace(/:\s*(&quot;.*?&quot;)/g, ': <span class="text-emerald-400">$1</span>')
    // Numbers
    .replace(/:\s*(\b\d+(\.\d+)?\b)/g, ': <span class="text-amber-400 font-bold">$1</span>')
    // Booleans & null
    .replace(/\b(true|false|null)\b/g, '<span class="text-rose-400 font-bold">$1</span>');
}

/**
 * Main syntax highlight generator for lines of code.
 */
export function highlightCodeLine(line: string, filepath: string): string {
  if (!line || line.trim() === '') return '&nbsp;';

  // Safeguard against extreme line lengths (minified payloads) to prevent CPU spikes / ReDoS
  if (line.length > 3000) {
    return escapeHtml(line.slice(0, 3000)) + '<span class="text-gray-500 italic">... [truncated long line]</span>';
  }

  const lang = detectLanguage(filepath);

  switch (lang) {
    case 'shell':
      return highlightShellLine(line);
    case 'config':
      return highlightConfigLine(line, filepath);
    case 'c':
      return highlightCLine(line);
    case 'json':
      return highlightJsonYamlLine(line, 'json');
    case 'yaml':
      return highlightJsonYamlLine(line, 'yaml');
    default:
      return escapeHtml(line);
  }
}

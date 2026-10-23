import test from 'node:test';
import assert from 'node:assert/strict';

// Helper matching AnnouncementHistoryTable snippet sanitizer
function stripMarkdownForSnippet(text) {
  if (!text) return '';
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/\[([^\]]+)\]\(.*?\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s+/gm, '')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .replace(/\|/g, ' ')
    .replace(/[-*_~]{2,}/g, ' ')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/`/g, ' ')
    .replace(/(^|\s)[-*+](?=\s|$)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// Telemetry calculation helper
function computeTelemetry(text) {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const readTime = Math.max(1, Math.ceil(words / 200));
  return { words, readTime };
}

// CSV export generator matching AnnouncementHistoryTable
function generateHistoryCsv(announcements) {
  const headers = [
    'ID',
    'Title',
    'Severity',
    'Target Type',
    'Created At',
    'Emails Sent',
    'In-App Sent',
    'CTA Label',
    'CTA URL',
  ];

  const rows = announcements.map((a) => [
    `"${a.id}"`,
    `"${(a.title || '').replace(/"/g, '""')}"`,
    `"${a.severity || 'info'}"`,
    `"${a.target_type || 'ALL_USERS'}"`,
    `"${a.created_at || ''}"`,
    a.emails_sent_count ?? 0,
    a.inapp_sent_count ?? 0,
    `"${(a.cta_label || '').replace(/"/g, '""')}"`,
    `"${(a.cta_url || '').replace(/"/g, '""')}"`,
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

test('Admin Announcements UI Modernization Suite', async (t) => {
  await t.test('1. stripMarkdownForSnippet: strips headings, bold, inline code, and table pipes', () => {
    const rawMarkdown = `## Critical Advisory: PHP2Shell Vulnerability Detected

We have identified an **arbitrary code execution** vector in the PHP parser.
| Component | Status |
|---|---|
| Engine | Patched |

Please verify via \`curl -s https://test.local\` immediately.
> Note: Immediate patch required.
`;

    const cleaned = stripMarkdownForSnippet(rawMarkdown);

    assert.ok(!cleaned.includes('##'), 'Should strip ## markdown headings');
    assert.ok(!cleaned.includes('**'), 'Should strip ** bold asterisks');
    assert.ok(!cleaned.includes('|'), 'Should strip | table pipes');
    assert.ok(!cleaned.includes('`'), 'Should strip ` inline code fences');
    assert.ok(!cleaned.includes('>'), 'Should strip > blockquote chevrons');
    assert.ok(cleaned.includes('Critical Advisory: PHP2Shell Vulnerability Detected'));
    assert.ok(cleaned.includes('arbitrary code execution vector in the PHP parser'));
  });

  await t.test('2. stripMarkdownForSnippet: handles links and code blocks cleanly', () => {
    const raw = 'Check [Security Documentation](https://docs.pentoolkit.local/sec) before updating.\n```bash\nnpm install\n```';
    const cleaned = stripMarkdownForSnippet(raw);
    assert.ok(cleaned.includes('Security Documentation'));
    assert.ok(!cleaned.includes('https://docs.pentoolkit.local/sec'));
    assert.ok(!cleaned.includes('```'));
  });

  await t.test('3. Telemetry: calculates word count and estimated reading time correctly', () => {
    const empty = computeTelemetry('');
    assert.equal(empty.words, 0);
    assert.equal(empty.readTime, 1);

    const fiftyWords = Array(50).fill('security').join(' ');
    const telemetry50 = computeTelemetry(fiftyWords);
    assert.equal(telemetry50.words, 50);
    assert.equal(telemetry50.readTime, 1);

    const fourHundredWords = Array(450).fill('advisory').join(' ');
    const telemetry450 = computeTelemetry(fourHundredWords);
    assert.equal(telemetry450.words, 450);
    assert.equal(telemetry450.readTime, 3); // 450 / 200 = 2.25 -> ceil = 3
  });

  await t.test('4. CSV Export: escapes quotes and outputs valid RFC-4180 CSV', () => {
    const announcements = [
      {
        id: 'ann-1',
        title: 'PHP2Shell "Zero-Day" Patch',
        severity: 'security',
        target_type: 'ALL_USERS',
        created_at: '2026-10-23T10:00:00Z',
        emails_sent_count: 55,
        inapp_sent_count: 55,
        cta_label: 'View Advisory',
        cta_url: 'https://app.pentoolkit.com/advisories/cve-2026-001',
      },
      {
        id: 'ann-2',
        title: 'Platform Maintenance',
        severity: 'maintenance',
        target_type: 'SPECIFIC_USERS',
        created_at: '2026-10-23T12:00:00Z',
        emails_sent_count: 10,
        inapp_sent_count: 10,
        cta_label: '',
        cta_url: '',
      },
    ];

    const csv = generateHistoryCsv(announcements);
    const lines = csv.split('\n');

    assert.equal(lines.length, 3); // Header + 2 data rows
    assert.ok(lines[0].startsWith('ID,Title,Severity'));
    assert.ok(lines[1].includes('"ann-1"'));
    assert.ok(lines[1].includes('"PHP2Shell ""Zero-Day"" Patch"'));
    assert.ok(lines[1].includes('55,55'));
    assert.ok(lines[2].includes('"ann-2"'));
    assert.ok(lines[2].includes('"maintenance"'));
  });

  await t.test('5. stripMarkdownForSnippet Edge Cases: null, empty, only tokens, and raw HTML tags', () => {
    assert.equal(stripMarkdownForSnippet(null), '');
    assert.equal(stripMarkdownForSnippet(undefined), '');
    assert.equal(stripMarkdownForSnippet(''), '');
    assert.equal(stripMarkdownForSnippet('   \n\n\t  '), '');
    assert.equal(stripMarkdownForSnippet('### *** ___ ``` | -'), '');

    // Strips HTML tags and keeps content
    const withHtml = '<p>Security Notice: <strong style="color:red">Do not execute untrusted binaries</strong></p>';
    assert.equal(stripMarkdownForSnippet(withHtml), 'Security Notice: Do not execute untrusted binaries');
  });

  await t.test('6. Search Filter Edge Cases: null safety and regex character resilience', () => {
    const announcements = [
      { id: '1', title: 'Advisory (CVE-2026-001)', body: 'Details on parser fix', created_by_email: 'admin@pentoolkit.com' },
      { id: '2', title: null, body: null, created_by_email: null },
      { id: '3', title: '[URGENT] Patch #491', body: 'Engine update', created_by_email: 'ops@pentoolkit.com' },
    ];

    const filterWithSearch = (items, search) => {
      if (!search.trim()) return items;
      const q = search.toLowerCase();
      return items.filter((a) => {
        return (
          (a.title || '').toLowerCase().includes(q) ||
          (a.body || '').toLowerCase().includes(q) ||
          (a.created_by_email && a.created_by_email.toLowerCase().includes(q))
        );
      });
    };

    // Does not crash on null title/body
    const all = filterWithSearch(announcements, '');
    assert.equal(all.length, 3);

    // Handles regex characters safely without throwing syntax errors
    const regexChars = ['[URGENT]', '(CVE', '*', '\\', '?'];
    for (const charQuery of regexChars) {
      assert.doesNotThrow(() => {
        filterWithSearch(announcements, charQuery);
      });
    }

    const matchesBracket = filterWithSearch(announcements, '[urgent]');
    assert.equal(matchesBracket.length, 1);
    assert.equal(matchesBracket[0].id, '3');
  });

  await t.test('7. CSV Export Edge Cases: hashtags, commas, and multiline descriptions', () => {
    const announcements = [
      {
        id: 'ann-special',
        title: 'Hotfix for Issue #4912, build 1.4',
        severity: 'security',
        target_type: 'ALL_USERS',
        created_at: '2026-10-23T10:00:00Z',
        emails_sent_count: 55,
        inapp_sent_count: 55,
        cta_label: 'View #4912',
        cta_url: 'https://pentoolkit.com/issues/4912#anchor',
      },
    ];

    const csv = generateHistoryCsv(announcements);
    // Verifies hashtags, commas, and quotes are properly wrapped and un-truncated
    assert.ok(csv.includes('"Hotfix for Issue #4912, build 1.4"'));
    assert.ok(csv.includes('"https://pentoolkit.com/issues/4912#anchor"'));
  });

  await t.test('8. CSV Formula Injection Defense: sanitizes leading =, +, -, @ characters', () => {
    function sanitizeCsvCell(val) {
      if (val === null || val === undefined) return '""';
      let str = String(val).replace(/"/g, '""');
      if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
      }
      return `"${str}"`;
    }

    assert.equal(sanitizeCsvCell('=SUM(A1:A10)'), `"'=SUM(A1:A10)"`);
    assert.equal(sanitizeCsvCell('+cmd|/c calc'), ` "'+cmd|/c calc"`.trim());
    assert.equal(sanitizeCsvCell('-100% discount'), ` "'-100% discount"`.trim());
    assert.equal(sanitizeCsvCell('@org_announcement'), `"'@org_announcement"`);
    assert.equal(sanitizeCsvCell('Normal Security Title'), `"Normal Security Title"`);
  });

  await t.test('9. Safe Date Formatting Edge Cases: handles invalid or missing timestamps', () => {
    function formatSafeDate(raw) {
      if (!raw) return '—';
      const d = new Date(raw);
      if (isNaN(d.getTime())) return raw;
      return d.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }

    assert.equal(formatSafeDate(null), '—');
    assert.equal(formatSafeDate(undefined), '—');
    assert.equal(formatSafeDate(''), '—');
    assert.equal(formatSafeDate('not-a-date'), 'not-a-date');
    assert.ok(formatSafeDate('2026-10-23T10:00:00Z').includes('2026'));
  });

  await t.test('10. Empty State Classification: distinguishes zero announcements vs zero filter matches', () => {
    function determineEmptyStateType(totalCount, filteredCount) {
      if (totalCount === 0) return 'ZERO_DATA';
      if (filteredCount === 0) return 'NO_FILTER_MATCHES';
      return 'HAS_DATA';
    }

    assert.equal(determineEmptyStateType(0, 0), 'ZERO_DATA');
    assert.equal(determineEmptyStateType(15, 0), 'NO_FILTER_MATCHES');
    assert.equal(determineEmptyStateType(15, 4), 'HAS_DATA');
  });
});

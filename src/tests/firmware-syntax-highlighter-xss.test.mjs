/**
 * src/tests/firmware-syntax-highlighter-xss.test.mjs
 *
 * Frontend security & XSS regression test suite for Firmware Filesystem Explorer syntax highlighting.
 * Validates that highlightCodeLine() and escapeHtml() strictly prevent Stored XSS / HTML injection across
 * all supported language lexers (Shell, Config, Passwd/Shadow, C/C++, JSON, YAML, Plaintext).
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  detectLanguage,
  escapeHtml,
  highlightCodeLine,
} from '../features/firmware/utils/syntaxHighlighter.ts';

const DANGEROUS_PAYLOADS = [
  '<script>alert("xss")</script>',
  '<script src="https://attacker.com/evil.js"></script>',
  '"><script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '<svg/onload=alert(document.domain)>',
  '<iframe src="javascript:alert(1)"></iframe>',
  '<a href="javascript:alert(1)">clickme</a>',
  '<body onload=alert(1)>',
  '"><svg onload=alert(1)>',
  '\'><script>alert(1)</script>',
  '${`alert(1)`}',
  '<object data="javascript:alert(1)"></object>',
  '<embed src="javascript:alert(1)">',
];

/**
 * Validates that an HTML output string contains no unescaped dangerous tags
 * and that all tags present are solely valid <span> or </span> elements.
 */
function assertNoUnescapedHtml(output, contextMsg = '') {
  // Check for forbidden literal raw tag openings
  const forbiddenRawTags = [
    '<script',
    '</script',
    '<img',
    '<svg',
    '<iframe',
    '</iframe',
    '<object',
    '<embed',
    '<a ',
    '<body',
    '<input',
  ];

  for (const tag of forbiddenRawTags) {
    assert.ok(
      !output.toLowerCase().includes(tag),
      `Security violation: unescaped raw HTML tag "${tag}" found in output: ${output} (${contextMsg})`
    );
  }

  // Ensure every '<' in the output is strictly part of an allowed <span class="..."> or </span>
  const tagMatches = output.match(/<[^>]+>/g) || [];
  for (const tag of tagMatches) {
    const isAllowedSpan = /^<span class="[^"]+">$/.test(tag) || tag === '</span>';
    assert.ok(
      isAllowedSpan,
      `Security violation: disallowed HTML element "${tag}" generated in output: ${output} (${contextMsg})`
    );
  }
}

describe('Firmware Syntax Highlighter XSS & Sanitization Security Test Suite', () => {
  describe('1. Language Detection Scenarios', () => {
    it('detects shell scripts from extensions and init conventions', () => {
      assert.equal(detectLanguage('etc/init.d/rc.local'), 'shell');
      assert.equal(detectLanguage('etc/init.d/S50dropbear'), 'shell');
      assert.equal(detectLanguage('etc/inittab'), 'shell');
      assert.equal(detectLanguage('bin/setup.sh'), 'shell');
      assert.equal(detectLanguage('usr/bin/daemon.ash'), 'shell');
    });

    it('detects linux config, shadow, and passwd files', () => {
      assert.equal(detectLanguage('etc/passwd'), 'config');
      assert.equal(detectLanguage('etc/shadow'), 'config');
      assert.equal(detectLanguage('etc/sysctl.conf'), 'config');
      assert.equal(detectLanguage('etc/config/network'), 'config');
      assert.equal(detectLanguage('etc/resolv.conf'), 'config');
    });

    it('detects C/C++, JSON, YAML, and plaintext fallback', () => {
      assert.equal(detectLanguage('src/main.c'), 'c');
      assert.equal(detectLanguage('include/defs.h'), 'c');
      assert.equal(detectLanguage('package.json'), 'json');
      assert.equal(detectLanguage('config.yaml'), 'yaml');
      assert.equal(detectLanguage('config.yml'), 'yaml');
      assert.equal(detectLanguage('data.txt'), 'plaintext');
    });
  });

  describe('2. Direct escapeHtml() Unit Tests', () => {
    it('escapes all HTML special characters: &, <, >, ", \'', () => {
      const raw = '<script>alert("XSS" & \'test\')</script>';
      const escaped = escapeHtml(raw);
      assert.equal(escaped, '&lt;script&gt;alert(&quot;XSS&quot; &amp; &#039;test&#039;)&lt;/script&gt;');
      assert.ok(!escaped.includes('<'));
      assert.ok(!escaped.includes('>'));
      assert.ok(!escaped.includes('"'));
      assert.ok(!escaped.includes('\''));
    });
  });

  describe('3. Shell Highlighter XSS Prevention', () => {
    it('safely escapes malicious shell lines with script tags and injections', () => {
      for (const payload of DANGEROUS_PAYLOADS) {
        const shellLines = [
          payload,
          `echo "${payload}"`,
          `# ${payload}`,
          `VAR=${payload}`,
          `if [ "$x" = "${payload}" ]; then echo 1; fi`,
        ];

        for (const line of shellLines) {
          const out = highlightCodeLine(line, 'etc/init.d/rc.common');
          assertNoUnescapedHtml(out, `Shell: ${line}`);
        }
      }
    });
  });

  describe('4. Linux Config & /etc/passwd & /etc/shadow XSS Prevention', () => {
    it('safely escapes malicious /etc/passwd and /etc/shadow entries', () => {
      for (const payload of DANGEROUS_PAYLOADS) {
        // Crafted /etc/passwd with payload in username, gecos, home, or shell
        const passwdLine = `${payload}:x:0:0:${payload}:/root:/bin/sh`;
        const outPasswd = highlightCodeLine(passwdLine, '/etc/passwd');
        assertNoUnescapedHtml(outPasswd, `Passwd: ${passwdLine}`);

        // Crafted /etc/shadow with payload in password hash
        const shadowLine = `root:${payload}:19000:0:99999:7:::`;
        const outShadow = highlightCodeLine(shadowLine, '/etc/shadow');
        assertNoUnescapedHtml(outShadow, `Shadow: ${shadowLine}`);
      }
    });

    it('safely escapes general configuration files (.conf, .ini, .cfg)', () => {
      for (const payload of DANGEROUS_PAYLOADS) {
        const configLines = [
          `[${payload}]`,
          `# ${payload}`,
          `; ${payload}`,
          `key = ${payload}`,
          `${payload}: value`,
          `${payload}=${payload}`,
        ];

        for (const line of configLines) {
          const out = highlightCodeLine(line, 'etc/dnsmasq.conf');
          assertNoUnescapedHtml(out, `Config: ${line}`);
        }
      }
    });
  });

  describe('5. C / C++ Highlighter XSS Prevention', () => {
    it('safely escapes C source with comments, preprocessor, and string literals', () => {
      for (const payload of DANGEROUS_PAYLOADS) {
        const cLines = [
          `// ${payload}`,
          `#include "${payload}"`,
          `char *str = "${payload}";`,
          `int main() { printf("${payload}"); }`,
        ];

        for (const line of cLines) {
          const out = highlightCodeLine(line, 'src/daemon.c');
          assertNoUnescapedHtml(out, `C: ${line}`);
        }
      }
    });
  });

  describe('6. JSON & YAML Highlighter XSS Prevention', () => {
    it('safely escapes JSON keys and values containing XSS payloads', () => {
      for (const payload of DANGEROUS_PAYLOADS) {
        const jsonLines = [
          `"${payload}": "${payload}",`,
          `"key": "${payload}",`,
          `"${payload}": true,`,
        ];

        for (const line of jsonLines) {
          const out = highlightCodeLine(line, 'manifest.json');
          assertNoUnescapedHtml(out, `JSON: ${line}`);
        }
      }
    });

    it('safely escapes YAML keys, values, and comments', () => {
      for (const payload of DANGEROUS_PAYLOADS) {
        const yamlLines = [
          `${payload}: ${payload}`,
          `key: "${payload}"`,
          `- ${payload}`,
          `# ${payload}`,
        ];

        for (const line of yamlLines) {
          const out = highlightCodeLine(line, 'config.yaml');
          assertNoUnescapedHtml(out, `YAML: ${line}`);
        }
      }
    });
  });

  describe('7. Plaintext Fallback & Edge Cases', () => {
    it('safely escapes plaintext files', () => {
      for (const payload of DANGEROUS_PAYLOADS) {
        const out = highlightCodeLine(payload, 'readme.txt');
        assertNoUnescapedHtml(out, `Plaintext: ${payload}`);
      }
    });

    it('handles empty and whitespace-only lines cleanly', () => {
      assert.equal(highlightCodeLine('', 'test.sh'), '&nbsp;');
      assert.equal(highlightCodeLine('   ', 'test.sh'), '&nbsp;');
    });

    it('truncates pathological/minified extreme length lines without ReDoS or unescaped tags', () => {
      const longLine = 'A'.repeat(4000) + '<script>alert(1)</script>';
      const out = highlightCodeLine(longLine, 'test.sh');
      assert.ok(out.includes('... [truncated long line]'));
      assertNoUnescapedHtml(out, 'Long Line');
    });
  });
});

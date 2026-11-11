// Path: src/tests/attack-surface-data.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  HIGH_RISK_PORTS,
  deriveSurfaceFromFindings,
  extractHostnames,
  normalizeSubdomains,
  ranTools,
  surfaceFromIntelligence,
} from '../features/targets/components/attack-surface-data.ts';

test('Attack Surface data shaping', async (t) => {
  await t.test('maps the backend intelligence profile, high-risk ports first, techs sorted', () => {
    const s = surfaceFromIntelligence({
      open_ports: [
        { port: 8080, protocol: 'tcp', service: 'http', ip: '1.2.3.4', severity: 'info', first_seen: 'a', high_risk: false },
        { port: 22,   protocol: 'tcp', service: 'ssh',  ip: '1.2.3.4', severity: 'low',  first_seen: 'b', high_risk: true },
        { port: 443,  protocol: 'tcp', service: 'https',ip: '1.2.3.4', severity: 'info', first_seen: 'c', high_risk: false },
      ],
      tech_stack: [
        { name: 'nginx', version: '1.2', source: 'httpx', first_seen: 'x' },
        { name: 'Apache', version: '', source: 'whatweb', first_seen: 'y' },
      ],
      subdomains: [{ host: 'a.example.com', first_seen: 'z' }],
      endpoints: [
        { endpoint: '/api/v1/auth', method: 'GET', status_code: 200, is_exposed: true, source_script: 'main.js', first_seen: 't' },
      ],
    });
    assert.deepEqual(s.ports.map(p => p.port), [22, 443, 8080]);
    assert.deepEqual(s.technologies.map(x => x.name), ['Apache', 'nginx']);
    assert.deepEqual(s.subdomains, [{ host: 'a.example.com', first_seen: 'z' }]);
    assert.deepEqual(s.endpoints, [
      { endpoint: '/api/v1/auth', method: 'GET', status_code: 200, is_exposed: true, source_script: 'main.js', first_seen: 't' },
    ]);
    assert.equal(s.ports[0].product, '');
  });

  await t.test('backend high_risk flag (not a local list) drives ordering', () => {
    const s = surfaceFromIntelligence({
      open_ports: [
        { port: 80,   protocol: 'tcp', service: 'http', ip: '', severity: 'info', first_seen: '', high_risk: false },
        { port: 1433, protocol: 'tcp', service: 'mssql', ip: '', severity: 'info', first_seen: '', high_risk: true },
      ],
      tech_stack: [], subdomains: [],
    });
    assert.deepEqual(s.ports.map(p => p.port), [1433, 80]);
  });

  await t.test('local high-risk set matches backend (includes 25 and 1433)', () => {
    for (const p of [21, 22, 23, 25, 445, 1433, 3306, 3389, 5432, 5900, 6379, 9200, 27017]) {
      assert.ok(HIGH_RISK_PORTS.has(p), `missing ${p}`);
    }
    assert.equal(HIGH_RISK_PORTS.size, 13);
  });

  await t.test('group path: derives ports, tech, subdomains and endpoints from findings (first occurrence wins)', () => {
    const s = deriveSurfaceFromFindings([
      { tool: 'nmap', title: 'Open Port 22/tcp', evidence: '10.0.0.1:22 - ssh', severity: 'low', first_seen: '1' },
      { tool: 'nmap', title: 'Open Port 22/tcp', evidence: '10.0.0.9:22 - other', severity: 'high', first_seen: '2' },
      { tool: 'nmap', title: 'Open Port 80/tcp', evidence: '10.0.0.1:80 - http', first_seen: '3' },
      { tool: 'httpx', title: 'x', meta_info: { tech: [{ name: 'nginx', version: '1' }, { name: 'nginx', version: '1' }, { name: '' }] }, created_at: '4' },
      { tool: 'subfinder', title: 'Subdomains found', meta_info: { subdomains: ['a.x.com', 'b.x.com'] }, first_seen: '5' },
      { tool: 'dns', title: 'Subdomain list', evidence: 'c.x.com\nnot-a-host\n  d.x.com ', first_seen: '6' },
      {
        tool: 'js_hunter',
        title: 'Unauthenticated API Endpoint: /api/v1/auth [200 OK]',
        meta_info: {
          section: 'probes',
          probes: [
            { endpoint: '/api/v1/auth', status_code: 200, is_exposed: true, source_script: 'main.js' },
            { endpoint: '/admin', status_code: 403, is_exposed: false, source_script: 'admin.js' },
          ],
        },
        first_seen: '7',
      },
      {
        tool: 'js_hunter',
        title: 'Discovered API Routes',
        meta_info: {
          endpoints: ['/api/v1/auth', '/graphql'],
        },
        first_seen: '8',
      },
    ]);
    assert.deepEqual(s.ports.map(p => [p.port, p.service, p.ip]), [[22, 'ssh', '10.0.0.1'], [80, 'http', '10.0.0.1']]);
    assert.equal(s.technologies.length, 1);
    assert.deepEqual(s.subdomains.map(x => x.host), ['a.x.com', 'b.x.com', 'c.x.com', 'd.x.com']);
    assert.deepEqual(s.endpoints.map(e => [e.endpoint, e.status_code, e.is_exposed]), [
      ['/admin', 403, false],
      ['/api/v1/auth', 200, true],
      ['/graphql', 0, false],
    ]);
  });

  await t.test('empty input yields an empty surface', () => {
    assert.deepEqual(deriveSurfaceFromFindings([]), { ports: [], technologies: [], subdomains: [], endpoints: [] });
  });

  await t.test('extractHostnames pulls real hostnames out of descriptive sentences', () => {
    assert.deepEqual(
      extractHostnames('DNS brute-force enumeration identified www.pentoolkit.com resolving to IP 43.205.88.23. Common subdomain wordlist scanning found active DNS records.'),
      ['www.pentoolkit.com'],
    );
    assert.deepEqual(extractHostnames('api.acme.org'), ['api.acme.org']);          // already a hostname
    assert.deepEqual(extractHostnames('Found A.Acme.org and b.acme.org, a.acme.org'), ['a.acme.org', 'b.acme.org']);
    assert.deepEqual(extractHostnames('no hostname here at all'), ['no hostname here at all']); // fallback: keep raw
    assert.deepEqual(extractHostnames('   '), []);
  });

  await t.test('normalizeSubdomains expands, dedupes and keeps first_seen', () => {
    const out = normalizeSubdomains([
      { host: 'Scan found x.acme.org and y.acme.org.', first_seen: '1' },
      { host: 'x.acme.org', first_seen: '2' },
    ]);
    assert.deepEqual(out, [{ host: 'x.acme.org', first_seen: '1' }, { host: 'y.acme.org', first_seen: '1' }]);
  });

  await t.test('ranTools reports which tools ran (case-insensitive, preserves candidate order)', () => {
    assert.deepEqual(ranTools(['NMAP', 'httpx', 'headers'], ['nmap']), ['nmap']);
    assert.deepEqual(ranTools(['httpx'], ['httpx', 'whatweb']), ['httpx']);
    assert.deepEqual(ranTools(undefined, ['nmap']), []);
    assert.deepEqual(ranTools(['nmap'], ['subfinder']), []);
  });
});

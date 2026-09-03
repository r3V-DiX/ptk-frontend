import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TOOLS, TOOL_IDS, getTool, getToolDisplayName } from '../lib/config/tools.ts';

describe('Tool Registry Parity & Dynamic Preset Resolution Tests', () => {
  it('1. contains dalfox, whatweb, and ffuf in active TOOLS registry', () => {
    assert.ok(TOOL_IDS.includes('dalfox'), 'dalfox should be in TOOL_IDS');
    assert.ok(TOOL_IDS.includes('whatweb'), 'whatweb should be in TOOL_IDS');
    assert.ok(TOOL_IDS.includes('ffuf'), 'ffuf should be in TOOL_IDS');

    const dalfox = getTool('dalfox');
    assert.equal(dalfox?.displayName, 'XSS Scanner');
    assert.equal(dalfox?.configurable, true);

    const ffuf = getTool('ffuf');
    assert.equal(ffuf?.displayName, 'Directory Fuzzer');
    assert.equal(ffuf?.configurable, true);

    const whatweb = getTool('whatweb');
    assert.equal(whatweb?.displayName, 'Tech Detector');
    assert.equal(whatweb?.configurable, false);
  });

  it('2. getToolDisplayName returns user-friendly labels without exposing raw tool names', () => {
    assert.equal(getToolDisplayName('dalfox'), 'XSS Scanner');
    assert.equal(getToolDisplayName('ffuf'), 'Directory Fuzzer');
    assert.equal(getToolDisplayName('whatweb'), 'Tech Detector');
    assert.equal(getToolDisplayName('sqlmap'), 'SQL Injection Scanner');
    assert.equal(getToolDisplayName('trivy'), 'Container & Repo Scanner');
  });

  it('3. injection preset tools all exist in the active tool registry', () => {
    const injectionPresetTools = ['arjun', 'sqlmap', 'dalfox', 'commix', 'cors'];
    const activeToolSet = new Set(TOOL_IDS);

    for (const toolId of injectionPresetTools) {
      assert.ok(activeToolSet.has(toolId), `Tool ${toolId} must be present in active TOOLS`);
    }

    const resolved = injectionPresetTools.filter(id => activeToolSet.has(id));
    assert.deepEqual(resolved, injectionPresetTools);
  });

  it('4. recon preset tools all exist in the active tool registry', () => {
    const reconPresetTools = ['subfinder', 'dns', 'httpx', 'whatweb', 'headers', 'takeover'];
    const activeToolSet = new Set(TOOL_IDS);

    for (const toolId of reconPresetTools) {
      assert.ok(activeToolSet.has(toolId), `Tool ${toolId} must be present in active TOOLS`);
    }

    const resolved = reconPresetTools.filter(id => activeToolSet.has(id));
    assert.deepEqual(resolved, reconPresetTools);
  });
});

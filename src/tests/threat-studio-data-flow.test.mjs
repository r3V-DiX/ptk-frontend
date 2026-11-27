import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('Threat Studio: Data Flow Connection & Creation Logic', () => {
  it('rejects self-loops where source component matches target component', () => {
    let triggered = false;
    const onConnectFlow = () => {
      triggered = true;
    };

    const handleConnect = (connection) => {
      if (!connection.source || !connection.target) return;
      if (connection.source === connection.target) return;
      onConnectFlow(connection);
    };

    handleConnect({ source: 'comp_1', target: 'comp_1' });
    assert.equal(triggered, false, 'Self-loop must be rejected');

    handleConnect({ source: 'comp_1', target: 'comp_2' });
    assert.equal(triggered, true, 'Valid connection between distinct nodes must be accepted');
  });

  it('rejects invalid or missing endpoints in connection', () => {
    let triggered = false;
    const onConnectFlow = () => {
      triggered = true;
    };

    const handleConnect = (connection) => {
      if (!connection.source || !connection.target) return;
      if (connection.source === connection.target) return;
      onConnectFlow(connection);
    };

    handleConnect({ source: 'comp_1', target: '' });
    assert.equal(triggered, false);

    handleConnect({ source: '', target: 'comp_2' });
    assert.equal(triggered, false);
  });

  it('detects unencrypted data flows for security warning flags', () => {
    const isFlowInsecure = (protocol, isEncrypted) => {
      if (!isEncrypted) return true;
      const lower = protocol.toLowerCase();
      return lower === 'http' || lower === 'ws' || lower === 'telnet';
    };

    assert.equal(isFlowInsecure('HTTPS', true), false);
    assert.equal(isFlowInsecure('gRPC', true), false);
    assert.equal(isFlowInsecure('HTTP', true), true, 'HTTP protocol should flag as insecure even if toggle is true');
    assert.equal(isFlowInsecure('CustomTCP', false), true, 'Unencrypted custom protocol should flag as insecure');
  });
});

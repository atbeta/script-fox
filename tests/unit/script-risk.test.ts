import { describe, expect, it } from 'vitest';
import { getScriptRisk } from '../../src/options/script-risk';
import type { ScriptMeta } from '../../src/shared/types';

function makeMeta(overrides: Partial<ScriptMeta> = {}): ScriptMeta {
  return {
    name: 'Risk Test',
    match: ['https://example.com/*'],
    include: [],
    exclude: [],
    grant: [],
    connect: [],
    runAt: 'document-idle',
    require: [],
    resource: {},
    raw: {},
    ...overrides,
  };
}

describe('getScriptRisk', () => {
  it('marks narrow scripts as low risk', () => {
    expect(getScriptRisk(makeMeta()).level).toContain('Low');
  });

  it('marks scripts with network access as medium risk', () => {
    const meta = makeMeta({ connect: ['api.example.com'] });
    expect(getScriptRisk(meta).level).toContain('Medium');
  });

  it('marks all-urls scripts with network access as high risk', () => {
    const meta = makeMeta({ match: ['*://*/*'], connect: ['api.example.com'] });
    expect(getScriptRisk(meta).level).toContain('High');
  });

  it('marks all-urls scripts with many grants as high risk', () => {
    const meta = makeMeta({
      match: ['<all_urls>'],
      grant: ['GM_getValue', 'GM_setValue', 'GM_deleteValue', 'GM_listValues'],
    });
    expect(getScriptRisk(meta).level).toContain('High');
  });
});

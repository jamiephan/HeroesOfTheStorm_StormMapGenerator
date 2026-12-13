import { describe, expect, it } from 'vite-plus/test';
import type { LibOptionDefinition } from '../hooks/useApi';
import {
  applyOptionOverride,
  buildChangedOptions,
  removeOptionOverrides,
} from './advancedOptionsState';

const boolOpt: LibOptionDefinition = {
  name: 'libCore_gv_dEBUGDebuggingEnabled',
  type: 'bool',
  default: false,
};

const intOpt: LibOptionDefinition = {
  name: 'libCore_gv_sYSHeroStartLevel',
  type: 'int',
  default: 1,
};

describe('advancedOptionsState', () => {
  it('stores only non-default overrides and removes keys reverted to default', () => {
    let overrides = applyOptionOverride({}, boolOpt, true);
    expect(overrides).toEqual({ [boolOpt.name]: true });

    // Setting the same value again returns the exact same object reference
    expect(applyOptionOverride(overrides, boolOpt, true)).toBe(overrides);

    overrides = applyOptionOverride(overrides, intOpt, 10);
    expect(overrides).toEqual({ [boolOpt.name]: true, [intOpt.name]: 10 });

    // Reverting to default deletes the key
    overrides = applyOptionOverride(overrides, boolOpt, false);
    expect(overrides).toEqual({ [intOpt.name]: 10 });
  });

  it('removes a library subset of overrides and builds changed details in O(K)', () => {
    const index = new Map<string, LibOptionDefinition>([
      [boolOpt.name, boolOpt],
      [intOpt.name, intOpt],
    ]);
    const overrides = { [boolOpt.name]: true, [intOpt.name]: 20 };

    expect(buildChangedOptions(overrides, index)).toEqual([
      { name: boolOpt.name, type: 'bool', default: false, value: true },
      { name: intOpt.name, type: 'int', default: 1, value: 20 },
    ]);

    const afterReset = removeOptionOverrides(overrides, [boolOpt.name]);
    expect(afterReset).toEqual({ [intOpt.name]: 20 });
  });
});

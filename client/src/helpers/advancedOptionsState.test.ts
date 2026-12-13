import { describe, expect, it } from 'vite-plus/test';
import type { LibOptionDefinition, LibSection } from '../hooks/useApi';
import {
  applyOptionOverride,
  buildChangedOptions,
  filterLibraryList,
  filterLibSections,
  getAllLibraries,
  getLibraryKey,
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

  it('filters sections by search query, type, and selected libraries, and searches library list', () => {
    const sections: LibSection[] = [
      {
        title: 'Core',
        lib: 'heroesdata.stormmod',
        libraries: [
          {
            title: 'Heroes',
            lib: 'libCore',
            options: [
              boolOpt,
              intOpt,
              { name: 'libCore_gv_cOLORPlayerColor', type: 'color', default: '#000000' },
            ],
          },
          {
            title: 'AI',
            lib: 'libAIAI',
            options: [{ name: 'libAIAI_gv_aIMoveAbil', type: 'abilcmd', default: 'move,0' }],
          },
        ],
      },
      {
        title: 'Heroes',
        lib: 'heromods/*.stormmod',
        libraries: [
          {
            title: 'Tracer',
            lib: 'libHTRC',
            options: [{ name: 'libHTRC_gv_recallTime', type: 'fixed', default: 3 }],
          },
        ],
      },
    ];

    const allLibs = getAllLibraries(sections);
    expect(allLibs).toHaveLength(3);
    expect(filterLibraryList(allLibs, 'tracer').map((l) => l.lib)).toEqual(['libHTRC']);
    expect(filterLibraryList(allLibs, 'libaiai').map((l) => l.lib)).toEqual(['libAIAI']);

    // Filter by type only
    const colorOnly = filterLibSections(sections, {
      query: '',
      selectedTypes: new Set(['color']),
      selectedLibraries: new Set(),
    });
    expect(colorOnly).toHaveLength(1);
    expect(colorOnly[0].libraries).toHaveLength(1);
    expect(colorOnly[0].libraries[0].options.map((o) => o.name)).toEqual([
      'libCore_gv_cOLORPlayerColor',
    ]);

    // Filter by library checkbox + search query
    const aiKey = getLibraryKey('heroesdata.stormmod', 'libAIAI');
    const coreKey = getLibraryKey('heroesdata.stormmod', 'libCore');
    const combined = filterLibSections(sections, {
      query: 'debug',
      selectedTypes: new Set(),
      selectedLibraries: new Set([aiKey, coreKey]),
    });
    expect(combined).toHaveLength(1);
    expect(combined[0].libraries.map((l) => l.lib)).toEqual(['libCore']);
    expect(combined[0].libraries[0].options.map((o) => o.name)).toEqual([
      'libCore_gv_dEBUGDebuggingEnabled',
    ]);
  });
});

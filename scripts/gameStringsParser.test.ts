import { describe, expect, it } from 'vite-plus/test';
import {
  getLocaleForGameStringsPath,
  mergeGameStringsFiles,
  parseGameStringsContent,
  SUPPORTED_GAME_STRING_LOCALES,
} from './gameStringsParser.ts';

describe('gameStringsParser', () => {
  it('extracts supported locales from CASC paths case-insensitively', () => {
    expect(
      getLocaleForGameStringsPath('mods/core.stormmod/enUS.StormData/LocalizedData/GameStrings.txt'),
    ).toBe('enus');
    expect(
      getLocaleForGameStringsPath(
        'mods\\heroesdata.stormmod\\zhCN.StormData\\LocalizedData\\GameStrings.txt',
      ),
    ).toBe('zhcn');
    expect(
      getLocaleForGameStringsPath('mods/core.stormmod/base.stormdata/localizeddata/gamestrings.txt'),
    ).toBeNull();
    expect(
      getLocaleForGameStringsPath('mods/core.stormmod/enus.stormdata/localizeddata/other.txt'),
    ).toBeNull();
  });

  it('parses BOM-prefixed GameStrings content and ignores invalid lines', () => {
    const parsed = parseGameStringsContent(
      '\uFEFFDocInfo/Name=Battlefield\r\nInvalidLine\r\n=NoKey\r\nKey/With=Equals=Sign\r\n',
    );
    expect(parsed).toEqual([
      ['DocInfo/Name', 'Battlefield'],
      ['Key/With', 'Equals=Sign'],
    ]);
  });

  it('merges files per locale preserving distinct values for the same key and deduplicating exact pairs', () => {
    const merged = mergeGameStringsFiles([
      {
        filePath: 'mods/heromods/abathur.stormmod/enus.stormdata/localizeddata/gamestrings.txt',
        content: 'Shared/Key=FromHeroMod\nAbathur/Name=Abathur\n',
      },
      {
        filePath: 'mods/core.stormmod/enus.stormdata/localizeddata/gamestrings.txt',
        content: 'Shared/Key=FromCore\nShared/Key=FromHeroMod\nCore/Key=CoreVal\n',
      },
      {
        filePath: 'mods/heroesdata.stormmod/dede.stormdata/localizeddata/gamestrings.txt',
        content: 'DocInfo/Name=Schlachtfeld\n',
      },
    ]);

    expect(Object.keys(merged).sort()).toEqual([...SUPPORTED_GAME_STRING_LOCALES].sort());
    expect(merged.enus).toBe(
      'Abathur/Name=Abathur\nCore/Key=CoreVal\nShared/Key=FromCore\nShared/Key=FromHeroMod\n',
    );
    expect(merged.dede).toBe('DocInfo/Name=Schlachtfeld\n');
    expect(merged.zhcn).toBe('');
  });
});

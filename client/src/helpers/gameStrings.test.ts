import { describe, expect, it } from 'vite-plus/test';
import {
  countGameStringLines,
  findMatchingGameStringEntries,
  findMatchingGameStringValues,
  getGameStringCompletionContext,
  parseGameStringCatalog,
  validateGameStrings,
} from './gameStrings';

describe('client gameStrings helpers', () => {
  it('validates game string lines and allows blank or whitespace-only lines', () => {
    expect(
      validateGameStrings(
        'DocInfo/Name=Hello\n   \n\nLoadingScreen/Title=<s val="Bold">你好</s>\n',
      ),
    ).toEqual([]);

    const errors = validateGameStrings(
      'Valid/Key=OK\nMissingEquals\n=EmptyKey\nÜmlaut/Key=Value',
    );
    expect(errors).toHaveLength(3);
    expect(errors[0].lineNumber).toBe(2);
    expect(errors[1].lineNumber).toBe(3);
    expect(errors[2].lineNumber).toBe(4);
  });

  it('counts non-empty lines across locales', () => {
    expect(
      countGameStringLines({
        enus: ['A=1', '   ', 'B=2'],
        zhcn: ['C=3'],
        dede: [''],
      }),
    ).toBe(3);
  });

  it('parses catalog with multiple distinct values per key and provides key/value completion matches', () => {
    const catalog = parseGameStringCatalog(
      'Abil/Name/NovaSnipe=Snipe\nDocInfo/Name=Battlefield of Eternity\nDocInfo/Name=Cursed Hollow\nDocInfo/Name=Cursed Hollow\nLoadingScreen/Title=Title\n',
    );

    expect(getGameStringCompletionContext('DocInfo/')).toEqual({
      kind: 'key',
      prefix: 'DocInfo/',
    });
    expect(getGameStringCompletionContext('DocInfo/Name=My ')).toEqual({
      kind: 'value',
      key: 'DocInfo/Name',
      prefix: 'My ',
    });

    const matches = findMatchingGameStringEntries(catalog, 'doc', 10);
    expect(matches.map((m) => `${m.key}=${m.value}`)).toEqual([
      'DocInfo/Name=Battlefield of Eternity',
      'DocInfo/Name=Cursed Hollow',
    ]);

    expect(findMatchingGameStringValues(catalog, 'DocInfo/Name', '', 10)).toEqual([
      'Battlefield of Eternity',
      'Cursed Hollow',
    ]);
    expect(findMatchingGameStringValues(catalog, 'DocInfo/Name', 'cursed', 10)).toEqual([
      'Cursed Hollow',
    ]);

    const substringMatches = findMatchingGameStringEntries(catalog, 'snipe', 10);
    expect(substringMatches.map((m) => m.key)).toEqual(['Abil/Name/NovaSnipe']);
    expect(catalog.byKey.get('LoadingScreen/Title')).toEqual(['Title']);
  });

  it('matches entries by value text and ranks key matches first', () => {
    const catalog = parseGameStringCatalog(
      'Abil/Name/XalatathVoidStep=Void Step (W)\nAbil/Name/VoidStepper=Something\nAbil/Name/Other=Blink (E)\n',
    );

    expect(findMatchingGameStringEntries(catalog, '(W)', 10).map((m) => m.key)).toEqual([
      'Abil/Name/XalatathVoidStep',
    ]);
    expect(findMatchingGameStringEntries(catalog, 'void step', 10).map((m) => m.key)).toEqual([
      'Abil/Name/XalatathVoidStep',
    ]);
    expect(findMatchingGameStringEntries(catalog, 'voidstep', 10).map((m) => m.key)).toEqual([
      'Abil/Name/XalatathVoidStep',
      'Abil/Name/VoidStepper',
    ]);
  });
});

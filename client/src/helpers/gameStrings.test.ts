import { describe, expect, it } from 'vite-plus/test';
import { countGameStringLines, validateGameStrings } from './gameStrings';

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
});

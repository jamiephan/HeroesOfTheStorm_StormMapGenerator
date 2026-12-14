import { describe, expect, it } from 'vite-plus/test';
import BuildXMLTemplate from './BuildXMLTemplate';

describe('BuildXMLTemplate', () => {
  it('wraps string content in a Catalog with author attribution', () => {
    const result = BuildXMLTemplate({
      name: 'Hero Damage Mod',
      author: 'jamiephan',
      content: '<CUnit id="HeroTracer">\n  <LifeMax value="9999"/>\n</CUnit>',
    });

    expect(result).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(result).toContain(
      'xsi:noNamespaceSchemaLocation="https://raw.githubusercontent.com/jamiephan/HeroesOfTheStorm_Gamedata/master/xsd/latest.xsd"',
    );
    expect(result).toContain(
      '<!-- Special Thanks to jamiephan for providing this example: Hero Damage Mod -->',
    );
    expect(result).toContain('  <CUnit id="HeroTracer">\n    <LifeMax value="9999"/>\n  </CUnit>');
    expect(result.trimEnd().endsWith('</Catalog>')).toBe(true);
  });

  it('uses a generic example comment when author is omitted and supports array content', () => {
    const result = BuildXMLTemplate({
      name: 'Empty Catalog',
      content: ['<!-- line 1 -->', '<!-- line 2 -->'],
    });

    expect(result).toContain('  <!-- Example: Empty Catalog -->');
    expect(result).not.toContain('Special Thanks');
    expect(result).toContain('  <!-- line 1 -->\n  <!-- line 2 -->');
  });
});

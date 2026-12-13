import { describe, expect, it } from 'vite-plus/test';
import { parseChangelog, parseInlineMarkdown } from './parseChangelog';

describe('parseChangelog', () => {
  it('parses release-please formatted releases with subsections, compare links, and dates', () => {
    const md = `# Changelog

## [5.1.0](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/compare/v5.0.0...v5.1.0) (2026-12-13)

### Features

* add XSD autocomplete to XML editor ([#12](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/issues/12))

### Bug Fixes

* fix \`DocumentHeader\` patching on Windows

## 5.0.0

* Migrated project to Vite+ and TypeScript 7
`;

    const releases = parseChangelog(md);
    expect(releases).toHaveLength(2);
    expect(releases[0]).toEqual({
      version: '5.1.0',
      url: 'https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/compare/v5.0.0...v5.1.0',
      date: '2026-12-13',
      sections: [
        {
          heading: 'Features',
          items: [
            'add XSD autocomplete to XML editor ([#12](https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator/issues/12))',
          ],
        },
        {
          heading: 'Bug Fixes',
          items: ['fix `DocumentHeader` patching on Windows'],
        },
      ],
    });
    expect(releases[1]).toEqual({
      version: '5.0.0',
      url: undefined,
      date: undefined,
      sections: [
        {
          heading: null,
          items: ['Migrated project to Vite+ and TypeScript 7'],
        },
      ],
    });
  });

  it('rejects non-http(s) links in inline markdown', () => {
    const tokens = parseInlineMarkdown(
      'See **bold**, `code`, [safe](https://example.com), and [bad](javascript:alert(1))',
    );
    expect(tokens).toEqual([
      { type: 'text', value: 'See ' },
      { type: 'bold', value: 'bold' },
      { type: 'text', value: ', ' },
      { type: 'code', value: 'code' },
      { type: 'text', value: ', ' },
      { type: 'link', label: 'safe', href: 'https://example.com' },
      { type: 'text', value: ', and ' },
      { type: 'text', value: 'bad' },
    ]);
  });
});

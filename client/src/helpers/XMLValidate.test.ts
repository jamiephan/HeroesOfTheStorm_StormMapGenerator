import { describe, expect, it } from 'vite-plus/test';
import validateXML from './XMLValidate';

describe('XMLValidate', () => {
  it('accepts valid single-root Catalog XML', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Catalog>
  <CUnit id="HeroTracer">
    <LifeMax value="1500" />
  </CUnit>
</Catalog>`;

    expect(validateXML(xml)).toEqual({ error: false, message: null });
  });

  it('rejects unclosed or mismatched XML tags with an error message', () => {
    const xml = '<Catalog><CUnit id="HeroTracer"></Catalog>';
    const result = validateXML(xml);

    expect(result.error).toBe(true);
    expect(result.message).toBeTruthy();
  });

  it('rejects XML with multiple root elements', () => {
    const xml = '<Catalog /><Catalog />';
    const result = validateXML(xml);

    expect(result.error).toBe(true);
    expect(result.message).toBeTruthy();
  });
});

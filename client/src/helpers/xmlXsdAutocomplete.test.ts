import { describe, expect, it } from 'vite-plus/test';
import { extractXsdSchemaUrl, getXmlCompletionContext, parseXsdSchema } from './xmlXsdAutocomplete';

const SAMPLE_XSD = `<?xml version="1.0" encoding="UTF-8"?>
<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema" elementFormDefault="qualified">
  <xs:element name="Catalog">
    <xs:complexType mixed="true">
      <xs:choice minOccurs="0" maxOccurs="unbounded">
        <xs:element ref="CUnit"/>
        <xs:element ref="CEffectDamage"/>
      </xs:choice>
    </xs:complexType>
  </xs:element>
  <xs:element name="CUnit">
    <xs:complexType>
      <xs:sequence>
        <xs:element ref="Speed" minOccurs="0"/>
        <xs:element ref="LifeMax" minOccurs="0"/>
      </xs:sequence>
      <xs:attribute name="id" use="required" type="xs:NCName"/>
      <xs:attribute name="parent" type="xs:NCName"/>
      <xs:attribute name="default" type="xs:boolean"/>
    </xs:complexType>
  </xs:element>
  <xs:element name="Speed">
    <xs:complexType>
      <xs:attribute name="value" use="required" type="xs:decimal"/>
    </xs:complexType>
  </xs:element>
  <xs:complexType name="Quantity">
    <xs:sequence>
      <xs:element ref="Speed"/>
    </xs:sequence>
    <xs:attribute name="baseAttr" type="xs:integer"/>
  </xs:complexType>
  <xs:element name="LifeMax">
    <xs:complexType>
      <xs:complexContent>
        <xs:extension base="Quantity">
          <xs:attribute name="value" use="required" type="xs:decimal"/>
        </xs:extension>
      </xs:complexContent>
    </xs:complexType>
  </xs:element>
</xs:schema>`;

describe('xmlXsdAutocomplete', () => {
  it('extracts xsi:noNamespaceSchemaLocation URL from XML', () => {
    const xml =
      '<Catalog xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="https://raw.githubusercontent.com/jamiephan/HeroesOfTheStorm_Gamedata/master/xsd/latest.xsd">';
    expect(extractXsdSchemaUrl(xml)).toBe(
      'https://raw.githubusercontent.com/jamiephan/HeroesOfTheStorm_Gamedata/master/xsd/latest.xsd',
    );
    expect(extractXsdSchemaUrl('<Catalog></Catalog>')).toBeNull();
  });

  it('parses XSD elements, attributes, and complexContent extensions', () => {
    const schema = parseXsdSchema(SAMPLE_XSD);
    expect(schema.rootElements).toContain('Catalog');

    const catalog = schema.elements.get('Catalog');
    expect(catalog?.children).toEqual(['CEffectDamage', 'CUnit']);

    const cunit = schema.elements.get('CUnit');
    expect(cunit?.children).toEqual(['LifeMax', 'Speed']);
    expect(cunit?.attributes.map((a) => `${a.name}:${a.required}`)).toEqual([
      'id:true',
      'default:false',
      'parent:false',
    ]);

    const lifeMax = schema.elements.get('LifeMax');
    expect(lifeMax?.children).toEqual(['Speed']);
    expect(lifeMax?.attributes.map((a) => a.name)).toEqual(['value', 'baseAttr']);
  });

  it('detects open-tag, close-tag, attribute-name, and attribute-value cursor contexts', () => {
    expect(getXmlCompletionContext('<Catalog><CU')).toEqual({
      kind: 'open-tag',
      parentTag: 'Catalog',
      prefix: 'CU',
    });

    expect(getXmlCompletionContext('<Catalog><CUnit id="Raynor"><Speed value="5"/></')).toEqual({
      kind: 'close-tag',
      tagName: 'CUnit',
      prefix: '',
    });

    const attrCtx = getXmlCompletionContext('<Catalog><CUnit id="Raynor" par');
    expect(attrCtx).toEqual({
      kind: 'attribute-name',
      tagName: 'CUnit',
      prefix: 'par',
      existingAttrs: new Set(['id']),
    });

    expect(getXmlCompletionContext('<Catalog><CUnit id="Raynor" default="tr')).toEqual({
      kind: 'attribute-value',
      tagName: 'CUnit',
      attrName: 'default',
      prefix: 'tr',
    });

    expect(getXmlCompletionContext('<Catalog><!-- <CUn')).toEqual({ kind: 'none' });
  });
});

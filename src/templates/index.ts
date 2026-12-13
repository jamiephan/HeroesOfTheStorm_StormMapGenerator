import dehakaSpawnBrushXml from './xml/kurumistella/dehaka-spawn-brush.xml' with { type: 'text' };
import emptyXml from './xml/jamiephan/empty.xml' with { type: 'text' };
import everyHeroArmorXml from './xml/jamiephan/every-hero-permanent-minus-9999-armor.xml' with { type: 'text' };
import maievInsaneQXml from './xml/jamiephan/maiev-insane-q.xml' with { type: 'text' };
import preReworkSupportTassadarXml from './xml/jamiephan/pre-rework-support-tassadar.xml' with { type: 'text' };
import rehgarAoeLightningShieldXml from './xml/jamiephan/rehgar-aoe-lightning-shield.xml' with { type: 'text' };

export interface XMLTemplateDefinition {
  name: string;
  author: string;
  content: string;
}

const normalizeXml = (raw: string): string => raw.replaceAll('\r\n', '\n').trimEnd();

const xml: XMLTemplateDefinition[] = [
  {
    name: 'Empty XML File',
    author: 'jamiephan',
    content: normalizeXml(emptyXml),
  },
  {
    name: 'Maiev Insane Q damage + no cooldown',
    author: 'jamiephan',
    content: normalizeXml(maievInsaneQXml),
  },
  {
    name: 'Rehgar with AoE Lightning Shield lv20 Talent',
    author: 'jamiephan',
    content: normalizeXml(rehgarAoeLightningShieldXml),
  },
  {
    name: 'Every Hero with a Permanent -9999 armor',
    author: 'jamiephan',
    content: normalizeXml(everyHeroArmorXml),
  },
  {
    name: 'Dehaka with Spawn Brush ability',
    author: 'kurumistella',
    content: normalizeXml(dehakaSpawnBrushXml),
  },
  {
    name: 'Pre-rework Support Tassadar',
    author: 'jamiephan',
    content: normalizeXml(preReworkSupportTassadarXml),
  },
];

const templates: { xml: XMLTemplateDefinition[] } = {
  xml,
};

export default templates;

import xml from './xml.json' with { type: 'json' };

export interface XMLTemplateDefinition {
  name: string;
  author?: string;
  content: string | string[];
}

const templates: { xml: XMLTemplateDefinition[] } = {
  xml: xml as XMLTemplateDefinition[],
};

export default templates;

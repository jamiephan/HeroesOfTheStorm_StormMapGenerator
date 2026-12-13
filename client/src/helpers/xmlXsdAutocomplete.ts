export const DEFAULT_XSD_URL =
  'https://raw.githubusercontent.com/jamiephan/HeroesOfTheStorm_Gamedata/master/xsd/latest.xsd';

export interface XsdAttributeDef {
  name: string;
  type?: string;
  required: boolean;
  values?: string[];
}

export interface XsdElementDef {
  name: string;
  children: string[];
  attributes: XsdAttributeDef[];
}

export interface XsdSchema {
  elements: Map<string, XsdElementDef>;
  rootElements: string[];
}

export type XmlCompletionContext =
  | { kind: 'none' }
  | { kind: 'open-tag'; parentTag: string | null; prefix: string }
  | { kind: 'close-tag'; tagName: string; prefix: string }
  | { kind: 'attribute-name'; tagName: string; prefix: string; existingAttrs: Set<string> }
  | { kind: 'attribute-value'; tagName: string; attrName: string; prefix: string };

const SCHEMA_LOCATION_RE =
  /\b(?:[A-Za-z0-9_-]+:)?noNamespaceSchemaLocation\s*=\s*(?:"([^"]+)"|'([^']+)')/;

export function extractXsdSchemaUrl(xmlText: string): string | null {
  const match = SCHEMA_LOCATION_RE.exec(xmlText);
  const rawUrl = (match?.[1] ?? match?.[2] ?? '').trim();
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

interface MutableTypeDef {
  children: Set<string>;
  attributes: Map<string, XsdAttributeDef>;
  extendsBase?: string;
}

const createMutableType = (): MutableTypeDef => ({
  children: new Set<string>(),
  attributes: new Map<string, XsdAttributeDef>(),
});

const ATTR_PAIR_RE = /([A-Za-z0-9_.:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

function parseTagAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const match of rawAttrs.matchAll(ATTR_PAIR_RE)) {
    attrs[match[1]] = match[2] ?? match[3] ?? '';
  }
  return attrs;
}

const stripNsPrefix = (name: string): string => {
  const colonIdx = name.indexOf(':');
  return colonIdx === -1 ? name : name.slice(colonIdx + 1);
};

interface ParserFrame {
  tag: string;
  target?: MutableTypeDef;
  attr?: XsdAttributeDef;
  simpleTypeName?: string;
}

export function parseXsdSchema(xsdText: string): XsdSchema {
  const cleaned = xsdText.replace(/<!--[\s\S]*?-->/g, '').replace(/<\?[\s\S]*?\?>/g, '');

  const elementTypes = new Map<string, MutableTypeDef>();
  const namedComplexTypes = new Map<string, MutableTypeDef>();
  const namedSimpleTypes = new Map<string, string[]>();
  const rootElements: string[] = [];

  const getOrCreateElement = (name: string): MutableTypeDef => {
    let existing = elementTypes.get(name);
    if (!existing) {
      existing = createMutableType();
      elementTypes.set(name, existing);
    }
    return existing;
  };

  const stack: ParserFrame[] = [];
  const currentTarget = (): MutableTypeDef | undefined => {
    for (let i = stack.length - 1; i >= 0; i--) {
      if (stack[i].target) return stack[i].target;
    }
    return undefined;
  };

  const tagRe = /<(\/?)([A-Za-z0-9_.:-]+)([^>]*?)(\/?)>/g;
  for (const match of cleaned.matchAll(tagRe)) {
    const isClosing = match[1] === '/';
    const localTag = stripNsPrefix(match[2]);
    const rawAttrs = match[3] ?? '';
    const isSelfClosing = match[4] === '/';

    if (isClosing) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag === localTag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    const attrs = parseTagAttributes(rawAttrs);
    const parentFrame = stack.at(-1);
    const frame: ParserFrame = { tag: localTag };

    if (localTag === 'element') {
      const parentTarget = currentTarget();
      if (attrs.ref) {
        parentTarget?.children.add(attrs.ref);
      } else if (attrs.name) {
        const elDef = getOrCreateElement(attrs.name);
        if (parentFrame?.tag === 'schema') {
          rootElements.push(attrs.name);
        } else {
          parentTarget?.children.add(attrs.name);
        }
        if (attrs.type) {
          elDef.extendsBase = stripNsPrefix(attrs.type);
        }
        frame.target = elDef;
      }
    } else if (localTag === 'complexType' && attrs.name) {
      let ct = namedComplexTypes.get(attrs.name);
      if (!ct) {
        ct = createMutableType();
        namedComplexTypes.set(attrs.name, ct);
      }
      frame.target = ct;
    } else if (localTag === 'simpleType' && attrs.name) {
      if (!namedSimpleTypes.has(attrs.name)) {
        namedSimpleTypes.set(attrs.name, []);
      }
      frame.simpleTypeName = attrs.name;
    } else if (localTag === 'extension' && attrs.base) {
      const target = currentTarget();
      if (target) {
        target.extendsBase = stripNsPrefix(attrs.base);
      }
    } else if (localTag === 'attribute' && attrs.name) {
      const target = currentTarget();
      if (target) {
        const attrDef: XsdAttributeDef = {
          name: attrs.name,
          type: attrs.type,
          required: attrs.use === 'required',
        };
        target.attributes.set(attrs.name, attrDef);
        frame.attr = attrDef;
      }
    } else if (localTag === 'enumeration' && attrs.value !== undefined) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].attr) {
          const attr = stack[i].attr;
          if (attr) {
            attr.values ??= [];
            attr.values.push(attrs.value);
          }
          break;
        }
        if (stack[i].simpleTypeName) {
          const list = namedSimpleTypes.get(stack[i].simpleTypeName ?? '');
          list?.push(attrs.value);
          break;
        }
      }
    }

    if (!isSelfClosing) {
      stack.push(frame);
    }
  }

  const resolveType = (
    def: MutableTypeDef,
    visited = new Set<string>(),
  ): { children: Set<string>; attributes: Map<string, XsdAttributeDef> } => {
    const children = new Set(def.children);
    const attributes = new Map(def.attributes);

    if (def.extendsBase && !visited.has(def.extendsBase)) {
      visited.add(def.extendsBase);
      const baseType = namedComplexTypes.get(def.extendsBase);
      if (baseType) {
        const resolvedBase = resolveType(baseType, visited);
        for (const child of resolvedBase.children) children.add(child);
        for (const [attrName, attrDef] of resolvedBase.attributes) {
          if (!attributes.has(attrName)) {
            attributes.set(attrName, attrDef);
          }
        }
      }
    }

    return { children, attributes };
  };

  const elements = new Map<string, XsdElementDef>();
  for (const [name, rawDef] of elementTypes) {
    const resolved = resolveType(rawDef);
    const attributes = [...resolved.attributes.values()]
      .map((attr) => {
        if (!attr.values && attr.type) {
          const enumValues = namedSimpleTypes.get(stripNsPrefix(attr.type));
          if (enumValues && enumValues.length > 0) {
            return { ...attr, values: [...enumValues] };
          }
        }
        return attr;
      })
      .sort((a, b) => {
        if (a.required !== b.required) return a.required ? -1 : 1;
        return a.name.localeCompare(b.name);
      });

    elements.set(name, {
      name,
      children: [...resolved.children].sort((a, b) => a.localeCompare(b)),
      attributes,
    });
  }

  return { elements, rootElements };
}

export function getXmlCompletionContext(textBeforeCursor: string): XmlCompletionContext {
  // Check if cursor is inside an unclosed comment, CDATA, or processing instruction
  const lastCommentStart = textBeforeCursor.lastIndexOf('<!--');
  const lastCommentEnd = textBeforeCursor.lastIndexOf('-->');
  if (lastCommentStart > lastCommentEnd) return { kind: 'none' };

  const lastCdataStart = textBeforeCursor.lastIndexOf('<![CDATA[');
  const lastCdataEnd = textBeforeCursor.lastIndexOf(']]>');
  if (lastCdataStart > lastCdataEnd) return { kind: 'none' };

  const lastPiStart = textBeforeCursor.lastIndexOf('<?');
  const lastPiEnd = textBeforeCursor.lastIndexOf('?>');
  if (lastPiStart > lastPiEnd) return { kind: 'none' };

  const cleaned = textBeforeCursor
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
    .replace(/<\?[\s\S]*?\?>/g, '');

  const lastLt = cleaned.lastIndexOf('<');
  const lastGt = cleaned.lastIndexOf('>');
  if (lastLt === -1 || lastLt < lastGt) {
    return { kind: 'none' };
  }

  const beforeOpenFragment = cleaned.slice(0, lastLt);
  const openStack: string[] = [];
  const completeTagRe = /<(\/?)([A-Za-z0-9_.:-]+)(?:\s[^<>]*?)?(\/?)>/g;
  for (const match of beforeOpenFragment.matchAll(completeTagRe)) {
    const isClosing = match[1] === '/';
    const tagName = match[2];
    const isSelfClosing = match[3] === '/';
    if (isSelfClosing) continue;
    if (isClosing) {
      for (let i = openStack.length - 1; i >= 0; i--) {
        if (openStack[i] === tagName) {
          openStack.length = i;
          break;
        }
      }
    } else {
      openStack.push(tagName);
    }
  }

  const fragment = cleaned.slice(lastLt);

  const closeTagMatch = /^<\/([A-Za-z0-9_.:-]*)$/.exec(fragment);
  if (closeTagMatch) {
    const currentOpen = openStack.at(-1);
    if (!currentOpen) return { kind: 'none' };
    return {
      kind: 'close-tag',
      tagName: currentOpen,
      prefix: closeTagMatch[1],
    };
  }

  const openTagMatch = /^<([A-Za-z0-9_.:-]*)$/.exec(fragment);
  if (openTagMatch) {
    return {
      kind: 'open-tag',
      parentTag: openStack.at(-1) ?? null,
      prefix: openTagMatch[1],
    };
  }

  const insideTagMatch = /^<([A-Za-z0-9_.:-]+)\s+([\s\S]*)$/.exec(fragment);
  if (!insideTagMatch) {
    return { kind: 'none' };
  }

  const tagName = insideTagMatch[1];
  const attrSection = insideTagMatch[2];
  const existingAttrs = new Set<string>();

  // Scan attributes left-to-right to detect whether cursor is inside an attribute value or name
  let i = 0;
  while (i < attrSection.length) {
    while (i < attrSection.length && /\s/.test(attrSection[i])) i++;
    if (i >= attrSection.length) {
      return { kind: 'attribute-name', tagName, prefix: '', existingAttrs };
    }

    const nameStart = i;
    while (i < attrSection.length && /[A-Za-z0-9_.:-]/.test(attrSection[i])) i++;
    const attrName = attrSection.slice(nameStart, i);

    if (i >= attrSection.length) {
      return { kind: 'attribute-name', tagName, prefix: attrName, existingAttrs };
    }

    while (i < attrSection.length && /\s/.test(attrSection[i])) i++;
    if (attrSection[i] !== '=') {
      if (attrName) existingAttrs.add(attrName);
      continue;
    }
    i++; // consume '='

    while (i < attrSection.length && /\s/.test(attrSection[i])) i++;
    if (i >= attrSection.length) {
      return { kind: 'none' };
    }

    const quote = attrSection[i];
    if (quote !== '"' && quote !== "'") {
      return { kind: 'none' };
    }
    i++; // consume opening quote

    const valueStart = i;
    const closeQuoteIdx = attrSection.indexOf(quote, i);
    if (closeQuoteIdx === -1) {
      return {
        kind: 'attribute-value',
        tagName,
        attrName,
        prefix: attrSection.slice(valueStart),
      };
    }

    if (attrName) existingAttrs.add(attrName);
    i = closeQuoteIdx + 1;
  }

  return { kind: 'attribute-name', tagName, prefix: '', existingAttrs };
}

const schemaCache = new Map<string, Promise<XsdSchema>>();

export function loadXsdSchema(url: string): Promise<XsdSchema> {
  const cached = schemaCache.get(url);
  if (cached) return cached;

  const promise = fetch(url)
    .then((res) => {
      if (!res.ok) {
        throw new Error(`Failed to fetch XSD schema (${res.status}): ${url}`);
      }
      return res.text();
    })
    .then((text) => parseXsdSchema(text))
    .catch((err) => {
      schemaCache.delete(url);
      throw err;
    });

  schemaCache.set(url, promise);
  return promise;
}

export interface ChangelogSection {
  heading: string | null;
  items: string[];
}

export interface ChangelogRelease {
  version: string;
  url?: string;
  date?: string;
  sections: ChangelogSection[];
}

export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'link'; label: string; href: string };

const RELEASE_HEADING_RE = /^##\s+(?:\[([^\]]+)\]\(([^)]+)\)|([^\s(]+))(?:\s+\(([^)]+)\))?/;
const SECTION_HEADING_RE = /^###\s+(.+)$/;
const BULLET_ITEM_RE = /^\s*[*-]\s+(.+)$/;

const isSafeHttpUrl = (href: string): boolean => {
  try {
    const parsed = new URL(href);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export function parseChangelog(markdown: string): ChangelogRelease[] {
  const releases: ChangelogRelease[] = [];
  let currentRelease: ChangelogRelease | null = null;
  let currentSection: ChangelogSection | null = null;

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trimEnd();

    const releaseMatch = RELEASE_HEADING_RE.exec(line);
    if (releaseMatch) {
      const version = (releaseMatch[1] ?? releaseMatch[3] ?? '').trim();
      const url = releaseMatch[2] && isSafeHttpUrl(releaseMatch[2]) ? releaseMatch[2] : undefined;
      const date = releaseMatch[4]?.trim();
      currentRelease = {
        version,
        url,
        date,
        sections: [],
      };
      currentSection = null;
      releases.push(currentRelease);
      continue;
    }

    if (!currentRelease) continue;

    const sectionMatch = SECTION_HEADING_RE.exec(line);
    if (sectionMatch) {
      currentSection = {
        heading: sectionMatch[1].trim(),
        items: [],
      };
      currentRelease.sections.push(currentSection);
      continue;
    }

    const bulletMatch = BULLET_ITEM_RE.exec(line);
    if (bulletMatch) {
      if (!currentSection) {
        currentSection = { heading: null, items: [] };
        currentRelease.sections.push(currentSection);
      }
      currentSection.items.push(bulletMatch[1].trim());
    }
  }

  return releases;
}

const INLINE_TOKEN_RE = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(((?:[^()]+|\([^()]*\))+)\)/g;

export function parseInlineMarkdown(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE_TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, index) });
    }

    if (match[1] !== undefined) {
      tokens.push({ type: 'code', value: match[1] });
    } else if (match[2] !== undefined) {
      tokens.push({ type: 'bold', value: match[2] });
    } else if (match[3] !== undefined && match[4] !== undefined) {
      if (isSafeHttpUrl(match[4])) {
        tokens.push({ type: 'link', label: match[3], href: match[4] });
      } else {
        tokens.push({ type: 'text', value: match[3] });
      }
    }

    lastIndex = index + match[0].length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

import fs from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import XMLBuilder from 'fast-xml-builder';
import { XMLParser } from 'fast-xml-parser';
import sanitize from 'sanitize-filename';
import { getLibOptionByName } from '../defaultSettings/index.js';
import { formatGalaxyOptionValue } from './galaxyFormat.js';
import {
  GAME_STRING_LOCALE_CANONICAL,
  type GameStringInput,
  type GameStringLocale,
  normalizeGameStrings,
} from './gameStrings.js';
import createLogger, { type Logger } from './Logger.js';
import MPQEditor from './MPQEditor.js';

export interface LocalModPath {
  name: string;
  path: string;
}

export interface XMLFileInput {
  name: string;
  content: string;
}

export interface LibOptionInput {
  name: string;
  value: boolean | number | string;
}

export interface GeneratedStormMap {
  filePath: string;
  sizeBytes: number;
  cleanup: () => Promise<void>;
}

interface GameDataXml {
  '?xml'?: { '@_version': string; '@_encoding': string };
  Includes: {
    Catalog: Array<{ '@_path': string }>;
  };
}

interface IncludesXml {
  '?xml'?: { '@_version': string; '@_encoding': string };
  Includes: {
    '@_id': string;
    Path: Array<{ '@_value': string }>;
  };
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  isArray: (tagName) => tagName === 'Catalog' || tagName === 'Path',
});

const xmlBuilder = new XMLBuilder({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  format: true,
  suppressEmptyNode: true,
});

const randId = (): number => Math.floor(100000 + Math.random() * 900000);

const findPathCaseInsensitive = (baseDir: string, ...segments: string[]): string | null => {
  let currentDir = baseDir;
  for (const segment of segments) {
    if (!fs.existsSync(currentDir)) {
      return null;
    }
    const entries = fs.readdirSync(currentDir);
    const match = entries.find((entry) => entry.toLowerCase() === segment.toLowerCase());
    if (!match) {
      return null;
    }
    currentDir = path.join(currentDir, match);
  }
  return currentDir;
};

export default class StormMapGenerator {
  private logger: Logger;
  private name: string;
  private localMapPath: string;
  private localModsPath: LocalModPath[];
  private msg: string;
  private libsOptions: LibOptionInput[];
  private gameString: Partial<Record<GameStringLocale, string[]>>;
  private XMLFiles: XMLFileInput[];
  private mpqEditor: MPQEditor;

  constructor(
    name: string,
    msg: string,
    localModsPath: LocalModPath[],
    localMapPath: string,
    XMLFiles: XMLFileInput[],
    libsOptions: LibOptionInput[],
    gameString: GameStringInput,
  ) {
    this.logger = createLogger(`Storm Map Generator (${name})`);
    this.logger.debug(
      `Generator Called: ${name}, ${msg}, ${localMapPath}, ${XMLFiles.length}, ${libsOptions.length}`,
    );
    this.name = name;
    this.localMapPath = localMapPath;
    this.localModsPath = localModsPath;
    this.msg = msg;
    this.libsOptions = libsOptions;
    this.gameString = normalizeGameStrings(gameString);
    this.XMLFiles = XMLFiles.map((f) => ({
      name: `${randId()}-${sanitize(f.name).replace(/ /g, '')}`,
      content: f.content,
    }));
    this.mpqEditor = new MPQEditor();
  }

  async generate(): Promise<GeneratedStormMap> {
    const workDir = await mkdtemp(path.join(os.tmpdir(), 'stormmap-'));
    const extractedDir = path.join(workDir, 'extracted');
    const outputMapPath = path.join(workDir, 'output.stormmap');
    let cleanedUp = false;

    const cleanup = async (): Promise<void> => {
      if (cleanedUp) return;
      cleanedUp = true;
      try {
        await rm(workDir, { recursive: true, force: true });
      } catch (cleanupErr: unknown) {
        this.logger.warn({ err: cleanupErr, workDir }, 'Failed to clean up map work directory');
      }
    };

    try {
      await mkdir(extractedDir, { recursive: true });
      this.logger.info(
        { localMapPath: this.localMapPath, extractedDir, workDir },
        'Extracting template map',
      );
      await this.mpqEditor.extractMPQ(this.localMapPath, extractedDir, '*');

      if (this.XMLFiles.length > 0) {
        this.logger.info('Patching XML Files');
        const modDirName = `${randId()}-StormMapGenerator`;
        const baseStormData =
          findPathCaseInsensitive(extractedDir, 'base.stormdata') ??
          path.join(extractedDir, 'base.stormdata');

        let gameDataXMLPath = findPathCaseInsensitive(baseStormData, 'gamedata.xml');
        await mkdir(path.join(baseStormData, modDirName), { recursive: true });

        let gameDataXMLContentParsed: GameDataXml = {
          '?xml': { '@_version': '1.0', '@_encoding': 'utf-8' },
          Includes: {
            Catalog: [],
          },
        };

        if (gameDataXMLPath) {
          const gameDataXMLContent = await readFile(gameDataXMLPath, { encoding: 'utf-8' });
          const parsed = xmlParser.parse(gameDataXMLContent) as Partial<GameDataXml>;
          if (parsed?.Includes?.Catalog && Array.isArray(parsed.Includes.Catalog)) {
            this.logger.debug('Has Gamedata.Includes.Catalog and its an array');
            gameDataXMLContentParsed = parsed as GameDataXml;
          }
        } else {
          gameDataXMLPath = path.join(baseStormData, 'gamedata.xml');
        }

        for (const f of this.XMLFiles) {
          await writeFile(path.join(baseStormData, modDirName, f.name), f.content, {
            encoding: 'utf-8',
          });
          gameDataXMLContentParsed.Includes.Catalog.push({
            '@_path': `${modDirName}/${f.name}`,
          });
        }

        const gameDataXMLContent = xmlBuilder.build(gameDataXMLContentParsed) as string;
        await writeFile(gameDataXMLPath, gameDataXMLContent, { encoding: 'utf-8' });
      }

      if (this.localModsPath.length > 0) {
        this.logger.info(`Patching StormMod Files, mods=${this.localModsPath.length}`);
        const stormmodDirName = `${randId()}-StormMods-StormMapGenerator`;
        const baseStormData =
          findPathCaseInsensitive(extractedDir, 'base.stormdata') ??
          path.join(extractedDir, 'base.stormdata');

        let includesXMLPath = findPathCaseInsensitive(baseStormData, 'includes.xml');
        await mkdir(path.join(baseStormData, stormmodDirName), { recursive: true });

        let includesXMLContentParsed: IncludesXml = {
          '?xml': { '@_version': '1.0', '@_encoding': 'utf-8' },
          Includes: {
            '@_id': 'Mods/HeroesData.StormMod',
            Path: [],
          },
        };

        if (includesXMLPath) {
          const includesXMLContent = await readFile(includesXMLPath, { encoding: 'utf-8' });
          const parsed = xmlParser.parse(includesXMLContent) as Partial<IncludesXml>;
          if (parsed?.Includes?.Path && Array.isArray(parsed.Includes.Path)) {
            this.logger.debug('Has Includes.Includes.Catalog and its an array');
            includesXMLContentParsed = parsed as IncludesXml;
          }
        } else {
          includesXMLPath = path.join(baseStormData, 'includes.xml');
        }

        for (const f of this.localModsPath) {
          const filename = `${randId()}-StormMods-${sanitize(f.name).replace(/ /g, '')}`;
          await copyFile(f.path, path.join(baseStormData, stormmodDirName, filename));
          includesXMLContentParsed.Includes.Path.push({
            '@_value': `${stormmodDirName}/${filename}`,
          });
        }

        const includesXMLContent = xmlBuilder.build(includesXMLContentParsed) as string;
        await writeFile(includesXMLPath, includesXMLContent, { encoding: 'utf-8' });
      }

      if (this.libsOptions.length > 0 || this.msg !== '') {
        this.logger.info('Patching MapScript File');
        const mapScriptFilePath = findPathCaseInsensitive(extractedDir, 'mapscript.galaxy');
        if (!mapScriptFilePath) {
          throw new Error('MapScript.galaxy not found in template map');
        }

        let mapScriptFileContent = await readFile(mapScriptFilePath, { encoding: 'utf-8' });
        const mapScriptInsertContentArr: string[] = [];

        for (const o of this.libsOptions) {
          const def = getLibOptionByName(o.name);
          const formatted = def
            ? formatGalaxyOptionValue(def.type, o.value)
            : typeof o.value === 'string'
              ? formatGalaxyOptionValue('string', o.value)
              : String(o.value);
          mapScriptInsertContentArr.push(`    ${o.name} = ${formatted};`);
        }

        if (this.msg !== '') {
          mapScriptInsertContentArr.push(
            `    UIDisplayMessage(PlayerGroupAll(), c_messageAreaDebug, ${formatGalaxyOptionValue('text', this.msg)});`,
          );
        }

        mapScriptFileContent = mapScriptFileContent.replace(
          '    InitLibs();',
          ['    InitLibs();', ...mapScriptInsertContentArr].join('\n'),
        );

        await writeFile(mapScriptFilePath, mapScriptFileContent, { encoding: 'utf-8' });
      }

      const gameStringEntries = Object.entries(this.gameString) as Array<
        [GameStringLocale, string[]]
      >;
      if (gameStringEntries.length > 0) {
        this.logger.info(
          { locales: gameStringEntries.map(([locale]) => locale) },
          'Patching GameStrings Files',
        );
        for (const [locale, lines] of gameStringEntries) {
          if (lines.length === 0) continue;
          const canonicalLocale = GAME_STRING_LOCALE_CANONICAL[locale];
          let gameStringContent = '';
          let gameStringsFilePath = findPathCaseInsensitive(
            extractedDir,
            `${locale}.stormdata`,
            'localizeddata',
            'gamestrings.txt',
          );
          if (gameStringsFilePath) {
            gameStringContent = await readFile(gameStringsFilePath, { encoding: 'utf-8' });
          } else {
            gameStringsFilePath = path.join(
              extractedDir,
              `${canonicalLocale}.StormData`,
              'LocalizedData',
              'GameStrings.txt',
            );
            await mkdir(path.dirname(gameStringsFilePath), { recursive: true });
          }

          const prefix =
            gameStringContent.length > 0 && !gameStringContent.endsWith('\n') ? '\n' : '';
          gameStringContent += `${prefix}${lines.join('\n')}`;
          await writeFile(gameStringsFilePath, gameStringContent, { encoding: 'utf-8' });
        }
      }

      this.logger.info('Patching Map Name');
      const mapDisplayName = this.name.replace(/\.stormmap/gi, '');
      const documentHeaderPath = findPathCaseInsensitive(extractedDir, 'documentheader');
      if (!documentHeaderPath) {
        throw new Error('DocumentHeader not found in template map');
      }

      const mapDisplayNameBytes = Buffer.from(mapDisplayName, 'utf-8');
      if (mapDisplayNameBytes.length > 255) {
        throw new Error('Map display name exceeds maximum length of 255 bytes');
      }

      let documentHeaderContent: Buffer = await readFile(documentHeaderPath);
      const docInfoMarker = Buffer.from('DocInfo/NameSUne');
      const markerIndex = documentHeaderContent.lastIndexOf(docInfoMarker);
      if (markerIndex === -1) {
        throw new Error('DocInfo/NameSUne marker not found in DocumentHeader');
      }
      // Skip the 2-byte length prefix so a 21-byte old name ([0x15, 0x00]) is not
      // mistaken for the terminator.
      const endMarker = Buffer.from([0x15, 0x00]);
      const endIndex = documentHeaderContent.indexOf(
        endMarker,
        markerIndex + docInfoMarker.length + 2,
      );
      if (endIndex === -1) {
        throw new Error('DocumentHeader name terminator not found');
      }
      const newEntry = Buffer.concat([
        docInfoMarker,
        Buffer.from([mapDisplayNameBytes.length, 0x00]),
        mapDisplayNameBytes,
      ]);
      documentHeaderContent = Buffer.concat([
        documentHeaderContent.subarray(0, markerIndex),
        newEntry,
        documentHeaderContent.subarray(endIndex),
      ]);

      await writeFile(documentHeaderPath, documentHeaderContent);

      this.logger.info({ outputMapPath }, 'Creating output map from empty.mpq');
      await copyFile(path.resolve('./bin/empty.mpq'), outputMapPath);
      this.logger.info({ outputMapPath, extractedDir }, 'Adding files to output map');
      await this.mpqEditor.createMPQ(outputMapPath, extractedDir);
      await rm(extractedDir, { recursive: true, force: true });
      const { size: sizeBytes } = await stat(outputMapPath);
      this.logger.info({ outputMapPath, sizeBytes }, 'Completed building map');

      return {
        filePath: outputMapPath,
        sizeBytes,
        cleanup,
      };
    } catch (e: unknown) {
      this.logger.error(
        { err: e, name: this.name, localMapPath: this.localMapPath, workDir },
        'StormMapGenerator failed',
      );
      await cleanup();
      throw e;
    }
  }

  async get(): Promise<Buffer> {
    const generated = await this.generate();
    try {
      return await readFile(generated.filePath);
    } finally {
      await generated.cleanup();
    }
  }
}

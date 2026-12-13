import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CascCdnDownload, CascCdnGetDefault, Storage } from '@jamiephan/casclib';
import {
  buildLibsData,
  type GalaxyFilePair,
  getSectionForPath,
  parseBuildId,
  parseCdnVersion,
} from './galaxyParser.ts';

const BUILD_ID_FILE = 'mods/core.stormmod/base.stormdata/buildid.txt';
const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIBS_JSON_PATH = path.join(PROJECT_ROOT, 'src', 'defaultSettings', 'libs.json');

function fetchCdnGameVersion(): string | null {
  const cdnUrl = CascCdnGetDefault();
  if (!cdnUrl) {
    return null;
  }
  const versionsBuf = CascCdnDownload(cdnUrl, 'hero', 'versions');
  if (!versionsBuf) {
    return null;
  }
  return parseCdnVersion(versionsBuf.toString('utf8'));
}

function readExistingBuild(): string | null {
  if (!fs.existsSync(LIBS_JSON_PATH)) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(LIBS_JSON_PATH, 'utf8'));
    if (
      parsed &&
      typeof parsed === 'object' &&
      'build' in parsed &&
      typeof (parsed as { build: unknown }).build === 'string'
    ) {
      return (parsed as { build: string }).build;
    }
  } catch {
    return null;
  }
  return null;
}

function writeGithubOutput(values: Record<string, string>): void {
  const outputPath = process.env.GITHUB_OUTPUT;
  if (!outputPath) {
    return;
  }
  const lines = Object.entries(values)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
  fs.appendFileSync(outputPath, `${lines}\n`, 'utf8');
}

function main(): void {
  const force = process.argv.includes('--force');
  const localInstallPath = process.env.HEROES_OF_THE_STORM_INSTALL_LOCATION;
  const customCacheDir = process.env.CASC_CACHE_DIR;
  const tempCacheDir = customCacheDir ?? path.join(os.tmpdir(), 'stormmap_generator_casc_cache');
  const shouldCleanCache = !localInstallPath && !customCacheDir;

  const existingBuild = readExistingBuild();
  let currentBuild: string | null = null;

  if (!localInstallPath) {
    currentBuild = fetchCdnGameVersion();
    if (currentBuild) {
      console.log(
        `Current game version (CDN): ${currentBuild} (existing libs.json: ${existingBuild ?? 'none'})`,
      );
      if (!force && existingBuild === currentBuild) {
        console.log(`libs.json is already up to date at ${currentBuild}. Skipping update.`);
        writeGithubOutput({ updated: 'false', build: currentBuild });
        return;
      }
    }
  }

  if (shouldCleanCache && fs.existsSync(tempCacheDir)) {
    fs.rmSync(tempCacheDir, { recursive: true, force: true });
  }

  let storage: Storage | null = null;
  try {
    if (localInstallPath) {
      console.log(`Opening local CASC storage at: ${localInstallPath}`);
      storage = Storage.open(localInstallPath);
    } else {
      const connection = `${tempCacheDir}*hero`;
      console.log(`Opening online CASC storage: ${connection}`);
      storage = Storage.openOnline(connection);
    }

    if (!currentBuild) {
      const rawBuildId = storage.readFileAsString(BUILD_ID_FILE, 'utf8');
      currentBuild = parseBuildId(rawBuildId);
      console.log(
        `Current game build: ${currentBuild} (existing libs.json: ${existingBuild ?? 'none'})`,
      );

      if (!force && existingBuild === currentBuild) {
        console.log(`libs.json is already up to date at ${currentBuild}. Skipping update.`);
        writeGithubOutput({ updated: 'false', build: currentBuild });
        return;
      }
    }

    console.log('Listing .galaxy files from CASC storage...');
    const allGalaxyFiles = storage
      .getFileNames('*.galaxy')
      .map((filePath) => filePath.replace(/\\/g, '/'));

    const fileLookup = new Map<string, string>();
    for (const filePath of allGalaxyFiles) {
      fileLookup.set(filePath.toLowerCase(), filePath);
    }

    const headerFiles = allGalaxyFiles
      .filter(
        (filePath) =>
          filePath.toLowerCase().endsWith('_h.galaxy') && getSectionForPath(filePath) !== null,
      )
      .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));

    console.log(`Extracting ${headerFiles.length} library header/implementation pairs...`);

    const pairs: GalaxyFilePair[] = [];
    for (const headerPath of headerFiles) {
      const headerContent = storage.readFileAsString(headerPath, 'utf8');
      const implKey = headerPath.toLowerCase().replace(/_h\.galaxy$/, '.galaxy');
      const implPath = fileLookup.get(implKey);
      const implContent = implPath ? storage.readFileAsString(implPath, 'utf8') : null;

      pairs.push({
        headerPath,
        headerContent,
        implContent,
      });
    }

    const libsData = buildLibsData(currentBuild, pairs);
    const totalLibraries = libsData.libs.reduce((sum, sec) => sum + sec.libraries.length, 0);
    const totalOptions = libsData.libs.reduce(
      (sum, sec) => sum + sec.libraries.reduce((libSum, lib) => libSum + lib.options.length, 0),
      0,
    );

    fs.writeFileSync(LIBS_JSON_PATH, `${JSON.stringify(libsData, null, 2)}\n`, 'utf8');
    console.log(
      `Updated ${LIBS_JSON_PATH} to ${currentBuild} (${totalLibraries} libraries, ${totalOptions} options).`,
    );

    writeGithubOutput({ updated: 'true', build: currentBuild });
  } finally {
    if (storage?.isOpen) {
      storage.close();
    }
    if (shouldCleanCache && fs.existsSync(tempCacheDir)) {
      fs.rmSync(tempCacheDir, { recursive: true, force: true });
    }
  }
}

main();

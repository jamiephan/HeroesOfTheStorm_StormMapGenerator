import fs from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Archive, MPQ_OPEN_READ_ONLY } from '@jamiephan/stormlib';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import MPQEditor from './MPQEditor.js';
import StormMapGenerator from './StormMapGenerator.js';

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'stormmap-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('MPQEditor (@jamiephan/stormlib)', () => {
  it('packs nested files into an MPQ archive and extracts them intact', async () => {
    const workDir = await makeTempDir();
    const srcDir = path.join(workDir, 'src');
    const outDir = path.join(workDir, 'out');
    const archivePath = path.join(workDir, 'test.stormmap');

    await mkdir(path.join(srcDir, 'Base.StormData'), { recursive: true });
    await writeFile(path.join(srcDir, 'MapScript.galaxy'), 'void InitMap() { InitLibs(); }\n');
    await writeFile(
      path.join(srcDir, 'Base.StormData', 'GameData.xml'),
      '<Includes><Catalog path="a.xml"/></Includes>',
    );
    await writeFile(path.join(srcDir, '(listfile)'), 'should-be-ignored');

    await copyFile(path.resolve('./bin/empty.mpq'), archivePath);

    const editor = new MPQEditor();
    await editor.createMPQ(archivePath, srcDir);

    const archive = await Archive.openAsync(archivePath, { flags: MPQ_OPEN_READ_ONLY });
    try {
      const names = archive.getFileNames();
      expect(names).toContain('MapScript.galaxy');
      expect(names).toContain('Base.StormData\\GameData.xml');
    } finally {
      archive.close();
    }

    await editor.extractMPQ(archivePath, outDir, '*');

    const extractedScript = await readFile(path.join(outDir, 'MapScript.galaxy'), 'utf-8');
    const extractedXml = await readFile(
      path.join(outDir, 'Base.StormData', 'GameData.xml'),
      'utf-8',
    );
    expect(extractedScript).toBe('void InitMap() { InitLibs(); }\n');
    expect(extractedXml).toBe('<Includes><Catalog path="a.xml"/></Includes>');
  });

  it('compresses all sectors of multi-sector files when packing an MPQ archive', async () => {
    const workDir = await makeTempDir();
    const srcDir = path.join(workDir, 'src');
    const archivePath = path.join(workDir, 'large.stormmap');
    const largePayload = Buffer.alloc(64 * 1024, 0x41);

    await mkdir(srcDir, { recursive: true });
    await writeFile(path.join(srcDir, 't3TextureMasks'), largePayload);
    await copyFile(path.resolve('./bin/empty.mpq'), archivePath);

    const editor = new MPQEditor();
    await editor.createMPQ(archivePath, srcDir);

    const archive = await Archive.openAsync(archivePath, { flags: MPQ_OPEN_READ_ONLY });
    try {
      const entry = archive.listFiles().find((f) => f.name === 't3TextureMasks');
      expect(entry).toBeDefined();
      expect(entry?.fileSize).toBe(largePayload.length);
      expect(entry?.compSize).toBeLessThan(largePayload.length / 4);
    } finally {
      archive.close();
    }
  });
});

describe('StormMapGenerator', () => {
  it('patches XML, mods, MapScript, GameStrings, and DocumentHeader into a valid StormMap MPQ', async () => {
    const workDir = await makeTempDir();
    const templateSrcDir = path.join(workDir, 'template-src');
    const templateMapPath = path.join(workDir, 'template.stormmap');
    const modPath = path.join(workDir, 'sample.stormmod');
    const outputMapPath = path.join(workDir, 'output.stormmap');

    await mkdir(path.join(templateSrcDir, 'Base.StormData'), { recursive: true });
    await mkdir(path.join(templateSrcDir, 'enUS.StormData', 'LocalizedData'), { recursive: true });

    await writeFile(
      path.join(templateSrcDir, 'MapScript.galaxy'),
      'void InitMap() {\n    InitLibs();\n}\n',
    );
    await writeFile(
      path.join(templateSrcDir, 'Base.StormData', 'GameData.xml'),
      '<?xml version="1.0" encoding="utf-8"?><Includes><Catalog path="existing.xml"/></Includes>',
    );
    await writeFile(
      path.join(templateSrcDir, 'enUS.StormData', 'LocalizedData', 'GameStrings.txt'),
      'DocInfo/Name=Original Map',
    );

    const headerPrefix = Buffer.from('0000', 'hex');
    const docInfoMarker = Buffer.from('DocInfo/NameSUne');
    const oldName = Buffer.from('OldMap');
    const headerSuffix = Buffer.from('1500abcd', 'hex');
    const docHeader = Buffer.concat([
      headerPrefix,
      docInfoMarker,
      Buffer.from([oldName.length, 0x00]),
      oldName,
      headerSuffix,
    ]);
    await writeFile(path.join(templateSrcDir, 'DocumentHeader'), docHeader);
    await writeFile(modPath, Buffer.from('fake-stormmod-bytes'));

    await copyFile(path.resolve('./bin/empty.mpq'), templateMapPath);
    const editor = new MPQEditor();
    await editor.createMPQ(templateMapPath, templateSrcDir);

    const generator = new StormMapGenerator(
      'Custom Map.stormmap',
      'Hello Nexus',
      [{ name: 'sample.stormmod', path: modPath }],
      templateMapPath,
      [{ name: 'custom.xml', content: '<Catalog/>' }],
      [
        { name: 'libCore_gv_dEBUGDebuggingEnabled', value: true },
        { name: 'libCore_gv_cOLORPlayerColor', value: '#1dc1e4' },
        { name: 'libAIAI_gv_aIMoveAbil', value: 'attack,0' },
      ],
      ['DocInfo/Author=Test'],
    );

    const generated = await generator.generate();
    const generatedWorkDir = path.dirname(generated.filePath);
    try {
      expect(generated.sizeBytes).toBeGreaterThan(0);
      expect(fs.existsSync(generated.filePath)).toBe(true);
      expect(fs.existsSync(path.join(generatedWorkDir, 'extracted'))).toBe(false);

      const mapBinary = await readFile(generated.filePath);
      expect(mapBinary.length).toBe(generated.sizeBytes);

      await writeFile(outputMapPath, mapBinary);
    } finally {
      await generated.cleanup();
    }
    expect(fs.existsSync(generatedWorkDir)).toBe(false);

    const outArchive = await Archive.openAsync(outputMapPath, { flags: MPQ_OPEN_READ_ONLY });
    try {
      const script = await outArchive.readFileAsStringAsync('MapScript.galaxy');
      expect(script).toContain('libCore_gv_dEBUGDebuggingEnabled = true;');
      expect(script).toContain('libCore_gv_cOLORPlayerColor = Color(11.37, 75.69, 89.41);');
      expect(script).toContain('libAIAI_gv_aIMoveAbil = AbilityCommand("attack", 0);');
      expect(script).toContain('StringToText("Hello Nexus")');

      const gameStrings = await outArchive.readFileAsStringAsync(
        'enUS.StormData\\LocalizedData\\GameStrings.txt',
      );
      expect(gameStrings).toContain('DocInfo/Author=Test');

      const gameData = await outArchive.readFileAsStringAsync('Base.StormData\\GameData.xml');
      expect(gameData).toContain('custom.xml');

      const includes = await outArchive.readFileAsStringAsync('Base.StormData\\includes.xml');
      expect(includes).toContain('sample.stormmod');

      const patchedHeader = await outArchive.readFileAsync('DocumentHeader');
      expect(patchedHeader.includes(Buffer.from('Custom Map'))).toBe(true);
    } finally {
      outArchive.close();
    }
  });
});

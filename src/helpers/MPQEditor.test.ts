import fs from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Archive, MPQ_OPEN_READ_ONLY } from '@jamiephan/stormlib';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Logger } from './Logger.js';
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

const defaultDocumentHeader = (): Buffer => {
  const oldName = Buffer.from('OldMap');
  return Buffer.concat([
    Buffer.from('0000', 'hex'),
    Buffer.from('DocInfo/NameSUne'),
    Buffer.from([oldName.length, 0x00]),
    oldName,
    Buffer.from('1500abcd', 'hex'),
  ]);
};

/** Builds a minimal template `.stormmap` MPQ containing MapScript.galaxy and a DocumentHeader. */
async function makeMinimalTemplateMap(
  workDir: string,
  documentHeader: Buffer = defaultDocumentHeader(),
): Promise<string> {
  const templateSrcDir = path.join(workDir, 'template-src');
  const templateMapPath = path.join(workDir, 'template.stormmap');
  await mkdir(templateSrcDir, { recursive: true });
  await writeFile(
    path.join(templateSrcDir, 'MapScript.galaxy'),
    'void InitMap() {\n    InitLibs();\n}\n',
  );
  await writeFile(path.join(templateSrcDir, 'DocumentHeader'), documentHeader);
  await copyFile(path.resolve('./bin/empty.mpq'), templateMapPath);
  await new MPQEditor().createMPQ(templateMapPath, templateSrcDir);
  return templateMapPath;
}

/** Copies a generated map out of its work dir, runs cleanup, and opens it read-only. */
async function generateAndOpen(generator: StormMapGenerator, outputMapPath: string) {
  const generated = await generator.generate();
  try {
    await writeFile(outputMapPath, await readFile(generated.filePath));
  } finally {
    await generated.cleanup();
  }
  return Archive.openAsync(outputMapPath, { flags: MPQ_OPEN_READ_ONLY });
}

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

  it('escapes double quotes and backslashes in the welcome message', async () => {
    const workDir = await makeTempDir();
    const templateMapPath = await makeMinimalTemplateMap(workDir);

    const generator = new StormMapGenerator(
      'Escape Test.stormmap',
      'Hello "Nexus" \\',
      [],
      templateMapPath,
      [],
      [],
      [],
    );

    const outArchive = await generateAndOpen(generator, path.join(workDir, 'output.stormmap'));
    try {
      const script = await outArchive.readFileAsStringAsync('MapScript.galaxy');
      expect(script).toContain(
        'UIDisplayMessage(PlayerGroupAll(), c_messageAreaDebug, StringToText("Hello \\"Nexus\\" \\\\"));',
      );
    } finally {
      outArchive.close();
    }
  });

  /** Runs generate() expecting failure and returns the work dir reported in the error log. */
  async function expectGenerateFailure(
    generator: StormMapGenerator,
    message: RegExp,
  ): Promise<string> {
    const { logger } = generator as unknown as { logger: Logger };
    const errorSpy = vi.spyOn(logger, 'error');
    try {
      await expect(generator.generate()).rejects.toThrow(message);
      expect(errorSpy).toHaveBeenCalled();
      const [fields] = errorSpy.mock.calls[0] as unknown as [{ workDir: string }];
      return fields.workDir;
    } finally {
      errorSpy.mockRestore();
    }
  }

  it('rejects map display names longer than 255 bytes and cleans up its work dir', async () => {
    const workDir = await makeTempDir();
    const templateMapPath = await makeMinimalTemplateMap(workDir);
    const generator = new StormMapGenerator(
      `${'a'.repeat(256)}.stormmap`,
      '',
      [],
      templateMapPath,
      [],
      [],
      [],
    );

    const generatorWorkDir = await expectGenerateFailure(generator, /exceeds maximum length/);
    expect(typeof generatorWorkDir).toBe('string');
    expect(fs.existsSync(generatorWorkDir)).toBe(false);
  });

  it('rejects a DocumentHeader without the DocInfo/NameSUne marker and cleans up its work dir', async () => {
    const workDir = await makeTempDir();
    const templateMapPath = await makeMinimalTemplateMap(
      workDir,
      Buffer.from('0000deadbeef1500abcd', 'hex'),
    );
    const generator = new StormMapGenerator(
      'No Marker.stormmap',
      '',
      [],
      templateMapPath,
      [],
      [],
      [],
    );

    const generatorWorkDir = await expectGenerateFailure(generator, /DocInfo\/NameSUne/);
    expect(typeof generatorWorkDir).toBe('string');
    expect(fs.existsSync(generatorWorkDir)).toBe(false);
  });

  it('patches the name correctly when 0x15 0x00 appears before the DocInfo/NameSUne marker', async () => {
    const workDir = await makeTempDir();
    const marker = Buffer.from('DocInfo/NameSUne');
    const oldName = Buffer.from('OldMap');
    const prefix = Buffer.from('15000000150000', 'hex');
    const suffix = Buffer.from('1500abcd', 'hex');
    const templateMapPath = await makeMinimalTemplateMap(
      workDir,
      Buffer.concat([prefix, marker, Buffer.from([oldName.length, 0x00]), oldName, suffix]),
    );
    const generator = new StormMapGenerator(
      'New Name.stormmap',
      '',
      [],
      templateMapPath,
      [],
      [],
      [],
    );

    const outArchive = await generateAndOpen(generator, path.join(workDir, 'output.stormmap'));
    try {
      const patchedHeader = await outArchive.readFileAsync('DocumentHeader');
      const newName = Buffer.from('New Name');
      expect(
        patchedHeader.equals(
          Buffer.concat([prefix, marker, Buffer.from([newName.length, 0x00]), newName, suffix]),
        ),
      ).toBe(true);
    } finally {
      outArchive.close();
    }
  });

  it('patches the name correctly when the old name is 21 bytes (length prefix 0x15 0x00)', async () => {
    const workDir = await makeTempDir();
    const marker = Buffer.from('DocInfo/NameSUne');
    const oldName = Buffer.from('x'.repeat(0x15));
    const suffix = Buffer.from('1500abcd', 'hex');
    const templateMapPath = await makeMinimalTemplateMap(
      workDir,
      Buffer.concat([marker, Buffer.from([oldName.length, 0x00]), oldName, suffix]),
    );
    const generator = new StormMapGenerator('Short.stormmap', '', [], templateMapPath, [], [], []);

    const outArchive = await generateAndOpen(generator, path.join(workDir, 'output.stormmap'));
    try {
      const patchedHeader = await outArchive.readFileAsync('DocumentHeader');
      const newName = Buffer.from('Short');
      expect(
        patchedHeader.equals(
          Buffer.concat([marker, Buffer.from([newName.length, 0x00]), newName, suffix]),
        ),
      ).toBe(true);
    } finally {
      outArchive.close();
    }
  });
});

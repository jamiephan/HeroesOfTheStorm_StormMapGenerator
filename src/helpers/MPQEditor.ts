import fs from 'node:fs';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import {
  Archive,
  MPQ_COMPRESSION_ZLIB,
  MPQ_FILE_COMPRESS,
  MPQ_FILE_REPLACEEXISTING,
  MPQ_OPEN_READ_ONLY,
} from '@jamiephan/stormlib';
import createLogger from './Logger.js';

const logger = createLogger('MPQEditor');

const INTERNAL_MPQ_FILES = new Set([
  '(listfile)',
  '(attributes)',
  '(signature)',
  '(patch_metadata)',
]);

async function collectFiles(rootDir: string, currentDir = rootDir): Promise<string[]> {
  const entries = await readdir(currentDir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(rootDir, fullPath)));
    } else if (entry.isFile()) {
      const relativePath = path.relative(rootDir, fullPath);
      if (!INTERNAL_MPQ_FILES.has(relativePath.toLowerCase())) {
        files.push(relativePath);
      }
    }
  }

  return files;
}

export default class MPQEditor {
  async createMPQ(outFile: string, srcDir: string): Promise<void> {
    const files = await collectFiles(srcDir);
    logger.debug(`Packing ${files.length} files from ${srcDir} into ${outFile}`);

    const archive = fs.existsSync(outFile)
      ? await Archive.openAsync(outFile)
      : Archive.create(outFile, { maxFileCount: Math.max(files.length + 16, 1024) });

    try {
      const requiredMaxFiles = files.length + 16;
      if (archive.getMaxFileCount() < requiredMaxFiles) {
        archive.setMaxFileCount(requiredMaxFiles);
      }

      for (const relativePath of files) {
        const sourcePath = path.join(srcDir, relativePath);
        const archiveName = relativePath.split(path.sep).join('\\');
        archive.addFile(sourcePath, archiveName, {
          flags: MPQ_FILE_COMPRESS | MPQ_FILE_REPLACEEXISTING,
          compression: MPQ_COMPRESSION_ZLIB,
        });
      }

      archive.compact();
    } finally {
      archive.close();
    }
  }

  async extractMPQ(inFile: string, outDir: string, filter = '*'): Promise<void> {
    logger.debug(`Extracting ${inFile} (${filter}) -> ${outDir}`);
    const archive = await Archive.openAsync(inFile, { flags: MPQ_OPEN_READ_ONLY });

    try {
      const { extracted, failed } = await archive.extractFilesAsync(outDir, filter);
      logger.debug(`Extracted ${extracted.length} files (${failed.length} failed) from ${inFile}`);
      if (extracted.length === 0 && failed.length > 0) {
        throw new Error(`Failed to extract files from MPQ archive: ${failed.join(', ')}`);
      }
    } finally {
      archive.close();
    }
  }
}

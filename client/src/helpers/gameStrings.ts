export interface GameStringValidationError {
  lineNumber: number;
  startColumn: number;
  endColumn: number;
  message: string;
}

const PRINTABLE_ASCII_RE = /^[\x20-\x7E]+$/;

export function validateGameStrings(text: string): GameStringValidationError[] {
  const errors: GameStringValidationError[] = [];
  const lines = text.replace(/\r/g, '').split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().length === 0) continue;

    const lineNumber = i + 1;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) {
      errors.push({
        lineNumber,
        startColumn: 1,
        endColumn: line.length + 1,
        message: 'Missing "=" separator. Expected "Key=Value".',
      });
      continue;
    }

    if (eqIdx === 0) {
      errors.push({
        lineNumber,
        startColumn: 1,
        endColumn: 2,
        message: 'Key before "=" cannot be empty.',
      });
      continue;
    }

    const key = line.slice(0, eqIdx);
    if (!PRINTABLE_ASCII_RE.test(key)) {
      errors.push({
        lineNumber,
        startColumn: 1,
        endColumn: eqIdx + 1,
        message: 'Key before "=" must contain only printable ASCII characters.',
      });
    }
  }

  return errors;
}

import { SyntaxValidator } from 'fast-xml-validator';

export interface XMLValidationResult {
  error: boolean;
  message: string | null;
}

const isValidationError = (err: unknown): err is Error & { line: number; col: number } =>
  err instanceof Error &&
  'line' in err &&
  typeof err.line === 'number' &&
  'col' in err &&
  typeof err.col === 'number';

const validateXML = (xmlText: string): XMLValidationResult => {
  try {
    SyntaxValidator.validate(xmlText, { multipleRoots: false });
    return { error: false, message: null };
  } catch (err: unknown) {
    if (isValidationError(err)) {
      return {
        error: true,
        message: `Line ${err.line}, Col ${err.col}: ${err.message}`,
      };
    }
    return {
      error: true,
      message: err instanceof Error ? err.message : String(err),
    };
  }
};

export default validateXML;

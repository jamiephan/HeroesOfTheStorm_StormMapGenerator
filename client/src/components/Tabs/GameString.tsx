import Editor, { type Monaco, type OnMount } from '@monaco-editor/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Form } from 'react-bootstrap';
import { Trans, useTranslation } from 'react-i18next';
import { type GameStringValidationError, validateGameStrings } from '../../helpers/gameStrings';
import { useAppStore } from '../../store/useAppStore';

export default function GameString() {
  const { t } = useTranslation();
  const initialValue = useRef(useAppStore.getState().gameString.join('\n'));
  const setValue = useAppStore((s) => s.setGameString);
  const [validationErrors, setValidationErrors] = useState<GameStringValidationError[]>(() =>
    validateGameStrings(initialValue.current),
  );
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingValueRef = useRef<string | null>(null);
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const monacoRef = useRef<Monaco>(null);

  const applyValidation = useCallback((text: string) => {
    const errors = validateGameStrings(text);
    setValidationErrors(errors);

    const monaco = monacoRef.current;
    const model = editorRef.current?.getModel();
    if (monaco && model) {
      monaco.editor.setModelMarkers(
        model,
        'gamestrings',
        errors.map((err) => ({
          severity: monaco.MarkerSeverity.Error,
          message: err.message,
          startLineNumber: err.lineNumber,
          endLineNumber: err.lineNumber,
          startColumn: err.startColumn,
          endColumn: err.endColumn,
        })),
      );
    }
  }, []);

  const flushPending = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (pendingValueRef.current !== null) {
      const lines = pendingValueRef.current.replace(/\r/g, '').split('\n');
      pendingValueRef.current = null;
      setValue(lines.some((line) => line.trim().length > 0) ? lines : []);
    }
  }, [setValue]);

  useEffect(() => flushPending, [flushPending]);

  return (
    <>
      <Form.Text>
        {t('gameStrings.intro')}
        <ul>
          <li>{t('gameStrings.bullet1')}</li>
          <li>
            <Trans i18nKey="gameStrings.bullet2" components={{ code: <code /> }} />
          </li>
          <li>{t('gameStrings.bullet3')}</li>
          <li>
            <Trans i18nKey="gameStrings.bullet4" components={{ code: <code /> }} />
          </li>
          <ul>
            <li>{t('gameStrings.exampleTitle')}</li>
            <li>
              <code>DocInfo/HowToPlaySummaryHeaderTitle=Battlefield of Eternity</code>
            </li>
            <li>
              <code>
                {
                  'LoadingScreen/Title=<s val="Storm_BoldExtendedXXLarge">Battlefield of Eternity</s>'
                }
              </code>
            </li>
          </ul>
          <li>
            <Trans i18nKey="gameStrings.bullet5" components={{ code: <code /> }} />
          </li>
        </ul>
      </Form.Text>

      {validationErrors.length > 0 && (
        <Alert variant="warning" className="py-2 mb-2 small" role="alert">
          <div className="fw-semibold">
            {t('gameStrings.validationErrors', { count: validationErrors.length })}
          </div>
          <ul className="mb-0 ps-3">
            {validationErrors.slice(0, 5).map((err) => (
              <li key={err.lineNumber}>
                {t('gameStrings.validationLine', {
                  line: err.lineNumber,
                  message: err.message,
                })}
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <Editor
        height="min(400px, 55dvh)"
        options={{
          codeLens: false,
          minimap: {
            enabled: false,
          },
          scrollBeyondLastLine: false,
          scrollBeyondLastColumn: 0,
          cursorSmoothCaretAnimation: 'on',
          contextmenu: false,
          folding: false,
          quickSuggestions: false,
          hover: {
            enabled: 'on',
          },
        }}
        onChange={(v) => {
          const text = v ?? '';
          applyValidation(text);
          pendingValueRef.current = text;
          if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = setTimeout(flushPending, 250);
        }}
        onMount={(editor, monaco) => {
          editorRef.current = editor;
          monacoRef.current = monaco;
          applyValidation(editor.getValue());
          editor.onDidBlurEditorWidget(() => {
            pendingValueRef.current = editor.getValue();
            flushPending();
          });
        }}
        defaultValue={initialValue.current}
        theme="vs-dark"
      />
    </>
  );
}

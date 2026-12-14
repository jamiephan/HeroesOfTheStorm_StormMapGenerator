import Editor, { type Monaco, type OnMount } from '@monaco-editor/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Form } from 'react-bootstrap';
import { Trans, useTranslation } from 'react-i18next';
import {
  countLocaleLines,
  GAME_STRING_LOCALE_INFO,
  GAME_STRING_LOCALES,
  type GameStringLocale,
  type GameStringValidationError,
  validateGameStrings,
} from '../../helpers/gameStrings';
import { useAppStore } from '../../store/useAppStore';

export default function GameString() {
  const { t } = useTranslation();
  const activeLocale = useAppStore((s) => s.activeGameStringLocale);
  const setActiveLocale = useAppStore((s) => s.setActiveGameStringLocale);
  const gameStrings = useAppStore((s) => s.gameStrings);
  const setGameStringsForLocale = useAppStore((s) => s.setGameStringsForLocale);

  const [validationErrors, setValidationErrors] = useState<GameStringValidationError[]>(() =>
    validateGameStrings((useAppStore.getState().gameStrings[activeLocale] ?? []).join('\n')),
  );
  const activeLocaleRef = useRef<GameStringLocale>(activeLocale);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<{ locale: GameStringLocale; value: string } | null>(null);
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
    if (pendingRef.current !== null) {
      const { locale, value } = pendingRef.current;
      pendingRef.current = null;
      const lines = value.replace(/\r/g, '').split('\n');
      setGameStringsForLocale(locale, lines);
    }
  }, [setGameStringsForLocale]);

  useEffect(() => {
    activeLocaleRef.current = activeLocale;
  }, [activeLocale]);

  useEffect(() => flushPending, [flushPending]);

  const handleLocaleChange = (nextLocale: GameStringLocale) => {
    if (nextLocale === activeLocale) return;
    flushPending();
    setActiveLocale(nextLocale);
    const nextText = (useAppStore.getState().gameStrings[nextLocale] ?? []).join('\n');
    if (editorRef.current && editorRef.current.getValue() !== nextText) {
      editorRef.current.setValue(nextText);
    }
    applyValidation(nextText);
  };

  const initialText = (useAppStore.getState().gameStrings[activeLocale] ?? []).join('\n');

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

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <div className="d-flex align-items-center gap-2">
          <Form.Label htmlFor="gamestring-locale-select" className="mb-0 fw-semibold">
            {t('gameStrings.localeLabel')}
          </Form.Label>
          <Form.Select
            id="gamestring-locale-select"
            size="sm"
            style={{ width: 'auto' }}
            value={activeLocale}
            onChange={(e) => handleLocaleChange(e.target.value as GameStringLocale)}
          >
            {GAME_STRING_LOCALES.map((locale) => {
              const info = GAME_STRING_LOCALE_INFO[locale];
              const count = countLocaleLines(gameStrings[locale]);
              return (
                <option key={locale} value={locale}>
                  {count > 0 ? `${info.label} (${count})` : info.label}
                </option>
              );
            })}
          </Form.Select>
        </div>
      </div>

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
          pendingRef.current = { locale: activeLocaleRef.current, value: text };
          if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = setTimeout(flushPending, 250);
        }}
        onMount={(editor, monaco) => {
          editorRef.current = editor;
          monacoRef.current = monaco;
          applyValidation(editor.getValue());
          editor.onDidBlurEditorWidget(() => {
            pendingRef.current = { locale: activeLocaleRef.current, value: editor.getValue() };
            flushPending();
          });
        }}
        defaultValue={initialText}
        theme="vs-dark"
      />
    </>
  );
}

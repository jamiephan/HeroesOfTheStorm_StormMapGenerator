import Editor, { type Monaco, type OnMount } from '@monaco-editor/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Badge, Form } from 'react-bootstrap';
import { Trans, useTranslation } from 'react-i18next';
import {
  countLocaleLines,
  findMatchingGameStringEntries,
  findMatchingGameStringValues,
  GAME_STRING_LOCALE_INFO,
  GAME_STRING_LOCALES,
  type GameStringCatalog,
  type GameStringLocale,
  type GameStringValidationError,
  getGameStringCompletionContext,
  loadGameStringCatalog,
  validateGameStrings,
} from '../../helpers/gameStrings';
import { useAppStore } from '../../store/useAppStore';

type CatalogStatus = 'idle' | 'loading' | 'ready' | 'error';

const GAME_STRINGS_LANG_ID = 'gamestrings';

function ensureGameStringsLanguage(monaco: Monaco): void {
  const registered = monaco.languages
    .getLanguages()
    .some((lang: { id: string }) => lang.id === GAME_STRINGS_LANG_ID);
  if (registered) return;

  monaco.languages.register({ id: GAME_STRINGS_LANG_ID });
  monaco.languages.setMonarchTokensProvider(GAME_STRINGS_LANG_ID, {
    tokenizer: {
      root: [
        [/^[^=\r\n]+(?==)/, 'key'],
        [/=/, 'delimiter', '@value'],
      ],
      value: [
        [/^/, '', '@pop'],
        [/<\/?[a-zA-Z][^>]*>/, 'tag'],
        [/[^\r\n<]+/, 'string'],
        [/</, 'string'],
      ],
    },
  });
}

export default function GameString() {
  const { t, i18n } = useTranslation();
  const activeLocale = useAppStore((s) => s.activeGameStringLocale);
  const setActiveLocale = useAppStore((s) => s.setActiveGameStringLocale);
  const gameStrings = useAppStore((s) => s.gameStrings);
  const setGameStringsForLocale = useAppStore((s) => s.setGameStringsForLocale);

  const [catalogStatus, setCatalogStatus] = useState<CatalogStatus>('idle');
  const [catalogCount, setCatalogCount] = useState(0);
  const [validationErrors, setValidationErrors] = useState<GameStringValidationError[]>(() =>
    validateGameStrings((useAppStore.getState().gameStrings[activeLocale] ?? []).join('\n')),
  );

  const activeLocaleRef = useRef<GameStringLocale>(activeLocale);
  const initialTextRef = useRef(
    (useAppStore.getState().gameStrings[activeLocale] ?? []).join('\n'),
  );
  const isSettingValueRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = useRef<{ locale: GameStringLocale; value: string } | null>(null);
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const monacoRef = useRef<Monaco>(null);
  const catalogRef = useRef<GameStringCatalog | null>(null);
  const completionDisposableRef = useRef<{ dispose: () => void } | null>(null);

  const applyValidation = useCallback(
    (text: string) => {
      const errors = validateGameStrings(text);
      setValidationErrors(errors);

      const monaco = monacoRef.current;
      const model = editorRef.current?.getModel();
      if (monaco && model) {
        monaco.editor.setModelMarkers(
          model,
          GAME_STRINGS_LANG_ID,
          errors.map((err) => ({
            severity: monaco.MarkerSeverity.Error,
            message: i18n.t(err.messageKey),
            startLineNumber: err.lineNumber,
            endLineNumber: err.lineNumber,
            startColumn: err.startColumn,
            endColumn: err.endColumn,
          })),
        );
      }
    },
    [i18n],
  );

  // Re-create the editor markers in the new language.
  useEffect(() => {
    if (editorRef.current) applyValidation(editorRef.current.getValue());
  }, [applyValidation, i18n.resolvedLanguage]);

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

  useEffect(() => {
    let cancelled = false;
    setCatalogStatus('loading');
    catalogRef.current = null;

    void loadGameStringCatalog(activeLocale)
      .then((catalog) => {
        if (cancelled) return;
        catalogRef.current = catalog;
        setCatalogCount(catalog.entries.length);
        setCatalogStatus(catalog.entries.length > 0 ? 'ready' : 'error');
      })
      .catch(() => {
        if (cancelled) return;
        catalogRef.current = null;
        setCatalogCount(0);
        setCatalogStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [activeLocale]);

  useEffect(() => {
    return () => {
      flushPending();
      completionDisposableRef.current?.dispose();
      completionDisposableRef.current = null;
    };
  }, [flushPending]);

  const handleLocaleChange = (nextLocale: GameStringLocale) => {
    if (nextLocale === activeLocaleRef.current) return;
    if (editorRef.current) {
      pendingRef.current = {
        locale: activeLocaleRef.current,
        value: editorRef.current.getValue(),
      };
    }
    flushPending();
    activeLocaleRef.current = nextLocale;
    setActiveLocale(nextLocale);
    const nextText = (useAppStore.getState().gameStrings[nextLocale] ?? []).join('\n');
    if (editorRef.current && editorRef.current.getValue() !== nextText) {
      isSettingValueRef.current = true;
      try {
        editorRef.current.setValue(nextText);
      } finally {
        isSettingValueRef.current = false;
      }
    }
    applyValidation(nextText);
  };

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    ensureGameStringsLanguage(monaco);
    const model = editor.getModel();
    if (model) {
      monaco.editor.setModelLanguage(model, GAME_STRINGS_LANG_ID);
    }
    applyValidation(editor.getValue());

    editor.onDidBlurEditorWidget(() => {
      const value = editor.getValue();
      pendingRef.current = { locale: activeLocaleRef.current, value };
      flushPending();
      applyValidation(value);
    });

    completionDisposableRef.current?.dispose();
    completionDisposableRef.current = monaco.languages.registerCompletionItemProvider(
      GAME_STRINGS_LANG_ID,
      {
        triggerCharacters: ['/', '_', '='],
        provideCompletionItems: (
          completionModel: { getLineContent: (lineNumber: number) => string },
          position: { lineNumber: number; column: number },
        ) => {
          const catalog = catalogRef.current;
          if (!catalog || catalog.entries.length === 0) {
            return { suggestions: [] };
          }

          const lineContent = completionModel.getLineContent(position.lineNumber);
          const lineBeforeCursor = lineContent.slice(0, position.column - 1);
          const lineAfterCursor = lineContent.slice(position.column - 1);
          const ctx = getGameStringCompletionContext(lineBeforeCursor);

          if (ctx.kind === 'key') {
            const matches = findMatchingGameStringEntries(catalog, ctx.prefix, 100);
            const hasEqualsAfter = lineAfterCursor.includes('=');
            // Matching (key or value, e.g. "(W)") is done by us; make Monaco's own
            // filter accept every result and re-query on each keystroke.
            const filterText = (entry: { key: string }) => `${lineBeforeCursor}${entry.key}`;
            const range = {
              startLineNumber: position.lineNumber,
              endLineNumber: position.lineNumber,
              startColumn: 1,
              endColumn: position.column,
            };

            if (hasEqualsAfter) {
              const seenKeys = new Set<string>();
              const uniqueMatches = matches.filter((entry) => {
                if (seenKeys.has(entry.key)) return false;
                seenKeys.add(entry.key);
                return true;
              });
              return {
                incomplete: true,
                suggestions: uniqueMatches.map((entry, idx) => ({
                  label: entry.key,
                  filterText: filterText(entry),
                  kind: monaco.languages.CompletionItemKind.Property,
                  insertText: entry.key,
                  range,
                  sortText: String(idx).padStart(4, '0'),
                  detail: entry.value,
                  documentation: entry.value,
                })),
              };
            }

            return {
              incomplete: true,
              suggestions: matches.map((entry, idx) => ({
                label: { label: entry.key, description: entry.value },
                filterText: filterText(entry),
                kind: monaco.languages.CompletionItemKind.Property,
                insertText: `${entry.key}=${entry.value}`,
                range,
                sortText: String(idx).padStart(4, '0'),
                documentation: entry.value,
              })),
            };
          }

          const existingValues = findMatchingGameStringValues(catalog, ctx.key, ctx.prefix, 100);
          if (existingValues.length === 0) {
            return { suggestions: [] };
          }

          return {
            suggestions: existingValues.map((value, idx) => ({
              label: value,
              kind: monaco.languages.CompletionItemKind.Value,
              insertText: value,
              range: {
                startLineNumber: position.lineNumber,
                endLineNumber: position.lineNumber,
                startColumn: position.column - ctx.prefix.length,
                endColumn: position.column,
              },
              sortText: String(idx).padStart(4, '0'),
              detail: ctx.key,
            })),
          };
        },
      },
    );
  };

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

        <div className="d-flex align-items-center gap-2">
          {catalogStatus === 'loading' && (
            <Badge bg="secondary">{t('gameStrings.autocompleteLoading')}</Badge>
          )}
          {catalogStatus === 'ready' && (
            <Badge bg="info">{t('gameStrings.autocompleteReady', { count: catalogCount })}</Badge>
          )}
          {catalogStatus === 'error' && (
            <Badge bg="secondary">{t('gameStrings.autocompleteUnavailable')}</Badge>
          )}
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
                  message: t(err.messageKey),
                })}
              </li>
            ))}
          </ul>
        </Alert>
      )}

      <Editor
        height="min(400px, 55dvh)"
        language={GAME_STRINGS_LANG_ID}
        options={{
          codeLens: false,
          minimap: {
            enabled: false,
          },
          scrollBeyondLastLine: false,
          scrollBeyondLastColumn: 0,
          cursorSmoothCaretAnimation: 'explicit',
          contextmenu: false,
          folding: false,
          quickSuggestions: {
            other: true,
            comments: false,
            strings: false,
          },
          suggestOnTriggerCharacters: true,
          tabCompletion: 'on',
          hover: {
            enabled: 'on',
          },
        }}
        onChange={(v) => {
          if (isSettingValueRef.current) return;
          const text = v ?? '';
          pendingRef.current = { locale: activeLocaleRef.current, value: text };
          if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = setTimeout(flushPending, 250);
        }}
        onMount={handleEditorMount}
        defaultValue={initialTextRef.current}
        theme="vs-dark"
      />
    </>
  );
}

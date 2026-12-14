import Editor from '@monaco-editor/react';
import { useEffect, useRef } from 'react';
import { Form } from 'react-bootstrap';
import { Trans, useTranslation } from 'react-i18next';
import { useAppStore } from '../../store/useAppStore';

export default function GameString() {
  const { t } = useTranslation();
  const initialValue = useRef(useAppStore.getState().gameString.join('\n'));
  const setValue = useAppStore((s) => s.setGameString);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingValueRef = useRef<string | null>(null);

  const flushPending = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (pendingValueRef.current !== null) {
      const lines = pendingValueRef.current.replace(/\r/g, '').split('\n');
      pendingValueRef.current = null;
      setValue(lines);
    }
  };

  useEffect(() => flushPending, []);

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
                  'LoadingScreen/Title=<s val="Storm_BoldExtendedXXLarge">Battlefield of Eternity</c>'
                }
              </code>
            </li>
          </ul>
          <li>
            <Trans i18nKey="gameStrings.bullet5" components={{ code: <code /> }} />
          </li>
        </ul>
      </Form.Text>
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
            enabled: 'off',
          },
        }}
        onChange={(v) => {
          pendingValueRef.current = v ?? '';
          if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
          debounceTimerRef.current = setTimeout(flushPending, 250);
        }}
        onMount={(editor) => {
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

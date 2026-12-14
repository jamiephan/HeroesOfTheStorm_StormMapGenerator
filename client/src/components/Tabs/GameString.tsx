import Editor from '@monaco-editor/react';
import { useEffect, useRef } from 'react';
import { Form } from 'react-bootstrap';
import { useAppStore } from '../../store/useAppStore';

export default function GameString() {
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
        Additional Game Strings to be included into the map.
        <ul>
          <li>This section allows you to add your custom Game Text into the game.</li>
          <li>
            This will added to the map file&apos;s <code>GameString.txt</code> (or append if the
            file exist)
          </li>
          <li>This allows you to override existing text labels or created a new one</li>
          <li>
            The format consists of a key-paired value separated by <code>=</code>.
          </li>
          <ul>
            <li>For Example:</li>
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
            Note that currently only <code>enUS</code> locale is supported.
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

import Editor, { type OnMount } from '@monaco-editor/react';
import { type Dispatch, type SetStateAction, useEffect, useRef, useState } from 'react';
import { Badge, Modal } from 'react-bootstrap';
import { BoxArrowRight, Palette, QuestionCircle, Save2, XLg } from 'react-bootstrap-icons';
import type { XMLValidationResult } from '../../helpers/XMLValidate';
import {
  DEFAULT_XSD_URL,
  extractXsdSchemaUrl,
  getXmlCompletionContext,
  loadXsdSchema,
  type XsdSchema,
} from '../../helpers/xmlXsdAutocomplete';
import useDialogs from '../../hooks/useDialogs';
import type { StoredFile } from '../../store/useAppStore';
import TooltipButton from '../Shared/TooltipButton';

export interface FileEditDialogProps {
  show: boolean;
  fullscreen?: true | 'sm-down' | 'md-down' | 'lg-down' | 'xl-down' | 'xxl-down';
  closeFn: () => void;
  saveFn: () => void;
  validateFn?: (content: string) => XMLValidationResult;
  validateOnSave?: boolean;
  language: string;
  editorSyntax: string;
  promptUnedited?: boolean;
  file: StoredFile | null;
  setFile: Dispatch<SetStateAction<StoredFile | null>>;
}

type XsdStatus = 'idle' | 'loading' | 'ready' | 'error';

export default function FileEditDialog(props: FileEditDialogProps) {
  const { alert, confirm } = useDialogs();
  const [isEditorDarkTheme, setIsEditorDarkTheme] = useState(true);
  const [isUserHatesHisOrHerEyes, setIsUserHatesHisOrHerEyes] = useState(false);
  const [changed, setChanged] = useState(false);
  const [xsdStatus, setXsdStatus] = useState<XsdStatus>('idle');

  const schemaRef = useRef<XsdSchema | null>(null);
  const schemaUrlRef = useRef<string | null>(null);
  const completionDisposableRef = useRef<{ dispose: () => void } | null>(null);

  const ensureSchemaLoaded = (xmlContent: string) => {
    if (props.editorSyntax !== 'xml') return;
    const targetUrl = extractXsdSchemaUrl(xmlContent) ?? DEFAULT_XSD_URL;
    if (schemaUrlRef.current === targetUrl && schemaRef.current) return;

    schemaUrlRef.current = targetUrl;
    setXsdStatus('loading');
    void loadXsdSchema(targetUrl)
      .then((schema) => {
        if (schemaUrlRef.current === targetUrl) {
          schemaRef.current = schema;
          setXsdStatus('ready');
        }
      })
      .catch(() => {
        if (schemaUrlRef.current === targetUrl) {
          setXsdStatus('error');
        }
      });
  };

  useEffect(() => {
    if (props.show && props.editorSyntax === 'xml') {
      ensureSchemaLoaded(props.file?.content ?? '');
    }
  }, [props.show, props.editorSyntax]);

  useEffect(() => {
    return () => {
      completionDisposableRef.current?.dispose();
      completionDisposableRef.current = null;
    };
  }, []);

  const handleEditorMount: OnMount = (_editor, monaco) => {
    if (props.editorSyntax !== 'xml') return;

    completionDisposableRef.current?.dispose();
    completionDisposableRef.current = monaco.languages.registerCompletionItemProvider('xml', {
      triggerCharacters: ['<', ' ', '"', "'", '/', '='],
      provideCompletionItems: (
        model: {
          getValueInRange: (range: {
            startLineNumber: number;
            startColumn: number;
            endLineNumber: number;
            endColumn: number;
          }) => string;
        },
        position: { lineNumber: number; column: number },
      ) => {
        const schema = schemaRef.current;
        if (!schema) return { suggestions: [] };

        const textBeforeCursor = model.getValueInRange({
          startLineNumber: 1,
          startColumn: 1,
          endLineNumber: position.lineNumber,
          endColumn: position.column,
        });

        const ctx = getXmlCompletionContext(textBeforeCursor);
        if (ctx.kind === 'none') return { suggestions: [] };

        const replaceRange = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: position.column - ctx.prefix.length,
          endColumn: position.column,
        };

        if (ctx.kind === 'close-tag') {
          return {
            suggestions: [
              {
                label: `/${ctx.tagName}>`,
                kind: monaco.languages.CompletionItemKind.Property,
                insertText: `${ctx.tagName}>`,
                range: replaceRange,
                detail: `Close <${ctx.tagName}>`,
              },
            ],
          };
        }

        if (ctx.kind === 'open-tag') {
          const candidates =
            ctx.parentTag === null
              ? schema.rootElements
              : (schema.elements.get(ctx.parentTag)?.children ?? []);

          return {
            suggestions: candidates.map((tagName) => {
              const def = schema.elements.get(tagName);
              const requiredAttrs = def?.attributes.filter((a) => a.required) ?? [];
              const attrSnippets = requiredAttrs.map((a, idx) => `${a.name}="$${idx + 1}"`);
              const attrSuffix = attrSnippets.length > 0 ? ` ${attrSnippets.join(' ')}` : '';
              const isLeaf = !def || def.children.length === 0;
              const insertText = isLeaf
                ? `${tagName}${attrSuffix} />$0`
                : `${tagName}${attrSuffix}>\n\t$0\n</${tagName}>`;

              return {
                label: tagName,
                kind: monaco.languages.CompletionItemKind.Class,
                insertText,
                insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                range: replaceRange,
                detail: isLeaf
                  ? 'XML element (self-closing)'
                  : `XML element (${def.children.length} child tags)`,
              };
            }),
          };
        }

        if (ctx.kind === 'attribute-name') {
          const def = schema.elements.get(ctx.tagName);
          if (!def) return { suggestions: [] };

          return {
            suggestions: def.attributes
              .filter((attr) => !ctx.existingAttrs.has(attr.name))
              .map((attr) => {
                const detailParts: string[] = [];
                if (attr.required) detailParts.push('required');
                if (attr.type) detailParts.push(attr.type);
                return {
                  label: attr.name,
                  kind: monaco.languages.CompletionItemKind.Field,
                  insertText: `${attr.name}="$1"`,
                  insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                  range: replaceRange,
                  sortText: `${attr.required ? '0' : '1'}_${attr.name}`,
                  detail: detailParts.join(' • ') || 'attribute',
                };
              }),
          };
        }

        if (ctx.kind === 'attribute-value') {
          const def = schema.elements.get(ctx.tagName);
          const attr = def?.attributes.find((a) => a.name === ctx.attrName);
          if (!attr) return { suggestions: [] };

          let values: string[] = [];
          if (attr.values && attr.values.length > 0) {
            values = attr.values;
          } else if (attr.type === 'xs:boolean') {
            values = ['true', 'false'];
          }

          return {
            suggestions: values.map((val) => ({
              label: val,
              kind: monaco.languages.CompletionItemKind.EnumMember,
              insertText: val,
              range: replaceRange,
              detail: attr.type ?? 'value',
            })),
          };
        }

        return { suggestions: [] };
      },
    });
  };

  const onChange = (v: string | undefined) => {
    const content = v ?? '';
    props.setFile((f) => (f ? { ...f, content } : f));
    setChanged(true);
    ensureSchemaLoaded(content);
  };

  const onClose = () => {
    if (props.promptUnedited && changed) {
      confirm('You have unsaved changes. Do you like to discard any changes?', (s) => {
        if (s) {
          setChanged(false);
          props.closeFn();
        }
      });
    } else {
      props.closeFn();
    }
  };

  const onSave = (): boolean => {
    if (!props.file) return false;
    if (props.validateOnSave && props.validateFn !== undefined) {
      const result = props.validateFn(props.file.content);
      if (result.error) {
        confirm(
          [
            'Your file contains the following error:',
            '',
            result.message ?? 'Unknown error',
            'Ignore the error and continue to save the file?',
          ].join('\n'),
          (s) => {
            if (s) {
              props.saveFn();
              setChanged(false);
              alert('File Saved!', 'Success');
            }
          },
        );
        return false;
      }
    }
    props.saveFn();
    setChanged(false);
    alert('File Saved!', 'Success');
    return true;
  };

  const onSaveAndEdit = () => {
    if (onSave()) {
      props.closeFn();
    }
  };

  const onValidate = () => {
    if (!props.file || props.validateFn === undefined) return;
    const result = props.validateFn(props.file.content);
    if (result.error) {
      alert(result.message ?? 'Validation failed');
    } else {
      alert(`${props.language.toUpperCase()} syntax validation success!`, 'Success');
    }
  };

  return (
    <Modal show={props.show} fullscreen={props.fullscreen} onHide={onClose}>
      <Modal.Header closeButton>
        <Modal.Title className="d-flex flex-wrap align-items-center gap-2 text-break">
          <span>
            Editing <code>{props.file?.name}</code> {props.editorSyntax}
          </span>
          {props.editorSyntax === 'xml' && xsdStatus === 'loading' && (
            <Badge bg="secondary" className="fs-6 fw-normal">
              Loading XSD…
            </Badge>
          )}
          {props.editorSyntax === 'xml' && xsdStatus === 'ready' && (
            <Badge bg="success" className="fs-6 fw-normal">
              XSD Autocomplete
            </Badge>
          )}
          {props.editorSyntax === 'xml' && xsdStatus === 'error' && (
            <Badge bg="warning" text="dark" className="fs-6 fw-normal">
              XSD Unavailable
            </Badge>
          )}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-0 overflow-hidden">
        <Editor
          height="100%"
          defaultLanguage={props.editorSyntax}
          defaultValue={props.file?.content ?? ''}
          theme={isEditorDarkTheme ? 'vs-dark' : 'light'}
          onMount={handleEditorMount}
          onChange={onChange}
        />
      </Modal.Body>
      <Modal.Footer className="flex-wrap justify-content-between align-items-center gap-2">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <TooltipButton
            tooltip={`Switch to ${isEditorDarkTheme ? 'Light Theme' : 'Dark Theme'}`}
            variant={isEditorDarkTheme ? 'light' : 'dark'}
            onClick={() => setIsEditorDarkTheme((s) => !s)}
          >
            <Palette />
          </TooltipButton>

          {!(isEditorDarkTheme || isUserHatesHisOrHerEyes) && (
            <TooltipButton
              tooltip="Click to dismiss and continue to hurt your eyes"
              variant="warning"
              onClick={() => setIsUserHatesHisOrHerEyes(true)}
            >
              Why are you using light theme? You hate your eyes? <code>#DarkMode</code>
            </TooltipButton>
          )}
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
          {changed && <em className="text-muted">You have unsaved changes*</em>}
          <TooltipButton tooltip="Close the editor" variant="danger" onClick={onClose}>
            <XLg className="me-1" />
            Close
          </TooltipButton>

          {props.validateFn !== undefined && (
            <TooltipButton
              tooltip={`Check the ${props.language.toUpperCase()} syntax and report if any error was found.`}
              variant="secondary"
              onClick={onValidate}
            >
              <QuestionCircle className="me-1" />
              Validate
            </TooltipButton>
          )}
          <TooltipButton
            tooltip={
              props.validateOnSave && props.validateFn !== undefined
                ? 'Perform syntax check and save the file'
                : 'Save the file'
            }
            onClick={onSave}
          >
            <Save2 className="me-1" />
            Save
          </TooltipButton>
          <TooltipButton
            tooltip={
              props.validateOnSave && props.validateFn !== undefined
                ? 'Perform syntax check, save the file and exit the editor'
                : 'Save the file and exit the editor'
            }
            variant="success"
            onClick={onSaveAndEdit}
          >
            <BoxArrowRight className="me-1" />
            Save and Exit
          </TooltipButton>
        </div>
      </Modal.Footer>
    </Modal>
  );
}

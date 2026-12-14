import Editor, { type OnMount } from '@monaco-editor/react';
import { type Dispatch, type SetStateAction, useEffect, useRef, useState } from 'react';
import { Badge, Modal } from 'react-bootstrap';
import { BoxArrowRight, Palette, QuestionCircle, Save2, XLg } from 'react-bootstrap-icons';
import { Trans, useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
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
      confirm(t('fileEditor.unsavedConfirm'), (s) => {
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
          t('fileEditor.saveWithErrors', {
            error: result.message ?? t('fileEditor.unknownError'),
          }),
          (s) => {
            if (s) {
              props.saveFn();
              setChanged(false);
              alert(t('fileEditor.fileSaved'), t('dialogs.successTitle'));
            }
          },
        );
        return false;
      }
    }
    props.saveFn();
    setChanged(false);
    alert(t('fileEditor.fileSaved'), t('dialogs.successTitle'));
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
      alert(result.message ?? t('fileEditor.validationFailed'));
    } else {
      alert(
        t('fileEditor.validationSuccess', { language: props.language.toUpperCase() }),
        t('dialogs.successTitle'),
      );
    }
  };

  return (
    <Modal show={props.show} fullscreen={props.fullscreen} onHide={onClose}>
      <Modal.Header closeButton>
        <Modal.Title className="d-flex flex-wrap align-items-center gap-2 text-break">
          <span>
            <Trans
              i18nKey="fileEditor.editing"
              values={{ name: props.file?.name ?? '', syntax: props.editorSyntax }}
              components={{ code: <code /> }}
            />
          </span>
          {props.editorSyntax === 'xml' && xsdStatus === 'loading' && (
            <Badge bg="secondary" className="fs-6 fw-normal">
              {t('fileEditor.xsdLoading')}
            </Badge>
          )}
          {props.editorSyntax === 'xml' && xsdStatus === 'ready' && (
            <Badge bg="success" className="fs-6 fw-normal">
              {t('fileEditor.xsdReady')}
            </Badge>
          )}
          {props.editorSyntax === 'xml' && xsdStatus === 'error' && (
            <Badge bg="warning" text="dark" className="fs-6 fw-normal">
              {t('fileEditor.xsdError')}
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
            tooltip={
              isEditorDarkTheme
                ? t('fileEditor.switchToLightTheme')
                : t('fileEditor.switchToDarkTheme')
            }
            ariaLabel={
              isEditorDarkTheme
                ? t('fileEditor.switchToLightTheme')
                : t('fileEditor.switchToDarkTheme')
            }
            variant={isEditorDarkTheme ? 'light' : 'dark'}
            onClick={() => setIsEditorDarkTheme((s) => !s)}
          >
            <Palette aria-hidden="true" />
          </TooltipButton>

          {!(isEditorDarkTheme || isUserHatesHisOrHerEyes) && (
            <TooltipButton
              tooltip={t('fileEditor.lightThemeJokeTooltip')}
              variant="warning"
              onClick={() => setIsUserHatesHisOrHerEyes(true)}
            >
              <Trans i18nKey="fileEditor.lightThemeJoke" components={{ code: <code /> }} />
            </TooltipButton>
          )}
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
          {changed && <em className="text-muted">{t('fileEditor.unsavedChanges')}</em>}
          <TooltipButton tooltip={t('fileEditor.closeTooltip')} variant="danger" onClick={onClose}>
            <XLg className="me-1" />
            {t('fileEditor.close')}
          </TooltipButton>

          {props.validateFn !== undefined && (
            <TooltipButton
              tooltip={t('fileEditor.validateTooltip', { language: props.language.toUpperCase() })}
              variant="secondary"
              onClick={onValidate}
            >
              <QuestionCircle className="me-1" />
              {t('fileEditor.validate')}
            </TooltipButton>
          )}
          <TooltipButton
            tooltip={
              props.validateOnSave && props.validateFn !== undefined
                ? t('fileEditor.saveTooltipWithCheck')
                : t('fileEditor.saveTooltip')
            }
            onClick={onSave}
          >
            <Save2 className="me-1" />
            {t('fileEditor.save')}
          </TooltipButton>
          <TooltipButton
            tooltip={
              props.validateOnSave && props.validateFn !== undefined
                ? t('fileEditor.saveAndExitTooltipWithCheck')
                : t('fileEditor.saveAndExitTooltip')
            }
            variant="success"
            onClick={onSaveAndEdit}
          >
            <BoxArrowRight className="me-1" />
            {t('fileEditor.saveAndExit')}
          </TooltipButton>
        </div>
      </Modal.Footer>
    </Modal>
  );
}

import Editor from '@monaco-editor/react';
import { type Dispatch, type SetStateAction, useState } from 'react';
import { Modal } from 'react-bootstrap';
import { BoxArrowRight, Palette, QuestionCircle, Save2, XLg } from 'react-bootstrap-icons';
import type { StoredFile } from '../../contexts/GlobalContext';
import type { XMLValidationResult } from '../../helpers/XMLValidate';
import useDialogs from '../../hooks/useDialogs';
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

export default function FileEditDialog(props: FileEditDialogProps) {
  const { alert, confirm } = useDialogs();
  const [isEditorDarkTheme, setIsEditorDarkTheme] = useState(true);
  const [isUserHatesHisOrHerEyes, setIsUserHatesHisOrHerEyes] = useState(false);
  const [changed, setChanged] = useState(false);

  const onChange = (v: string | undefined) => {
    const content = v ?? '';
    props.setFile((f) => (f ? { ...f, content } : f));
    setChanged(true);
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
        <Modal.Title>
          Editing <code>{props.file?.name}</code> {props.editorSyntax}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ padding: '0', overflowY: 'hidden' }}>
        <Editor
          height="100%"
          defaultLanguage={props.editorSyntax}
          defaultValue={props.file?.content ?? ''}
          theme={isEditorDarkTheme ? 'vs-dark' : 'light'}
          onChange={onChange}
        />
      </Modal.Body>
      <Modal.Footer>
        <TooltipButton
          tooltip={`Switch to ${isEditorDarkTheme ? 'Light Theme' : 'Dark Theme'}`}
          variant={isEditorDarkTheme ? 'light' : 'dark'}
          onClick={() => setIsEditorDarkTheme((s) => !s)}
          className="me-auto"
        >
          <Palette />
        </TooltipButton>

        {!(isEditorDarkTheme || isUserHatesHisOrHerEyes) && (
          <TooltipButton
            tooltip="Click to dismiss and continue to hurt your eyes"
            variant="warning"
            onClick={() => setIsUserHatesHisOrHerEyes(true)}
            className="me-auto"
          >
            Why are you using light theme? You hate your eyes? <code>#DarkMode</code>
          </TooltipButton>
        )}

        {changed && <em style={{ color: 'grey' }}>You have unsaved changes*</em>}
        <TooltipButton tooltip="Close the editor" variant="danger" onClick={onClose}>
          <XLg /> Close
        </TooltipButton>

        {props.validateFn !== undefined && (
          <TooltipButton
            tooltip={`Check the ${props.language.toUpperCase()} syntax and report if any error was found.`}
            variant="secondary"
            onClick={onValidate}
          >
            <QuestionCircle /> Validate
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
          <Save2 /> Save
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
          <BoxArrowRight /> Save and Exit
        </TooltipButton>
      </Modal.Footer>
    </Modal>
  );
}

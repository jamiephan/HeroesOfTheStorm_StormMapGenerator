import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { Form } from 'react-bootstrap';
import type { StoredFile } from '../../contexts/GlobalContext';
import type { XMLTemplate } from '../../helpers/BuildXMLTemplate';
import type { XMLValidationResult } from '../../helpers/XMLValidate';
import FileList from './FileList';
import FileUploadBar from './FileUploadBar';

export interface FileManagerProps {
  files: StoredFile[];
  setFiles: Dispatch<SetStateAction<StoredFile[]>>;
  fileType: string;
  mimeType?: string;
  editorSyntax?: string;
  validator?: (content: string) => XMLValidationResult;
  template: (template: XMLTemplate) => string;
  children?: ReactNode;
}

export default function FileManager(props: FileManagerProps) {
  return (
    <Form.Group className="mb-3">
      <Form.Label>
        Additional <code>{props.fileType.toUpperCase()}</code> Files:
      </Form.Label>
      <FileList
        files={props.files}
        setFiles={props.setFiles}
        fileType={props.fileType}
        editorSyntax={props.editorSyntax ?? props.fileType.toLowerCase()}
        editorValidatorFn={props.validator}
      />

      <Form.Text className="text-muted">{props.children}</Form.Text>

      <FileUploadBar
        files={props.files}
        setFiles={props.setFiles}
        fileType={props.fileType}
        templateFn={props.template}
      />
    </Form.Group>
  );
}

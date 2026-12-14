import type { Dispatch, SetStateAction } from 'react';
import {
  Button,
  ButtonGroup,
  ButtonToolbar,
  Dropdown,
  Spinner,
  SplitButton,
} from 'react-bootstrap';
import { PlusLg, Upload } from 'react-bootstrap-icons';
import type { XMLTemplate } from '../../helpers/BuildXMLTemplate';
import { useTemplates } from '../../hooks/useApi';
import useDialogs from '../../hooks/useDialogs';
import type { StoredFile } from '../../store/useAppStore';

const isAscii = (value: string): boolean => {
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) > 0x7f) {
      return false;
    }
  }
  return true;
};

export interface FileUploadBarProps {
  files: StoredFile[];
  setFiles: Dispatch<SetStateAction<StoredFile[]>>;
  fileType: string;
  templateFn: (template: XMLTemplate) => string;
}

export default function FileUploadBar(props: FileUploadBarProps) {
  const { alert, prompt } = useDialogs();
  const { templates, isLoading: isLoadingTemplates } = useTemplates(props.fileType);

  const handleUploadFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = `.${props.fileType.toLowerCase()}`;

    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!file.name.toLowerCase().endsWith(`.${props.fileType.toLowerCase()}`)) {
        alert('Invalid File type');
        return;
      }
      if (!isAscii(file.name)) {
        alert('The file name contains invalid characters. Only ASCII characters are allowed.');
        return;
      }
      if (props.files.some((f) => f.name === file.name.toLowerCase())) {
        alert('Duplicate File Detected');
        return;
      }
      const content = await file.text();
      props.setFiles((fs) => [...fs, { name: file.name.toLowerCase(), content }]);
    };

    input.click();
  };

  const handleNewFile = (templateId: number) => {
    if (templates.length === 0) {
      alert(`No ${props.fileType.toUpperCase()} Templates available. Try refresh the page.`);
      return;
    }

    prompt(
      `Using example: ${templates[templateId].name}\n\nPlease enter the new ${props.fileType.toUpperCase()} filename:`,
      (inputName) => {
        if (inputName === false) return;
        if (!inputName) {
          alert('Empty File Name');
          return;
        }
        const ext = `.${props.fileType.toLowerCase()}`;
        let fileName = inputName.toLocaleLowerCase();
        fileName = fileName.endsWith(ext) ? fileName : `${fileName}${ext}`;
        if (!isAscii(fileName)) {
          alert('The file name contains invalid characters. Only ASCII characters are allowed.');
          return;
        }
        if (fileName && !props.files.some((f) => f.name === fileName) && fileName !== ext) {
          props.setFiles((fs) => [
            ...fs,
            {
              name: fileName,
              content: props.templateFn(templates[templateId]),
            },
          ]);
        } else {
          alert('Invalid File name / Duplicated File name');
        }
      },
    );
  };

  return (
    <ButtonToolbar className="mt-3 gap-2">
      <ButtonGroup>
        <SplitButton
          id={`new-${props.fileType.toLowerCase()}-file`}
          variant="primary"
          title={
            isLoadingTemplates ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" />
                Loading {props.fileType.toUpperCase()} Examples ...
              </>
            ) : (
              <>
                <PlusLg className="me-1" />
                New {props.fileType.toUpperCase()} File
              </>
            )
          }
          onClick={() => handleNewFile(0)}
          disabled={isLoadingTemplates}
        >
          <Dropdown.Header>{props.fileType.toUpperCase()} File Examples</Dropdown.Header>
          {templates.map((t, i) => {
            if (i === 0) return null;
            return (
              <Dropdown.Item key={t.name} onClick={() => handleNewFile(i)}>
                {t.name}
              </Dropdown.Item>
            );
          })}
        </SplitButton>

        <Button variant="outline-primary" onClick={handleUploadFile}>
          <Upload className="me-1" />
          Upload {props.fileType.toUpperCase()} File
        </Button>
      </ButtonGroup>
    </ButtonToolbar>
  );
}

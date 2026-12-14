import type { Dispatch, SetStateAction } from 'react';
import { Button, ButtonToolbar, Dropdown, Spinner, SplitButton } from 'react-bootstrap';
import { PlusLg, Upload } from 'react-bootstrap-icons';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const { alert, prompt } = useDialogs();
  const { templates, isLoading: isLoadingTemplates } = useTemplates(props.fileType);
  const fileTypeUpper = props.fileType.toUpperCase();

  const handleUploadFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = `.${props.fileType.toLowerCase()}`;

    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!file.name.toLowerCase().endsWith(`.${props.fileType.toLowerCase()}`)) {
        alert(t('fileManager.invalidFileType'));
        return;
      }
      if (!isAscii(file.name)) {
        alert(t('fileManager.invalidChars'));
        return;
      }
      if (props.files.some((f) => f.name === file.name.toLowerCase())) {
        alert(t('fileManager.duplicateFile'));
        return;
      }
      const content = await file.text();
      props.setFiles((fs) => [...fs, { name: file.name.toLowerCase(), content }]);
    };

    input.click();
  };

  const handleNewFile = (templateId: number) => {
    if (templates.length === 0) {
      alert(t('fileManager.noTemplates', { fileType: fileTypeUpper }));
      return;
    }

    prompt(
      t('fileManager.promptNewFile', {
        exampleName: templates[templateId].name,
        fileType: fileTypeUpper,
      }),
      (inputName) => {
        if (inputName === false) return;
        if (!inputName) {
          alert(t('fileManager.emptyFileName'));
          return;
        }
        const ext = `.${props.fileType.toLowerCase()}`;
        let fileName = inputName.toLocaleLowerCase();
        fileName = fileName.endsWith(ext) ? fileName : `${fileName}${ext}`;
        if (!isAscii(fileName)) {
          alert(t('fileManager.invalidChars'));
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
          alert(t('fileManager.invalidOrDuplicate'));
        }
      },
    );
  };

  return (
    <ButtonToolbar className="mt-3 gap-2 flex-wrap">
      <SplitButton
        id={`new-${props.fileType.toLowerCase()}-file`}
        variant="primary"
        title={
          isLoadingTemplates ? (
            <>
              <Spinner animation="border" size="sm" className="me-1" />
              {t('fileManager.loadingExamples', { fileType: fileTypeUpper })}
            </>
          ) : (
            <>
              <PlusLg className="me-1" />
              {t('fileManager.newFile', { fileType: fileTypeUpper })}
            </>
          )
        }
        onClick={() => handleNewFile(0)}
        disabled={isLoadingTemplates}
      >
        <Dropdown.Header>{t('fileManager.fileExamples', { fileType: fileTypeUpper })}</Dropdown.Header>
        {templates.map((tpl, i) => {
          if (i === 0) return null;
          return (
            <Dropdown.Item key={tpl.name} onClick={() => handleNewFile(i)}>
              {tpl.name}
            </Dropdown.Item>
          );
        })}
      </SplitButton>

      <Button variant="outline-primary" onClick={handleUploadFile}>
        <Upload className="me-1" />
        {t('fileManager.uploadFile', { fileType: fileTypeUpper })}
      </Button>
    </ButtonToolbar>
  );
}

import { type Dispatch, lazy, type SetStateAction, Suspense, useState } from 'react';
import { ListGroup } from 'react-bootstrap';
import { Trans, useTranslation } from 'react-i18next';
import type { StoredFile } from '../../store/useAppStore';
import type { XMLValidationResult } from '../../helpers/XMLValidate';
import useDialogs from '../../hooks/useDialogs';
import FileListItem from './FileListItem';

const FileEditDialog = lazy(() => import('./FileEditDialog'));

export interface FileListProps {
  files: StoredFile[];
  setFiles: Dispatch<SetStateAction<StoredFile[]>>;
  fileType: string;
  editorSyntax: string;
  editorValidatorFn?: (content: string) => XMLValidationResult;
}

export default function FileList(props: FileListProps) {
  const { t } = useTranslation();
  const { alert, confirm, prompt } = useDialogs();
  const [editingFile, setEditingFile] = useState<StoredFile | null>(null);

  const fileExist = (name: string) => props.files.some((f) => f.name === name);

  const downloadFile = (name: string) => {
    const file = props.files.find((f) => f.name.toLowerCase() === name.toLowerCase());
    if (!file) {
      alert(t('fileManager.invalidFileName'));
      return;
    }

    const blob = new Blob([file.content]);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const deleteFile = (name: string) => {
    if (!fileExist(name)) {
      alert(t('fileManager.invalidFileName'));
      return;
    }

    confirm(t('fileManager.confirmDelete', { name }), (s) => {
      if (s) props.setFiles((fs) => fs.filter((f) => f.name !== name));
    });
  };

  const renameFile = (name: string) => {
    if (!fileExist(name)) {
      alert(t('fileManager.invalidFileName'));
      return;
    }

    prompt(t('fileManager.promptRename', { name }), (inputName) => {
      if (inputName) {
        let newName = inputName.toLowerCase();
        const ext = `.${props.fileType.toLowerCase()}`;
        if (!newName.endsWith(ext)) newName += ext;

        if (!fileExist(newName)) {
          props.setFiles((f) =>
            f.map((item) => (item.name === name ? { ...item, name: newName } : item)),
          );
        } else {
          alert(t('fileManager.renameExists', { newName }));
        }
      } else {
        alert(t('fileManager.invalidFileName'));
      }
    });
  };

  const editFile = (name: string) => {
    const file = props.files.find((f) => f.name.toLowerCase() === name.toLowerCase());
    if (!file) {
      alert(t('fileManager.invalidFileName'));
      return;
    }
    setEditingFile({ ...file });
  };

  const saveFile = () => {
    if (!editingFile) return;
    props.setFiles((fs) =>
      fs.map((f) =>
        f.name.toLowerCase() === editingFile.name.toLowerCase()
          ? { ...f, content: editingFile.content }
          : f,
      ),
    );
  };

  return (
    <>
      {props.files.length > 0 ? (
        <ListGroup className="mb-3">
          {props.files.map((f) => (
            <FileListItem
              key={f.name}
              name={f.name}
              downloadFn={() => downloadFile(f.name)}
              deleteFn={() => deleteFile(f.name)}
              renameFn={() => renameFile(f.name)}
              editFn={() => editFile(f.name)}
            />
          ))}
        </ListGroup>
      ) : (
        <p className="text-muted small mb-2">
          <Trans
            i18nKey="fileManager.noFilesYet"
            values={{ fileType: props.fileType.toUpperCase() }}
            components={{ code: <code /> }}
          />
        </p>
      )}

      {editingFile !== null && (
        <Suspense fallback={null}>
          <FileEditDialog
            show={true}
            fullscreen={true}
            closeFn={() => setEditingFile(null)}
            saveFn={saveFile}
            validateFn={props.editorValidatorFn}
            validateOnSave={true}
            language={props.fileType.toLowerCase()}
            editorSyntax={props.editorSyntax}
            promptUnedited={true}
            file={editingFile}
            setFile={setEditingFile}
          />
        </Suspense>
      )}
    </>
  );
}

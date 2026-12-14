import { type Dispatch, type SetStateAction, useState } from 'react';
import { ListGroup } from 'react-bootstrap';
import type { StoredFile } from '../../store/useAppStore';
import type { XMLValidationResult } from '../../helpers/XMLValidate';
import useDialogs from '../../hooks/useDialogs';
import FileEditDialog from './FileEditDialog';
import FileListItem from './FileListItem';

export interface FileListProps {
  files: StoredFile[];
  setFiles: Dispatch<SetStateAction<StoredFile[]>>;
  fileType: string;
  editorSyntax: string;
  editorValidatorFn?: (content: string) => XMLValidationResult;
}

export default function FileList(props: FileListProps) {
  const { alert, confirm, prompt } = useDialogs();
  const [editingFile, setEditingFile] = useState<StoredFile | null>(null);

  const fileExist = (name: string) => props.files.some((f) => f.name === name);

  const downloadFile = (name: string) => {
    const file = props.files.find((f) => f.name.toLowerCase() === name.toLowerCase());
    if (!file) {
      alert('Invalid File Name');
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
      alert('Invalid File Name');
      return;
    }

    confirm(`Are you sure you want to delete ${name}?`, (s) => {
      if (s) props.setFiles((fs) => fs.filter((f) => f.name !== name));
    });
  };

  const renameFile = (name: string) => {
    if (!fileExist(name)) {
      alert('Invalid File Name');
      return;
    }

    prompt(`Please enter a new name for ${name}: `, (inputName) => {
      if (inputName) {
        let newName = inputName.toLowerCase();
        const ext = `.${props.fileType.toLowerCase()}`;
        if (!newName.endsWith(ext)) newName += ext;

        if (!fileExist(newName)) {
          props.setFiles((f) =>
            f.map((item) => (item.name === name ? { ...item, name: newName } : item)),
          );
        } else {
          alert(`Unable to rename the file. "${newName}" already exist.`);
        }
      } else {
        alert('Invalid File Name');
      }
    });
  };

  const editFile = (name: string) => {
    const file = props.files.find((f) => f.name.toLowerCase() === name.toLowerCase());
    if (!file) {
      alert('Invalid File Name');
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
          No <code>{props.fileType.toUpperCase()}</code> files added yet.
        </p>
      )}

      <FileEditDialog
        show={editingFile !== null}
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
    </>
  );
}

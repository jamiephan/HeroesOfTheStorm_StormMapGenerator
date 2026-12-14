import { ButtonGroup, ButtonToolbar, ListGroup } from 'react-bootstrap';
import { Download, InputCursorText, Pencil, Trash } from 'react-bootstrap-icons';
import TooltipButton from '../Shared/TooltipButton';

export interface FileListItemProps {
  name: string;
  editFn: () => void;
  renameFn: () => void;
  downloadFn: () => void;
  deleteFn: () => void;
}

export default function FileListItem(props: FileListItemProps) {
  return (
    <ListGroup.Item>
      <ButtonToolbar className="flex-wrap align-items-center justify-content-between gap-2">
        <div className="me-auto py-1 text-break" style={{ minWidth: 0 }}>
          <code>{props.name}</code>
        </div>
        <ButtonGroup size="sm" className="flex-shrink-0">
          <TooltipButton tooltip="Edit" variant="success" onClick={props.editFn}>
            <Pencil />
          </TooltipButton>
          <TooltipButton tooltip="Rename" variant="primary" onClick={props.renameFn}>
            <InputCursorText />
          </TooltipButton>
          <TooltipButton tooltip="Download" variant="warning" onClick={props.downloadFn}>
            <Download />
          </TooltipButton>
          <TooltipButton tooltip="Delete" variant="danger" onClick={props.deleteFn}>
            <Trash />
          </TooltipButton>
        </ButtonGroup>
      </ButtonToolbar>
    </ListGroup.Item>
  );
}

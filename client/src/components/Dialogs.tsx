import { useEffect, useId, useRef, useState } from 'react';
import { Button, Form, Modal } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';

import { useAppStore } from '../store/useAppStore';

export default function Dialogs() {
  const { t } = useTranslation();
  const promptInputId = useId();
  const dialog = useAppStore((s) => s.dialog);
  const closeDialog = useAppStore((s) => s.closeDialog);
  const [promptInputValue, setPromptInputValue] = useState('');
  const inputHtml = useRef<HTMLInputElement | null>(null);

  const handleAlertClose = () => {
    closeDialog();
    dialog.onClose();
  };

  const handleConfirmClose = (status = false) => {
    closeDialog();
    dialog.onClose(status);
  };

  const handlePromptSubmit = () => {
    closeDialog();
    dialog.onClose(promptInputValue);
    setPromptInputValue('');
  };

  const handlePromptClose = () => {
    closeDialog();
    dialog.onClose(false);
    setPromptInputValue('');
  };

  useEffect(() => {
    if (dialog.dialogType === 'PROMPT') {
      inputHtml.current?.focus();
    }
  }, [dialog.dialogType]);

  return (
    <>
      {dialog.dialogType === 'ALERT' && (
        <Modal size="lg" centered show={dialog.show} onHide={handleAlertClose}>
          <Modal.Header closeButton>
            {dialog.title && <Modal.Title>{dialog.title}</Modal.Title>}
          </Modal.Header>
          <Modal.Body>{dialog.message}</Modal.Body>
          <Modal.Footer>
            <Button onClick={handleAlertClose}>{t('dialogs.close')}</Button>
          </Modal.Footer>
        </Modal>
      )}

      {dialog.dialogType === 'CONFIRM' && (
        <Modal size="lg" centered show={dialog.show} onHide={() => handleConfirmClose(false)}>
          <Modal.Header closeButton>
            {dialog.title && <Modal.Title>{dialog.title}</Modal.Title>}
          </Modal.Header>
          <Modal.Body>{dialog.message}</Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => handleConfirmClose(false)}>
              {t('dialogs.cancel')}
            </Button>
            <Button variant="primary" onClick={() => handleConfirmClose(true)}>
              {t('dialogs.ok')}
            </Button>
          </Modal.Footer>
        </Modal>
      )}

      {dialog.dialogType === 'PROMPT' && (
        <Modal size="lg" centered show={dialog.show} onHide={handlePromptClose}>
          <Modal.Header closeButton>
            {dialog.title && <Modal.Title>{dialog.title}</Modal.Title>}
          </Modal.Header>
          <Modal.Body>
            <Form
              onSubmit={(e) => {
                e.preventDefault();
                handlePromptSubmit();
              }}
            >
              <Form.Group className="mb-3">
                <Form.Label htmlFor={promptInputId}>{dialog.message}</Form.Label>
                <Form.Control
                  id={promptInputId}
                  type="text"
                  autoFocus
                  value={promptInputValue}
                  ref={inputHtml}
                  onChange={(e) => setPromptInputValue(e.target.value)}
                />
              </Form.Group>
            </Form>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={handlePromptClose}>
              {t('dialogs.cancel')}
            </Button>
            <Button variant="primary" onClick={handlePromptSubmit}>
              {t('dialogs.ok')}
            </Button>
          </Modal.Footer>
        </Modal>
      )}
    </>
  );
}

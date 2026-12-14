import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store/useAppStore';

export default function useDialogs() {
  const { t } = useTranslation();
  const showDialog = useAppStore((s) => s.showDialog);

  const alert = (message: string, title = t('dialogs.errorTitle'), callback?: () => void) => {
    showDialog({
      message: <pre>{message}</pre>,
      title,
      onClose: callback ? () => callback() : undefined,
      dialogType: 'ALERT',
    });
  };

  const confirm = (message: string, callback?: (confirmed: boolean) => void) => {
    showDialog({
      message: <pre>{message}</pre>,
      title: t('dialogs.confirmTitle'),
      onClose: callback ? (result) => callback(Boolean(result)) : undefined,
      dialogType: 'CONFIRM',
    });
  };

  const prompt = (message: string, callback?: (value: string | false) => void) => {
    showDialog({
      message: <pre>{message}</pre>,
      title: t('dialogs.promptTitle'),
      onClose: callback
        ? (result) => callback(typeof result === 'string' ? result : false)
        : undefined,
      dialogType: 'PROMPT',
    });
  };

  return {
    alert,
    confirm,
    prompt,
  };
}

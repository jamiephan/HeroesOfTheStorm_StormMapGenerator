import { Container } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';

import Dialogs from './components/Dialogs';
import MainForm from './components/MainForm';
import ThankYouBox from './components/ThankYouBox';
import TitleBar from './components/TitleBar';

export default function App() {
  const { t } = useTranslation();

  return (
    <>
      <TitleBar />
      <Container className="py-4">
        <h1 className="mb-3">{t('app.title')}</h1>
        <MainForm />
        <ThankYouBox />
      </Container>
      <Dialogs />
    </>
  );
}

import { Container } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';

import Dialogs from './components/Dialogs';
import MainForm from './components/MainForm';
import ThankYouBox from './components/ThankYouBox';
import TitleBar from './components/TitleBar';

export default function App() {
  const { t } = useTranslation();

  return (
    <div className="app-shell d-flex flex-column min-vh-100">
      <a
        href="#main-content"
        className="visually-hidden-focusable position-fixed top-0 start-0 p-2 bg-dark text-light z-3"
      >
        {t('app.skipToMain')}
      </a>
      <header>
        <TitleBar />
      </header>
      <Container as="main" id="main-content" tabIndex={-1} className="py-4 flex-grow-1">
        <h1 className="mb-3">{t('app.title')}</h1>
        <MainForm />
      </Container>
      <ThankYouBox />
      <Dialogs />
    </div>
  );
}

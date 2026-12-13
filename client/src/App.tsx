import { Container } from 'react-bootstrap';

import Dialogs from './components/Dialogs';
import MainForm from './components/MainForm';
import ThankYouBox from './components/ThankYouBox';
import TitleBar from './components/TitleBar';
import { Provider as GlobalContextProvider } from './contexts/GlobalContext';

export default function App() {
  return (
    <GlobalContextProvider>
      <TitleBar />
      <Container>
        <h1 style={{ paddingTop: '72px' }}>Storm Map Generator</h1>
        <MainForm />
        <ThankYouBox />
      </Container>
      <Dialogs />
    </GlobalContextProvider>
  );
}

import { Container } from 'react-bootstrap';

import Dialogs from './components/Dialogs';
import MainForm from './components/MainForm';
import ThankYouBox from './components/ThankYouBox';
import TitleBar from './components/TitleBar';

export default function App() {
  return (
    <>
      <TitleBar />
      <Container className="py-4">
        <h1 className="mb-3">Storm Map Generator</h1>
        <MainForm />
        <ThankYouBox />
      </Container>
      <Dialogs />
    </>
  );
}

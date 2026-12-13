import { type CSSProperties, useContext } from 'react';
import { Button, Container, Nav, Navbar } from 'react-bootstrap';

import GlobalContext from '../contexts/GlobalContext';

type DragStyle = CSSProperties & { WebkitAppRegion?: 'drag' | 'no-drag' };

export default function TitleBar() {
  const { state } = useContext(GlobalContext);

  const navbarStyle: DragStyle = state.installer.isInstaller ? { WebkitAppRegion: 'drag' } : {};
  const closeButtonStyle: DragStyle = { WebkitAppRegion: 'no-drag' };

  return (
    <Navbar bg="dark" variant="dark" style={navbarStyle} className="titleBar">
      <Container>
        <Navbar.Brand href="/#">
          <img
            alt=""
            src="/logo192.png"
            width="30"
            height="30"
            className="d-inline-block align-top"
          />{' '}
          Storm Map Generator
          {state.installer.isInstaller &&
            state.installer.mapName &&
            ` - for ${state.installer.mapName}`}
        </Navbar.Brand>
        {state.installer.isInstaller && (
          <Navbar.Collapse>
            <Nav className="me-auto my-2 my-lg-0" />
            <Button variant="danger" style={closeButtonStyle} onClick={() => window.close()}>
              Close
            </Button>
          </Navbar.Collapse>
        )}
      </Container>
    </Navbar>
  );
}

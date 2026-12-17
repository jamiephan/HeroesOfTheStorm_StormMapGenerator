import { type CSSProperties, useState } from 'react';
import { Badge, Button, Container, Nav, Navbar } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';

import { countGameStringLines } from '../helpers/gameStrings';
import { type TabKey, useAppStore } from '../store/useAppStore';

type DragStyle = CSSProperties & { WebkitAppRegion?: 'drag' | 'no-drag' };

export default function TitleBar() {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const installer = useAppStore((s) => s.installer);
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const modsCount = useAppStore((s) => s.mods.length);
  const gameStringsCount = useAppStore((s) => countGameStringLines(s.gameStrings));
  const xmlFilesCount = useAppStore((s) => s.xmlFiles.length);
  const changedOptionsCount = useAppStore((s) => s.changedOptionsCount);

  const navbarStyle: DragStyle = installer.isInstaller
    ? { WebkitAppRegion: 'drag', userSelect: 'none' }
    : {};
  const noDragStyle: DragStyle = installer.isInstaller ? { WebkitAppRegion: 'no-drag' } : {};
  const dragRegion = installer.isInstaller ? 'deep' : undefined;
  const noDragRegion = installer.isInstaller ? 'false' : undefined;

  const navItems: Array<{ key: TabKey; label: string; count?: number }> = [
    { key: 'general', label: t('tabs.general') },
    { key: 'additionalmods', label: t('tabs.additionalMods'), count: modsCount },
    { key: 'gamestrings', label: t('tabs.gameStrings'), count: gameStringsCount },
    { key: 'xmlfile', label: t('tabs.xmlFiles'), count: xmlFilesCount },
    { key: 'advancedoptions', label: t('tabs.advancedOptions'), count: changedOptionsCount },
  ];

  const handleSelectTab = (key: TabKey) => {
    setActiveTab(key);
    setMenuOpen(false);
  };

  return (
    <Navbar
      bg="dark"
      variant="dark"
      expand="md"
      sticky="top"
      expanded={menuOpen}
      onToggle={setMenuOpen}
      style={navbarStyle}
      data-tauri-drag-region={dragRegion}
      className="shadow-sm"
    >
      <Container>
        <Navbar.Brand
          href={installer.isInstaller ? undefined : '/#'}
          className="d-flex align-items-center gap-2 text-wrap me-auto"
        >
          <img
            alt=""
            src="/logo192.png"
            width="30"
            height="30"
            decoding="async"
            className="d-inline-block align-top flex-shrink-0"
          />
          <span>
            {t('app.title')}
            {installer.isInstaller &&
              installer.mapName &&
              t('app.forMap', { mapName: installer.mapName })}
          </span>
        </Navbar.Brand>
        <Navbar.Toggle
          aria-controls="main-navbar-nav"
          aria-label={t('app.toggleNavigation')}
          style={noDragStyle}
          data-tauri-drag-region={noDragRegion}
        />
        <Navbar.Collapse id="main-navbar-nav">
          <Nav
            className="d-md-none mt-2 mb-1"
            style={noDragStyle}
            data-tauri-drag-region={noDragRegion}
          >
            {navItems.map(({ key, label, count }) => (
              <Nav.Link
                key={key}
                active={activeTab === key}
                onClick={() => handleSelectTab(key)}
                className="d-flex align-items-center justify-content-between"
              >
                <span>{label}</span>
                {count !== undefined && count > 0 && (
                  <Badge bg="secondary" pill>
                    {count}
                  </Badge>
                )}
              </Nav.Link>
            ))}
          </Nav>
          {installer.isInstaller && (
            <div className="d-flex ms-md-auto mt-2 mt-md-0">
              <Button
                variant="danger"
                size="sm"
                style={noDragStyle}
                data-tauri-drag-region={noDragRegion}
                onClick={() => window.close()}
              >
                {t('app.close')}
              </Button>
            </div>
          )}
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

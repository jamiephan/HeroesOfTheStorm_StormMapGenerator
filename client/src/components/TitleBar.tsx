import type { CSSProperties } from 'react';
import { Button, Container, Dropdown, Navbar } from 'react-bootstrap';
import { Globe } from 'react-bootstrap-icons';
import { useTranslation } from 'react-i18next';

import {
  isSupportedLanguage,
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
} from '../i18n';
import { useAppStore } from '../store/useAppStore';

type DragStyle = CSSProperties & { WebkitAppRegion?: 'drag' | 'no-drag' };

export default function TitleBar() {
  const { t, i18n } = useTranslation();
  const installer = useAppStore((s) => s.installer);

  const navbarStyle: DragStyle = installer.isInstaller ? { WebkitAppRegion: 'drag' } : {};
  const noDragStyle: DragStyle = { WebkitAppRegion: 'no-drag' };

  const currentLang: SupportedLanguage = isSupportedLanguage(i18n.resolvedLanguage)
    ? i18n.resolvedLanguage
    : 'en';

  return (
    <Navbar bg="dark" variant="dark" sticky="top" style={navbarStyle} className="shadow-sm">
      <Container className="flex-wrap gap-2">
        <Navbar.Brand href="/#" className="d-flex align-items-center gap-2 text-wrap me-auto">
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
        <div className="d-flex align-items-center gap-2" style={noDragStyle}>
          <Dropdown align="end">
            <Dropdown.Toggle
              id="language-switcher"
              variant="outline-secondary"
              size="sm"
              aria-label={t('app.language')}
            >
              <Globe className="me-1" aria-hidden="true" />
              {currentLang.toUpperCase()}
            </Dropdown.Toggle>
            <Dropdown.Menu>
              {SUPPORTED_LANGUAGES.map((lang) => (
                <Dropdown.Item
                  key={lang}
                  active={lang === currentLang}
                  onClick={() => void i18n.changeLanguage(lang)}
                >
                  {LANGUAGE_LABELS[lang]}
                </Dropdown.Item>
              ))}
            </Dropdown.Menu>
          </Dropdown>
          {installer.isInstaller && (
            <Button variant="danger" size="sm" onClick={() => window.close()}>
              {t('app.close')}
            </Button>
          )}
        </div>
      </Container>
    </Navbar>
  );
}

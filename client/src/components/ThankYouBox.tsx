import { Fragment, useState } from 'react';
import { Badge, Button, Container, Dropdown, Modal, Pagination, Spinner } from 'react-bootstrap';
import { Globe } from 'react-bootstrap-icons';
import { Trans, useTranslation } from 'react-i18next';
import packageJson from '../../../package.json';
import {
  type ChangelogRelease,
  parseChangelog,
  parseInlineMarkdown,
} from '../helpers/parseChangelog';
import {
  DEFAULT_LANGUAGE,
  isSupportedLanguage,
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage,
  urlLanguage,
} from '../i18n';

const RELEASES_PER_PAGE = 5;

function InlineMarkdown({ text }: { text: string }) {
  return (
    <>
      {parseInlineMarkdown(text).map((token, index) => {
        switch (token.type) {
          case 'code':
            return <code key={index}>{token.value}</code>;
          case 'bold':
            return <strong key={index}>{token.value}</strong>;
          case 'link':
            return (
              <a key={index} href={token.href} target="_blank" rel="noreferrer">
                {token.label}
              </a>
            );
          default:
            return <Fragment key={index}>{token.value}</Fragment>;
        }
      })}
    </>
  );
}

export default function ThankYouBox() {
  const { t, i18n } = useTranslation();
  const [showChangelog, setShowChangelog] = useState(false);
  const [changelogReleases, setChangelogReleases] = useState<ChangelogRelease[] | null>(null);
  const [changelogPage, setChangelogPage] = useState(1);

  const currentLang: SupportedLanguage = isSupportedLanguage(i18n.resolvedLanguage)
    ? i18n.resolvedLanguage
    : DEFAULT_LANGUAGE;

  const handleShowChangelog = () => {
    setShowChangelog(true);
    setChangelogPage(1);
    if (changelogReleases === null) {
      void import('../../../CHANGELOG.md?raw').then((mod) => {
        setChangelogReleases(parseChangelog(mod.default));
      });
    }
  };

  const totalReleases = changelogReleases?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalReleases / RELEASES_PER_PAGE));
  const startIndex = (changelogPage - 1) * RELEASES_PER_PAGE;
  const paginatedReleases = changelogReleases
    ? changelogReleases.slice(startIndex, startIndex + RELEASES_PER_PAGE)
    : [];

  return (
    <footer className="bg-dark border-top border-secondary border-opacity-25 mt-4 py-4">
      <Container>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <h2 className="h5 mb-0 d-flex flex-wrap align-items-center gap-2">
            <span>{t('thankYou.heading')}</span>
            <Badge bg="secondary">v{packageJson.version}</Badge>
          </h2>
          {urlLanguage === null && (
            <Dropdown align="end" drop="up">
              <Dropdown.Toggle
                id="language-switcher"
                variant="dark"
                size="sm"
                className="border border-secondary border-opacity-25 shadow-none"
                aria-label={t('app.language')}
              >
                <Globe className="me-1" aria-hidden="true" />
                {LANGUAGE_LABELS[currentLang]}
              </Dropdown.Toggle>
              <Dropdown.Menu style={{ maxHeight: 'min(24rem, 45dvh)', overflowY: 'auto' }}>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <Dropdown.Item
                    key={lang}
                    lang={lang}
                    active={lang === currentLang}
                    onClick={() => void i18n.changeLanguage(lang)}
                  >
                    {LANGUAGE_LABELS[lang]}
                  </Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown>
          )}
        </div>

        <p className="mb-3">
          <Trans
            i18nKey="thankYou.instructions"
            components={{
              link1: (
                <a
                  href="https://jamiephan.github.io/HeroesOfTheStorm_TryMode2.0/install.html"
                  target="_blank"
                  rel="noreferrer"
                >
                  jamiephan/TryMode2.0/install.html
                </a>
              ),
            }}
          />
        </p>

        <Button variant="secondary" size="sm" onClick={handleShowChangelog}>
          {t('thankYou.showChangelog')}
        </Button>

        <Modal
          size="lg"
          scrollable
          centered
          show={showChangelog}
          onHide={() => setShowChangelog(false)}
        >
          <Modal.Header closeButton>
            <Modal.Title className="d-flex flex-wrap align-items-center gap-2">
              <span>{t('thankYou.changelogTitle')}</span>
              {totalReleases > 0 && (
                <span className="text-muted fs-6 fw-normal tabular-nums">
                  {t('thankYou.changelogRange', {
                    start: startIndex + 1,
                    end: Math.min(startIndex + RELEASES_PER_PAGE, totalReleases),
                    total: totalReleases,
                  })}
                </span>
              )}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {changelogReleases === null ? (
              <div className="d-flex justify-content-center my-4" role="status">
                <Spinner animation="border" size="sm" aria-hidden="true" />
                <span className="visually-hidden">{t('general.loading')}</span>
              </div>
            ) : (
              <ul className="mb-0">
                {paginatedReleases.map((release) => (
                  <Fragment key={release.version}>
                    <li>
                      {release.url ? (
                        <a href={release.url} target="_blank" rel="noreferrer">
                          {release.version}
                        </a>
                      ) : (
                        release.version
                      )}
                      {release.date ? ` (${release.date})` : ''}
                    </li>
                    <ul>
                      {release.sections.map((section, sectionIdx) =>
                        section.heading ? (
                          <Fragment key={`${release.version}-${section.heading}-${sectionIdx}`}>
                            <li>
                              <strong>{section.heading}</strong>
                            </li>
                            <ul>
                              {section.items.map((item, itemIdx) => (
                                <li key={itemIdx}>
                                  <InlineMarkdown text={item} />
                                </li>
                              ))}
                            </ul>
                          </Fragment>
                        ) : (
                          section.items.map((item, itemIdx) => (
                            <li key={`${sectionIdx}-${itemIdx}`}>
                              <InlineMarkdown text={item} />
                            </li>
                          ))
                        ),
                      )}
                    </ul>
                  </Fragment>
                ))}
              </ul>
            )}
          </Modal.Body>
          <Modal.Footer className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              {totalPages > 1 && (
                <nav aria-label={t('thankYou.changelogPagination')}>
                  <Pagination size="sm" className="flex-wrap mb-0">
                    <Pagination.Prev
                      disabled={changelogPage <= 1}
                      onClick={() => setChangelogPage((p) => Math.max(1, p - 1))}
                    />
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                      <Pagination.Item
                        key={page}
                        active={page === changelogPage}
                        onClick={() => setChangelogPage(page)}
                      >
                        {page}
                      </Pagination.Item>
                    ))}
                    <Pagination.Next
                      disabled={changelogPage >= totalPages}
                      onClick={() => setChangelogPage((p) => Math.min(totalPages, p + 1))}
                    />
                  </Pagination>
                </nav>
              )}
            </div>
            <Button variant="secondary" onClick={() => setShowChangelog(false)}>
              {t('dialogs.close')}
            </Button>
          </Modal.Footer>
        </Modal>

        <hr />
        <p className="mb-2">
          <Trans
            i18nKey="thankYou.createdBy"
            components={{
              link1: (
                <a href="https://github.com/jamiephan" target="_blank" rel="noreferrer">
                  Jamie Phan
                </a>
              ),
              link2: (
                <a
                  href="https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator"
                  target="_blank"
                  rel="noreferrer"
                >
                  Source Code
                </a>
              ),
            }}
          />
        </p>
        <p className="mb-0">
          <span className="text-muted small">{t('thankYou.disclaimer')}</span>
        </p>
      </Container>
    </footer>
  );
}

import { Fragment, useState } from 'react';
import { Alert, Badge, Button } from 'react-bootstrap';
import { Trans, useTranslation } from 'react-i18next';
import changelogMarkdown from '../../../CHANGELOG.md?raw';
import packageJson from '../../../package.json';
import { parseChangelog, parseInlineMarkdown } from '../helpers/parseChangelog';

const changelogReleases = parseChangelog(changelogMarkdown);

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
  const { t } = useTranslation();
  const [showChangelog, setShowChangelog] = useState(false);

  return (
    <Alert variant="dark" className="mt-4">
      <Alert.Heading className="d-flex flex-wrap align-items-center gap-2">
        <span>{t('thankYou.heading')}</span>
        <Badge bg="secondary" className="fs-6">
          v{packageJson.version}
        </Badge>
      </Alert.Heading>
      <p>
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
      {showChangelog ? (
        <>
          <Button variant="secondary" size="sm" onClick={() => setShowChangelog(false)}>
            {t('thankYou.hideChangelog')}
          </Button>
          <hr />
          {t('thankYou.changelogTitle')}
          <ul>
            {changelogReleases.map((release) => (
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
        </>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setShowChangelog(true)}>
          {t('thankYou.showChangelog')}
        </Button>
      )}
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
    </Alert>
  );
}

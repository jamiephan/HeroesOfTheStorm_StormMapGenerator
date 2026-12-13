import { Fragment, useState } from 'react';
import { Alert, Badge, Button } from 'react-bootstrap';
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
  const [showChangelog, setShowChangelog] = useState(false);

  return (
    <Alert variant="dark" style={{ marginTop: '20px' }}>
      <Alert.Heading>
        Thank you for using Storm Map Generator!{' '}
        <Badge bg="secondary" className="fs-6 align-middle">
          v{packageJson.version}
        </Badge>
      </Alert.Heading>
      <p>Please note that the map will take around 15 seconds to generate. Please be patient.</p>
      <p>
        For instructions on how to run the map, please refer to{' '}
        <a
          href="https://jamiephan.github.io/HeroesOfTheStorm_TryMode2.0/install.html"
          target="_blank"
          rel="noreferrer"
        >
          jamiephan/TryMode2.0/install.html
        </a>
        .
      </p>
      {showChangelog ? (
        <>
          <Button variant="secondary" onClick={() => setShowChangelog(false)}>
            Hide Changelog
          </Button>
          <hr />
          Changelog:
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
        <Button variant="secondary" onClick={() => setShowChangelog(true)}>
          Show Changelog
        </Button>
      )}
      <hr />
      <p>
        Created with ❤️ by{' '}
        <a href="https://github.com/jamiephan" target="_blank" rel="noreferrer">
          Jamie Phan
        </a>
        . (
        <a
          href="https://github.com/jamiephan/HeroesOfTheStorm_StormMapGenerator"
          target="_blank"
          rel="noreferrer"
        >
          Source Code
        </a>
        )
      </p>
      <p>
        <span className="text-muted">
          Storm Map Generator is a personal project and is not affiliated, associated, authorized,
          endorsed by, or in any way officially connected with Blizzard or Heroes of the Storm.
        </span>
      </p>
    </Alert>
  );
}

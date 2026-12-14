import { Trans } from 'react-i18next';
import BuildXMLTemplate from '../../helpers/BuildXMLTemplate';
import XMLValidate from '../../helpers/XMLValidate';
import { useAppStore } from '../../store/useAppStore';
import FileManager from '../FileManager/FileManager';

export default function XMLFiles() {
  const xmlFileList = useAppStore((s) => s.xmlFiles);
  const setXmlFileList = useAppStore((s) => s.setXmlFiles);

  return (
    <FileManager
      files={xmlFileList}
      setFiles={setXmlFileList}
      fileType="xml"
      mimeType="application/xml"
      validator={XMLValidate}
      template={BuildXMLTemplate}
    >
      <Trans i18nKey="xmlFiles.intro" components={{ code: <code /> }} />
      <ul>
        <li>
          <Trans
            i18nKey="xmlFiles.bullet1"
            components={{
              link1: (
                <a
                  href="https://jamiephan.github.io/HeroesOfTheStorm_TryMode2.0/modding.html#mod-xml"
                  target="_blank"
                  rel="noreferrer"
                >
                  jamiephan/TryMode2.0/modding.html#mod-xml
                </a>
              ),
            }}
          />
        </li>
        <li>
          <Trans i18nKey="xmlFiles.bullet2" components={{ code: <code /> }} />
        </li>
        <li>
          <Trans i18nKey="xmlFiles.bullet3" components={{ code: <code /> }} />
        </li>
      </ul>
    </FileManager>
  );
}

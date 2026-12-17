import {
  type FormEvent,
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useRef,
  useState,
} from 'react';
import { Alert, Badge, Button, Card, Fade, Form, Nav, Spinner, Tab } from 'react-bootstrap';
import { CheckLg } from 'react-bootstrap-icons';
import { useTranslation } from 'react-i18next';

import type { ChangedLibOption } from '../helpers/advancedOptionsState';
import { requestBuildMap } from '../helpers/buildRequest';
import { countGameStringLines } from '../helpers/gameStrings';
import { useMapLists, useModList } from '../hooks/useApi';
import { type TabKey, useAppStore } from '../store/useAppStore';
import GeneralSettings from './Tabs/GeneralSettings';

const AdditionalMods = lazy(() => import('./Tabs/AdditionalMods'));
const GameString = lazy(() => import('./Tabs/GameString'));
const XMLFiles = lazy(() => import('./Tabs/XMLFiles'));
const AdvancedOptions = lazy(() => import('./Tabs/AdvancedOptions'));

function TabLoadingFallback() {
  const { t } = useTranslation();
  return (
    <div className="d-flex align-items-center justify-content-center py-4" role="status">
      <Spinner animation="border" size="sm" aria-hidden="true" />
      <span className="visually-hidden">{t('general.loading')}</span>
    </div>
  );
}

interface AlertState {
  show: boolean;
  variant: string;
  message: ReactNode;
  dismissible: boolean;
}

export default function MainForm() {
  const { t } = useTranslation();
  const installer = useAppStore((s) => s.installer);
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const modsCount = useAppStore((s) => s.mods.length);
  const gameStringsCount = useAppStore((s) => countGameStringLines(s.gameStrings));
  const xmlFilesCount = useAppStore((s) => s.xmlFiles.length);
  const changedOptionsCount = useAppStore((s) => s.changedOptionsCount);
  const setChangedOptionsCount = useAppStore((s) => s.setChangedOptionsCount);
  const { isLoading: isLoadingMaps } = useMapLists();
  const { isLoading: isLoadingMods } = useModList();
  const [isGenerating, setIsGenerating] = useState(false);

  const libsOptions = useRef<ChangedLibOption[]>([]);
  const handleAdvancedOptionsChange = useCallback(
    (ao: ChangedLibOption[]) => {
      libsOptions.current = ao;
      setChangedOptionsCount(ao.length);
    },
    [setChangedOptionsCount],
  );

  const [alertBox, setAlertBox] = useState<AlertState>({
    show: false,
    variant: 'warning',
    message: 'Why do people use light mode??',
    dismissible: true,
  });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setIsGenerating(true);

    try {
      const store = useAppStore.getState();
      const mapFileName = store.name.toLowerCase().endsWith('.stormmap')
        ? store.name
        : `${store.name}.stormmap`;
      const displayName =
        installer.isInstaller && installer.mapName ? installer.mapName : mapFileName;

      setAlertBox({
        show: true,
        variant: 'info',
        message: t('mainForm.generating', { name: displayName }),
        dismissible: false,
      });

      const result = await requestBuildMap({
        name: mapFileName,
        map: store.isUsingTryMode20 ? store.map20 : store.map,
        ai: store.isUsingTryMode20 || !store.isUsingAIComp ? 'none' : store.ai,
        msg: store.msg,
        trymode20: store.isUsingTryMode20,
        mods: store.mods,
        xmlFiles: store.xmlFiles,
        gameString: store.gameStrings,
        libsOptions: libsOptions.current,
      });

      if (result.ok) {
        const { blob } = result;
        const downloadName = mapFileName;

        const generateDownload = (b: Blob) => {
          const url = window.URL.createObjectURL(b);
          const a = document.createElement('a');
          a.href = url;
          a.download = downloadName;
          a.click();
          a.remove();
          window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
        };

        generateDownload(blob);

        setAlertBox({
          show: true,
          variant: 'success',
          message: (
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="text-break">
                {installer.isInstaller && installer.mapName
                  ? t('mainForm.installed', { name: installer.mapName })
                  : t('mainForm.generated', { name: downloadName })}
              </span>
              <Button variant="secondary" size="sm" onClick={() => generateDownload(blob)}>
                {installer.isInstaller && installer.mapName
                  ? t('mainForm.installAgain')
                  : t('mainForm.downloadAgain')}
              </Button>
            </div>
          ),
          dismissible: true,
        });
      } else {
        setAlertBox({
          show: true,
          variant: 'danger',
          message: result.message ?? t('mainForm.errorGenerating'),
          dismissible: true,
        });
      }
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Card>
        <Card.Body>
          <Tab.Container
            activeKey={activeTab}
            onSelect={(k) => k && setActiveTab(k as TabKey)}
            transition={Fade}
            mountOnEnter
          >
            <Nav variant="tabs" className="d-none d-md-flex mb-3">
              <Nav.Item>
                <Nav.Link eventKey="general">{t('tabs.general')}</Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="additionalmods">
                  {t('tabs.additionalMods')}
                  {modsCount > 0 && (
                    <Badge bg="secondary" pill className="ms-1">
                      {modsCount}
                    </Badge>
                  )}
                </Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="gamestrings">
                  {t('tabs.gameStrings')}
                  {gameStringsCount > 0 && (
                    <Badge bg="secondary" pill className="ms-1">
                      {gameStringsCount}
                    </Badge>
                  )}
                </Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="xmlfile">
                  {t('tabs.xmlFiles')}
                  {xmlFilesCount > 0 && (
                    <Badge bg="secondary" pill className="ms-1">
                      {xmlFilesCount}
                    </Badge>
                  )}
                </Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="advancedoptions">
                  {t('tabs.advancedOptions')}
                  {changedOptionsCount > 0 && (
                    <Badge bg="secondary" pill className="ms-1">
                      {changedOptionsCount}
                    </Badge>
                  )}
                </Nav.Link>
              </Nav.Item>
            </Nav>

            <Tab.Content>
              <Tab.Pane eventKey="general">
                <h2 className="h3 my-3">{t('tabs.general')}</h2>
                <GeneralSettings />
              </Tab.Pane>

              <Tab.Pane eventKey="additionalmods">
                <h2 className="h3 my-3">{t('tabs.additionalMods')}</h2>
                <Suspense fallback={<TabLoadingFallback />}>
                  <AdditionalMods />
                </Suspense>
              </Tab.Pane>

              <Tab.Pane eventKey="gamestrings">
                <h2 className="h3 my-3">{t('tabs.gameStrings')}</h2>
                <Suspense fallback={<TabLoadingFallback />}>
                  <GameString />
                </Suspense>
              </Tab.Pane>

              <Tab.Pane eventKey="xmlfile">
                <h2 className="h3 my-3">{t('tabs.xmlFiles')}</h2>
                <Suspense fallback={<TabLoadingFallback />}>
                  <XMLFiles />
                </Suspense>
              </Tab.Pane>

              <Tab.Pane eventKey="advancedoptions">
                <h2 className="h3 my-3">{t('tabs.advancedOptions')}</h2>
                <Suspense fallback={<TabLoadingFallback />}>
                  <AdvancedOptions onChange={handleAdvancedOptionsChange} />
                </Suspense>
              </Tab.Pane>
            </Tab.Content>
          </Tab.Container>

          <hr className="border-info border-opacity-25 my-4" />

          <Form.Group className="d-grid d-sm-inline-block">
            {isLoadingMaps || isLoadingMods ? (
              <Button variant="outline-info" type="submit" disabled>
                <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
                {t('mainForm.loadingMapData')}
              </Button>
            ) : (
              <Button
                variant={isGenerating ? 'outline-info' : 'info'}
                type="submit"
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
                    {t('mainForm.generatingMapFile')}
                  </>
                ) : (
                  <>
                    <CheckLg className="me-1" aria-hidden="true" />
                    {t('mainForm.generate')}
                  </>
                )}
              </Button>
            )}
          </Form.Group>

          <Alert
            show={alertBox.show}
            className="mt-3 mb-0"
            variant={alertBox.variant}
            role={alertBox.variant === 'danger' ? 'alert' : 'status'}
            aria-live="polite"
            dismissible={alertBox.dismissible}
            onClose={() => setAlertBox((b) => ({ ...b, show: false }))}
          >
            {alertBox.message}
          </Alert>
        </Card.Body>
      </Card>
    </Form>
  );
}

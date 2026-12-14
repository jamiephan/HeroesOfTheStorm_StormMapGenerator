import { type FormEvent, type ReactNode, useCallback, useRef, useState } from 'react';
import { Alert, Badge, Button, Card, Fade, Form, Spinner, Tab, Tabs } from 'react-bootstrap';
import { CheckLg } from 'react-bootstrap-icons';

import { useMapLists, useModList } from '../hooks/useApi';
import { useAppStore } from '../store/useAppStore';
import AdditionalMods from './Tabs/AdditionalMods';
import AdvancedOptions, { type ChangedLibOption } from './Tabs/AdvancedOptions';
import GameString from './Tabs/GameString';
import GeneralSettings from './Tabs/GeneralSettings';
import XMLFiles from './Tabs/XMLFiles';

interface AlertState {
  show: boolean;
  variant: string;
  message: ReactNode;
  dismissible: boolean;
}

export default function MainForm() {
  const installer = useAppStore((s) => s.installer);
  const modsCount = useAppStore((s) => s.mods.length);
  const xmlFilesCount = useAppStore((s) => s.xmlFiles.length);
  const { isLoading: isLoadingMaps } = useMapLists();
  const { isLoading: isLoadingMods } = useModList();
  const [isGenerating, setIsGenerating] = useState(false);
  const [changedOptionsCount, setChangedOptionsCount] = useState(0);

  const libsOptions = useRef<ChangedLibOption[]>([]);
  const handleAdvancedOptionsChange = useCallback((ao: ChangedLibOption[]) => {
    libsOptions.current = ao;
    setChangedOptionsCount(ao.length);
  }, []);

  const [alertBox, setAlertBox] = useState<AlertState>({
    show: false,
    variant: 'warning',
    message: 'Why do people use light mode??',
    dismissible: true,
  });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setIsGenerating(true);

    const store = useAppStore.getState();
    const mapFileName = store.name.toLowerCase().endsWith('.stormmap')
      ? store.name
      : `${store.name}.stormmap`;
    const displayName =
      installer.isInstaller && installer.mapName ? installer.mapName : mapFileName;

    setAlertBox({
      show: true,
      variant: 'info',
      message: `Generating ${displayName} ...`,
      dismissible: false,
    });

    const response = await fetch('/api/build', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: mapFileName,
        map: store.isUsingTryMode20 ? store.map20 : store.map,
        ai: store.isUsingTryMode20 || !store.isUsingAIComp ? 'none' : store.ai,
        msg: store.msg,
        trymode20: store.isUsingTryMode20,
        mods: store.mods,
        xmlFiles: store.xmlFiles,
        gameString: store.gameString,
        libsOptions: libsOptions.current,
      }),
    });

    if (response.status === 200) {
      const blob = await response.blob();
      const downloadName = mapFileName;

      const generateDownload = (b: Blob) => {
        const url = window.URL.createObjectURL(b);
        const a = document.createElement('a');
        a.href = url;
        a.download = downloadName;
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      };

      generateDownload(blob);

      setAlertBox({
        show: true,
        variant: 'success',
        message: (
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="text-break">
              {installer.isInstaller && installer.mapName
                ? `Installed ${installer.mapName}!`
                : `Generated ${downloadName}!`}
            </span>
            <Button variant="secondary" size="sm" onClick={() => generateDownload(blob)}>
              {installer.isInstaller && installer.mapName ? 'Install' : 'Download'} again
            </Button>
          </div>
        ),
        dismissible: true,
      });
    } else {
      const json = (await response.json()) as { message?: string };
      setAlertBox({
        show: true,
        variant: 'danger',
        message: json.message ?? 'Error generating map',
        dismissible: true,
      });
    }
    setIsGenerating(false);
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Card>
        <Card.Body>
          <Tabs className="mb-3" transition={Fade} mountOnEnter>
            <Tab eventKey="general" title="General Settings">
              <h3 className="my-3">General Settings</h3>
              <GeneralSettings />
            </Tab>

            <Tab
              eventKey="additionalmods"
              title={
                <>
                  Additional Mods
                  {modsCount > 0 && (
                    <Badge bg="secondary" pill className="ms-1">
                      {modsCount}
                    </Badge>
                  )}
                </>
              }
            >
              <h3 className="my-3">Additional Mods</h3>
              <AdditionalMods />
            </Tab>

            <Tab eventKey="gamestrings" title="Game Strings">
              <h3 className="my-3">Game Strings</h3>
              <GameString />
            </Tab>

            <Tab
              eventKey="xmlfile"
              title={
                <>
                  XML Files
                  {xmlFilesCount > 0 && (
                    <Badge bg="secondary" pill className="ms-1">
                      {xmlFilesCount}
                    </Badge>
                  )}
                </>
              }
            >
              <h3 className="my-3">XML Files</h3>
              <XMLFiles />
            </Tab>

            <Tab
              eventKey="advancedoptions"
              title={
                <>
                  Advanced Options
                  {changedOptionsCount > 0 && (
                    <Badge bg="secondary" pill className="ms-1">
                      {changedOptionsCount}
                    </Badge>
                  )}
                </>
              }
            >
              <h3 className="my-3">Advanced Options</h3>
              <AdvancedOptions onChange={handleAdvancedOptionsChange} />
            </Tab>
          </Tabs>

          <hr className="border-info border-opacity-25 my-4" />

          <Alert
            show={alertBox.show}
            className="mb-3"
            variant={alertBox.variant}
            dismissible={alertBox.dismissible}
            onClose={() => setAlertBox((b) => ({ ...b, show: false }))}
          >
            {alertBox.message}
          </Alert>

          <Form.Group className="d-grid d-sm-inline-block">
            {isLoadingMaps || isLoadingMods ? (
              <Button variant="outline-info" type="submit" disabled>
                <Spinner animation="border" size="sm" className="me-2" />
                Loading Map Data...
              </Button>
            ) : (
              <Button
                variant={isGenerating ? 'outline-info' : 'info'}
                type="submit"
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Generating Map File...
                  </>
                ) : (
                  <>
                    <CheckLg className="me-1" />
                    Generate
                  </>
                )}
              </Button>
            )}
          </Form.Group>
        </Card.Body>
      </Card>
    </Form>
  );
}

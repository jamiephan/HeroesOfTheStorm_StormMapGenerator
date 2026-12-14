import { useEffect, useId } from 'react';
import { Form } from 'react-bootstrap';
import { Trans, useTranslation } from 'react-i18next';
import { useMapLists } from '../../hooks/useApi';
import { useAppStore } from '../../store/useAppStore';

export default function GeneralSettings() {
  const { t } = useTranslation();
  const idPrefix = useId();
  const mapNameId = `${idPrefix}-map-name`;
  const mapNameHelpId = `${idPrefix}-map-name-help`;
  const tryModeHelpId = `${idPrefix}-trymode-help`;
  const mapTemplate20Id = `${idPrefix}-map-template-20`;
  const mapTemplate20HelpId = `${idPrefix}-map-template-20-help`;
  const mapTemplateId = `${idPrefix}-map-template`;
  const mapTemplateHelpId = `${idPrefix}-map-template-help`;
  const includeAiHelpId = `${idPrefix}-include-ai-help`;
  const aiCompId = `${idPrefix}-ai-comp`;
  const aiCompHelpId = `${idPrefix}-ai-comp-help`;
  const welcomeMsgId = `${idPrefix}-welcome-msg`;
  const welcomeMsgHelpId = `${idPrefix}-welcome-msg-help`;
  const installer = useAppStore((s) => s.installer);
  const isUsingTryMode20 = useAppStore((s) => s.isUsingTryMode20);
  const setIsUsingTryMode20 = useAppStore((s) => s.setIsUsingTryMode20);
  const isUsingAIComp = useAppStore((s) => s.isUsingAIComp);
  const setIsUsingAIComp = useAppStore((s) => s.setIsUsingAIComp);
  const name = useAppStore((s) => s.name);
  const setName = useAppStore((s) => s.setName);
  const map = useAppStore((s) => s.map);
  const setMap = useAppStore((s) => s.setMap);
  const map20 = useAppStore((s) => s.map20);
  const setMap20 = useAppStore((s) => s.setMap20);
  const ai = useAppStore((s) => s.ai);
  const setAi = useAppStore((s) => s.setAi);
  const msg = useAppStore((s) => s.msg);
  const setMsg = useAppStore((s) => s.setMsg);

  const { maps: listMaps, trymode20: listTryMode20Maps, ai: listAIComps } = useMapLists();

  useEffect(() => {
    if (listMaps.length > 0) {
      setMap((current) => (listMaps.includes(current) ? current : listMaps[0]));
    }
  }, [listMaps, setMap]);

  useEffect(() => {
    if (listTryMode20Maps.length > 0) {
      setMap20((current) => (listTryMode20Maps.includes(current) ? current : listTryMode20Maps[0]));
    }
  }, [listTryMode20Maps, setMap20]);

  useEffect(() => {
    if (listAIComps.length > 0) {
      setAi((current) => (listAIComps.includes(current) ? current : listAIComps[0]));
    }
  }, [listAIComps, setAi]);

  return (
    <>
      <Form.Group className="mb-3">
        <Form.Label htmlFor={mapNameId}>{t('general.mapNameLabel')}</Form.Label>
        <Form.Control
          id={mapNameId}
          type="text"
          placeholder={t('general.mapNamePlaceholder')}
          aria-describedby={mapNameHelpId}
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={(e) => {
            if (e.target.value === '') setName('My Map');
          }}
        />
        <Form.Text id={mapNameHelpId} className="text-muted">
          <Trans
            i18nKey={
              installer.isInstaller
                ? 'general.mapNameHelpInstaller'
                : 'general.mapNameHelpBrowser'
            }
            values={{ name }}
            components={{ code: <code /> }}
          />
        </Form.Text>
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Check
          type="checkbox"
          id="isUsingTryMode"
          aria-describedby={tryModeHelpId}
          label={
            <Trans
              i18nKey="general.useTryMode20"
              components={{
                link1: (
                  <a
                    href="https://github.com/jamiephan/HeroesOfTheStorm_TryMode2.0"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Try Mode 2.0
                  </a>
                ),
              }}
            />
          }
          checked={isUsingTryMode20}
          onChange={(e) => setIsUsingTryMode20(e.target.checked)}
        />
        <Form.Text id={tryModeHelpId}>
          {isUsingTryMode20 ? t('general.tryMode20Enabled') : t('general.tryMode20Disabled')}
        </Form.Text>
      </Form.Group>

      {isUsingTryMode20 ? (
        <Form.Group className="mb-3">
          <Form.Label htmlFor={mapTemplate20Id}>
            <Trans i18nKey="general.selectTemplateLabel" components={{ code: <code /> }} />
          </Form.Label>
          <Form.Select
            id={mapTemplate20Id}
            aria-describedby={mapTemplate20HelpId}
            value={map20}
            onChange={(e) => setMap20(e.target.value)}
          >
            {listTryMode20Maps.length > 0 ? (
              listTryMode20Maps.map((m) => (
                <option value={m} key={m}>
                  {m.replace('.stormmap', '')}
                </option>
              ))
            ) : (
              <option>{t('general.loading')}</option>
            )}
          </Form.Select>
          <Form.Text id={mapTemplate20HelpId} className="text-muted">
            <Trans
              i18nKey="general.tryMode20TemplateHelp"
              components={{
                link1: (
                  <a
                    href="https://github.com/jamiephan/HeroesOfTheStorm_TryMode2.0"
                    target="_blank"
                    rel="noreferrer"
                  >
                    jamiephan/TryMode2.0
                  </a>
                ),
              }}
            />
          </Form.Text>
        </Form.Group>
      ) : (
        <>
          <Form.Group className="mb-3">
            <Form.Label htmlFor={mapTemplateId}>
              <Trans i18nKey="general.selectTemplateLabel" components={{ code: <code /> }} />
            </Form.Label>
            <Form.Select
              id={mapTemplateId}
              aria-describedby={mapTemplateHelpId}
              value={map}
              onChange={(e) => setMap(e.target.value)}
            >
              {listMaps.length > 0 ? (
                listMaps.map((m) => (
                  <option value={m} key={m}>
                    {m.replace('.stormmap', '')}
                  </option>
                ))
              ) : (
                <option>{t('general.loading')}</option>
              )}
            </Form.Select>
            <Form.Text id={mapTemplateHelpId} className="text-muted">
              <Trans
                i18nKey="general.officialTemplateHelp"
                components={{
                  link1: (
                    <a
                      href="https://github.com/jamiephan/HeroesOfTheStorm_S2MA"
                      target="_blank"
                      rel="noreferrer"
                    >
                      jamiephan/s2ma
                    </a>
                  ),
                  link2: (
                    <a
                      href="https://github.com/jamiephan/HeroesOfTheStorm_AIMaps"
                      target="_blank"
                      rel="noreferrer"
                    >
                      jamiephan/AIMaps
                    </a>
                  ),
                }}
              />
            </Form.Text>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Check
              type="checkbox"
              id="isIncludeAI"
              aria-describedby={includeAiHelpId}
              label={t('general.includeAI')}
              checked={isUsingAIComp}
              onChange={(e) => setIsUsingAIComp(e.target.checked)}
            />
            <Form.Text id={includeAiHelpId}>
              {isUsingAIComp ? t('general.includeAIEnabled') : t('general.includeAIDisabled')}
            </Form.Text>
          </Form.Group>

          {isUsingAIComp && (
            <Form.Group className="mb-3">
              <Form.Label htmlFor={aiCompId}>{t('general.aiCompLabel')}</Form.Label>
              <Form.Select
                id={aiCompId}
                aria-describedby={aiCompHelpId}
                value={ai}
                onChange={(e) => setAi(e.target.value)}
              >
                {listAIComps.map((a) => (
                  <option value={a} key={a}>
                    {a}
                  </option>
                ))}
              </Form.Select>
              <Form.Text id={aiCompHelpId} className="text-muted">
                {t('general.aiCompHelpLine1')}
                <br />
                <Trans
                  i18nKey="general.aiCompHelpLine2"
                  components={{ code: <code />, i: <i /> }}
                />
                <br />
                <Trans
                  i18nKey="general.aiCompHelpLine3"
                  components={{ code: <code />, i: <i /> }}
                />
              </Form.Text>
            </Form.Group>
          )}
        </>
      )}

      <Form.Group className="mb-3">
        <Form.Label htmlFor={welcomeMsgId}>{t('general.welcomeMessageLabel')}</Form.Label>
        <Form.Control
          id={welcomeMsgId}
          type="text"
          placeholder={t('general.welcomeMessagePlaceholder')}
          aria-describedby={welcomeMsgHelpId}
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
        />
        <Form.Text id={welcomeMsgHelpId}>{t('general.welcomeMessageHelp')}</Form.Text>
      </Form.Group>
    </>
  );
}

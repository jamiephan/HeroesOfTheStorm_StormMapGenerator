import { useEffect, useMemo, useState } from 'react';
import { Button, Form, ListGroup, ListGroupItem, Spinner } from 'react-bootstrap';
import { PlusLg, Trash } from 'react-bootstrap-icons';
import { Trans, useTranslation } from 'react-i18next';
import { useModList } from '../../hooks/useApi';
import { useAppStore } from '../../store/useAppStore';

export default function AdditionalMods() {
  const { t } = useTranslation();
  const mods = useAppStore((s) => s.mods);
  const setMods = useAppStore((s) => s.setMods);
  const { mods: fullModList, isLoading: isLoadingMods } = useModList();
  const [selectedMod, setSelectedMod] = useState('');

  useEffect(() => {
    if (fullModList.length > 0) {
      setMods((current) => current.filter((x) => fullModList.includes(x)));
    }
  }, [fullModList, setMods]);

  const availableMods = useMemo(
    () => fullModList.filter((y) => !mods.includes(y)),
    [fullModList, mods],
  );

  const effectiveSelectedMod = availableMods.includes(selectedMod)
    ? selectedMod
    : (availableMods[0] ?? '');

  return (
    <Form.Group className="mb-3">
      {mods.length > 0 && (
        <>
          <Form.Label>
            <Trans i18nKey="additionalMods.label" components={{ code: <code /> }} />
          </Form.Label>
          <ListGroup className="mb-3">
            {mods.map((m, i) => (
              <ListGroupItem
                key={m}
                className="d-flex align-items-center justify-content-between gap-2"
              >
                <span className="fw-semibold text-break">{m.replace('.stormmod', '')}</span>
                <Button
                  variant="danger"
                  size="sm"
                  className="flex-shrink-0"
                  aria-label={t('additionalMods.removeMod', { name: m.replace('.stormmod', '') })}
                  onClick={() =>
                    setMods((x) => {
                      const a = Array.from(x);
                      a.splice(i, 1);
                      return a;
                    })
                  }
                >
                  <Trash aria-hidden="true" />
                </Button>
              </ListGroupItem>
            ))}
          </ListGroup>
        </>
      )}
      <Form.Text as="div" className="mb-3">
        <Trans i18nKey="additionalMods.intro" components={{ code: <code /> }} />
        <ul className="mb-0 mt-1">
          <li>{t('additionalMods.bullet1')}</li>
          <li>{t('additionalMods.bullet2')}</li>
          <li>
            <Trans
              i18nKey="additionalMods.bullet3"
              components={{
                code: <code />,
                link1: (
                  <a
                    href="https://github.com/jamiephan/HeroesOfTheStorm_S2MA"
                    target="_blank"
                    rel="noreferrer"
                  >
                    jamiephan/s2ma
                  </a>
                ),
              }}
            />
          </li>
        </ul>
      </Form.Text>
      {isLoadingMods && (
        <div className="d-flex align-items-center gap-2" role="status">
          <Spinner animation="border" size="sm" variant="primary" aria-hidden="true" />
          <span>{t('additionalMods.loading')}</span>
        </div>
      )}
      {!isLoadingMods && availableMods.length > 0 && (
        <div className="d-flex flex-column flex-sm-row gap-2 align-items-stretch">
          <Form.Select
            aria-label={t('tabs.additionalMods')}
            value={effectiveSelectedMod}
            onChange={(e) => setSelectedMod(e.target.value)}
          >
            {availableMods.map((x) => (
              <option key={x} value={x}>
                {x.replace('.stormmod', '')}
              </option>
            ))}
          </Form.Select>
          <Button
            disabled={isLoadingMods || !effectiveSelectedMod}
            className="text-nowrap"
            onClick={() =>
              setMods((v) => {
                const a = [...new Set([...v, effectiveSelectedMod])];
                a.sort();
                return a;
              })
            }
          >
            <PlusLg className="me-1" aria-hidden="true" />
            {t('additionalMods.addMod')}
          </Button>
        </div>
      )}
    </Form.Group>
  );
}

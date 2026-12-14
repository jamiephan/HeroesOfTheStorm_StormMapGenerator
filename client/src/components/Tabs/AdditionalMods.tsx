import { useEffect, useMemo, useState } from 'react';
import { Button, Form, ListGroup, ListGroupItem, Spinner } from 'react-bootstrap';
import { PlusLg, Trash } from 'react-bootstrap-icons';
import { useModList } from '../../hooks/useApi';
import { useAppStore } from '../../store/useAppStore';

export default function AdditionalMods() {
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
            Additional <code>*.stormmod</code> Files:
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
                  onClick={() =>
                    setMods((x) => {
                      const a = Array.from(x);
                      a.splice(i, 1);
                      return a;
                    })
                  }
                >
                  <Trash />
                </Button>
              </ListGroupItem>
            ))}
          </ListGroup>
        </>
      )}
      <Form.Text as="div" className="mb-3">
        Additional <code>*.stormmod</code> to be included into the map.
        <ul className="mb-0 mt-1">
          <li>
            This can e.g. include Infernal Shrine mods into Cursed Hollow for units and behaviors.
          </li>
          <li>
            Note that this might crash some maps if incorrect mods were included. So you might want
            to experiment a bit.
          </li>
          <li>
            The <code>*.stormmod</code> files are from{' '}
            <a
              href="https://github.com/jamiephan/HeroesOfTheStorm_S2MA"
              target="_blank"
              rel="noreferrer"
            >
              jamiephan/s2ma
            </a>
            , which are the offical mods in-game.
          </li>
        </ul>
      </Form.Text>
      {isLoadingMods && (
        <div className="d-flex align-items-center gap-2">
          <Spinner animation="border" size="sm" variant="primary" />
          <span>Loading Mod Files...</span>
        </div>
      )}
      {!isLoadingMods && availableMods.length > 0 && (
        <div className="d-flex flex-column flex-sm-row gap-2 align-items-stretch">
          <Form.Select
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
            <PlusLg className="me-1" />
            Add Mod
          </Button>
        </div>
      )}
    </Form.Group>
  );
}

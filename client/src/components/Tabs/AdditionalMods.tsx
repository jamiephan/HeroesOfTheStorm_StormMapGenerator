import { useContext, useEffect, useRef, useState } from 'react';
import { Button, Form, ListGroup, ListGroupItem, Spinner } from 'react-bootstrap';
import { PlusLg, Trash } from 'react-bootstrap-icons';
import GlobalContext from '../../contexts/GlobalContext';
import useLocalStorage from '../../hooks/useLocalStorage';

export default function AdditionalMods() {
  const { state, dispatch } = useContext(GlobalContext);

  const [listMods, setListMods] = useState<string[]>([]);
  const [mods, setMods] = useLocalStorage('mods', [], 'array');
  const [selectedMod, setSelectedMod] = useState('');

  const fullModList = useRef<string[]>([]);

  useEffect(() => {
    const loadMods = async () => {
      dispatch({ type: 'SET_IS_LOADING_MODS', loading: true });
      const modsResponse = await fetch('/list/mods');
      const modsJson = (await modsResponse.json()) as string[];
      fullModList.current = modsJson;
      setListMods(modsJson);

      setMods((m) => m.filter((x) => modsJson.includes(x)));
      setSelectedMod(modsJson.length > 0 ? modsJson[0] : '');

      dispatch({ type: 'SET_IS_LOADING_MODS', loading: false });
    };
    void loadMods();
  }, [dispatch, setMods]);

  useEffect(() => {
    const filterMods = fullModList.current.filter((y) => !mods.includes(y));
    setListMods(filterMods.length > 0 ? filterMods : []);
    setSelectedMod((x) => (filterMods.includes(x) ? x : (filterMods[0] ?? '')));
    dispatch({
      type: 'APPEND_SETTINGS',
      settings: { mods },
    });
  }, [dispatch, mods]);

  return (
    <Form.Group className="mb-3">
      {mods.length > 0 && (
        <>
          <Form.Label>
            Additional <code>*.stormmod</code> Files:
          </Form.Label>
          <div style={{ margin: '5px' }}>
            <ListGroup>
              {mods.map((m, i) => (
                <ListGroupItem key={m} style={{ display: 'flex', alignItems: 'center' }}>
                  <b>{m.replace('.stormmod', '')}</b>
                  <Button
                    variant="danger"
                    style={{ marginLeft: 'auto' }}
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
          </div>
        </>
      )}
      <Form.Text>
        Additional <code>*.stormmod</code> to be included into the map.
        <ul>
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
      {state.IsLoadingMods && (
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <Spinner animation="border" variant="primary" />
          <span style={{ marginLeft: '10px' }}>Loading Mod Files...</span>
        </div>
      )}
      {!state.IsLoadingMods && listMods.length > 0 && (
        <>
          <Form.Select value={selectedMod} onChange={(e) => setSelectedMod(e.target.value)}>
            {listMods.map((x) => (
              <option key={x} value={x}>
                {x.replace('.stormmod', '')}
              </option>
            ))}
          </Form.Select>
          <Button
            disabled={state.IsLoadingMods || !selectedMod}
            style={{ marginTop: '15px' }}
            onClick={() =>
              setMods((v) => {
                const a = [...new Set([...v, selectedMod])];
                a.sort();
                return a;
              })
            }
          >
            <PlusLg /> Add Mod
          </Button>
        </>
      )}
    </Form.Group>
  );
}

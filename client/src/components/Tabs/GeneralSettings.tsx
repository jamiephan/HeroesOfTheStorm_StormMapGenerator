import { useContext, useEffect, useState } from 'react';
import { Form } from 'react-bootstrap';
import GlobalContext from '../../contexts/GlobalContext';
import useLocalStorage from '../../hooks/useLocalStorage';

export default function GeneralSettings() {
  const { state, dispatch } = useContext(GlobalContext);

  const [listMaps, setListMaps] = useState<string[]>([]);
  const [listTryMode20Maps, setListTryMode20Maps] = useState<string[]>([]);
  const [listAIComps, setListAIComps] = useState<string[]>([]);

  const [isUsingTryMode20, setIsUsingTryMode20] = useLocalStorage(
    'isUsingTryMode20',
    false,
    'bool',
  );
  const [isUsingAIComp, setIsUsingAIComp] = useLocalStorage('isUsingAIComp', false, 'bool');

  const [name, setName] = useLocalStorage('name', 'My Map', 'key');
  const [map, setMap] = useLocalStorage('map', '', 'key');
  const [map20, setMap20] = useLocalStorage('map20', '', 'key');
  const [ai, setAi] = useLocalStorage('ai', '', 'key');
  const [msg, setMsg] = useLocalStorage('msg', '', 'key');

  useEffect(() => {
    const loadLists = async () => {
      dispatch({ type: 'SET_IS_LOADING_MAPS', loading: true });

      const [mapsResponse, maps20Response, aiResponse] = await Promise.all([
        fetch('/list/maps'),
        fetch('/list/trymode20'),
        fetch('/list/ai'),
      ]);

      const mapsJson = (await mapsResponse.json()) as string[];
      setListMaps(mapsJson);

      const maps20Json = (await maps20Response.json()) as string[];
      setListTryMode20Maps(maps20Json);

      const aiJson = (await aiResponse.json()) as string[];
      setListAIComps(aiJson);

      setMap((current) => (mapsJson.includes(current) ? current : (mapsJson[0] ?? '')));
      setMap20((current) => (maps20Json.includes(current) ? current : (maps20Json[0] ?? '')));
      setAi((current) => (aiJson.includes(current) ? current : (aiJson[0] ?? '')));

      dispatch({ type: 'SET_IS_LOADING_MAPS', loading: false });
    };
    void loadLists();
  }, [dispatch, setAi, setMap, setMap20]);

  useEffect(() => {
    dispatch({
      type: 'APPEND_SETTINGS',
      settings: {
        name: name.toLowerCase().endsWith('.stormmap') ? name : `${name}.stormmap`,
        map: isUsingTryMode20 ? map20 : map,
        ai: isUsingTryMode20 || !isUsingAIComp ? 'none' : ai,
        msg,
        trymode20: isUsingTryMode20,
      },
    });
  }, [dispatch, name, map, map20, ai, msg, isUsingTryMode20, isUsingAIComp]);

  return (
    <>
      <Form.Group className="mb-3">
        <Form.Label>The name of the map:</Form.Label>
        <Form.Control
          type="text"
          placeholder="My Map"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={(e) => {
            if (e.target.value === '') setName('My Map');
          }}
        />
        <Form.Text className="text-muted">
          This is the name of the map during the loading screen (the title text showing &quot;
          <code>Welcome to {name}</code>&quot;)
          {!state.installer.isInstaller && (
            <>
              , as well as the downloaded filename (<code>{name}.stormmap</code>) for your map
            </>
          )}
          .
        </Form.Text>
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Check
          type="checkbox"
          id="isUsingTryMode"
          label={
            <>
              Use{' '}
              <a
                href="https://github.com/jamiephan/HeroesOfTheStorm_TryMode2.0"
                target="_blank"
                rel="noreferrer"
              >
                Try Mode 2.0
              </a>
            </>
          }
          checked={isUsingTryMode20}
          onChange={(e) => setIsUsingTryMode20(e.target.checked)}
        />
        <Form.Text>
          {isUsingTryMode20
            ? 'The generated map will use Try Mode 2.0 maps.'
            : 'The generated map will use Official maps.'}
        </Form.Text>
      </Form.Group>

      {isUsingTryMode20 ? (
        <Form.Group className="mb-3">
          <Form.Label>
            Select the <code>*.stormmap</code> template:
          </Form.Label>
          <Form.Select value={map20} onChange={(e) => setMap20(e.target.value)}>
            {listTryMode20Maps.length > 0 ? (
              listTryMode20Maps.map((m) => (
                <option value={m} key={m}>
                  {m.replace('.stormmap', '')}
                </option>
              ))
            ) : (
              <option>Loading...</option>
            )}
          </Form.Select>
          <Form.Text className="text-muted">
            This selection will choose the base template map for your own custom map. The maps are
            from{' '}
            <a
              href="https://github.com/jamiephan/HeroesOfTheStorm_TryMode2.0"
              target="_blank"
              rel="noreferrer"
            >
              jamiephan/TryMode2.0
            </a>
            .
          </Form.Text>
        </Form.Group>
      ) : (
        <>
          <Form.Group className="mb-3">
            <Form.Label>
              Select the <code>*.stormmap</code> template:
            </Form.Label>
            <Form.Select value={map} onChange={(e) => setMap(e.target.value)}>
              {listMaps.length > 0 ? (
                listMaps.map((m) => (
                  <option value={m} key={m}>
                    {m.replace('.stormmap', '')}
                  </option>
                ))
              ) : (
                <option>Loading...</option>
              )}
            </Form.Select>
            <Form.Text className="text-muted">
              This selection will choose the base template map for your own custom map. The maps are
              from{' '}
              <a
                href="https://github.com/jamiephan/HeroesOfTheStorm_S2MA"
                target="_blank"
                rel="noreferrer"
              >
                jamiephan/s2ma
              </a>
              , or{' '}
              <a
                href="https://github.com/jamiephan/HeroesOfTheStorm_AIMaps"
                target="_blank"
                rel="noreferrer"
              >
                jamiephan/AIMaps
              </a>{' '}
              if AI were selected.
            </Form.Text>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Check
              type="checkbox"
              id="isIncludeAI"
              label="Include AI"
              checked={isUsingAIComp}
              onChange={(e) => setIsUsingAIComp(e.target.checked)}
            />
            <Form.Text>
              {isUsingAIComp
                ? 'The map will include AIs in the game.'
                : 'The map will not include any AIs. Only yourself will be loaded into the game.'}
            </Form.Text>
          </Form.Group>

          {isUsingAIComp && (
            <Form.Group className="mb-3">
              <Form.Label>Select the AI Compositions:</Form.Label>
              <Form.Select value={ai} onChange={(e) => setAi(e.target.value)}>
                {listAIComps.map((a) => (
                  <option value={a} key={a}>
                    {a}
                  </option>
                ))}
              </Form.Select>
              <Form.Text className="text-muted">
                The AI composition is the number of AIs for both team. The number on the left side
                also include the player yourself.
                <br />
                For example: <code>3v4</code> means <i>Player + 2 AI vs 3 AI</i>; <code>1v5</code>{' '}
                means <i>Player + 0 AI vs 5 AI</i>
                <br />
                Note that <code>spectator</code> means <i>spectator mode</i>, which is watching 5 AI
                vs 5 AI.
              </Form.Text>
            </Form.Group>
          )}
        </>
      )}

      <Form.Group className="mb-3">
        <Form.Label>Welcome message (optional):</Form.Label>
        <Form.Control
          type="text"
          placeholder="Welcome to My Map!"
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
        />
        <Form.Text>
          A message to display on the left of the screen (Debug Area) when the map was loaded. This
          message is optional.
        </Form.Text>
      </Form.Group>
    </>
  );
}

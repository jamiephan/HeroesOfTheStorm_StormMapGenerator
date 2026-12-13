import { useEffect } from 'react';
import { Form } from 'react-bootstrap';
import { useMapLists } from '../../hooks/useApi';
import { useAppStore } from '../../store/useAppStore';

export default function GeneralSettings() {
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
          {!installer.isInstaller && (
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

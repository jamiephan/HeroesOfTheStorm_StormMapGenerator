import { useEffect, useRef, useState } from 'react';
import { Accordion, Alert, Button, Form } from 'react-bootstrap';
import { ArrowRight } from 'react-bootstrap-icons';
import useDialogs from '../../hooks/useDialogs';
import useLocalStorage from '../../hooks/useLocalStorage';

interface LibOptionDefinition {
  name: string;
  type: 'bool' | 'int' | 'fixed' | 'string';
  default: boolean | number | string;
}

interface LibEntry {
  title: string;
  lib: string;
  options: LibOptionDefinition[];
}

interface LibSection {
  title: string;
  lib: string;
  libraries: LibEntry[];
}

interface FlattenedLibOption extends LibOptionDefinition {
  value: boolean | number | string;
}

export interface ChangedLibOption {
  name: string;
  value: boolean | number | string;
}

export interface AdvancedOptionsProps {
  onChange: (changedOptions: ChangedLibOption[]) => void;
}

export default function AdvancedOptions({ onChange }: AdvancedOptionsProps) {
  const { confirm } = useDialogs();

  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [isShowingAdvancedOptionAlertBox, setIsShowingAdvancedOptionAlertBox] = useLocalStorage(
    'isShowingAdvancedOptionAlertBox',
    false,
    'bool',
  );

  const options = useRef<LibSection[]>([]);
  const [flattedOptions, setFlattedOptions] = useState<FlattenedLibOption[]>([]);

  useEffect(() => {
    const loadOptions = async () => {
      const optionsResponse = await fetch('/default/libs');
      const optionsJson = (await optionsResponse.json()) as LibSection[];
      options.current = optionsJson;

      setFlattedOptions(
        optionsJson
          .flatMap((s) => s.libraries)
          .flatMap((x) => x.options)
          .map((x) => ({ ...x, value: x.default })),
      );

      setIsLoadingOptions(false);
    };
    void loadOptions();
  }, []);

  useEffect(() => {
    if (!isLoadingOptions) {
      const changed: ChangedLibOption[] = flattedOptions
        .filter((o) => o.default !== o.value)
        .map((x) => ({ name: x.name, value: x.value }));
      onChange(changed);
    }
  }, [flattedOptions, isLoadingOptions, onChange]);

  const renderType = (o: LibOptionDefinition, i: number, j: number, k: number) => {
    const index = flattedOptions.findIndex((x) => x.name === o.name);
    if (index === -1) return null;
    const currentValue = flattedOptions[index].value;

    switch (o.type) {
      case 'bool': {
        const boolValue = Boolean(currentValue);
        return (
          <Form.Check
            key={`${i}-${j}-${k}`}
            type="checkbox"
            id={`options-${o.name}`}
            label={
              <span style={{ cursor: 'pointer' }}>
                {o.default === boolValue ? (
                  <code style={{ color: boolValue ? 'green' : 'red' }}>
                    {' '}
                    {o.type} {o.name} = {boolValue ? 'true' : 'false'};
                  </code>
                ) : (
                  <code style={{ color: boolValue ? 'green' : 'red' }}>
                    <b>
                      <i>
                        * {o.type} {o.name} = {boolValue ? 'true' : 'false'};
                      </i>
                    </b>
                  </code>
                )}
              </span>
            }
            checked={boolValue}
            onChange={(e) => {
              const checked = e.target.checked;
              setFlattedOptions((fo) =>
                fo.map((item, idx) => (idx === index ? { ...item, value: checked } : item)),
              );
            }}
          />
        );
      }

      case 'int':
        return (
          <div key={`${i}-${j}-${k}`}>
            {o.default === currentValue ? (
              <code>
                {o.type} {o.name} ={' '}
              </code>
            ) : (
              <code style={{ fontWeight: 'bolder', fontStyle: 'italic' }}>
                * {o.type} {o.name} ={' '}
              </code>
            )}
            <Form.Control
              type="number"
              min="-2147483648"
              max="2147483648"
              style={{
                width: '100px',
                display: 'inline-block',
                fontSize: '80%',
                padding: '2px',
              }}
              value={String(currentValue)}
              onChange={(e) => {
                const input = e.target as HTMLInputElement;
                let parsed = Number.parseInt(input.value, 10);
                const min = Number.parseInt(input.min, 10);
                const max = Number.parseInt(input.max, 10);
                if (parsed < min) parsed = min;
                if (parsed > max) parsed = max;
                setFlattedOptions((fo) =>
                  fo.map((item, idx) => (idx === index ? { ...item, value: parsed } : item)),
                );
              }}
            />
            <code>;</code>
          </div>
        );

      case 'fixed':
        return (
          <div key={`${i}-${j}-${k}`}>
            {o.default === currentValue ? (
              <code>
                {o.type} {o.name} ={' '}
              </code>
            ) : (
              <code style={{ fontWeight: 'bolder', fontStyle: 'italic' }}>
                * {o.type} {o.name} ={' '}
              </code>
            )}
            <Form.Control
              type="number"
              min="-524287"
              max="524287"
              step="0.0001"
              style={{
                width: '100px',
                display: 'inline-block',
                fontSize: '80%',
                padding: '2px',
              }}
              value={String(currentValue)}
              onChange={(e) => {
                const input = e.target as HTMLInputElement;
                let parsed = Number.parseFloat(input.value);
                const min = Number.parseFloat(input.min);
                const max = Number.parseFloat(input.max);
                if (parsed < min) parsed = min;
                if (parsed > max) parsed = max;
                setFlattedOptions((fo) =>
                  fo.map((item, idx) => (idx === index ? { ...item, value: parsed } : item)),
                );
              }}
            />
            <code>;</code>
          </div>
        );

      case 'string':
        return (
          <div key={`${i}-${j}-${k}`}>
            {o.default === currentValue ? (
              <code>
                {o.type} {o.name} ={' '}
              </code>
            ) : (
              <code style={{ fontWeight: 'bolder', fontStyle: 'italic' }}>
                * {o.type} {o.name} ={' '}
              </code>
            )}
            <code>{'"'}</code>
            <Form.Control
              type="text"
              style={{
                width: '100px',
                display: 'inline-block',
                fontSize: '80%',
                padding: '2px',
              }}
              value={String(currentValue)}
              onChange={(e) => {
                const nextValue = e.target.value;
                setFlattedOptions((fo) =>
                  fo.map((item, idx) => (idx === index ? { ...item, value: nextValue } : item)),
                );
              }}
            />
            <code>{'"'}</code>
            <code>;</code>
          </div>
        );

      default:
        return (
          <div key={`${i}-${j}-${k}`}>
            <code style={{ color: 'red' }}>Invalid Type: {o.name}</code>
          </div>
        );
    }
  };

  const resetKeyToDefault = (key: string) => {
    confirm(`Reset ${key} to default?`, (s) => {
      if (s) {
        setFlattedOptions((fo) =>
          fo.map((item) => (item.name === key ? { ...item, value: item.default } : item)),
        );
      }
    });
  };

  const changedOptions = flattedOptions.filter((o) => o.default !== o.value);

  return (
    <>
      {isShowingAdvancedOptionAlertBox ? (
        <Alert variant="info" dismissible onClose={() => setIsShowingAdvancedOptionAlertBox(false)}>
          <h5>What is this?</h5>
          <ul>
            <li>
              This section allows you to modify each non-constant variables in the game (currently
              only supports <code>Boolean</code>, <code>Integer</code>, <code>Decimal</code> and{' '}
              <code>String</code> type).
            </li>
            <li>
              The script will be added into the <code>MapScript.galaxy</code> after all libraries
              have been initialized (<code>InitLibs()</code>).
            </li>
            <li>
              The default values were gathered via the <code>InitVariables()</code> function from
              their respective library. Therefore it will not track any changes afterwards.
            </li>
          </ul>
          <h5>Notes:</h5>
          <ul>
            <li>
              The settings on this page <b>will not</b> be saved on your browser, refreshing will
              reset to default.
            </li>
            <li>
              Some variables depends on certain variables to function properly or some might not
              have any effect. You will need to test or study the trigger code manually.
            </li>
            <li>
              For{' '}
              <code>
                <b>Maps</b>
              </code>{' '}
              and{' '}
              <code>
                <b>Brawl</b>
              </code>{' '}
              libraries,{' '}
              <b>Make sure your map have the required mods, or the map will crash when launched.</b>
            </li>
            <li>
              For Integer (<code>int</code>) variables, the maximum is <code>2147483648</code> and
              the minimum is <code>-2147483648</code>.
            </li>
            <li>
              For Decimal (<code>fixed</code>) variables, the maximum is <code>524287</code> and the
              minimum is <code>-524287</code>. Note that the game only accepts maximum{' '}
              <code>4</code> decimal digit, smaller digits will be rounded.
            </li>
          </ul>
          <h5>How to use this page?</h5>
          <ul>
            <li>All libraries are separated into sections. Click on of of them to expand it.</li>
            <li>
              Click on each of the libraries to expand all the possible variables to be configured.
            </li>
            <li>
              The variable names and default values are identical in game. The data type will be
              appended to the variable name.
            </li>
            <li>
              For <code>boolean</code> type, click on it to toggle{' '}
              <code style={{ color: 'green' }}>true</code> or{' '}
              <code style={{ color: 'red' }}>false</code> and can be easily identified with its
              color.
            </li>
            <li>
              For both <code>int</code> and <code>fixed</code> type, You can change the value by
              typing on the textbox. If its over the min/max, it will reset to its type&apos;s
              min/max.
            </li>
            <li>
              For <code>string</code> type, You can change the value by typing on the textbox.
            </li>
            <li>
              Any value that is not the same as the default value will be considered as
              &quot;changed&quot;.
            </li>
            <li>
              You can track the changes on the &quot;Changes&quot; box below. Click on each of the
              variable inside the changes box to discard the changes.
            </li>
          </ul>
          <h5>Some Useful Options:</h5>
          <ul>
            <li>
              Core <ArrowRight /> Heroes <ArrowRight />{' '}
              <code>bool libCore_gv_dEBUGDebuggingEnabled</code>: Toggle Debug Mode
            </li>
            <li>
              Core <ArrowRight /> Heroes <ArrowRight />{' '}
              <code>bool libCore_gv_dEBUGPingLimitEnabled </code>: Toggle Ping Limit
            </li>
            <li>
              Core <ArrowRight /> Heroes <ArrowRight />{' '}
              <code>bool libCore_gv_sYSMinionSpawningOn</code>: Toggle Minion Waves
            </li>
            <li>
              Core <ArrowRight /> Heroes <ArrowRight />{' '}
              <code>int libCore_gv_sYSHeroStartLevel</code>: Set the starting Level
            </li>
            <li>
              Core <ArrowRight /> Heroes <ArrowRight />{' '}
              <code>fixed libCore_gv_bALDeathTimeOverride</code>: Override Respawn Timer (Note: The
              smallest timer is <code>0.0625</code>)
            </li>
            <li>
              Core <ArrowRight /> Game <ArrowRight /> <code>bool libGame_gv_afk_UseAFKSystem</code>:
              Toggle AFK detection
            </li>
            <li>
              Core <ArrowRight /> Support <ArrowRight /> <code>bool libSprt_gv_dEBUGNoRegen</code>:
              Toggle HP / Energy Regen
            </li>
            <li>
              Core <ArrowRight /> AI <ArrowRight />{' '}
              <code>bool libAIAI_gv_heroAIDisplayAIStatus</code>: Toggle showing AI status
            </li>
          </ul>
        </Alert>
      ) : (
        <Button variant="info" onClick={() => setIsShowingAdvancedOptionAlertBox(true)}>
          What is Advanced Option?
        </Button>
      )}
      <hr />
      <Alert variant="primary">
        <h4>Changes:</h4>
        {changedOptions.length > 0 && !isLoadingOptions ? (
          <>
            <ul>
              {changedOptions.map((x) => (
                <li
                  key={x.name}
                  onClick={() => resetKeyToDefault(x.name)}
                  style={{ cursor: 'pointer' }}
                >
                  <code>{x.name} = </code>
                  {x.type === 'bool' && (
                    <>
                      <code style={{ color: x.default ? 'green' : 'red' }}>
                        {String(x.default)}
                      </code>{' '}
                      <ArrowRight />{' '}
                      <code style={{ color: x.value ? 'green' : 'red' }}>
                        <b>{String(x.value)}</b>
                      </code>
                    </>
                  )}
                  {(x.type === 'int' || x.type === 'fixed') && (
                    <>
                      <code>{String(x.default)}</code> <ArrowRight />{' '}
                      <code>
                        <b>{String(x.value)}</b>
                      </code>
                    </>
                  )}
                  {x.type === 'string' && (
                    <>
                      <code>
                        {'"'}
                        {String(x.default)}
                        {'"'}
                      </code>{' '}
                      <ArrowRight />{' '}
                      <code>
                        {'"'}
                        <b>{String(x.value)}</b>
                        {'"'}
                      </code>
                    </>
                  )}
                </li>
              ))}
            </ul>

            <Button
              variant="danger"
              onClick={() => {
                confirm('You sure want to reset ALL the options to default?', (s) => {
                  if (s) {
                    setFlattedOptions((fo) => fo.map((item) => ({ ...item, value: item.default })));
                  }
                });
              }}
            >
              Reset ALL to default
            </Button>
          </>
        ) : (
          <ul>
            <li>
              <i>No changed were made.</i>
            </li>
          </ul>
        )}
      </Alert>
      <hr />
      {!isLoadingOptions && (
        <Accordion>
          {options.current.map((s, i) => (
            <Accordion.Item key={s.lib} eventKey={`${i}`}>
              <Accordion.Header style={{ margin: '0px 0px' }}>
                <h5>
                  {s.title} Libraries (<code>{s.lib}</code>)
                </h5>
              </Accordion.Header>
              <Accordion.Body>
                <Accordion style={{ margin: '0px' }}>
                  {s.libraries.map((l, j) => (
                    <Accordion.Item key={l.lib} eventKey={`${i}-${j}`}>
                      <Accordion.Header>
                        <span>
                          {l.title} Library (<code>{l.lib}</code>)
                        </span>
                      </Accordion.Header>
                      <Accordion.Body>
                        {l.options.map((o, k) => renderType(o, i, j, k))}
                        <hr />
                        <Button
                          variant="danger"
                          onClick={() => {
                            confirm(
                              `You sure want to reset ${l.title} Library to default?`,
                              (confirmed) => {
                                if (confirmed) {
                                  setFlattedOptions((fo) =>
                                    fo.map((item) =>
                                      item.name.startsWith(l.lib)
                                        ? { ...item, value: item.default }
                                        : item,
                                    ),
                                  );
                                }
                              },
                            );
                          }}
                        >{`Reset ${l.title} Library to default`}</Button>
                      </Accordion.Body>
                    </Accordion.Item>
                  ))}
                </Accordion>
              </Accordion.Body>
            </Accordion.Item>
          ))}
        </Accordion>
      )}
    </>
  );
}

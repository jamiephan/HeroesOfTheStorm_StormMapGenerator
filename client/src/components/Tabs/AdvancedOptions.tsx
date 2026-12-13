import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Accordion, Alert, Button, Form } from 'react-bootstrap';
import { ArrowRight } from 'react-bootstrap-icons';
import {
  applyOptionOverride,
  buildChangedOptions,
  type ChangedLibOption,
  type OptionOverrides,
  type OptionValue,
  removeOptionOverrides,
} from '../../helpers/advancedOptionsState';
import { type LibOptionDefinition, useDefaultLibs } from '../../hooks/useApi';
import useDialogs from '../../hooks/useDialogs';
import { useAppStore } from '../../store/useAppStore';

export type { ChangedLibOption };

export interface AdvancedOptionsProps {
  onChange: (changedOptions: ChangedLibOption[]) => void;
}

interface OptionRowProps {
  option: LibOptionDefinition;
  currentValue: OptionValue;
  onUpdate: (option: LibOptionDefinition, nextValue: OptionValue) => void;
}

const OptionRow = memo(function OptionRow({ option, currentValue, onUpdate }: OptionRowProps) {
  const isModified = option.default !== currentValue;

  switch (option.type) {
    case 'bool': {
      const boolValue = Boolean(currentValue);
      return (
        <Form.Check
          type="checkbox"
          id={`options-${option.name}`}
          label={
            <span style={{ cursor: 'pointer' }}>
              {isModified ? (
                <code style={{ color: boolValue ? 'green' : 'red' }}>
                  <b>
                    <i>
                      * {option.type} {option.name} = {boolValue ? 'true' : 'false'};
                    </i>
                  </b>
                </code>
              ) : (
                <code style={{ color: boolValue ? 'green' : 'red' }}>
                  {' '}
                  {option.type} {option.name} = {boolValue ? 'true' : 'false'};
                </code>
              )}
            </span>
          }
          checked={boolValue}
          onChange={(e) => onUpdate(option, e.target.checked)}
        />
      );
    }

    case 'int':
      return (
        <div>
          {isModified ? (
            <code style={{ fontWeight: 'bolder', fontStyle: 'italic' }}>
              * {option.type} {option.name} ={' '}
            </code>
          ) : (
            <code>
              {option.type} {option.name} ={' '}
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
              if (Number.isNaN(parsed)) return;
              const min = Number.parseInt(input.min, 10);
              const max = Number.parseInt(input.max, 10);
              if (parsed < min) parsed = min;
              if (parsed > max) parsed = max;
              onUpdate(option, parsed);
            }}
          />
          <code>;</code>
        </div>
      );

    case 'fixed':
      return (
        <div>
          {isModified ? (
            <code style={{ fontWeight: 'bolder', fontStyle: 'italic' }}>
              * {option.type} {option.name} ={' '}
            </code>
          ) : (
            <code>
              {option.type} {option.name} ={' '}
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
              if (Number.isNaN(parsed)) return;
              const min = Number.parseFloat(input.min);
              const max = Number.parseFloat(input.max);
              if (parsed < min) parsed = min;
              if (parsed > max) parsed = max;
              onUpdate(option, parsed);
            }}
          />
          <code>;</code>
        </div>
      );

    case 'string':
      return (
        <div>
          {isModified ? (
            <code style={{ fontWeight: 'bolder', fontStyle: 'italic' }}>
              * {option.type} {option.name} ={' '}
            </code>
          ) : (
            <code>
              {option.type} {option.name} ={' '}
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
            onChange={(e) => onUpdate(option, e.target.value)}
          />
          <code>{'"'}</code>
          <code>;</code>
        </div>
      );

    default:
      return (
        <div>
          <code style={{ color: 'red' }}>Invalid Type: {option.name}</code>
        </div>
      );
  }
});

export default function AdvancedOptions({ onChange }: AdvancedOptionsProps) {
  const { confirm } = useDialogs();

  const { libs, isLoading: isLoadingOptions } = useDefaultLibs();
  const isShowingAdvancedOptionAlertBox = useAppStore((s) => s.isShowingAdvancedOptionAlertBox);
  const setIsShowingAdvancedOptionAlertBox = useAppStore(
    (s) => s.setIsShowingAdvancedOptionAlertBox,
  );

  const [overrides, setOverrides] = useState<OptionOverrides>({});
  const [activeSectionKey, setActiveSectionKey] = useState<string | null>(null);
  const [activeLibKey, setActiveLibKey] = useState<string | null>(null);

  const optionIndex = useMemo(() => {
    const map = new Map<string, LibOptionDefinition>();
    for (const section of libs) {
      for (const lib of section.libraries) {
        for (const option of lib.options) {
          map.set(option.name, option);
        }
      }
    }
    return map;
  }, [libs]);

  const changedOptions = useMemo(
    () => buildChangedOptions(overrides, optionIndex),
    [overrides, optionIndex],
  );

  useEffect(() => {
    if (!isLoadingOptions) {
      onChange(changedOptions.map(({ name, value }) => ({ name, value })));
    }
  }, [changedOptions, isLoadingOptions, onChange]);

  const handleOptionUpdate = useCallback((option: LibOptionDefinition, nextValue: OptionValue) => {
    setOverrides((prev) => applyOptionOverride(prev, option, nextValue));
  }, []);

  const resetKeyToDefault = (key: string) => {
    confirm(`Reset ${key} to default?`, (s) => {
      if (s) {
        setOverrides((prev) => removeOptionOverrides(prev, [key]));
      }
    });
  };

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
                    setOverrides({});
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
        <Accordion
          activeKey={activeSectionKey}
          onSelect={(key) => {
            const nextKey = typeof key === 'string' ? key : null;
            setActiveSectionKey(nextKey);
            setActiveLibKey(null);
          }}
        >
          {libs.map((s, i) => {
            const sectionKey = `${i}`;
            const isSectionOpen = activeSectionKey === sectionKey;
            return (
              <Accordion.Item key={s.lib} eventKey={sectionKey}>
                <Accordion.Header style={{ margin: '0px 0px' }}>
                  <h5>
                    {s.title} Libraries (<code>{s.lib}</code>)
                  </h5>
                </Accordion.Header>
                <Accordion.Body>
                  {isSectionOpen && (
                    <Accordion
                      style={{ margin: '0px' }}
                      activeKey={activeLibKey}
                      onSelect={(key) => setActiveLibKey(typeof key === 'string' ? key : null)}
                    >
                      {s.libraries.map((l, j) => {
                        const libKey = `${i}-${j}`;
                        const isLibOpen = activeLibKey === libKey;
                        return (
                          <Accordion.Item key={l.lib} eventKey={libKey}>
                            <Accordion.Header>
                              <span>
                                {l.title} Library (<code>{l.lib}</code>)
                              </span>
                            </Accordion.Header>
                            <Accordion.Body>
                              {isLibOpen && (
                                <>
                                  {l.options.map((o) => (
                                    <OptionRow
                                      key={o.name}
                                      option={o}
                                      currentValue={overrides[o.name] ?? o.default}
                                      onUpdate={handleOptionUpdate}
                                    />
                                  ))}
                                  <hr />
                                  <Button
                                    variant="danger"
                                    onClick={() => {
                                      confirm(
                                        `You sure want to reset ${l.title} Library to default?`,
                                        (confirmed) => {
                                          if (confirmed) {
                                            setOverrides((prev) =>
                                              removeOptionOverrides(
                                                prev,
                                                l.options.map((opt) => opt.name),
                                              ),
                                            );
                                          }
                                        },
                                      );
                                    }}
                                  >{`Reset ${l.title} Library to default`}</Button>
                                </>
                              )}
                            </Accordion.Body>
                          </Accordion.Item>
                        );
                      })}
                    </Accordion>
                  )}
                </Accordion.Body>
              </Accordion.Item>
            );
          })}
        </Accordion>
      )}
    </>
  );
}

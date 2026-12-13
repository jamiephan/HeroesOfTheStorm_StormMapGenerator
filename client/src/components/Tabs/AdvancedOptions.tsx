import { memo, useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Accordion, Alert, Badge, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { ArrowRight } from 'react-bootstrap-icons';
import {
  ALL_LIB_OPTION_TYPES,
  applyOptionOverride,
  buildChangedOptions,
  type ChangedLibOption,
  filterLibraryList,
  filterLibSections,
  getAllLibraries,
  getLibraryKey,
  type OptionOverrides,
  type OptionValue,
  removeOptionOverrides,
} from '../../helpers/advancedOptionsState';
import { type LibOptionDefinition, type LibOptionType, useDefaultLibs } from '../../hooks/useApi';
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

const splitLastComma = (value: string): [string, string] => {
  const idx = value.lastIndexOf(',');
  if (idx === -1) return ['', ''];
  return [value.slice(0, idx), value.slice(idx + 1)];
};

const formatDisplayValue = (type: LibOptionDefinition['type'], value: OptionValue): string => {
  const raw = String(value);
  switch (type) {
    case 'text':
      return `StringToText("${raw}")`;
    case 'color':
      return raw;
    case 'point': {
      if (raw === '') return 'null';
      const [x, y] = raw.split(',');
      return `Point(${x}, ${y})`;
    }
    case 'abilcmd': {
      if (raw === '') return 'null';
      const [ability, index] = splitLastComma(raw);
      return `AbilityCommand("${ability}", ${index})`;
    }
    case 'soundlink': {
      if (raw === '') return 'null';
      const [soundId, index] = splitLastComma(raw);
      return `SoundLink("${soundId}", ${index})`;
    }
    default:
      return raw;
  }
};

const OptionRow = memo(function OptionRow({ option, currentValue, onUpdate }: OptionRowProps) {
  const isModified = option.default !== currentValue;
  const labelPrefix = isModified ? (
    <code style={{ fontWeight: 'bolder', fontStyle: 'italic' }}>
      * {option.type} {option.name} ={' '}
    </code>
  ) : (
    <code>
      {option.type} {option.name} ={' '}
    </code>
  );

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
          {labelPrefix}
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

    case 'text':
      return (
        <div>
          {labelPrefix}
          <code>StringToText(&quot;</code>
          <Form.Control
            type="text"
            style={{
              width: '160px',
              display: 'inline-block',
              fontSize: '80%',
              padding: '2px',
            }}
            value={String(currentValue)}
            onChange={(e) => onUpdate(option, e.target.value)}
          />
          <code>&quot;);</code>
        </div>
      );

    case 'color': {
      const hex = String(currentValue) || '#000000';
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {labelPrefix}
          <Form.Control
            type="color"
            style={{
              width: '36px',
              height: '24px',
              display: 'inline-block',
              padding: '1px',
            }}
            value={hex}
            onChange={(e) => onUpdate(option, e.target.value.toLowerCase())}
          />
          <code>{hex};</code>
        </div>
      );
    }

    case 'point': {
      const raw = String(currentValue);
      const [xStr, yStr] = raw === '' ? ['', ''] : raw.split(',');
      return (
        <div>
          {labelPrefix}
          <code>Point(</code>
          <Form.Control
            type="number"
            step="0.01"
            placeholder="x"
            style={{
              width: '80px',
              display: 'inline-block',
              fontSize: '80%',
              padding: '2px',
            }}
            value={xStr}
            onChange={(e) => {
              const nextX = e.target.value;
              if (nextX === '' && yStr === '') {
                onUpdate(option, '');
                return;
              }
              const parsedX = Number.parseFloat(nextX);
              if (Number.isNaN(parsedX)) return;
              onUpdate(option, `${parsedX},${yStr === '' ? 0 : yStr}`);
            }}
          />
          <code>, </code>
          <Form.Control
            type="number"
            step="0.01"
            placeholder="y"
            style={{
              width: '80px',
              display: 'inline-block',
              fontSize: '80%',
              padding: '2px',
            }}
            value={yStr}
            onChange={(e) => {
              const nextY = e.target.value;
              if (xStr === '' && nextY === '') {
                onUpdate(option, '');
                return;
              }
              const parsedY = Number.parseFloat(nextY);
              if (Number.isNaN(parsedY)) return;
              onUpdate(option, `${xStr === '' ? 0 : xStr},${parsedY}`);
            }}
          />
          <code>);</code>
        </div>
      );
    }

    case 'abilcmd':
    case 'soundlink': {
      const isAbil = option.type === 'abilcmd';
      const defaultIndex = isAbil ? 0 : -1;
      const ctorName = isAbil ? 'AbilityCommand' : 'SoundLink';
      const raw = String(currentValue);
      const [idStr, idxStr] = raw === '' ? ['', ''] : splitLastComma(raw);
      return (
        <div>
          {labelPrefix}
          <code>{ctorName}(&quot;</code>
          <Form.Control
            type="text"
            placeholder={isAbil ? 'ability' : 'soundId'}
            style={{
              width: '140px',
              display: 'inline-block',
              fontSize: '80%',
              padding: '2px',
            }}
            value={idStr}
            onChange={(e) => {
              const nextId = e.target.value.replace(/,/g, '');
              if (nextId === '') {
                onUpdate(option, '');
                return;
              }
              const idx = idxStr === '' ? defaultIndex : Number.parseInt(idxStr, 10);
              onUpdate(option, `${nextId},${Number.isNaN(idx) ? defaultIndex : idx}`);
            }}
          />
          <code>&quot;, </code>
          <Form.Control
            type="number"
            step="1"
            placeholder={String(defaultIndex)}
            disabled={idStr === ''}
            style={{
              width: '65px',
              display: 'inline-block',
              fontSize: '80%',
              padding: '2px',
            }}
            value={idxStr}
            onChange={(e) => {
              if (idStr === '') return;
              const parsed = Number.parseInt(e.target.value, 10);
              if (Number.isNaN(parsed)) return;
              onUpdate(option, `${idStr},${parsed}`);
            }}
          />
          <code>);</code>
        </div>
      );
    }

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

  const { libs, build, isLoading: isLoadingOptions } = useDefaultLibs();
  const isShowingAdvancedOptionAlertBox = useAppStore((s) => s.isShowingAdvancedOptionAlertBox);
  const setIsShowingAdvancedOptionAlertBox = useAppStore(
    (s) => s.setIsShowingAdvancedOptionAlertBox,
  );

  const [overrides, setOverrides] = useState<OptionOverrides>({});
  const [activeSectionKey, setActiveSectionKey] = useState<string | null>(null);
  const [activeLibKey, setActiveLibKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<ReadonlySet<LibOptionType>>(() => new Set());
  const [selectedLibraries, setSelectedLibraries] = useState<ReadonlySet<string>>(() => new Set());
  const [librarySearchQuery, setLibrarySearchQuery] = useState('');

  const variableSearchId = useId();
  const librarySearchId = useId();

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

  const fullOptionNamesByLib = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const section of libs) {
      for (const lib of section.libraries) {
        map.set(
          getLibraryKey(section.lib, lib.lib),
          lib.options.map((opt) => opt.name),
        );
      }
    }
    return map;
  }, [libs]);

  const allLibraries = useMemo(() => getAllLibraries(libs), [libs]);

  const visibleLibraries = useMemo(
    () => filterLibraryList(allLibraries, librarySearchQuery),
    [allLibraries, librarySearchQuery],
  );

  const filteredSections = useMemo(
    () =>
      filterLibSections(libs, {
        query: searchQuery,
        selectedTypes,
        selectedLibraries,
      }),
    [libs, searchQuery, selectedTypes, selectedLibraries],
  );

  const totalOptionCount = optionIndex.size;
  const { filteredOptionCount, filteredLibraryCount } = useMemo(() => {
    let options = 0;
    let libraries = 0;
    for (const section of filteredSections) {
      libraries += section.libraries.length;
      for (const lib of section.libraries) {
        options += lib.options.length;
      }
    }
    return { filteredOptionCount: options, filteredLibraryCount: libraries };
  }, [filteredSections]);

  const hasActiveFilter =
    searchQuery.trim() !== '' || selectedTypes.size > 0 || selectedLibraries.size > 0;
  const autoExpandFiltered = hasActiveFilter && filteredOptionCount > 0 && filteredOptionCount <= 150;

  const toggleTypeFilter = useCallback((type: LibOptionType) => {
    setSelectedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  }, []);

  const toggleLibraryFilter = useCallback((libKey: string) => {
    setSelectedLibraries((prev) => {
      const next = new Set(prev);
      if (next.has(libKey)) {
        next.delete(libKey);
      } else {
        next.add(libKey);
      }
      return next;
    });
  }, []);

  const resetAllFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedTypes(new Set());
    setSelectedLibraries(new Set());
    setLibrarySearchQuery('');
  }, []);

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
      {build && (
        <div className="mb-3 d-flex align-items-center gap-2">
          <span className="fw-semibold">Game Version:</span>
          <Badge bg="info" text="dark">
            {build}
          </Badge>
        </div>
      )}
      {isShowingAdvancedOptionAlertBox ? (
        <Alert variant="info" dismissible onClose={() => setIsShowingAdvancedOptionAlertBox(false)}>
          <h5>What is this?</h5>
          <ul>
            <li>
              This section allows you to modify non-constant global variables in the game (supports{' '}
              <code>bool</code>, <code>int</code>, <code>fixed</code>, <code>string</code>,{' '}
              <code>text</code>, <code>color</code>, <code>point</code>, <code>abilcmd</code>, and{' '}
              <code>soundlink</code>).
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
                  {(x.type === 'text' ||
                    x.type === 'color' ||
                    x.type === 'point' ||
                    x.type === 'abilcmd' ||
                    x.type === 'soundlink') && (
                    <>
                      <code>{formatDisplayValue(x.type, x.default)}</code> <ArrowRight />{' '}
                      <code>
                        <b>{formatDisplayValue(x.type, x.value)}</b>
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
        <>
          <search aria-label="Search and filter library options">
            <Card className="mb-3">
              <Card.Body>
                <Row className="g-3">
                  <Col xs={12} md={6}>
                    <div className="mb-3">
                      <Form.Label
                        htmlFor={variableSearchId}
                        className="form-label fw-semibold mb-1"
                        style={{ fontSize: '1rem' }}
                      >
                        Search variables or libraries
                      </Form.Label>
                      <Form.Control
                        id={variableSearchId}
                        type="search"
                        placeholder="e.g. dEBUG, HeroStartLevel, Tracer, libCore..."
                        value={searchQuery}
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <fieldset>
                      <legend
                        className="form-label fw-semibold mb-1 d-flex align-items-center justify-content-between float-none"
                        style={{ fontSize: '1rem', color: 'inherit', textShadow: 'none' }}
                      >
                        <span>
                          Filter by type
                          {selectedTypes.size > 0 && (
                            <Badge bg="primary" className="ms-2">
                              {selectedTypes.size}
                            </Badge>
                          )}
                        </span>
                        {selectedTypes.size > 0 && (
                          <Button
                            type="button"
                            variant="link"
                            size="sm"
                            className="p-0"
                            onClick={() => setSelectedTypes(new Set())}
                          >
                            Clear
                          </Button>
                        )}
                      </legend>
                      <div className="d-flex flex-wrap gap-2">
                        {ALL_LIB_OPTION_TYPES.map((type) => (
                          <Form.Check
                            key={type}
                            type="checkbox"
                            id={`filter-type-${type}`}
                            label={<code>{type}</code>}
                            checked={selectedTypes.has(type)}
                            onChange={() => toggleTypeFilter(type)}
                          />
                        ))}
                      </div>
                    </fieldset>
                  </Col>

                  <Col xs={12} md={6}>
                    <fieldset>
                      <legend
                        className="form-label fw-semibold mb-1 d-flex align-items-center justify-content-between float-none"
                        style={{ fontSize: '1rem', color: 'inherit', textShadow: 'none' }}
                      >
                        <span>
                          Filter by library
                          {selectedLibraries.size > 0 && (
                            <Badge bg="primary" className="ms-2">
                              {selectedLibraries.size}
                            </Badge>
                          )}
                        </span>
                        {selectedLibraries.size > 0 && (
                          <Button
                            type="button"
                            variant="link"
                            size="sm"
                            className="p-0"
                            onClick={() => setSelectedLibraries(new Set())}
                          >
                            Clear
                          </Button>
                        )}
                      </legend>
                      <Form.Label htmlFor={librarySearchId} className="visually-hidden">
                        Search libraries
                      </Form.Label>
                      <Form.Control
                        id={librarySearchId}
                        type="search"
                        className="mb-2"
                        placeholder="Search libraries..."
                        value={librarySearchQuery}
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        onChange={(e) => setLibrarySearchQuery(e.target.value)}
                      />
                      <div
                        className="border rounded p-2"
                        style={{ maxHeight: '180px', overflowY: 'auto' }}
                      >
                        {visibleLibraries.length > 0 ? (
                          visibleLibraries.map((item) => (
                            <Form.Check
                              key={item.key}
                              type="checkbox"
                              id={`filter-lib-${item.key}`}
                              checked={selectedLibraries.has(item.key)}
                              onChange={() => toggleLibraryFilter(item.key)}
                              label={
                                <span>
                                  {item.title} (<code>{item.lib}</code>){' '}
                                  <small className="text-muted">
                                    — {item.sectionTitle} ({item.optionCount})
                                  </small>
                                </span>
                              }
                            />
                          ))
                        ) : (
                          <div className="text-muted small">No libraries match your search.</div>
                        )}
                      </div>
                    </fieldset>
                  </Col>
                </Row>

                <div
                  role="status"
                  className="d-flex flex-wrap align-items-center justify-content-between mt-3 pt-2 border-top small text-muted"
                >
                  <span>
                    Showing <b>{filteredOptionCount}</b> of {totalOptionCount} options across{' '}
                    <b>{filteredLibraryCount}</b>{' '}
                    {filteredLibraryCount === 1 ? 'library' : 'libraries'}
                  </span>
                  {hasActiveFilter && (
                    <Button
                      type="button"
                      variant="outline-secondary"
                      size="sm"
                      onClick={resetAllFilters}
                    >
                      Reset all filters
                    </Button>
                  )}
                </div>
              </Card.Body>
            </Card>
          </search>

          {filteredSections.length === 0 ? (
            <Alert variant="secondary">
              No options match the current search and filter criteria.
            </Alert>
          ) : autoExpandFiltered ? (
            <Accordion
              alwaysOpen
              defaultActiveKey={filteredSections.map((s) => s.lib)}
              key={`filtered-${filteredSections.map((s) => s.lib).join(',')}`}
            >
              {filteredSections.map((s) => {
                const sectionOptionCount = s.libraries.reduce(
                  (sum, lib) => sum + lib.options.length,
                  0,
                );
                return (
                  <Accordion.Item key={s.lib} eventKey={s.lib}>
                    <Accordion.Header style={{ margin: '0px 0px' }}>
                      <h5 className="mb-0">
                        {s.title} Libraries (<code>{s.lib}</code>){' '}
                        <Badge bg="secondary">{sectionOptionCount}</Badge>
                      </h5>
                    </Accordion.Header>
                    <Accordion.Body>
                      <Accordion
                        alwaysOpen
                        style={{ margin: '0px' }}
                        defaultActiveKey={s.libraries.map((l) => getLibraryKey(s.lib, l.lib))}
                      >
                        {s.libraries.map((l) => {
                          const libKey = getLibraryKey(s.lib, l.lib);
                          const fullNames = fullOptionNamesByLib.get(libKey) ?? [];
                          return (
                            <Accordion.Item key={libKey} eventKey={libKey}>
                              <Accordion.Header>
                                <span>
                                  {l.title} Library (<code>{l.lib}</code>){' '}
                                  <Badge bg="secondary">{l.options.length}</Badge>
                                </span>
                              </Accordion.Header>
                              <Accordion.Body>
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
                                  type="button"
                                  variant="danger"
                                  onClick={() => {
                                    confirm(
                                      `You sure want to reset ${l.title} Library to default?`,
                                      (confirmed) => {
                                        if (confirmed) {
                                          setOverrides((prev) =>
                                            removeOptionOverrides(prev, fullNames),
                                          );
                                        }
                                      },
                                    );
                                  }}
                                >{`Reset ${l.title} Library to default`}</Button>
                              </Accordion.Body>
                            </Accordion.Item>
                          );
                        })}
                      </Accordion>
                    </Accordion.Body>
                  </Accordion.Item>
                );
              })}
            </Accordion>
          ) : (
            <Accordion
              activeKey={activeSectionKey}
              onSelect={(key) => {
                const nextKey = typeof key === 'string' ? key : null;
                setActiveSectionKey(nextKey);
                setActiveLibKey(null);
              }}
            >
              {filteredSections.map((s) => {
                const sectionKey = s.lib;
                const isSectionOpen = activeSectionKey === sectionKey;
                const sectionOptionCount = s.libraries.reduce(
                  (sum, lib) => sum + lib.options.length,
                  0,
                );
                return (
                  <Accordion.Item key={s.lib} eventKey={sectionKey}>
                    <Accordion.Header style={{ margin: '0px 0px' }}>
                      <h5 className="mb-0">
                        {s.title} Libraries (<code>{s.lib}</code>){' '}
                        <Badge bg="secondary">{sectionOptionCount}</Badge>
                      </h5>
                    </Accordion.Header>
                    <Accordion.Body>
                      {isSectionOpen && (
                        <Accordion
                          style={{ margin: '0px' }}
                          activeKey={activeLibKey}
                          onSelect={(key) => setActiveLibKey(typeof key === 'string' ? key : null)}
                        >
                          {s.libraries.map((l) => {
                            const libKey = getLibraryKey(s.lib, l.lib);
                            const isLibOpen = activeLibKey === libKey;
                            const fullNames = fullOptionNamesByLib.get(libKey) ?? [];
                            return (
                              <Accordion.Item key={libKey} eventKey={libKey}>
                                <Accordion.Header>
                                  <span>
                                    {l.title} Library (<code>{l.lib}</code>){' '}
                                    <Badge bg="secondary">{l.options.length}</Badge>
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
                                        type="button"
                                        variant="danger"
                                        onClick={() => {
                                          confirm(
                                            `You sure want to reset ${l.title} Library to default?`,
                                            (confirmed) => {
                                              if (confirmed) {
                                                setOverrides((prev) =>
                                                  removeOptionOverrides(prev, fullNames),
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
      )}
    </>
  );
}

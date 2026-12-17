import { memo, useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Accordion, Alert, Badge, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { ArrowCounterclockwise, ArrowRight } from 'react-bootstrap-icons';
import { Trans, useTranslation } from 'react-i18next';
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
                <code className={boolValue ? 'text-success' : 'text-danger'}>
                  <b>
                    <i>
                      * {option.type} {option.name} = {boolValue ? 'true' : 'false'};
                    </i>
                  </b>
                </code>
              ) : (
                <code className={boolValue ? 'text-success' : 'text-danger'}>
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
        <div className="d-flex flex-wrap align-items-center gap-1 py-1">
          {labelPrefix}
          <Form.Control
            type="number"
            aria-label={option.name}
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
        <div className="d-flex flex-wrap align-items-center gap-1 py-1">
          {labelPrefix}
          <Form.Control
            type="number"
            aria-label={option.name}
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
        <div className="d-flex flex-wrap align-items-center gap-1 py-1">
          {labelPrefix}
          <code>{'"'}</code>
          <Form.Control
            type="text"
            aria-label={option.name}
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
        <div className="d-flex flex-wrap align-items-center gap-1 py-1">
          {labelPrefix}
          <code>StringToText(&quot;</code>
          <Form.Control
            type="text"
            aria-label={option.name}
            style={{
              width: '160px',
              maxWidth: '100%',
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
        <div className="d-flex flex-wrap align-items-center gap-1 py-1">
          {labelPrefix}
          <Form.Control
            type="color"
            aria-label={option.name}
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
        <div className="d-flex flex-wrap align-items-center gap-1 py-1">
          {labelPrefix}
          <code>Point(</code>
          <Form.Control
            type="number"
            aria-label={`${option.name} X`}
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
            aria-label={`${option.name} Y`}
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
        <div className="d-flex flex-wrap align-items-center gap-1 py-1">
          {labelPrefix}
          <code>{ctorName}(&quot;</code>
          <Form.Control
            type="text"
            aria-label={`${option.name} ${isAbil ? 'ability' : 'soundId'}`}
            placeholder={isAbil ? 'ability' : 'soundId'}
            style={{
              width: '140px',
              maxWidth: '100%',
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
            aria-label={`${option.name} index`}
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
          <code className="text-danger">Invalid Type: {option.name}</code>
        </div>
      );
  }
});

export default function AdvancedOptions({ onChange }: AdvancedOptionsProps) {
  const { t } = useTranslation();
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
    confirm(t('advancedOptions.confirmResetSingle', { name: key }), (s) => {
      if (s) {
        setOverrides((prev) => removeOptionOverrides(prev, [key]));
      }
    });
  };

  return (
    <>
      {build && (
        <div className="mb-3 d-flex align-items-center gap-2">
          <span className="fw-semibold">{t('advancedOptions.gameVersion')}</span>
          <Badge bg="info" text="dark">
            {build}
          </Badge>
        </div>
      )}
      {isShowingAdvancedOptionAlertBox ? (
        <Alert variant="info" dismissible onClose={() => setIsShowingAdvancedOptionAlertBox(false)}>
          <h3 className="h5">{t('advancedOptions.whatIsThis')}</h3>
          <ul>
            <li>
              <Trans i18nKey="advancedOptions.whatIsThisBullet1" components={{ code: <code /> }} />
            </li>
            <li>
              <Trans i18nKey="advancedOptions.whatIsThisBullet2" components={{ code: <code /> }} />
            </li>
            <li>
              <Trans i18nKey="advancedOptions.whatIsThisBullet3" components={{ code: <code /> }} />
            </li>
          </ul>
          <h3 className="h5">{t('advancedOptions.notes')}</h3>
          <ul>
            <li>
              <Trans i18nKey="advancedOptions.notesBullet1" components={{ b: <b /> }} />
            </li>
            <li>{t('advancedOptions.notesBullet2')}</li>
            <li>
              <Trans
                i18nKey="advancedOptions.notesBullet3"
                components={{ code: <code />, b: <b /> }}
              />
            </li>
            <li>
              <Trans i18nKey="advancedOptions.notesBullet4" components={{ code: <code /> }} />
            </li>
            <li>
              <Trans i18nKey="advancedOptions.notesBullet5" components={{ code: <code /> }} />
            </li>
          </ul>
          <h3 className="h5">{t('advancedOptions.howToUse')}</h3>
          <ul>
            <li>{t('advancedOptions.howToUseBullet1')}</li>
            <li>{t('advancedOptions.howToUseBullet2')}</li>
            <li>{t('advancedOptions.howToUseBullet3')}</li>
            <li>
              <Trans
                i18nKey="advancedOptions.howToUseBullet4"
                components={{
                  code: <code />,
                  green: <code className="text-success" />,
                  red: <code className="text-danger" />,
                }}
              />
            </li>
            <li>
              <Trans i18nKey="advancedOptions.howToUseBullet5" components={{ code: <code /> }} />
            </li>
            <li>
              <Trans i18nKey="advancedOptions.howToUseBullet6" components={{ code: <code /> }} />
            </li>
            <li>{t('advancedOptions.howToUseBullet7')}</li>
            <li>{t('advancedOptions.howToUseBullet8')}</li>
          </ul>
          <h3 className="h5">{t('advancedOptions.usefulOptions')}</h3>
          <ul>
            <li>
              Core <ArrowRight aria-hidden="true" /> Heroes <ArrowRight aria-hidden="true" />{' '}
              <code>bool libCore_gv_dEBUGDebuggingEnabled</code>: {t('advancedOptions.usefulDebug')}
            </li>
            <li>
              Core <ArrowRight aria-hidden="true" /> Heroes <ArrowRight aria-hidden="true" />{' '}
              <code>bool libCore_gv_dEBUGPingLimitEnabled </code>: {t('advancedOptions.usefulPing')}
            </li>
            <li>
              Core <ArrowRight aria-hidden="true" /> Heroes <ArrowRight aria-hidden="true" />{' '}
              <code>bool libCore_gv_sYSMinionSpawningOn</code>: {t('advancedOptions.usefulMinions')}
            </li>
            <li>
              Core <ArrowRight aria-hidden="true" /> Heroes <ArrowRight aria-hidden="true" />{' '}
              <code>int libCore_gv_sYSHeroStartLevel</code>: {t('advancedOptions.usefulStartLevel')}
            </li>
            <li>
              Core <ArrowRight aria-hidden="true" /> Heroes <ArrowRight aria-hidden="true" />{' '}
              <code>fixed libCore_gv_bALDeathTimeOverride</code>:{' '}
              <Trans i18nKey="advancedOptions.usefulRespawn" components={{ code: <code /> }} />
            </li>
            <li>
              Core <ArrowRight aria-hidden="true" /> Game <ArrowRight aria-hidden="true" />{' '}
              <code>bool libGame_gv_afk_UseAFKSystem</code>: {t('advancedOptions.usefulAfk')}
            </li>
            <li>
              Core <ArrowRight aria-hidden="true" /> Support <ArrowRight aria-hidden="true" />{' '}
              <code>bool libSprt_gv_dEBUGNoRegen</code>: {t('advancedOptions.usefulRegen')}
            </li>
            <li>
              Core <ArrowRight aria-hidden="true" /> AI <ArrowRight aria-hidden="true" />{' '}
              <code>bool libAIAI_gv_heroAIDisplayAIStatus</code>:{' '}
              {t('advancedOptions.usefulAiStatus')}
            </li>
          </ul>
        </Alert>
      ) : (
        <Button variant="info" onClick={() => setIsShowingAdvancedOptionAlertBox(true)}>
          {t('advancedOptions.showHelpButton')}
        </Button>
      )}
      <hr />
      <Alert variant="primary">
        <h3 className="h4">{t('advancedOptions.changesHeading')}</h3>
        {changedOptions.length > 0 && !isLoadingOptions ? (
          <>
            <ul>
              {changedOptions.map((x) => (
                <li key={x.name}>
                  <button
                    type="button"
                    className="btn btn-link option-reset p-0 text-start text-decoration-none text-reset"
                    aria-label={t('advancedOptions.confirmResetSingle', { name: x.name })}
                    onClick={() => resetKeyToDefault(x.name)}
                  >
                    <code>{x.name} = </code>
                    {x.type === 'bool' && (
                      <>
                        <code className={x.default ? 'text-success' : 'text-danger'}>
                          {String(x.default)}
                        </code>{' '}
                        <ArrowRight aria-hidden="true" />{' '}
                        <code className={x.value ? 'text-success' : 'text-danger'}>
                          <b>{String(x.value)}</b>
                        </code>
                      </>
                    )}
                    {(x.type === 'int' || x.type === 'fixed') && (
                      <>
                        <code>{String(x.default)}</code> <ArrowRight aria-hidden="true" />{' '}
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
                        <ArrowRight aria-hidden="true" />{' '}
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
                        <code>{formatDisplayValue(x.type, x.default)}</code>{' '}
                        <ArrowRight aria-hidden="true" />{' '}
                        <code>
                          <b>{formatDisplayValue(x.type, x.value)}</b>
                        </code>
                      </>
                    )}
                    <ArrowCounterclockwise className="ms-1 opacity-50" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>

            <Button
              variant="danger"
              onClick={() => {
                confirm(t('advancedOptions.confirmResetAll'), (s) => {
                  if (s) {
                    setOverrides({});
                  }
                });
              }}
            >
              {t('advancedOptions.resetAll')}
            </Button>
          </>
        ) : (
          <ul>
            <li>
              <i>{t('advancedOptions.noChanges')}</i>
            </li>
          </ul>
        )}
      </Alert>
      <hr />
      {!isLoadingOptions && (
        <>
          <search aria-label={t('advancedOptions.searchRegionLabel')}>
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
                        {t('advancedOptions.searchLabel')}
                      </Form.Label>
                      <Form.Control
                        id={variableSearchId}
                        type="search"
                        placeholder={t('advancedOptions.searchPlaceholder')}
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
                          {t('advancedOptions.filterByType')}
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
                            className="px-1 hit-extend-y"
                            onClick={() => setSelectedTypes(new Set())}
                          >
                            {t('advancedOptions.clear')}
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
                          {t('advancedOptions.filterByLibrary')}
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
                            className="px-1 hit-extend-y"
                            onClick={() => setSelectedLibraries(new Set())}
                          >
                            {t('advancedOptions.clear')}
                          </Button>
                        )}
                      </legend>
                      <Form.Label htmlFor={librarySearchId} className="visually-hidden">
                        {t('advancedOptions.searchLibrariesLabel')}
                      </Form.Label>
                      <Form.Control
                        id={librarySearchId}
                        type="search"
                        className="mb-2"
                        placeholder={t('advancedOptions.searchLibrariesPlaceholder')}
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
                          <div className="text-muted small">
                            {t('advancedOptions.noLibrariesMatch')}
                          </div>
                        )}
                      </div>
                    </fieldset>
                  </Col>
                </Row>

                <div
                  role="status"
                  className="d-flex flex-wrap align-items-center justify-content-between mt-3 pt-2 border-top small text-muted tabular-nums"
                >
                  <span>
                    <Trans
                      i18nKey={
                        filteredLibraryCount === 1
                          ? 'advancedOptions.showingCount_one'
                          : 'advancedOptions.showingCount_other'
                      }
                      values={{
                        filtered: filteredOptionCount,
                        total: totalOptionCount,
                        libraries: filteredLibraryCount,
                      }}
                      components={{ b: <b /> }}
                    />
                  </span>
                  {hasActiveFilter && (
                    <Button
                      type="button"
                      variant="outline-secondary"
                      size="sm"
                      onClick={resetAllFilters}
                    >
                      {t('advancedOptions.resetAllFilters')}
                    </Button>
                  )}
                </div>
              </Card.Body>
            </Card>
          </search>

          {filteredSections.length === 0 ? (
            <Alert variant="secondary">{t('advancedOptions.noOptionsMatch')}</Alert>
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
                      <span className="h5 mb-0">
                        <Trans
                          i18nKey="advancedOptions.sectionLibraries"
                          values={{ title: s.title, lib: s.lib }}
                          components={{ code: <code /> }}
                        />{' '}
                        <Badge bg="secondary">{sectionOptionCount}</Badge>
                      </span>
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
                                  <Trans
                                    i18nKey="advancedOptions.singleLibrary"
                                    values={{ title: l.title, lib: l.lib }}
                                    components={{ code: <code /> }}
                                  />{' '}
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
                                      t('advancedOptions.confirmResetLibrary', { title: l.title }),
                                      (confirmed) => {
                                        if (confirmed) {
                                          setOverrides((prev) =>
                                            removeOptionOverrides(prev, fullNames),
                                          );
                                        }
                                      },
                                    );
                                  }}
                                >
                                  {t('advancedOptions.resetLibrary', { title: l.title })}
                                </Button>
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
                      <span className="h5 mb-0">
                        <Trans
                          i18nKey="advancedOptions.sectionLibraries"
                          values={{ title: s.title, lib: s.lib }}
                          components={{ code: <code /> }}
                        />{' '}
                        <Badge bg="secondary">{sectionOptionCount}</Badge>
                      </span>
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
                                    <Trans
                                      i18nKey="advancedOptions.singleLibrary"
                                      values={{ title: l.title, lib: l.lib }}
                                      components={{ code: <code /> }}
                                    />{' '}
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
                                            t('advancedOptions.confirmResetLibrary', {
                                              title: l.title,
                                            }),
                                            (confirmed) => {
                                              if (confirmed) {
                                                setOverrides((prev) =>
                                                  removeOptionOverrides(prev, fullNames),
                                                );
                                              }
                                            },
                                          );
                                        }}
                                      >
                                        {t('advancedOptions.resetLibrary', { title: l.title })}
                                      </Button>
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

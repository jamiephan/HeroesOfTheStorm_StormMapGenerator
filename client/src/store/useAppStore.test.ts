import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => map.set(key, value),
    removeItem: (key: string) => map.delete(key),
    clear: () => map.clear(),
    get length() {
      return map.size;
    },
    key: (index: number) => [...map.keys()][index] ?? null,
  };
}

describe('useAppStore', () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it('supports direct and functional updaters, dialogs, installer params, and partialized persistence', async () => {
    const storage = createMemoryStorage();
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('window', {
      location: { search: '?type=INSTALLER&mapName=CustomTryMode' },
      localStorage: storage,
    });

    const { useAppStore } = await import('./useAppStore');

    expect(useAppStore.getState().installer).toEqual({
      isInstaller: true,
      mapName: 'CustomTryMode',
    });

    useAppStore.getState().setName('Brawl Map');
    useAppStore.getState().setMods(['modA.stormmod']);
    useAppStore.getState().setMods((prev) => [...prev, 'modB.stormmod']);
    useAppStore.getState().setXmlFiles((prev) => [
      ...prev,
      { name: 'Hero.xml', content: '<Catalog />' },
    ]);

    expect(useAppStore.getState().name).toBe('Brawl Map');
    expect(useAppStore.getState().mods).toEqual(['modA.stormmod', 'modB.stormmod']);
    expect(useAppStore.getState().xmlFiles).toEqual([
      { name: 'Hero.xml', content: '<Catalog />' },
    ]);

    // Dialog open/close
    useAppStore.getState().showDialog({ title: 'Notice', message: 'Saved', dialogType: 'ALERT' });
    expect(useAppStore.getState().dialog.show).toBe(true);
    expect(useAppStore.getState().dialog.title).toBe('Notice');

    useAppStore.getState().closeDialog();
    expect(useAppStore.getState().dialog.show).toBe(false);

    // Persisted snapshot excludes ephemeral dialog and installer state
    const raw = storage.getItem('storm-map-generator-settings');
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw!) as { state: Record<string, unknown> };
    expect(parsed.state.name).toBe('Brawl Map');
    expect(parsed.state.mods).toEqual(['modA.stormmod', 'modB.stormmod']);
    expect(parsed.state).not.toHaveProperty('dialog');
    expect(parsed.state).not.toHaveProperty('installer');
  });

  it('migrates legacy persisted gameString array into gameStrings.enus and prunes empty locales', async () => {
    const storage = createMemoryStorage();
    storage.setItem(
      'storm-map-generator-settings',
      JSON.stringify({
        state: { gameString: ['DocInfo/Name=Legacy Map'] },
        version: 0,
      }),
    );
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('window', {
      location: { search: '' },
      localStorage: storage,
    });

    const { useAppStore } = await import('./useAppStore');
    expect(useAppStore.getState().gameStrings).toEqual({
      enus: ['DocInfo/Name=Legacy Map'],
    });

    useAppStore.getState().setGameStringsForLocale('dede', ['DocInfo/Name=Karte']);
    expect(useAppStore.getState().gameStrings.dede).toEqual(['DocInfo/Name=Karte']);

    // Clearing a locale removes it instead of storing [""]
    useAppStore.getState().setGameStringsForLocale('dede', ['   ', '']);
    expect(useAppStore.getState().gameStrings.dede).toBeUndefined();
  });
});

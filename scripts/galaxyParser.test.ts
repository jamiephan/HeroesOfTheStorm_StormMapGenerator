import { describe, expect, it } from 'vite-plus/test';
import {
  buildLibsData,
  type ConstDeclaration,
  extractConstValues,
  parseBuildId,
  parseCdnVersion,
  parseGalaxyLibrary,
} from './galaxyParser.ts';

describe('galaxyParser', () => {
  it('parses buildid.txt values with or without leading B', () => {
    expect(parseBuildId('B98858\n')).toBe('98858');
    expect(parseBuildId('b96209\r\n')).toBe('96209');
    expect(parseBuildId('98858')).toBe('98858');
    expect(() => parseBuildId('   ')).toThrow('buildid.txt is empty');
  });

  it('parses full game version from CASC CDN versions table', () => {
    const sampleTable = `Region!STRING:0|BuildConfig!HEX:16|CDNConfig!HEX:16|KeyRing!HEX:16|BuildId!DEC:4|VersionsName!String:0|ProductConfig!HEX:16
## seqn = 4179458
us|6771afb0d195e1fc304d352fb00613c9|c4c30858ae105b3787872d17410004e0||98858|2.57.1.98858|a0c5874544505acfa8952db0b0a4e48f
cn|a1eb46877f0c27e66f1dcd169866b34b|c4c30858ae105b3787872d17410004e0||89566|2.55.3.89566|a0c5874544505acfa8952db0b0a4e48f`;

    expect(parseCdnVersion(sampleTable)).toBe('v2.57.1.98858');
    expect(parseCdnVersion(sampleTable, 'cn')).toBe('v2.55.3.89566');
    expect(() => parseCdnVersion('')).toThrow('CASC versions table is empty');
  });

  it('extracts only non-const scalar _gv_ variables and resolves InitVariables defaults', () => {
    const headerContent = `
//--------------------------------------------------------------------------------------------------
// Library: Sample Hero
//--------------------------------------------------------------------------------------------------
// Preset Declarations
const int libTest_ge_Mode_Default = 2;
const int libTest_gv_shouldNeverBeIncluded = 99;
const bool libTest_gv_constBool = true;

// Structures
struct libTest_gs_UI {
    int lv_panel;
    bool libTest_gv_indentedField;
};

// Variable Declarations
bool libTest_gv_flagDefaultFalse;
bool libTest_gv_flagDefaultTrue;
bool[16] libTest_gv_arrayShouldBeExcluded;
int libTest_gv_count;
int libTest_gv_modeFromPreset;
int libTest_gv_durationExpr;
int libTest_gv_runtimeCall;
fixed libTest_gv_scale;
string libTest_gv_label;
string libTest_gv_nullString;
unit libTest_gv_unsupportedType;
int libTest_notGlobalVar;

// Library Initialization
void libTest_InitVariables ();
`;

    const implContent = `
void libTest_InitVariables () {
    int init_i;
    if (libTest_InitVariables_completed) {
        return;
    }
    libTest_InitVariables_completed = true;

    libTest_gv_flagDefaultTrue = true;
    libTest_gv_count = -5;
    libTest_gv_modeFromPreset = libTest_ge_Mode_Default;
    libTest_gv_durationExpr = (4 * 60);
    libTest_gv_runtimeCall = CatalogFieldValueGetAsInt(c_gameCatalogBehavior, "Foo", "Max", 0);
    libTest_gv_scale = -0.25;
    libTest_gv_label = "Hello";
    libTest_gv_nullString = null;
}
`;

    const constMap = new Map<string, ConstDeclaration>();
    extractConstValues(headerContent, constMap);

    const parsed = parseGalaxyLibrary(
      'mods/heromods/sample.stormmod/base.stormdata/libtest_h.galaxy',
      headerContent,
      implContent,
      constMap,
    );

    expect(parsed).toEqual({
      title: 'Sample Hero',
      lib: 'libTest',
      options: [
        { name: 'libTest_gv_flagDefaultFalse', default: false, type: 'bool' },
        { name: 'libTest_gv_flagDefaultTrue', default: true, type: 'bool' },
        { name: 'libTest_gv_count', default: -5, type: 'int' },
        { name: 'libTest_gv_modeFromPreset', default: 2, type: 'int' },
        { name: 'libTest_gv_durationExpr', default: 240, type: 'int' },
        { name: 'libTest_gv_runtimeCall', default: 0, type: 'int' },
        { name: 'libTest_gv_scale', default: -0.25, type: 'fixed' },
        { name: 'libTest_gv_label', default: 'Hello', type: 'string' },
        { name: 'libTest_gv_nullString', default: '', type: 'string' },
      ],
    });
  });

  it('groups libraries into sections, skips empty libs, and deduplicates duplicate lib ids', () => {
    const result = buildLibsData('98858', [
      {
        headerPath:
          'mods/heroesbrawlmods/brawlmapmods/coop/escapefrombraxis.stormmod/base.stormdata/libpeb1_h.galaxy',
        headerContent: `// Library: Escape From Braxis (Mod)\nbool libPEB1_gv_second;\nvoid libPEB1_InitVariables ();`,
        implContent: null,
      },
      {
        headerPath:
          'mods/heroesbrawlmods/brawlmapmods/coop/deadmansstand.stormmod/base.stormdata/libpeb1_h.galaxy',
        headerContent: `// Library: Deadmans Stand (Mod)\nbool libPEB1_gv_first;\nvoid libPEB1_InitVariables ();`,
        implContent: null,
      },
      {
        headerPath: 'mods/heromods/empty.stormmod/base.stormdata/libempt_h.galaxy',
        headerContent: `// Library: Empty\nconst int libEMPT_gv_onlyConst = 1;\nvoid libEMPT_InitVariables ();`,
        implContent: null,
      },
      {
        headerPath: 'mods/testmods/autopve.stormmod/base.stormdata/libauto_h.galaxy',
        headerContent: `// Library: AutoPVE\nbool libAUTO_gv_ignored;\nvoid libAUTO_InitVariables ();`,
        implContent: null,
      },
    ]);

    expect(result.build).toBe('98858');
    expect(result.libs).toHaveLength(5);

    const heroesSection = result.libs.find((s) => s.title === 'Heroes');
    expect(heroesSection?.libraries).toEqual([]);

    const brawlSection = result.libs.find((s) => s.title === 'Brawl');
    expect(brawlSection?.libraries).toEqual([
      {
        title: 'Deadmans Stand (Mod)',
        lib: 'libPEB1',
        options: [{ name: 'libPEB1_gv_first', default: false, type: 'bool' }],
      },
    ]);
  });

  it('parses text, color, point, abilcmd, and soundlink globals while excluding consts', () => {
    const headerContent = `
// Library: Extended Types
const color libExt_gv_constColor = Color(100, 0, 0);
const abilcmd libExt_gv_constAbil = AbilityCommand("move", 0);

text libExt_gv_nullText;
text libExt_gv_literalText;
text libExt_gv_externalText;
color libExt_gv_allyBlue;
color libExt_gv_black;
point libExt_gv_spawnPoint;
point libExt_gv_nullPoint;
abilcmd libExt_gv_moveAbil;
soundlink libExt_gv_pickSound;
soundlink libExt_gv_nullSound;
void libExt_InitVariables ();
`;

    const implContent = `
void libExt_InitVariables () {
    libExt_gv_nullText = null;
    libExt_gv_literalText = StringToText("Welcome");
    libExt_gv_externalText = StringExternal("Param/Value/lib_Ext_1234");
    libExt_gv_allyBlue = Color(11.37, 75.69, 89.41);
    libExt_gv_black = Color(0,0,0);
    libExt_gv_spawnPoint = Point(12.5, 42);
    libExt_gv_nullPoint = null;
    libExt_gv_moveAbil = AbilityCommand("move", 3);
    libExt_gv_pickSound = SoundLink("UI_HeroPick", -1);
    libExt_gv_nullSound = null;
}
`;

    const constMap = new Map<string, ConstDeclaration>();
    extractConstValues(headerContent, constMap);

    const parsed = parseGalaxyLibrary(
      'mods/heromods/ext.stormmod/base.stormdata/libext_h.galaxy',
      headerContent,
      implContent,
      constMap,
    );

    expect(parsed).toEqual({
      title: 'Extended Types',
      lib: 'libExt',
      options: [
        { name: 'libExt_gv_nullText', default: '', type: 'text' },
        { name: 'libExt_gv_literalText', default: 'Welcome', type: 'text' },
        { name: 'libExt_gv_externalText', default: '', type: 'text' },
        { name: 'libExt_gv_allyBlue', default: '#1dc1e4', type: 'color' },
        { name: 'libExt_gv_black', default: '#000000', type: 'color' },
        { name: 'libExt_gv_spawnPoint', default: '12.5,42', type: 'point' },
        { name: 'libExt_gv_nullPoint', default: '', type: 'point' },
        { name: 'libExt_gv_moveAbil', default: 'move,3', type: 'abilcmd' },
        { name: 'libExt_gv_pickSound', default: 'UI_HeroPick,-1', type: 'soundlink' },
        { name: 'libExt_gv_nullSound', default: '', type: 'soundlink' },
      ],
    });
  });
});

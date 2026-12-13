import { describe, expect, it } from 'vite-plus/test';
import { formatGalaxyOptionValue, validateLibOptionValue } from './galaxyFormat.js';

describe('galaxyFormat', () => {
  it('validates all supported Galaxy option types', () => {
    expect(validateLibOptionValue('bool', true)).toBeNull();
    expect(validateLibOptionValue('bool', 'true')).not.toBeNull();

    expect(validateLibOptionValue('int', 42)).toBeNull();
    expect(validateLibOptionValue('int', 3.14)).not.toBeNull();

    expect(validateLibOptionValue('fixed', 3.14)).toBeNull();
    expect(validateLibOptionValue('fixed', Number.NaN)).not.toBeNull();

    expect(validateLibOptionValue('string', 'hello')).toBeNull();
    expect(validateLibOptionValue('text', 'hello')).toBeNull();

    expect(validateLibOptionValue('color', '#1dc1e4')).toBeNull();
    expect(validateLibOptionValue('color', 'red')).not.toBeNull();

    expect(validateLibOptionValue('point', '')).toBeNull();
    expect(validateLibOptionValue('point', '12.5,-4')).toBeNull();
    expect(validateLibOptionValue('point', 'abc,1')).not.toBeNull();

    expect(validateLibOptionValue('abilcmd', '')).toBeNull();
    expect(validateLibOptionValue('abilcmd', 'move,0')).toBeNull();
    expect(validateLibOptionValue('abilcmd', 'move')).not.toBeNull();

    expect(validateLibOptionValue('soundlink', '')).toBeNull();
    expect(validateLibOptionValue('soundlink', 'UI_HeroPick,-1')).toBeNull();
    expect(validateLibOptionValue('soundlink', 'UI_HeroPick,abc')).not.toBeNull();
  });

  it('formats values into valid Galaxy expressions with proper escaping', () => {
    expect(formatGalaxyOptionValue('bool', true)).toBe('true');
    expect(formatGalaxyOptionValue('int', -5)).toBe('-5');
    expect(formatGalaxyOptionValue('fixed', 0.0625)).toBe('0.0625');
    expect(formatGalaxyOptionValue('string', 'a"b\\c')).toBe('"a\\"b\\\\c"');
    expect(formatGalaxyOptionValue('text', 'Hi "Nexus"')).toBe('StringToText("Hi \\"Nexus\\"")');
    expect(formatGalaxyOptionValue('color', '#000000')).toBe('Color(0, 0, 0)');
    expect(formatGalaxyOptionValue('color', '#ffffff')).toBe('Color(100, 100, 100)');
    expect(formatGalaxyOptionValue('color', '#1dc1e4')).toBe('Color(11.37, 75.69, 89.41)');
    expect(formatGalaxyOptionValue('point', '')).toBe('null');
    expect(formatGalaxyOptionValue('point', '12.5,42')).toBe('Point(12.5, 42)');
    expect(formatGalaxyOptionValue('abilcmd', '')).toBe('null');
    expect(formatGalaxyOptionValue('abilcmd', 'move,3')).toBe('AbilityCommand("move", 3)');
    expect(formatGalaxyOptionValue('soundlink', '')).toBe('null');
    expect(formatGalaxyOptionValue('soundlink', 'UI_HeroPick,-1')).toBe(
      'SoundLink("UI_HeroPick", -1)',
    );
  });
});

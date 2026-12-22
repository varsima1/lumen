import { describe, expect, it } from 'vitest';
import { evaluateRecord, resolveCompatibility } from '../src/modules/compatibility/evaluate.js';

const record = (extra) => ({
  engine: 'e1',
  status: 'verified',
  transmissions: [],
  drivetrains: [],
  ...extra,
});

describe('compatibility rules', () => {
  it('matches only the recorded engine', () => {
    expect(evaluateRecord(record(), { engine: 'e1' })).toBe('match');
    expect(evaluateRecord(record(), { engine: 'e2' })).toBe('mismatch');
  });

  it('asks for missing details instead of guessing', () => {
    expect(evaluateRecord(record(), {})).toBe('needs_info');
    expect(evaluateRecord(record({ yearFrom: 2019 }), { engine: 'e1' })).toBe('needs_info');
    expect(evaluateRecord(record({ transmissions: ['automatic'] }), { engine: 'e1' })).toBe('needs_info');
  });

  it('respects years, gearbox and drivetrain', () => {
    const limited = record({ yearFrom: 2019, yearTo: 2021, drivetrains: ['rwd'] });
    expect(evaluateRecord(limited, { engine: 'e1', year: 2020, drivetrain: 'rwd' })).toBe('match');
    expect(evaluateRecord(limited, { engine: 'e1', year: 2022, drivetrain: 'rwd' })).toBe('mismatch');
    expect(evaluateRecord(limited, { engine: 'e1', year: 2020, drivetrain: 'awd' })).toBe('mismatch');
  });

  it('is unverified without evidence, and a documented conflict wins', () => {
    expect(resolveCompatibility([], { engine: 'e1' }).status).toBe('unverified');
    expect(
      resolveCompatibility([record(), record({ status: 'incompatible' })], { engine: 'e1' }).status,
    ).toBe('incompatible');
  });
});

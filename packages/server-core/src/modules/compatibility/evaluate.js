/**
 * Pure compatibility rules. A product is "verified" only when a sourced record matches every
 * recorded constraint of the selected vehicle. Missing vehicle details never count as a match.
 */
const constraint = (required, actual, matches) => {
  if (!required) return 'match';
  if (actual === undefined || actual === null || actual === '') return 'needs_info';
  return matches ? 'match' : 'mismatch';
};

export function evaluateRecord(record, vehicle) {
  const { yearFrom, yearTo, transmissions = [], drivetrains = [] } = record;
  const checks = [
    constraint(Boolean(record.engine), vehicle.engine, String(record.engine) === String(vehicle.engine)),
    constraint(
      Boolean(yearFrom || yearTo),
      vehicle.year,
      (!yearFrom || vehicle.year >= yearFrom) && (!yearTo || vehicle.year <= yearTo),
    ),
    constraint(transmissions.length > 0, vehicle.transmission, transmissions.includes(vehicle.transmission)),
    constraint(drivetrains.length > 0, vehicle.drivetrain, drivetrains.includes(vehicle.drivetrain)),
  ];
  if (checks.includes('mismatch')) return 'mismatch';
  return checks.includes('needs_info') ? 'needs_info' : 'match';
}

const UNVERIFIED = { status: 'unverified', record: null };

/** Combines all records of one product. A documented incompatibility always wins. */
export function resolveCompatibility(records, vehicle) {
  const evaluated = records.map((record) => ({ record, outcome: evaluateRecord(record, vehicle) }));
  const matching = evaluated.filter(({ outcome }) => outcome === 'match').map(({ record }) => record);
  for (const status of ['incompatible', 'verified', 'needs_info']) {
    const record = matching.find((item) => item.status === status);
    if (record) return { status, record };
  }
  const undecided = evaluated.find(
    ({ record, outcome }) => outcome === 'needs_info' && record.status !== 'unverified',
  );
  if (undecided) return { status: 'needs_info', record: undecided.record };
  return matching.length ? { status: 'unverified', record: matching[0] } : UNVERIFIED;
}

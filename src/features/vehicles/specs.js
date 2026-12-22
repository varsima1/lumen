/** Texts for vehicle records, shared by the finder, the results and the garage. */
import { UNKNOWN } from './finderSteps.js';

const HP_PER_KW = 1.35962;

export const yearRange = ({ yearFrom, yearTo }, t) =>
  yearFrom ? (yearFrom === yearTo ? String(yearFrom) : `${yearFrom}–${yearTo ?? t('vehicle.present')}`) : '';
export const displacement = ({ displacementCc }, t) =>
  displacementCc ? t('vehicle.litres', { value: (displacementCc / 1000).toFixed(1) }) : '';
export const power = ({ powerKw }, t) =>
  powerKw ? t('vehicle.power', { kw: powerKw, hp: Math.round(powerKw * HP_PER_KW) }) : '';
export const generationName = ({ name, code }) => name || code;

/** `title` identifies the option, `facts` describe it. */
export function presentOption(step, value, t, engines) {
  switch (step) {
    case 'generation':
      return {
        title: generationName(value),
        facts: [value.name && value.code !== value.name && value.code, yearRange(value, t)],
      };
    case 'engine':
      return {
        title: value.name,
        facts: [value.code, t(`fuel.${value.fuel}`), displacement(value, t), power(value, t)],
      };
    case 'fuel':
      return {
        title: t(`fuel.${value}`),
        facts: [
          engines
            ?.filter(({ fuel }) => fuel === value)
            .map(({ name }) => name)
            .join(', '),
        ],
      };
    case 'transmission':
    case 'drivetrain':
      return { title: t(`${step}.${value}`), facts: [] };
    default:
      return { title: String(value.name ?? value), facts: [] };
  }
}

/** Short text of an answer for the specification line. */
export const answerText = (step, value, t) =>
  value === UNKNOWN ? t('vehicle.unknownShort') : presentOption(step, value, t).title;

/** "BMW · X5 · G05 · xDrive30d · 2020" as a name and its details. Labels are stored, records are not. */
export function labelParts({ label, nickname }) {
  const [make, model, ...others] = label.split(' · ');
  // Some generations are named like their model.
  const rest = others.filter((part) => part !== model);
  const name = [make, model].filter(Boolean).join(' ');
  return {
    title: nickname || name,
    detail: [nickname && name, ...rest].filter(Boolean).join(', '),
  };
}

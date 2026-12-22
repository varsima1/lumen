/** Pure rules of the vehicle configurator: which question comes next and which answers still hold. */
export const STEPS = ['make', 'model', 'generation', 'year', 'fuel', 'engine', 'transmission', 'drivetrain'];
/** Stored when the visitor answers "I don't know". */
export const UNKNOWN = 'unknown';

/** Below this number of engines the fuel question would add a step instead of saving one. */
const ENGINES_WITHOUT_FUEL_QUESTION = 3;
/** Answers that lose their meaning completely. Later ones are checked against the new lists instead. */
const RESETS = {
  make: ['model', 'generation', 'year', 'fuel', 'engine', 'transmission', 'drivetrain'],
  model: ['generation', 'year', 'fuel', 'engine', 'transmission', 'drivetrain'],
  generation: ['year', 'fuel', 'engine', 'transmission', 'drivetrain'],
};

const only = (list) => (list?.length === 1 ? list[0] : undefined);
export const keyOf = (answer) => answer?._id ?? answer;
export const known = (answer) => (answer === UNKNOWN ? undefined : answer);

export function yearsOf(generation) {
  if (!generation?.yearFrom) return [];
  const last = generation.yearTo ?? new Date().getFullYear() + 1;
  return Array.from({ length: Math.max(last - generation.yearFrom + 1, 1) }, (_, index) => last - index);
}

/** The answer itself while it is one of the options, otherwise the only possible one. */
function settle(answer, options) {
  if (answer === UNKNOWN) return answer;
  if (answer !== undefined && options?.some((option) => keyOf(option) === keyOf(answer))) return answer;
  return only(options);
}

/** Choosing an answer again changes nothing; a new one clears what depended on the old one. */
export function withAnswer(answers, step, value) {
  if (keyOf(answers[step]) === keyOf(value)) return answers;
  const next = { ...answers, [step]: value };
  for (const field of RESETS[step] ?? []) delete next[field];
  return next;
}

/** Year is settled before the engines are requested, because the list depends on it. */
export const settledYear = (answers, generation) => settle(answers.year, yearsOf(generation));

/**
 * Steps with their options and current value. `lists` holds the loaded records of make, model, generation
 * and engine (`undefined` while loading). A step is asked when it applies and has no value.
 */
export function resolveSteps(answers, { makes, models, generations, engines }) {
  const make = answers.make ?? only(makes);
  const model = make && (answers.model ?? only(models));
  const generation = model && (answers.generation ?? only(generations));
  const years = yearsOf(generation);
  const year = generation && settledYear(answers, generation);

  const fuels = [...new Set(engines?.map(({ fuel }) => fuel))];
  const fuelMatters = fuels.length > 1 && engines.length > ENGINES_WITHOUT_FUEL_QUESTION;
  const recorded = engines?.find(({ _id }) => _id === answers.engine?._id);
  const fuel = answers.fuel ?? recorded?.fuel ?? only(fuels);
  const fitting = engines?.filter((item) => !fuelMatters || !known(fuel) || item.fuel === fuel);
  const engine = year !== undefined || !years.length ? settle(answers.engine, fitting) : undefined;
  const variants = known(engine);

  const step = (id, options, value, applies = true) => ({ id, options, value, applies });
  return [
    step('make', makes, make),
    step('model', models, model, Boolean(make)),
    step('generation', generations, generation, Boolean(model)),
    step('year', years, year, years.length > 1),
    step('fuel', fuels, fuel, fuelMatters),
    step('engine', fitting, engine, Boolean(generation) && engines?.length !== 0),
    ...['transmission', 'drivetrain'].map((id) => {
      const options = variants?.[`${id}s`] ?? [];
      return step(id, options, settle(answers[id], options), options.length > 1);
    }),
  ];
}

const SKIPPABLE = ['year', 'fuel', 'engine', 'transmission', 'drivetrain'];
export const isSkippable = (id) => SKIPPABLE.includes(id);

export const nextQuestion = (steps) => steps.find(({ applies, value }) => applies && value === undefined);

/** Local filter for lists that arrived completely. Every word has to occur somewhere in the option. */
export function filterOptions(options, text) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return options.filter(({ keywords }) => words.every((word) => keywords.includes(word)));
}

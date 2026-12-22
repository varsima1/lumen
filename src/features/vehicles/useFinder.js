import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { vehicleOptionsQuery } from '../../services/queries.js';
import { toVehicle } from './garage.js';
import { known, nextQuestion, resolveSteps, settledYear, STEPS, UNKNOWN, withAnswer } from './finderSteps.js';

const useList = (kind, params, enabled) =>
  useQuery({ ...vehicleOptionsQuery(kind, params), enabled: Boolean(enabled) });
const single = ({ data }) => (data?.length === 1 ? data[0] : undefined);

/**
 * State of the configurator. Only the visitor's own answers are stored; automatic answers and the next
 * question are derived from the loaded lists. `initial` holds records as returned by the API. Nothing is
 * requested until `enabled`.
 */
export function useFinder({ initial = {}, step = null, enabled = true } = {}) {
  const [answers, setAnswers] = useState(initial);
  const [editing, setEditing] = useState(step);
  const [move, setMove] = useState({ count: 0, direction: 1 });

  const makes = useList('makes', {}, enabled);
  const make = answers.make ?? single(makes);
  const models = useList('models', { make: make?._id }, make);
  const model = make && (answers.model ?? single(models));
  const generations = useList('generations', { model: model?._id }, model);
  const generation = model && (answers.generation ?? single(generations));
  const year = generation && settledYear(answers, generation);
  const engines = useList(
    'engines',
    { generation: generation?._id, year: known(year) },
    generation && (year !== undefined || !generation.yearFrom),
  );

  const lists = { make: makes, model: models, generation: generations, engine: engines, fuel: engines };
  const steps = resolveSteps(answers, {
    makes: makes.data,
    models: models.data,
    generations: generations.data,
    engines: engines.data,
  });
  const question = steps.find(({ id, applies }) => applies && id === editing) ?? nextQuestion(steps);
  const answered = steps.filter(({ applies, value, id }) => applies && value !== undefined && id !== editing);
  const values = Object.fromEntries(steps.map(({ id, value }) => [id, known(value)]));

  const moveTo = (direction) => setMove(({ count }) => ({ count: count + 1, direction }));
  const position = (id) => STEPS.indexOf(id);
  const previous = steps
    .slice(0, question ? position(question.id) : STEPS.length)
    .findLast(({ applies, value, options }) => applies && value !== undefined && options?.length !== 1);

  function edit(id) {
    moveTo(question && position(id) > position(question.id) ? 1 : -1);
    setEditing(id);
  }
  return {
    steps,
    question: question && {
      ...question,
      engines: engines.data,
      failed: lists[question.id]?.isError && !question.options,
      retry: lists[question.id]?.refetch,
    },
    /** Everything known so far, for the specification line. */
    answered,
    vehicle: values.generation ? toVehicle(values) : null,
    values,
    move,
    edit,
    back: previous && (() => edit(previous.id)),
    answer(id, value) {
      moveTo(1);
      setEditing(null);
      setAnswers((current) => withAnswer(current, id, value));
    },
    /** Replaces everything, for example with a decoded vehicle. A known engine makes the year optional. */
    start(records) {
      moveTo(1);
      setEditing(null);
      const found = Object.fromEntries(Object.entries(records).filter(([, value]) => value));
      setAnswers(found.engine ? { year: UNKNOWN, ...found } : found);
    },
  };
}

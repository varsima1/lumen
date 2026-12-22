import { useEffect, useRef } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { ArrowLeftIcon, ArrowRightIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DURATION, EASE } from '@lumen/design-tokens/motion';
import { Button } from '@lumen/ui/components/button';
import { useMotionReady } from '@lumen/ui/motion/MotionProvider';
import { FinderStep } from './FinderStep.jsx';
import { SpecLine } from './SpecLine.jsx';
import { labelParts } from './specs.js';

const SLIDE = {
  enter: (direction) => ({ x: 56 * direction, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  leave: (direction) => ({ x: -56 * direction, opacity: 0 }),
};

/** Everything is answered: the vehicle in one headline and the way to its products. */
function Ready({ vehicle, onSubmit, onBack, submitLabel, moved, headingLevel: Heading }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const { title, detail } = labelParts(vehicle);
  useEffect(() => {
    if (moved) ref.current.focus({ preventScroll: true });
  }, [moved]);
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 py-2">
      <div className="flex min-w-0 items-start gap-1">
        {onBack && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label={t('common.back')}
            className="-ml-3"
          >
            <ArrowLeftIcon aria-hidden />
          </Button>
        )}
        <div className="min-w-0">
          <Heading className="type-title">{title}</Heading>
          <p className="mt-2 text-lg text-muted-foreground">{detail}</p>
        </div>
      </div>
      <Button ref={ref} size="lg" onClick={onSubmit} className="max-sm:w-full">
        {submitLabel}
        <ArrowRightIcon aria-hidden />
      </Button>
    </div>
  );
}

/** Specification line and the current question. One question at a time slides forward or back. */
export function FinderPanel({ finder, onSubmit, submitLabel, wide = false, headingLevel = 'h2' }) {
  const { t } = useTranslation();
  const motionReady = useMotionReady();
  const { question, answered, vehicle, values, move } = finder;
  const moved = move.count > 0;
  const skipRest = vehicle && question && (
    <Button variant="outline" onClick={() => onSubmit(vehicle)}>
      {submitLabel}
      <ArrowRightIcon aria-hidden />
    </Button>
  );
  return (
    <div data-finder>
      {answered.length > 0 && (
        <div className="mb-7 flex flex-wrap items-center gap-x-6 gap-y-4">
          <SpecLine
            steps={answered}
            current={question?.id}
            onEdit={finder.edit}
            className="min-w-0 grow basis-full lg:basis-0"
          />
          {skipRest}
        </div>
      )}
      <div className="relative overflow-x-clip px-1 -mx-1">
        <AnimatePresence mode="popLayout" initial={false} custom={move.direction}>
          <m.div
            key={question?.id ?? 'ready'}
            custom={move.direction}
            variants={SLIDE}
            initial={motionReady ? 'enter' : false}
            animate="center"
            exit="leave"
            transition={{ duration: DURATION.page, ease: EASE.out }}
          >
            {question ? (
              <FinderStep
                question={question}
                values={values}
                onAnswer={finder.answer}
                onBack={finder.back}
                {...{ moved, wide, headingLevel }}
              />
            ) : (
              <Ready
                vehicle={vehicle}
                onSubmit={() => onSubmit(vehicle)}
                onBack={finder.back}
                {...{ moved, submitLabel, headingLevel }}
              />
            )}
          </m.div>
        </AnimatePresence>
      </div>
      <p role="status" className="sr-only">
        {vehicle && !question ? t('finder.ready') : ''}
      </p>
    </div>
  );
}

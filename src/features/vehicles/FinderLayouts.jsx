import { useState } from 'react';
import { ScanLineIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@lumen/ui/components/button';
import { FinderPanel } from './FinderPanel.jsx';
import { FinderSearch, SearchResults } from './FinderSearch.jsx';
import { KnownVehicles } from './KnownVehicles.jsx';
import { VinDecoder } from './VinDecoder.jsx';

/** Results while something is typed, the step-by-step configurator otherwise. */
function Body({ parts, wide, headingLevel }) {
  const { finder, search, listId, submit, submitLabel } = parts;
  return search.isOpen ? (
    <SearchResults search={search} listId={listId} onStepByStep={() => search.change('')} />
  ) : (
    <FinderPanel finder={finder} onSubmit={submit} {...{ submitLabel, wide, headingLevel }} />
  );
}

/** Configurator with the visitor's vehicles and the VIN entry beside it. */
export function FinderColumns({ parts, headingLevel: Heading = 'h2' }) {
  const { t } = useTranslation();
  const { finder, hasVin, submit } = parts;
  return (
    <div className="grid gap-x-16 gap-y-12 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        <Body parts={parts} headingLevel={Heading} />
      </div>
      <aside className="space-y-10 lg:col-span-4">
        <KnownVehicles as={Heading} onChoose={submit} limit={4} />
        {hasVin && (
          <section>
            <Heading className="mb-3 font-semibold">{t('vin.open')}</Heading>
            <VinDecoder onMatch={finder.start} />
          </section>
        )}
      </aside>
    </div>
  );
}

export function PageFinder({ parts }) {
  return (
    <div className="space-y-10">
      <FinderSearch
        search={parts.search}
        listId={parts.listId}
        className="min-h-16 lg:max-w-[calc(66.67%-1.3rem)]"
      />
      <FinderColumns parts={parts} />
    </div>
  );
}

/** One column for dialogs and narrow places. */
export function CompactFinder({ parts }) {
  const { t } = useTranslation();
  const { finder, search, listId, hasVin } = parts;
  const [vinOpen, setVinOpen] = useState(false);
  return (
    <div>
      <FinderSearch search={search} listId={listId} />
      <div className="mt-6">
        <Body parts={parts} headingLevel="h3" />
      </div>
      {hasVin && !search.isOpen && (
        <div className="mt-6 border-t border-border pt-3">
          <Button
            variant="ghost"
            onClick={() => setVinOpen(!vinOpen)}
            aria-expanded={vinOpen}
            className="-ml-5 aria-expanded:bg-transparent"
          >
            <ScanLineIcon aria-hidden />
            {t('vin.open')}
          </Button>
          {vinOpen && <VinDecoder onMatch={finder.start} className="mt-2" />}
        </div>
      )}
    </div>
  );
}

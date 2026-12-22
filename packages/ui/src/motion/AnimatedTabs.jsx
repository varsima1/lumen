import { useId } from 'react';
import * as m from 'motion/react-m';
import { DURATION, SPRING } from '@lumen/design-tokens/motion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@lumen/ui/components/tabs';
import { cn } from '@lumen/ui/lib/utils';
import { useMotionReady } from './MotionProvider.jsx';

/**
 * Tabs with a marker that slides to the active one. `tabs` is `[{ value, label, content, count? }]`.
 * Every panel stays in the page (hidden), so its text is part of the server HTML.
 */
export function AnimatedTabs({ tabs, value, onValueChange, label, className, panelClassName }) {
  const id = useId();
  const ready = useMotionReady();
  return (
    <Tabs value={value} onValueChange={onValueChange} className={cn('min-w-0 gap-0', className)}>
      <TabsList aria-label={label} className="no-scrollbar">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value} className="after:hidden">
            {tab.label}
            {tab.count !== undefined && (
              <span className="type-figure text-sm text-muted-foreground">{tab.count}</span>
            )}
            {tab.value === value && (
              <m.span
                layoutId={ready ? `${id}-marker` : undefined}
                transition={SPRING}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-brand-ink"
              />
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent
          key={tab.value}
          value={tab.value}
          forceMount
          className={cn('data-[state=inactive]:hidden', panelClassName)}
        >
          <m.div
            initial={false}
            animate={{ opacity: tab.value === value ? [0, 1] : 1 }}
            transition={{ duration: DURATION.component }}
          >
            {tab.content}
          </m.div>
        </TabsContent>
      ))}
    </Tabs>
  );
}

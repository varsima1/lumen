import { createContext, useCallback, useContext, useState } from 'react';
import { LazyMotion, MotionConfig } from 'motion/react';
import { DURATION, EASE } from '@lumen/design-tokens/motion';

const ReadyContext = createContext(false);
const loadFeatures = () => import('./features.js').then((module) => module.default);

/**
 * Loads the animation engine after hydration. Until then, and without this provider, every primitive
 * renders its final state, so nothing is ever hidden while waiting for a script.
 */
export function MotionProvider({ children }) {
  const [ready, setReady] = useState(false);
  const features = useCallback(async () => {
    const loaded = await loadFeatures();
    // After LazyMotion has registered them.
    setTimeout(() => setReady(true));
    return loaded;
  }, []);
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: DURATION.component, ease: EASE.out }}>
      <LazyMotion features={features} strict>
        <ReadyContext value={ready}>{children}</ReadyContext>
      </LazyMotion>
    </MotionConfig>
  );
}

/** True once elements may start from a hidden state. */
export const useMotionReady = () => useContext(ReadyContext);

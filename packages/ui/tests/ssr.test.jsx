import { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { Logo } from '../src/components/Logo.jsx';
import { TextField } from '../src/components/Field.jsx';
import { LumenUiProvider } from '../src/contexts/LumenUi.jsx';
import { AnimatedImage } from '../src/motion/AnimatedImage.jsx';
import { AnimatedSection } from '../src/motion/AnimatedSection.jsx';
import { AnimatedTabs } from '../src/motion/AnimatedTabs.jsx';
import { MotionButton } from '../src/motion/MotionButton.jsx';
import { MotionProvider } from '../src/motion/MotionProvider.jsx';
import { PageTransition } from '../src/motion/PageTransition.jsx';
import { Reveal } from '../src/motion/Reveal.jsx';
import { SharedLayoutCard } from '../src/motion/SharedLayoutCard.jsx';
import { StaggeredList } from '../src/motion/StaggeredList.jsx';

const TABS = ['one', 'two'].map((value) => ({ value, label: value, content: `Text ${value}` }));

const page = (
  <MemoryRouter>
    <LumenUiProvider lang="en">
      <MotionProvider>
        <PageTransition id="/">
          <Logo />
          <AnimatedImage trigger="view" cut>
            <img src="/a.jpg" alt="" />
          </AnimatedImage>
          <AnimatedSection>
            <Reveal index={1}>Lifted</Reveal>
          </AnimatedSection>
          <StaggeredList items={[{ id: 1 }, { id: 2 }]}>{(item) => <p>Item {item.id}</p>}</StaggeredList>
          <AnimatedTabs tabs={TABS} value="one" onValueChange={() => {}} label="Tabs" />
          <SharedLayoutCard layoutId="a">Card</SharedLayoutCard>
          <MotionButton>Add</MotionButton>
          <TextField label="Name" />
        </PageTransition>
      </MotionProvider>
    </LumenUiProvider>
  </MemoryRouter>
);

it('server markup is visible without JavaScript and hydrates without a difference', async () => {
  const html = renderToString(page);
  expect(html).not.toMatch(/opacity:\s*0(?!\.)/);
  expect(html).not.toMatch(/style="[^"]*(translate|clip-path)/);
  for (const text of ['Lifted', 'Item', 'Text one', 'Text two', 'Card', 'Add']) expect(html).toContain(text);

  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = html;
  const onRecoverableError = vi.fn();
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  const root = await act(async () => hydrateRoot(container, page, { onRecoverableError }));
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(logged.mock.calls.filter(([message]) => /hydrat/i.test(String(message)))).toEqual([]);
  await act(async () => root.unmount());
  container.remove();
});

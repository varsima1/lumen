import { useState } from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../src/components/button.jsx';
import { CommandMenu } from '../src/components/CommandMenu.jsx';
import { Drawer } from '../src/components/Drawer.jsx';
import { Modal } from '../src/components/Modal.jsx';
import { useToast } from '../src/components/Toast.jsx';
import { useConfirm } from '../src/contexts/Confirm.jsx';
import { renderUi } from './render.jsx';

const button = (name) => screen.getByRole('button', { name });

function Nested({ as: Outer }) {
  const [outer, setOuter] = useState(false);
  const [inner, setInner] = useState(false);
  return (
    <>
      <Button onClick={() => setOuter(true)}>open</Button>
      <Outer open={outer} onClose={() => setOuter(false)} title="Outer" description="About it">
        <Button onClick={() => setInner(true)}>deeper</Button>
        <Modal open={inner} onClose={() => setInner(false)} title="Inner">
          text
        </Modal>
      </Outer>
    </>
  );
}

describe.each([
  ['Modal', Modal],
  ['Drawer', Drawer],
])('%s', (_name, as) => {
  it('closes nested dialogs one at a time and returns focus', async () => {
    renderUi(<Nested as={as} />);
    await userEvent.click(button('open'));
    expect(screen.getByRole('dialog', { name: 'Outer' })).toHaveAccessibleDescription('About it');
    await userEvent.click(button('deeper'));
    expect(screen.getByRole('dialog', { name: 'Inner' })).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByText('Inner')).not.toBeInTheDocument());
    expect(screen.getByRole('dialog', { name: 'Outer' })).toBeInTheDocument();
    expect(button('deeper')).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(button('open')).toHaveFocus();
  });
});

describe('useConfirm', () => {
  function Question({ onAnswer }) {
    const confirm = useConfirm();
    const ask = async () => onAnswer(await confirm({ title: 'Delete it?', text: 'For good', danger: true }));
    return <Button onClick={ask}>ask</Button>;
  }

  it('starts on Cancel for a dangerous action and resolves with the answer', async () => {
    const onAnswer = vi.fn();
    renderUi(<Question onAnswer={onAnswer} />);
    await userEvent.click(button('ask'));
    expect(screen.getByRole('alertdialog', { name: 'Delete it?' })).toHaveAccessibleDescription('For good');
    expect(button('Cancel')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(onAnswer).toHaveBeenLastCalledWith(false));

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    await userEvent.click(button('ask'));
    await userEvent.click(button('Delete'));
    await waitFor(() => expect(onAnswer).toHaveBeenLastCalledWith(true));
  });
});

it('CommandMenu runs the highlighted item and closes', async () => {
  const onSelect = vi.fn();
  const onClose = vi.fn();
  const items = ['One', 'Two'].map((label) => ({ id: label, label, onSelect: () => onSelect(label) }));
  renderUi(
    <CommandMenu
      open
      onClose={onClose}
      query=""
      onQuery={() => {}}
      groups={[{ id: 'a', heading: 'A', items }]}
    />,
  );
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(onSelect).toHaveBeenCalledWith('Two');
  expect(onClose).toHaveBeenCalled();
});

it('useToast announces errors at once and offers an action', async () => {
  function Messages() {
    const toast = useToast();
    return (
      <>
        <Button onClick={() => toast.success('Added', <a href="/request">View</a>)}>add</Button>
        <Button onClick={() => toast.error('Failed')}>fail</Button>
      </>
    );
  }
  renderUi(<Messages />);
  await userEvent.click(button('add'));
  expect(await screen.findByRole('link', { name: 'View' })).toBeInTheDocument();
  await userEvent.click(button('fail'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Failed');
});

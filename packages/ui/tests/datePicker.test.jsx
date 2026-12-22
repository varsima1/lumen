import { useState } from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { DatePicker } from '../src/components/DatePicker.jsx';
import { MESSAGES, renderUi } from './render.jsx';

function Example() {
  const [value, setValue] = useState('2027-03-10');
  return (
    <>
      <DatePicker
        label="Day"
        value={value}
        onChange={setValue}
        min="2027-03-08"
        max="2027-04-20"
        closedDays={[0]}
      />
      <output data-testid="value">{value}</output>
    </>
  );
}
const open = () => userEvent.click(screen.getByRole('button', { name: /^Day/ }));
const value = () => screen.getByTestId('value').textContent;

it('chooses a day with the keyboard and returns focus to the field', async () => {
  renderUi(<Example />);
  await open();
  expect(screen.getByRole('button', { name: /^Wednesday, 10 March/ })).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}{ArrowDown}{Enter}');
  expect(value()).toBe('2027-03-18');
  await waitFor(() => expect(screen.getByRole('button', { name: /^Day/ })).toHaveFocus());
});

it('explains closed days and does not accept them', async () => {
  renderUi(<Example />);
  await open();
  const sunday = screen.getByRole('button', { name: /14 March 2027/ });
  expect(sunday).toHaveAttribute('aria-disabled', 'true');
  expect(sunday).toHaveAccessibleName(expect.stringContaining(MESSAGES.en.calendar.unavailable));
  await userEvent.click(sunday);
  expect(value()).toBe('2027-03-10');
});

it('stays between the first and the last day', async () => {
  renderUi(<Example />);
  await open();
  expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled();
  await userEvent.keyboard('{PageUp}');
  expect(screen.getByRole('button', { name: /^Monday, 8 March/ })).toHaveFocus();
  await userEvent.keyboard('{PageDown}{PageDown}');
  expect(screen.getByRole('button', { name: /20 April 2027/ })).toHaveFocus();
  expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
});

it.each([
  ['ka', 'მარტი 2027'],
  ['ru', 'Март 2027'],
])('names the month in %s', async (lang, title) => {
  renderUi(<Example />, { lang });
  await userEvent.click(screen.getByRole('button', { name: /^Day/ }));
  expect(screen.getByText(title)).toBeInTheDocument();
});

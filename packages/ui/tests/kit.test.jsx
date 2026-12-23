import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ICON_NAMES } from '@lumen/shared-contracts/icons';
import { Button } from '../src/components/button.jsx';
import { TextField } from '../src/components/Field.jsx';
import { ICONS } from '../src/components/Icon.jsx';
import { IconButton } from '../src/components/IconButton.jsx';
import { ImageGallery } from '../src/components/ImageGallery.jsx';
import { LanguageMenu } from '../src/components/LanguageMenu.jsx';
import { MESSAGES, renderUi } from './render.jsx';

const keysOf = (value, path = '') =>
  typeof value === 'object'
    ? Object.entries(value).flatMap(([key, child]) => keysOf(child, `${path}.${key}`))
    : [path];

// Russian and Georgian have other plural forms than English.
const withoutPlurals = (messages) => [
  ...new Set(keysOf(messages).map((key) => key.replace(/_(zero|one|two|few|many|other)$/, ''))),
];

it.each(['en', 'ru'])('common.json has the same keys in ka and %s', (lang) => {
  expect(withoutPlurals(MESSAGES[lang]).sort()).toEqual(withoutPlurals(MESSAGES.ka).sort());
});

it('has a drawing for every icon name the API accepts', () => {
  expect(Object.keys(ICONS).sort()).toEqual([...ICON_NAMES].sort());
});

describe('Button', () => {
  it('keeps its label but ignores clicks while busy', async () => {
    const onClick = vi.fn();
    renderUi(
      <Button busy onClick={onClick}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('renders a router link or a plain link', () => {
    renderUi(
      <>
        <Button to="/products">Products</Button>
        <Button href="tel:+995">Call</Button>
      </>,
    );
    expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('href', '/products');
    expect(screen.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:+995');
  });

  it('has the count in the name of an icon button', () => {
    renderUi(<IconButton label="Favourites" count={120} pressed />);
    const button = screen.getByRole('button', { name: 'Favourites (120)', pressed: true });
    expect(button).toHaveAttribute('data-count', '99+');
  });
});

it('TextField connects label, hint and error', () => {
  renderUi(<TextField label="Phone" hint="With the code" error="no_such_code" required />);
  const input = screen.getByRole('textbox', { name: /^Phone/ });
  expect(input).toBeRequired();
  expect(input).toHaveAccessibleDescription(`With the code ${MESSAGES.en.errors.invalid}`);
});

it('ImageGallery opens the enlarged view and moves through it with the keyboard', async () => {
  const images = ['one', 'two'].map((name) => ({ url: `/${name}.webp`, alt: { en: name } }));
  renderUi(<ImageGallery images={images} name="Disc" />);
  await userEvent.click(screen.getByRole('button', { name: /one$/ }));
  const dialog = screen.getByRole('dialog', { name: 'Disc' });
  expect(dialog).toHaveTextContent('1/2');
  await userEvent.keyboard('{ArrowRight}');
  expect(dialog).toHaveTextContent('2/2');
});

it('names the language button with the code it shows', () => {
  renderUi(<LanguageMenu variant="menu" onSelect={() => {}} />);
  const button = screen.getByRole('button');
  expect(button.getAttribute('aria-label')).toContain(button.textContent.trim());
});

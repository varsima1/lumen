import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ThemeSwitcher } from '@lumen/ui/components/ThemeSwitcher';
import { CatalogMenu } from '../src/components/layout/CatalogMenu.jsx';
import { Footer } from '../src/components/layout/Footer.jsx';
import { SiteLanguageMenu } from '../src/components/layout/SiteLanguageMenu.jsx';
import { Sections } from '../src/features/content/sections/Sections.jsx';
import { groupedHours } from '../src/lib/openingHours.js';
import { readAddress } from '../src/lib/seo.js';
import { routeFor } from '../src/routes/matching.js';
import { bootstrap, renderSite } from './render.jsx';

const L = (text) => ({ ka: text, en: text, ru: text });

describe('header controls', () => {
  it('keeps the page and its filters when the language changes', () => {
    renderSite(<SiteLanguageMenu />, { path: '/en/products?brand=lumen-pro' });
    expect(screen.getByRole('link', { name: /Русский/ })).toHaveAttribute(
      'href',
      '/ru/products?brand=lumen-pro',
    );
    expect(screen.getByRole('link', { name: /English/ })).toHaveAttribute('aria-current', 'true');
  });

  it('switches to the dark theme and remembers it', async () => {
    renderSite(<ThemeSwitcher />);
    await userEvent.click(screen.getByRole('button', { name: /dark/i }));
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem('lumen.theme')).toBe('dark');
  });

  it('walks through the catalogue menu with the keyboard', async () => {
    const before = bootstrap.categories;
    bootstrap.categories = [
      { _id: 'a', name: L('Oils'), slug: L('oils') },
      { _id: 'b', name: L('Brakes'), slug: L('brakes') },
      { _id: 'c', name: L('Brake pads'), slug: L('brake-pads'), parent: 'b' },
    ];
    renderSite(<CatalogMenu label="Catalog" />);
    bootstrap.categories = before;
    const button = screen.getByRole('button', { name: 'Catalog' });
    button.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(await screen.findByRole('link', { name: 'Oils' })).toBeInTheDocument();
    screen.getByRole('link', { name: 'Oils' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('link', { name: 'Brakes' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('link', { name: 'Brake pads' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('managed sections', () => {
  const hero = (id) => ({ id, type: 'hero', data: { title: L(`Hero ${id}`) } });
  it('gives a page one main heading, whatever the order of its sections', () => {
    renderSite(<Sections sections={[hero('1'), hero('2')]} ownsTitle />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Hero 1');
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Hero 2');
  });
  it('ignores section types it does not know', () => {
    renderSite(<Sections sections={[{ id: 'x', type: 'unknown', data: {} }, hero('1')]} />);
    expect(screen.getAllByRole('heading')).toHaveLength(1);
  });
});

describe('address parameters for search engines', () => {
  it('ignores campaign marks', () => {
    expect(readAddress('?utm_source=x&gclid=1&fbclid=2')).toEqual({ page: 1, hasFilters: false });
  });
  it('indexes the pages of a list, but not filtered views', () => {
    const catalogue = routeFor('/en/products');
    expect(readAddress('?page=3', catalogue)).toEqual({ page: 3, hasFilters: false });
    expect(readAddress('?page=3&brand=x', catalogue)).toEqual({ page: 3, hasFilters: true });
    expect(readAddress('?page=3', routeFor('/en/contact'))).toEqual({ page: 1, hasFilters: false });
  });
});

describe('opening hours', () => {
  it('starts on Monday and joins equal days', () => {
    const day = (number, extra) => ({ day: number, open: 570, close: 1170, closed: false, ...extra });
    const hours = [
      day(0, { closed: true }),
      ...[1, 2, 3, 4, 5].map((number) => day(number)),
      day(6, { close: 900 }),
    ];
    expect(groupedHours(hours)).toEqual([
      { from: 1, to: 5, range: '09:30–19:30' },
      { from: 6, to: 6, range: '09:30–15:00' },
      { from: 0, to: 0, range: null },
    ]);
  });
});

describe('footer', () => {
  it('darkens the page end only while the footer is on screen', () => {
    let report;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback) {
          report = (isIntersecting) => callback([{ isIntersecting }]);
        }
        observe() {}
        disconnect() {}
      },
    );
    const root = document.documentElement;
    const { unmount } = renderSite(<Footer />);
    vi.unstubAllGlobals();
    expect(root).not.toHaveAttribute('data-footer-visible');
    report(true);
    expect(root).toHaveAttribute('data-footer-visible');
    report(false);
    expect(root).not.toHaveAttribute('data-footer-visible');
    report(true);
    unmount();
    expect(root).not.toHaveAttribute('data-footer-visible');
  });
});

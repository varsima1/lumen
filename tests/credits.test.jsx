import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CreditsPage from '../src/pages/CreditsPage.jsx';
import { renderSite } from './render.jsx';

function answer(body, status = 200) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
    Promise.resolve(
      new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }),
    ),
  );
}

describe('photo credits', () => {
  it('shows library photographs with author, licence and source, without repeating shipped ones', async () => {
    const photo = { url: '/a.webp', width: 10, height: 10, alt: { en: 'Oil filter' }, license: 'CC BY 3.0' };
    answer({
      data: [
        { ...photo, _id: '1', author: 'Frettie', source: 'https://example.org/original' },
        { ...photo, _id: '2', author: 'Twice', source: 'https://unsplash.com/photos/AxhuvKKo4iU' },
      ],
    });
    renderSite(<CreditsPage />);
    expect(await screen.findByText('Photo: Frettie')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'CC BY 3.0' })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by/3.0/',
    );
    expect(screen.queryByText('Photo: Twice')).toBeNull();
  });
  it('still names the authors of shipped photographs without an answer', async () => {
    answer({ error: { code: 'route_not_found' } }, 404);
    renderSite(<CreditsPage />);
    expect(await screen.findByText('Photo: Nick ter Haar')).toBeInTheDocument();
  });
});

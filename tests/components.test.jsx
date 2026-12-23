import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Markdown } from '../src/features/content/Markdown.jsx';
import { faqJsonLd } from '../src/lib/structuredData.js';
import { RequestForm } from '../src/features/requests/RequestForm.jsx';
import { renderSite } from './render.jsx';

const respond = (body, status = 200) =>
  Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }),
  );

describe('Markdown', () => {
  it('shows HTML as text and drops unsafe links', () => {
    const { container } = renderSite(
      <Markdown>{'<img src=x onerror=alert(1)> [bad](javascript:alert) [good](/services)'}</Markdown>,
    );
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'good' })).toHaveAttribute('href', '/en/services');
  });

  it('formats emphasis and links with ordinary addresses', () => {
    const { container } = renderSite(
      <Markdown>{'**bold** and *soft*, [1] [the *site*](https://a.test/b?c=1&d=2#e)'}</Markdown>,
    );
    expect(container.querySelector('strong')).toHaveTextContent('bold');
    expect(container.querySelector('em')).toHaveTextContent('soft');
    expect(screen.getByRole('link')).toHaveAttribute('href', 'https://a.test/b?c=1&d=2#e');
  });

  it.each(['[', '[a](', '*', '**', '[a]', '](', '# '])('stays fast with 60000 characters of %s', (piece) => {
    const text = piece.repeat(60_000 / piece.length);
    const faqs = [{ question: 'q', answer: text }];
    const started = performance.now();
    renderSite(<Markdown>{text}</Markdown>);
    faqJsonLd(faqs, { pick: (value) => value }, 'https://a.test');
    expect(performance.now() - started).toBeLessThan(400);
  });
});

describe('RequestForm', () => {
  it('validates before sending, then shows the reference number', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation((url) =>
        String(url).includes('/inquiries')
          ? respond({ data: { number: 'INQ-2026-00042' } }, 201)
          : respond({ data: null }),
      );
    const sent = () => fetchMock.mock.calls.filter(([url]) => String(url).includes('/inquiries'));
    renderSite(<RequestForm type="contact" />);
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(screen.getByLabelText(/name/i)).toHaveAttribute('aria-invalid', 'true'));
    expect(sent()).toHaveLength(0);

    await userEvent.type(screen.getByLabelText(/name/i), 'Nino');
    await userEvent.type(screen.getByLabelText(/phone/i), '+995 555 12 34 56');
    await userEvent.type(screen.getByLabelText(/message/i), 'Hello');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('INQ-2026-00042')).toBeInTheDocument();
    expect(JSON.parse(sent()[0][1].body)).toMatchObject({ type: 'contact', name: 'Nino', lang: 'en' });
  });
});

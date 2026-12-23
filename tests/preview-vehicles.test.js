import { describe, expect, it } from 'vitest';
import content from '../src/preview/public-content.json';
import { createPreviewTransport } from '../src/preview/transport.js';

const send = createPreviewTransport(content);
const search = async (q) => (await send(`/vehicles/search?q=${encodeURIComponent(q)}`)).body.data;

describe('vehicles of the static preview', () => {
  it('finds exact variants and keeps to the production years', async () => {
    const [hit] = await search('bmw x5 2020');
    expect([hit.make.name, hit.model.name, hit.year]).toEqual(['BMW', 'X5', 2020]);
    expect(hit.engine.fuel).toBeTruthy();
    expect(await search('bmw x5 1960')).toEqual([]);
    expect(await search('no such car')).toEqual([]);
  });
  it('claims no compatibility', async () => {
    expect(await send('/compatibility?generation=x')).toMatchObject({
      status: 403,
      body: { error: { code: 'preview_read_only' } },
    });
  });
});

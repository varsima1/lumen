import { expect, it, vi } from 'vitest';
import { setAppRole } from '../src/role.js';
import { useEmptyDatabase } from './database.js';

setAppRole('public');
const { cached, cachedByVisitor, createCache } = await import('../src/common/cache.js');
const { syncCache } = await import('../src/common/revision.js');
const collection = useEmptyDatabase('cache');

it('loads a value once, also for simultaneous requests, and does not keep failures', async () => {
  const load = vi.fn(async () => 'value');
  await Promise.all([cached('a', 1000, load), cached('a', 1000, load)]);
  expect(load).toHaveBeenCalledOnce();
  const failing = vi.fn(async () => Promise.reject(new Error('down')));
  await expect(cached('b', 1000, failing)).rejects.toThrow('down');
  await expect(cached('b', 1000, failing)).rejects.toThrow('down');
  expect(failing).toHaveBeenCalledTimes(2);
});

it('does not let visitor keys push out shared entries', async () => {
  const load = vi.fn(async () => 'settings');
  await cached('settings', 10_000, load);
  for (let index = 0; index < 600; index += 1) await cachedByVisitor(`q${index}`, 10_000, async () => index);
  await cached('settings', 10_000, load);
  expect(load).toHaveBeenCalledOnce();
});

it('removes the oldest entry at its limit', async () => {
  const small = createCache(2);
  const load = vi.fn(async () => 1);
  for (const key of ['a', 'b', 'c', 'a']) await small(key, 1000, load);
  expect(load).toHaveBeenCalledTimes(4);
});

it('forgets everything within a second after another process published a change', async () => {
  const revisions = collection('revisions');
  await revisions.insertOne({ _id: 'content', value: 1 });
  await syncCache();
  let value = 'old';
  await cached('content', 60_000, async () => value);
  value = 'new';
  await revisions.updateOne({ _id: 'content' }, { $inc: { value: 1 } });
  await expect
    .poll(
      async () => {
        await syncCache();
        return cached('content', 60_000, async () => value);
      },
      { timeout: 2000, interval: 100 },
    )
    .toBe('new');
});

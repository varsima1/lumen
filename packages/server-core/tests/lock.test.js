import { setTimeout as sleep } from 'node:timers/promises';
import { expect, it, vi } from 'vitest';
import { setAppRole } from '../src/role.js';
import { useEmptyDatabase } from './database.js';

setAppRole('public');
const { Lock, withLock } = await import('../src/common/lock.js');
const { nextNumber } = await import('../src/common/counter.js');
useEmptyDatabase('lock');

it('runs work under the same key one after another', async () => {
  let active = 0;
  let highest = 0;
  const work = async () => {
    active += 1;
    highest = Math.max(highest, active);
    await sleep(15);
    active -= 1;
  };
  await Promise.all(Array.from({ length: 5 }, () => withLock('serial', work)));
  expect(highest).toBe(1);
  expect(await Lock.countDocuments({ _id: 'serial' })).toBe(0);
});

it('keeps the lock while the work takes longer than the lease', async () => {
  const other = vi.fn();
  let waiting;
  await withLock(
    'long',
    async () => {
      waiting = withLock('long', other);
      await sleep(500);
      expect(other).not.toHaveBeenCalled();
    },
    { leaseMs: 150 },
  );
  await waiting;
  expect(other).toHaveBeenCalledOnce();
});

it('neither writes under a lost lock nor releases the lock of the new owner', async () => {
  const work = withLock('stolen', async ({ assertHeld }) => {
    await Lock.updateOne({ _id: 'stolen' }, { owner: 'somebody else' });
    await assertHeld();
  });
  await expect(work).rejects.toMatchObject({ code: 'busy_try_again' });
  expect(await Lock.findById('stolen').lean()).toMatchObject({ owner: 'somebody else' });
});

it('gives every request its own number', async () => {
  const numbers = await Promise.all(Array.from({ length: 10 }, () => nextNumber('TST')));
  expect(new Set(numbers).size).toBe(10);
});

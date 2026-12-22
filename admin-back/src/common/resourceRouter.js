import { Router } from 'express';
import { requirePermission } from '../modules/auth/auth.middleware.js';
import { createResourceService } from './resource.js';

/** REST endpoints for one administrative resource. */
export function createResourceRouter(def) {
  const service = createResourceService(def);
  const router = Router();
  const read = requirePermission(`${def.permission}:read`);
  const write = requirePermission(`${def.permission}:write`);

  router.get('/', read, async (req, res) => res.json(await service.list(req.query)));
  router.get('/:id', read, async (req, res) => res.json({ data: await service.get(req.params.id) }));
  if (def.immutable) return router;

  router.post('/bulk', write, async (req, res) =>
    res.json({ data: await service.bulk(req.body ?? {}, req.user) }),
  );
  if (!def.noCreate) {
    router.post('/', write, async (req, res) =>
      res.status(201).json({ data: await service.create(req.body ?? {}, req.user) }),
    );
  }
  router.patch('/:id', write, async (req, res) =>
    res.json({ data: await service.update(req.params.id, req.body ?? {}, req.user) }),
  );
  router.post('/:id/restore', write, async (req, res) =>
    res.json({ data: await service.restore(req.params.id, req.user) }),
  );
  router.delete('/:id', write, async (req, res) => {
    await service.remove(req.params.id, req.user, { permanent: req.query.permanent === 'true' });
    res.status(204).end();
  });
  return router;
}

/** OpenAPI description. Administrative CRUD paths are derived from the resource registry. */
import { env } from '../../config/env.js';
import { SESSION_COOKIE } from '../auth/session.service.js';
import { fields, operation, paging, pathId, query } from './openapi.helpers.js';
import { publicPaths } from './openapi.public.js';
import { RESOURCES } from './resources.js';

const PUBLIC_SERVER = [{ url: `${env.PUBLIC_SITE_URL}/api/v1`, description: 'Public API' }];

/** Paths both servers answer, such as sign-in, are described once, for the admin API. */
const onPublicServer = Object.fromEntries(
  Object.entries(publicPaths).map(([path, item]) => [path, { servers: PUBLIC_SERVER, ...item }]),
);

const secured = (tag, summary, options) => operation(tag, summary, { ...options, secured: true });
const code = fields(['code'], { code: 'string' });
const confirmed = fields(['password', 'code'], { password: 'string', code: 'string' });

const authPaths = {
  '/auth/me': { get: operation('Staff session', 'Account, CSRF token and pending second factor') },
  '/auth/login': {
    post: operation('Staff session', 'Sign in', {
      body: fields(['email', 'password'], { email: 'string', password: 'string' }),
    }),
  },
  '/auth/logout': { post: secured('Staff session', 'Sign out', { status: 204 }) },
  '/auth/logout-all': { post: secured('Staff session', 'Sign out on every device', { status: 204 }) },
  '/auth/change-password': {
    post: secured('Staff session', 'Change the own password and end the other sessions', {
      status: 204,
      body: fields(['currentPassword', 'password'], { currentPassword: 'string', password: 'string' }),
    }),
  },
  '/auth/sessions': { get: secured('Staff session', 'Own sessions') },
  '/auth/sessions/{id}': {
    delete: secured('Staff session', 'End one session', { status: 204, parameters: [pathId] }),
  },
  '/auth/mfa/setup': { post: secured('Two-factor authentication', 'Create a secret and QR code') },
  '/auth/mfa/enable': { post: secured('Two-factor authentication', 'Confirm the secret', { body: code }) },
  '/auth/mfa/verify': {
    post: secured('Two-factor authentication', 'Finish signing in with `code` or `recoveryCode`', {
      body: fields([], { code: 'string', recoveryCode: 'string' }),
    }),
  },
  '/auth/mfa/recovery-codes': {
    post: secured('Two-factor authentication', 'Replace the recovery codes', { body: confirmed }),
  },
  '/auth/mfa/disable': {
    post: secured('Two-factor authentication', 'Turn off', { status: 204, body: confirmed }),
  },
};

const toolPaths = {
  '/admin/search': {
    get: secured('Admin: tools', 'Search all records', { parameters: [query('q', 'Text')] }),
  },
  '/admin/dashboard': { get: secured('Admin: tools', 'Figures and recent activity (analytics)') },
  '/admin/security': {
    get: secured('Admin: tools', 'Session and two-factor rules (users)'),
    put: secured('Admin: tools', 'Change the rules (users)', {
      body: fields(['mfaRequired', 'sessionHours', 'idleMinutes'], {
        mfaRequired: 'boolean',
        sessionHours: 'integer',
        idleMinutes: 'integer',
        auditRetentionDays: 'integer',
      }),
    }),
  },
  '/admin/security/events': {
    get: secured('Admin: tools', 'Sign-ins, password, session and two-factor changes (users)', {
      parameters: [
        query('action', 'One kind of event'),
        query('account', 'Id of the affected account'),
        ...paging,
      ],
    }),
  },
  '/admin/users/{id}/sessions': {
    get: secured('Admin: staff', 'Open sessions of an account (users)', { parameters: [pathId] }),
    delete: secured('Admin: staff', 'End all sessions of an account (users)', {
      status: 204,
      parameters: [pathId],
    }),
  },
  '/admin/users/{id}/reset-mfa': {
    post: secured('Admin: staff', 'Remove the second factor of another account (users)', {
      status: 204,
      parameters: [pathId],
    }),
  },
  '/admin/pages/{id}/preview': {
    post: secured('Admin: pages', 'Create a preview address for the draft (content)', {
      status: 201,
      parameters: [pathId],
    }),
  },
  '/admin/media/{id}/usage': {
    get: secured('Admin: media', 'Records that show the file (media)', { parameters: [pathId] }),
  },
};

function resourcePaths(resource) {
  const { name, permission, filters: allowed, immutable, noCreate, model } = resource;
  const tag = `Admin: ${name}`;
  const describe = (summary, options) => secured(tag, `${summary} (${permission})`, options);
  const body = fields(
    [],
    Object.fromEntries(
      Object.keys(model.schema.paths)
        .filter((path) => !path.includes('.') && !path.startsWith('_'))
        .map((path) => [path, {}]),
    ),
  );
  const collection = {
    get: describe('List', {
      parameters: [
        query('q', 'Text filter'),
        query('sort', 'Field, prefix with - for descending'),
        query('archived', '`true` lists archived records'),
        ...allowed.map((field) => query(field, 'Filter')),
        ...paging,
      ],
    }),
  };
  const item = { get: describe('Read', { parameters: [pathId] }) };
  if (immutable) return { [`/admin/${name}`]: collection, [`/admin/${name}/{id}`]: item };
  if (!noCreate) collection.post = describe('Create', { status: 201, body });
  item.patch = describe('Update', { parameters: [pathId], body });
  item.delete = describe('Archive or delete', {
    status: 204,
    parameters: [pathId, query('permanent', '`true` deletes permanently')],
  });
  return {
    [`/admin/${name}`]: collection,
    [`/admin/${name}/{id}`]: item,
    [`/admin/${name}/bulk`]: {
      post: describe('Bulk action', {
        body: fields(['ids', 'action'], {
          ids: { type: 'array', items: { type: 'string' } },
          action: { type: 'string', enum: ['set', 'archive', 'restore', 'delete'] },
          field: 'string',
          value: {},
        }),
      }),
    },
    [`/admin/${name}/{id}/restore`]: { post: describe('Restore', { parameters: [pathId] }) },
  };
}

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Lumen Automotive API',
    version: '2.0.0',
    description:
      'Prices are integer tetri (1 GEL = 100 tetri). Localized fields are `{ ka, en, ru }` objects.',
  },
  servers: [{ url: `${env.ADMIN_URL}/api/v1`, description: 'Admin API' }],
  components: {
    securitySchemes: {
      session: { type: 'apiKey', in: 'cookie', name: SESSION_COOKIE },
      csrf: { type: 'apiKey', in: 'header', name: 'x-csrf-token' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              fields: { type: 'object', additionalProperties: { type: 'string' } },
              details: { type: 'object' },
            },
          },
        },
      },
    },
  },
  paths: Object.assign({}, onPublicServer, authPaths, toolPaths, ...RESOURCES.map(resourcePaths)),
};

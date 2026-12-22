import pino from 'pino';

// Every application validates its environment, and thereby reads .env, before it imports a logger.
const { NODE_ENV } = process.env;
const isTest = NODE_ENV === 'test';

export const logger = pino({
  level: isTest ? 'silent' : 'info',
  redact: ['req.headers.cookie', 'req.headers.authorization', '*.password', '*.passwordHash'],
  transport:
    isTest || NODE_ENV === 'production'
      ? undefined
      : { target: 'pino-pretty', options: { ignore: 'pid,hostname' } },
});

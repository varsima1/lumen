import { createMailer } from '@lumen/server-core/modules/notifications/mailer';
import { env } from './env.js';

export const mailer = createMailer(env);

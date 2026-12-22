import { createLimiter } from '@lumen/server-core/middleware/security';
import { env } from '../config/env.js';

const skip = () => env.isTest;

export const apiLimiter = createLimiter(1, 900, { skip });
/** Requests and uses of reset links. Sign-in has limits of its own: modules/auth/throttle.js. */
export const passwordLimiter = () => createLimiter(15, 12, { skip });

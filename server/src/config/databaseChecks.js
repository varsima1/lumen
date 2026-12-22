import { databaseRoles } from '@lumen/server-core/config/database';
import { logger } from '@lumen/server-core/config/logger';
import { CONTENT_REVISION, Revision } from '@lumen/server-core/common/revision';
import { env } from './env.js';

const PRIVILEGED = /^(root|dbOwner|userAdmin|dbAdmin|readWrite|atlasAdmin|lumenAdmin)/;

/** The public server must not hold rights on drafts, staff accounts or the catalog. */
export function assertRestricted(roles) {
  const excessive = roles.filter((role) => PRIVILEGED.test(role));
  if (excessive.length)
    throw new Error(
      `The database user of the public server has the role ${excessive.join(', ')}. ` +
        'Create a restricted user with infrastructure/mongodb/create-users.mjs.',
    );
}

export async function checkDatabase() {
  if (env.isProduction) assertRestricted(await databaseRoles());
  if (!(await Revision.exists({ _id: CONTENT_REVISION })))
    logger.warn('The database is not prepared yet. Start the admin API or run "npm run migrate".');
}

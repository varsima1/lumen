/**
 * Creates or updates the database roles and users of the public server and the admin API.
 *
 *   MONGODB_ADMIN_URI      connection string of a user that may manage users and roles
 *   MONGODB_DATABASE       database of the applications (default: lumen_automotive)
 *   LUMEN_PUBLIC_USER      default: lumen_public
 *   LUMEN_PUBLIC_PASSWORD  at least 16 characters
 *   LUMEN_ADMIN_USER       default: lumen_admin
 *   LUMEN_ADMIN_PASSWORD   at least 16 characters, different from the public one
 *
 * Run again after an update of Lumen, because a new version can need other privileges.
 */
import { MongoClient } from 'mongodb';
import { ADMIN_ROLE, PUBLIC_ROLE, rolesFor } from './roles.mjs';

const MIN_PASSWORD_LENGTH = 16;

function readConfiguration(env) {
  const config = {
    uri: env.MONGODB_ADMIN_URI,
    database: env.MONGODB_DATABASE || 'lumen_automotive',
    users: [
      {
        name: env.LUMEN_PUBLIC_USER || 'lumen_public',
        password: env.LUMEN_PUBLIC_PASSWORD,
        role: PUBLIC_ROLE,
      },
      { name: env.LUMEN_ADMIN_USER || 'lumen_admin', password: env.LUMEN_ADMIN_PASSWORD, role: ADMIN_ROLE },
    ],
  };
  const [visitor, staff] = config.users;
  if (!config.uri) throw new Error('MONGODB_ADMIN_URI is required.');
  if (config.users.some(({ password }) => (password ?? '').length < MIN_PASSWORD_LENGTH))
    throw new Error(
      `LUMEN_PUBLIC_PASSWORD and LUMEN_ADMIN_PASSWORD need at least ${MIN_PASSWORD_LENGTH} characters.`,
    );
  if (visitor.name === staff.name || visitor.password === staff.password)
    throw new Error('The two applications need different users and different passwords.');
  return config;
}

async function saveRole(db, name, definition) {
  const { roles } = await db.command({ rolesInfo: name });
  await db.command({ [roles.length ? 'updateRole' : 'createRole']: name, ...definition });
}

async function saveUser(db, { name, password, role }) {
  const { users } = await db.command({ usersInfo: name });
  await db.command({ [users.length ? 'updateUser' : 'createUser']: name, pwd: password, roles: [role] });
}

let client;
try {
  const { uri, database, users } = readConfiguration(process.env);
  client = await new MongoClient(uri, { serverSelectionTimeoutMS: 8000 }).connect();
  const db = client.db(database);
  for (const [name, definition] of Object.entries(rolesFor(database))) await saveRole(db, name, definition);
  for (const user of users) {
    await saveUser(db, user);
    console.log(`User "${user.name}" has the role "${user.role}" on "${database}".`);
  }
  console.log(`Use authSource=${database} in both connection strings and percent-encode the passwords.`);
} catch (error) {
  console.error(`Users were not created: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client?.close();
}

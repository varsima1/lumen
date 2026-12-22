/**
 * Creates a super administrator. No default credentials exist.
 * Interactive:      npm run admin:create
 * Non-interactive:  ADMIN_EMAIL, ADMIN_NAME and ADMIN_PASSWORD environment variables
 */
import '../config/role.js';
import { env } from '../config/env.js';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { z } from 'zod';
import { connectDatabase, disconnectDatabase } from '@lumen/server-core/config/database';
import { emailField, newPasswordField } from '@lumen/server-core/modules/accounts/account.schemas';
import { hashPassword, MIN_PASSWORD_LENGTH } from '@lumen/server-core/modules/accounts/password';
import { migrate } from '../config/migrations.js';
import { recordAudit, SECURITY } from '../modules/audit/audit.model.js';
import { securityPolicy } from '../modules/security/policy.js';
import { SUPER_ADMIN } from '../modules/staff/permissions.js';
import { Admin, Role } from '../modules/staff/staff.models.js';

const FIELDS = [
  { variable: 'ADMIN_EMAIL', question: 'E-mail: ', schema: emailField, problem: 'The e-mail is not valid.' },
  {
    variable: 'ADMIN_NAME',
    question: 'Name: ',
    schema: z.string().min(1).max(120),
    problem: 'The name is required, with at most 120 characters.',
  },
  {
    variable: 'ADMIN_PASSWORD',
    question: `Password (at least ${MIN_PASSWORD_LENGTH} characters): `,
    schema: newPasswordField,
    hidden: true,
    problem: `The password needs ${MIN_PASSWORD_LENGTH} to 200 characters.`,
  },
];

/** Asks one question on the terminal. The answer to a hidden one is not shown. */
function ask(question, hidden) {
  let muted = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!muted) process.stdout.write(chunk, encoding);
      done();
    },
  });
  const terminal = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve, reject) => {
    terminal.on('close', () => reject(new Error('Cancelled.')));
    terminal.question(question, (answer) => {
      resolve(answer);
      terminal.close();
      if (hidden) process.stdout.write('\n');
    });
    muted = Boolean(hidden);
  });
}

async function read({ variable, question, schema, hidden, problem }) {
  const given = process.env[variable];
  if (!given && !process.stdin.isTTY)
    throw new Error(`Set ${FIELDS.map((field) => field.variable).join(', ')} or run this in a terminal.`);
  const answer = given || (await ask(question, hidden));
  // Spaces can be part of a password.
  const { success, data } = schema.safeParse(hidden ? answer : answer.trim());
  if (!success) throw new Error(problem);
  if (hidden && !given && (await ask('Repeat the password: ', hidden)) !== answer)
    throw new Error('The passwords are different.');
  return data;
}

async function create(email, name, password) {
  await migrate();
  if (await Admin.exists({ email: email.toLowerCase() }))
    throw new Error('An account with this e-mail already exists.');
  const role = await Role.findOne({ key: SUPER_ADMIN });
  const admin = await Admin.create({
    email,
    name,
    role: role._id,
    passwordHash: await hashPassword(password),
  });
  await recordAudit(null, {
    action: 'super_admin_created',
    resource: SECURITY,
    targetId: admin.id,
    label: admin.email,
  });
  console.log(`Super administrator ${admin.email} created. Sign in at ${env.ADMIN_URL}.`);
  const { mfaRequired } = await securityPolicy();
  console.log(
    mfaRequired
      ? 'Two-factor authentication is required: have an authenticator app ready for the first sign-in.'
      : 'Two-factor authentication is required in production. Set it up after the first sign-in.',
  );
}

try {
  const answers = [];
  for (const field of FIELDS) answers.push(await read(field));
  await connectDatabase(env.MONGODB_URI);
  await create(...answers);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
  // An open input would keep the process alive.
  process.stdin.destroy();
}

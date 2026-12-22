import mongoose from 'mongoose';

mongoose.set('strictQuery', true);
mongoose.set('sanitizeFilter', false); // Queries are built from whitelisted, string-cast input only.

export const connectDatabase = (uri) =>
  mongoose.connect(uri, { serverSelectionTimeoutMS: 8000, autoIndex: false, autoCreate: false });

export const disconnectDatabase = () => mongoose.disconnect();
export const isDatabaseReady = () => mongoose.connection.readyState === 1;

/** Names of the roles granted to the connected database user. */
export async function databaseRoles() {
  const { authInfo } = await mongoose.connection.db.admin().command({ connectionStatus: 1 });
  return authInfo.authenticatedUserRoles.map(({ role }) => role);
}

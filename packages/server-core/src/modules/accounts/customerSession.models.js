import { defineModel } from '../../common/model.js';
import { passwordResetSchema, sessionSchema } from './session.schemas.js';

export const CustomerSession = defineModel('CustomerSession', sessionSchema('Customer'), {
  collection: 'customer_sessions',
});
export const CustomerPasswordReset = defineModel('CustomerPasswordReset', passwordResetSchema('Customer'), {
  collection: 'customer_password_resets',
});

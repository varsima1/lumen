/** Read-only details above the edit form, by the `summary` of the resource definition. */
import { StaffAccess } from '@/features/access/StaffAccess.jsx';
import { SystemRole } from '@/features/access/SystemRole.jsx';
import { CustomerSummary } from './CustomerSummary.jsx';

export const SUMMARIES = { customer: CustomerSummary, staff: StaffAccess, role: SystemRole };

import { Schema } from 'mongoose';
import { defineModel } from '@lumen/server-core/common/model';

/** Progress of background jobs that has to survive a restart. */
export const JobState = defineModel('JobState', new Schema({ _id: String, since: Date, baseline: Date }), {
  collection: 'job_states',
});

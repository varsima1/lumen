/** Texts of the panel together with those it shares with the public website. */
import shared from '@lumen/shared-contracts/locales/en/index.js';
import shell from './shell.json' with { type: 'json' };
import resources from './resources.json' with { type: 'json' };
import forms from './forms.json' with { type: 'json' };
import requests from './requests.json' with { type: 'json' };
import account from './account.json' with { type: 'json' };
import insights from './insights.json' with { type: 'json' };
import content from './content.json' with { type: 'json' };
import errors from './errors.json' with { type: 'json' };

export default {
  ...shared,
  errors: { ...shared.errors, ...errors },
  admin: { ...shell, ...resources, ...forms, ...requests, ...account, ...insights, ...content },
};

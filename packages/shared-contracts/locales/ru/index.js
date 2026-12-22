/** Every public interface text of one language, grouped by area. */
import common from './common.json' with { type: 'json' };
import shell from './shell.json' with { type: 'json' };
import search from './search.json' with { type: 'json' };
import catalog from './catalog.json' with { type: 'json' };
import product from './product.json' with { type: 'json' };
import vehicle from './vehicle.json' with { type: 'json' };
import requests from './requests.json' with { type: 'json' };
import content from './content.json' with { type: 'json' };
import account from './account.json' with { type: 'json' };

export default {
  ...common,
  ...shell,
  ...search,
  ...catalog,
  ...product,
  ...vehicle,
  ...requests,
  ...content,
  ...account,
};

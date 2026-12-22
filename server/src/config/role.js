/** Must stay the first import of every entry point: models bind to the published views. */
import { setAppRole } from '@lumen/server-core/role';

setAppRole('public');

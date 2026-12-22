/** Must stay the first import of every entry point: models bind to the real collections. */
import { setAppRole } from '@lumen/server-core/role';

setAppRole('admin');

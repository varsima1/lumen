import { useContext } from 'react';
import { ServerContext } from '../components/common/Seo.jsx';

/** Public address of the site, on the server and in the browser. */
export const useOrigin = () => useContext(ServerContext)?.origin ?? window.location.origin;

import { PHOTOS } from '../lib/photos.js';
import ManagedPage from './ManagedPage.jsx';

export default function AboutPage() {
  return <ManagedPage pageKey="about" media={PHOTOS['kazbegi-road']} />;
}

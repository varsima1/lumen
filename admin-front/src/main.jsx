import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { createQueryClient } from '@lumen/shared-utils/queryClient';
import { AdminApp } from '@/app/AdminApp.jsx';
import { watchSession } from '@/features/session/watchSession.js';
import { routes } from '@/routes/routes.jsx';
import '@/styles/index.css';

const queryClient = createQueryClient();
watchSession(queryClient);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AdminApp queryClient={queryClient} router={createBrowserRouter(routes)} />
  </StrictMode>,
);

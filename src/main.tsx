import { createRoot } from 'react-dom/client';
import { Workbench } from './workflows/Workbench';
import { AppShell } from './windows/AppShell';
import './foundations/global.css';
createRoot(document.getElementById('root')!).render(
  <Workbench navigation>
    <AppShell />
  </Workbench>,
);

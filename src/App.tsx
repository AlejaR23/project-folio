import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';
import { AppShell, type ShellMode } from './components/AppShell';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PortalPage } from './pages/PortalPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { WorkspacePage } from './pages/WorkspacePage';

function ShellLayout({ mode }: { mode: ShellMode }) {
  return (
    <AppShell mode={mode}>
      <Outlet />
    </AppShell>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      <Route element={<ShellLayout mode="designer" />}>
        <Route path="/workspace" element={<WorkspacePage />} />
        <Route path="/workspace/profile" element={<ProfilePage mode="designer" />} />
        <Route path="/workspace/settings" element={<SettingsPage />} />
      </Route>

      <Route element={<ShellLayout mode="client" />}>
        <Route path="/portal" element={<PortalPage />} />
        <Route path="/portal/profile" element={<ProfilePage mode="client" />} />
        <Route path="/portal/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;

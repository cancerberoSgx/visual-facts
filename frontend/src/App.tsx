import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuthStore } from './store';
import Layout from './components/Layout';
import AuthForm from './components/AuthForm';
import AccountPage from './components/AccountPage';
import AdminUsersPage from './components/AdminUsersPage';
import SpacesPage from './components/SpacesPage';
import SpaceDetailPage from './components/SpaceDetailPage';
import ListEditPage from './components/ListEditPage';
import ConceptEditPage from './components/ConceptEditPage';
import EdgeEditPage from './components/EdgeEditPage';
import { UserRole } from './enums';

function RequireRole({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const storeRole = useAuthStore((s) => s.role);
  if (!storeRole) return <Navigate to="/login" replace />;
  if (storeRole !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token);
  return token ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/login" element={<AuthForm initialMode="login" />} />
        <Route path="/register" element={<AuthForm initialMode="register" />} />
        <Route path="/" element={<Navigate to="/spaces" replace />} />
        <Route path="/spaces" element={<RequireAuth><SpacesPage /></RequireAuth>} />
        <Route path="/spaces/:spaceId" element={<RequireAuth><SpaceDetailPage /></RequireAuth>} />
        <Route path="/spaces/:spaceId/lists/:listId" element={<RequireAuth><ListEditPage /></RequireAuth>} />
        <Route path="/spaces/:spaceId/concepts/:conceptId" element={<RequireAuth><ConceptEditPage /></RequireAuth>} />
        <Route path="/spaces/:spaceId/edges/:edgeId" element={<RequireAuth><EdgeEditPage /></RequireAuth>} />
        <Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
        <Route path="/admin/users" element={<RequireRole role={UserRole.Root}><AdminUsersPage /></RequireRole>} />
        <Route path="/admin/users/:userId" element={<RequireRole role={UserRole.Root}><AccountPage /></RequireRole>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

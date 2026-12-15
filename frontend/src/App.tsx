import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './store';
import { api, ApiError, tokenStore } from './lib/api';
import Landing from './pages/Landing';
import AuthPage from './pages/AuthPage';
import { Spinner } from './components/ui';

// The workspace pulls in Monaco; keep it out of the marketing bundle.
const AppShell = lazy(() => import('./pages/app/AppShell'));
const Workspace = lazy(() => import('./pages/app/Workspace'));
const Library = lazy(() => import('./pages/app/Library'));
const Activity = lazy(() => import('./pages/app/Activity'));

function FullScreenLoader() {
  return (
    <div className="flex h-full items-center justify-center bg-app-bg text-app-muted">
      <Spinner className="h-4 w-4" />
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const user = useAuth((s) => s.user);
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const user = useAuth((s) => s.user);
  return user ? <Navigate to="/app" replace /> : <>{children}</>;
}

export default function App() {
  const { setUser, logout } = useAuth();
  const [checking, setChecking] = useState(() => Boolean(tokenStore.get()));

  // Re-validate a stored session once on load.
  useEffect(() => {
    if (!tokenStore.get()) {
      logout();
      return;
    }
    api.auth.me()
      .then(({ user }) => setUser(user))
      .catch((err) => {
        // Only drop the session if the server actually rejected it.
        if (err instanceof ApiError && err.status === 401) logout();
      })
      .finally(() => setChecking(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (checking) return <FullScreenLoader />;

  return (
    <>
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1A1A18', color: '#ECEAE4', border: '1px solid #262624',
            fontSize: '13px', borderRadius: '8px', padding: '8px 12px',
          },
          success: { iconTheme: { primary: '#46A758', secondary: '#1A1A18' } },
          error: { iconTheme: { primary: '#E5484D', secondary: '#1A1A18' } },
        }}
      />
      <Suspense fallback={<FullScreenLoader />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<GuestOnly><AuthPage mode="login" /></GuestOnly>} />
          <Route path="/signup" element={<GuestOnly><AuthPage mode="signup" /></GuestOnly>} />
          <Route path="/app" element={<RequireAuth><AppShell /></RequireAuth>}>
            <Route index element={<Workspace />} />
            <Route path="library" element={<Library />} />
            <Route path="activity" element={<Activity />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}

import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Shell } from './components/Shell';
import { useAuth } from './context/AuthContext';
import Home from './pages/Home';
import Market from './pages/Market';
import ListingPage from './pages/ListingPage';
import Creators from './pages/Creators';
import CreatorProfile from './pages/CreatorProfile';
import Escrow from './pages/Escrow';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import Dashboard from './pages/Dashboard';
import OrderDetail from './pages/order/OrderDetail';
import Studio from './pages/Studio';
import Wallet from './pages/Wallet';
import Analytics from './pages/Analytics';
import NotFound from './pages/NotFound';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Protected() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="page flex min-h-[60vh] items-center justify-center">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--color-line)] border-t-[var(--color-ink)]" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/signin?next=${encodeURIComponent(location.pathname)}`} replace />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Home />} />
          <Route path="market" element={<Market />} />
          <Route path="work/:slug" element={<ListingPage />} />
          <Route path="creators" element={<Creators />} />
          <Route path="creators/:handle" element={<CreatorProfile />} />
          <Route path="escrow" element={<Escrow />} />
          <Route path="signin" element={<SignIn />} />
          <Route path="signup" element={<SignUp />} />

          <Route element={<Protected />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="studio" element={<Studio />} />
            <Route path="wallet" element={<Wallet />} />
            <Route path="analytics" element={<Analytics />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}

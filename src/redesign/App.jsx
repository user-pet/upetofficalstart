import { Suspense, useEffect, useLayoutEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation, Navigate, useParams } from "react-router-dom";
import { profileFromHost } from '../shared/profileHost.js';
import { isDonateHost } from '../shared/donate.js';
import { Toaster } from "sonner";
import { StoreProvider, useStore } from "./lib/store";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import Home from "./pages/Home";
import VisitorTracking from './components/VisitorTracking';
import { lazyWithRetry } from './lib/lazyWithRetry';
import { RouteErrorBoundary, RouteLoading } from './components/RouteState';

const Explore = lazyWithRetry(() => import('./pages/Explore'), 'explore');
const ProfilePage = lazyWithRetry(() => import('./pages/ProfilePage'), 'profile');
const DonatePage = lazyWithRetry(() => import('./pages/DonatePage'), 'donate');
const DonationsRoute = lazyWithRetry(() => import('./pages/donations/DonationsRoute'), 'donations');
const Dashboard = lazyWithRetry(() => import('./pages/dashboard/DashboardRoute'), 'dashboard');
const ComingSoon = lazyWithRetry(() => import('./pages/ComingSoon'), 'coming-soon');
const Login = lazyWithRetry(() => import('./pages/Login'), 'login');
const AuthAction = lazyWithRetry(() => import('./pages/AuthAction'), 'auth-action');
const ClaimUsername = lazyWithRetry(() => import('./pages/ClaimUsername'), 'claim');
const Privacy = lazyWithRetry(() => import('./pages/Privacy'), 'privacy');
const Terms = lazyWithRetry(() => import('./pages/Terms'), 'terms');
const TermsGate = lazyWithRetry(() => import('./components/TermsGate'), 'terms-gate');
// The home page ends with its own footer; it loads separately so other pages stay light.
const HomeFooter = lazyWithRetry(() => import('./components/ui/motion-footer'), 'home-footer');

const dashboardImports = {
  overview: () => import('./pages/dashboard/Overview'),
  editor: () => import('./pages/dashboard/Editor'),
  profiles: () => import('./pages/dashboard/Presets'),
  badges: () => import('./pages/dashboard/Badges'),
  leaderboard: () => import('./pages/dashboard/Leaderboard'),
  settings: () => import('./pages/dashboard/Settings'),
  visitors: () => import('./pages/dashboard/VisitorAnalytics'),
  modview: () => import('./pages/dashboard/Modview'),
  donations: () => import('./pages/dashboard/Donations'),
};

const NAMES = { "": "Home", explore: "Explore", legal: "Legal", login: "Login", privacy: "Privacy", terms: "Terms", support: "Support", status: "Status", changelog: "Changelog", 'business-verification': 'Business verification', auth: "Account", claim: "Claim your name", biz: "Business mode", marketplace: "Marketplace", 'shop-auth': "Account" };

function resetWindowScroll() {
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

const TitleSync = () => {
  const { pathname, search, hash } = useLocation();
  useLayoutEffect(() => {
    if (!hash) {
      resetWindowScroll();
      const id = window.requestAnimationFrame(resetWindowScroll);
      return () => window.cancelAnimationFrame(id);
    }
    return undefined;
  }, [pathname, search, hash]);
  useEffect(() => {
    const [first = "", second] = pathname.split("/").filter(Boolean);
    // Profiles name their own tab (and may animate it): leave those alone.
    const known = first === "dashboard" || first === "business" || first in NAMES;
    if (hostProfile || !known) return;
    const cap = (w) => w[0].toUpperCase() + w.slice(1);
    const name = first === "dashboard" ? `Dashboard - ${cap(second || "overview")}` : first === 'business' ? 'Business mode' : NAMES[first];
    document.title = `user.pet | ${name}`;
  }, [pathname]);
  return null;
};

const RoutePreloader = () => {
  const { pathname } = useLocation();
  const { user } = useStore();
  useEffect(() => {
    if (pathname.startsWith('/dashboard')) {
      Dashboard.preload().catch(() => {});
      const parts = pathname.split('/');
      const section = parts[2] || 'overview';
      const loader = dashboardImports[section];
      loader?.().catch(() => {});
      return undefined;
    }
    const saveData = navigator.connection?.saveData;
    const slow = /(^|-)2g$/.test(navigator.connection?.effectiveType || '');
    if (saveData || slow) return undefined;
    const preload = () => {
      Explore.preload().catch(() => {});
      if (user) Dashboard.preload().catch(() => {});
    };
    const id = window.requestIdleCallback ? window.requestIdleCallback(preload, { timeout: 1800 }) : window.setTimeout(preload, 600);
    return () => window.cancelIdleCallback ? window.cancelIdleCallback(id) : window.clearTimeout(id);
  }, [pathname, user]);
  return null;
};

const RetiredProfilePage = () => {
  const { username } = useParams();
  return <Navigate to={`/${encodeURIComponent(username)}`} replace />;
};

const Shell = ({ children }) => {
  const { pathname, search, hash } = useLocation();
  useLayoutEffect(() => {
    if (!hash) resetWindowScroll();
  }, [pathname, search, hash]);
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <Header />
      <main id="main" className={pathname === "/" ? "" : "min-h-[60vh] pb-24 pt-12"}>{children}</main>
      {pathname === "/" ? <Suspense fallback={<Footer />}><HomeFooter /></Suspense> : <Footer />}
    </>
  );
};

const Guard = ({ children }) => {
  const { user, ready, needsClaim } = useStore();
  const loc = useLocation();
  if (!ready) return <RouteLoading label="Loading your account…" />;
  if (needsClaim) return <Navigate to="/claim" replace />;
  return user ? children : <Navigate to={`/login?next=${loc.pathname}`} replace />;
};

const Themed = () => {
  const { theme } = useStore();
  return <Toaster theme={theme} position="bottom-right" richColors />;
};

// name.user.pet: the whole app is that one profile and its pages.
const hostProfile = typeof window !== 'undefined' ? profileFromHost(window.location.hostname) : '';

function HostProfileApp() {
  return (
    <StoreProvider>
      <div className="App">
        <BrowserRouter>
          <RouteErrorBoundary><Suspense fallback={<RouteLoading />}><Routes>
            <Route path="/" element={<ProfilePage hostUsername={hostProfile} />} />
            <Route path="/donate" element={<DonatePage username={hostProfile} />} />
            <Route path="/:page" element={<ProfilePage hostUsername={hostProfile} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes></Suspense></RouteErrorBoundary>
        </BrowserRouter>
        <Themed />
      </div>
    </StoreProvider>
  );
}

// Firebase account emails can be set to link to any page; send them to the handler.
const AccountLinkRedirect = () => {
  const { pathname, search } = useLocation();
  const params = new URLSearchParams(search);
  if (pathname !== '/auth/action' && params.get('oobCode') && params.get('mode')) return <Navigate to={`/auth/action${search}`} replace />;
  return null;
};

// donate.user.pet/name: donation pages only.
const donateHost = typeof window !== 'undefined' && isDonateHost(window.location.hostname);

// donate.user.pet with no name goes to the main site.
const RedirectHome = () => {
  useEffect(() => {
    const { protocol, hostname, port } = window.location;
    window.location.replace(`${protocol}//${hostname.replace(/^donate\./, '')}${port ? `:${port}` : ''}/`);
  }, []);
  return null;
};

function DonateHostApp() {
  return (
    <StoreProvider>
      <div className="App">
        <BrowserRouter>
          <RouteErrorBoundary><Suspense fallback={<RouteLoading />}><Routes>
            <Route path="/:username/donations/*" element={<DonationsRoute />} />
            <Route path="/:username" element={<DonatePage />} />
            <Route path="*" element={<RedirectHome />} />
          </Routes></Suspense></RouteErrorBoundary>
        </BrowserRouter>
        <Themed />
      </div>
    </StoreProvider>
  );
}

function App() {
  if (donateHost) return <DonateHostApp />;
  if (hostProfile) return <HostProfileApp />;
  return (
    <StoreProvider>
      <div className="App">
        <BrowserRouter>
          <TitleSync />
          <AccountLinkRedirect />
          <RoutePreloader />
          <VisitorTracking />
          <Suspense fallback={null}><TermsGate hostProfile={hostProfile} /></Suspense>
          <RouteErrorBoundary><Suspense fallback={<RouteLoading />}><Routes>
            <Route path="/" element={<Shell><Home /></Shell>} />
            <Route path="/explore" element={<Shell><Explore /></Shell>} />
            <Route path="/marketplace" element={<Navigate to="/explore" replace />} />
            <Route path="/business-verification" element={<Navigate to="/" replace />} />
            <Route path="/legal" element={<Shell><ComingSoon name="Legal" /></Shell>} />
            <Route path="/privacy" element={<Shell><Privacy /></Shell>} />
            <Route path="/terms" element={<Shell><Terms /></Shell>} />
            {["support", "status", "changelog"].map((p) => (
              <Route key={p} path={`/${p}`} element={<Shell><ComingSoon name={p[0].toUpperCase() + p.slice(1)} /></Shell>} />
            ))}
            <Route path="/login" element={<Shell><Login /></Shell>} />
            <Route path="/auth/action" element={<Shell><AuthAction /></Shell>} />
            <Route path="/claim" element={<Shell><ClaimUsername /></Shell>} />
            <Route path="/shop-auth" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard/*" element={<Guard><Dashboard /></Guard>} />
            <Route path="/business" element={<Navigate to="/" replace />} />
            <Route path="/business/:id/*" element={<Navigate to="/" replace />} />
            <Route path="/biz/:id" element={<Navigate to="/" replace />} />
            <Route path="/:username/shop/chat/:threadId" element={<RetiredProfilePage />} />
            <Route path="/:username/shop" element={<RetiredProfilePage />} />
            <Route path="/:username/donate" element={<DonatePage />} />
            <Route path="/:username/donations/*" element={<DonationsRoute />} />
            <Route path="/:username/:page" element={<ProfilePage />} />
            <Route path="/:username" element={<ProfilePage />} />
          </Routes></Suspense></RouteErrorBoundary>
        </BrowserRouter>
        <Themed />
      </div>
    </StoreProvider>
  );
}

export default App;

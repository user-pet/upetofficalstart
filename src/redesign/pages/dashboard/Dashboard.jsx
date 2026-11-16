import {
  NavLink,
  Link,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { Suspense, useEffect, useLayoutEffect, useState } from "react";
import {
  LayoutGrid,
  PenTool,
  Award,
  Trophy,
  Settings as Cog,
  LogOut,
  ExternalLink,
  ChartNoAxesCombined,
  Menu,
  ShieldCheck,
  X,
  GalleryVerticalEnd,
  Search,
  ArrowUpRight,
  SlidersHorizontal,
  Palette,
  Music,
  Link2,
  Captions,
  Image,
  Sparkles,
  Check,
  Circle,
} from "lucide-react";
import { useStore } from "../../lib/store";
import { useHelpAuth } from "../../../help/context/HelpAuth.jsx";
import { Logo } from "../../components/Logo";
import { Avatar } from "../../components/ProfileBits";
import { lazyWithRetry } from "../../lib/lazyWithRetry";
import { RouteLoading } from "../../components/RouteState";
import { Dialog, DialogContent, DialogTitle } from "../../components/ui/dialog";
const Overview = lazyWithRetry(
  () => import("./Overview"),
  "dashboard-overview",
);
const Editor = lazyWithRetry(() => import("./Editor"), "dashboard-editor");
const Badges = lazyWithRetry(() => import("./Badges"), "dashboard-badges");
const Leaderboard = lazyWithRetry(
  () => import("./Leaderboard"),
  "dashboard-leaderboard",
);
const Settings = lazyWithRetry(
  () => import("./Settings"),
  "dashboard-settings",
);
const VisitorAnalytics = lazyWithRetry(
  () => import("./VisitorAnalytics"),
  "dashboard-visitors",
);
const Modview = lazyWithRetry(() => import("./Modview"), "dashboard-modview");
const Presets = lazyWithRetry(() => import("./Presets"), "dashboard-profiles");

const DASHBOARD_PAGES = {
  overview: Overview,
  editor: Editor,
  profiles: Presets,
  badges: Badges,
  leaderboard: Leaderboard,
  settings: Settings,
  visitors: VisitorAnalytics,
  modview: Modview,
};
const warm = (path) => DASHBOARD_PAGES[path]?.preload?.().catch(() => {});

const NAV = [
  ["overview", "Overview", LayoutGrid, "Workspace"],
  ["editor", "Profile studio", PenTool, "Create"],
  ["profiles", "Saved looks", GalleryVerticalEnd, "Create"],
  ["badges", "Your badges", Award, "Community"],
  ["leaderboard", "Leaderboard", Trophy, "Community"],
  ["settings", "Settings", Cog, "Account"],
  ["visitors", "Visitors", ChartNoAxesCombined, "Account"],
];
const STUDIO = [
  ["media", "Identity & media", Image],
  ["card", "Layout & appearance", Palette],
  ["effects", "Effects & motion", Sparkles],
  ["links", "Links & widgets", Link2],
  ["audio", "Music & player", Music],
  ["lyrics", "Synced lyrics", Captions],
  ["entry", "Entry screen", SlidersHorizontal],
];
const SEARCH = [
  ...NAV.filter(([id]) => id !== "visitors").map(([id, label, Icon]) => ({
    label,
    detail: "Workspace",
    to: `/dashboard/${id}`,
    Icon,
  })),
  ...STUDIO.map(([id, label, Icon]) => ({
    label,
    detail: "Profile studio",
    to: `/dashboard/editor?tab=${id}`,
    Icon,
  })),
  ...[
    ["background", "Backgrounds · aurora, rain, silk, stars"],
    ["text", "Text · name, handle, bio, glow"],
    ["overlay", "Overlays · grain, scanlines, shine"],
    ["cursor", "Cursor · halo, comet, ripple"],
    ["card", "Card · material, tilt, entrance"],
  ].map(([group, label]) => ({
    label,
    detail: "Effects & motion",
    to: `/dashboard/editor?tab=effects&group=${group}`,
    Icon: Sparkles,
  })),
];
function WorkspaceSearch({ open, setOpen }) {
  const [query, setQuery] = useState("");
  const nav = useNavigate();
  const results = SEARCH.filter((item) =>
    `${item.label} ${item.detail}`.toLowerCase().includes(query.toLowerCase()),
  );
  const choose = (item) => {
    setOpen(false);
    setQuery("");
    nav(item.to);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="workspace-search-dialog max-w-xl rounded-2xl p-4">
        <DialogTitle className="text-sm">Find your next edit</DialogTitle>
        <div className="flex items-center gap-3 border-b border-white/10 pb-3">
          <Search size={18} />
          <input
            autoFocus
            aria-label="Search workspace"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results[0]) choose(results[0]);
            }}
            placeholder="Try background, music, glow…"
            className="min-w-0 flex-1 py-2 text-sm outline-none"
          />
        </div>
        <div className="max-h-[55vh] overflow-auto">
          {results.length ? (
            results.map((item) => (
              <button
                key={item.to}
                className="ws-search-result"
                onClick={() => choose(item)}
              >
                <item.Icon size={16} />
                <span className="flex-1 text-sm">
                  {item.label}
                  <small>{item.detail}</small>
                </span>
                <ArrowUpRight size={14} />
              </button>
            ))
          ) : (
            <p className="p-6 text-center text-sm text-white/50">
              No settings found. Try a different word.
            </p>
          )}
        </div>
        <p className="text-[10px] text-white/40">
          Enter opens the first result · Escape closes
        </p>
      </DialogContent>
    </Dialog>
  );
}
export default function Dashboard() {
  const { user, logout, saveState, isPreview } = useStore();
  const { staff } = useHelpAuth();
  const { pathname, search } = useLocation();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const current = pathname.split("/")[2] || "overview";
  const currentTab = new URLSearchParams(search).get("tab") || "media";
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    setOpen(false);
  }, [pathname, search]);
  useEffect(() => {
    const previous = document.documentElement.dataset.workspace;
    document.documentElement.dataset.workspace = "true";
    return () => {
      if (previous) document.documentElement.dataset.workspace = previous;
      else delete document.documentElement.dataset.workspace;
    };
  }, []);
  useEffect(() => {
    const listener = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  const out = () => {
    logout();
    nav("/");
  };
  return (
    <div className="workspace">
      {open && (
        <button
          aria-label="Close dashboard menu"
          className="fixed inset-0 z-50 bg-black/70 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        className="workspace-sidebar"
        data-open={open}
        data-testid="dashboard-sidebar"
      >
        <NavLink to="/" className="workspace-brand" data-testid="sidebar-logo">
          <Logo />
        </NavLink>
        <nav className="flex-1 overflow-y-auto scroll-thin">
          {NAV.filter(
            ([id]) => id !== "visitors" || user.role === "founder",
          ).map(([id, label, Icon, group], i, rows) => (
            <div key={id}>
              {(i === 0 || rows[i - 1][3] !== group) && (
                <p className="workspace-nav-group ws-label">{group}</p>
              )}
              <NavLink
                to={`/dashboard/${id}`}
                onMouseEnter={() => warm(id)}
                onFocus={() => warm(id)}
                data-testid={`sidebar-${id}`}
                className={({ isActive }) =>
                  `workspace-nav-item ${isActive ? "active" : ""}`
                }
              >
                <Icon />
                {label}
              </NavLink>
              {id === "editor" && current === "editor" && (
                <div className="workspace-subnav">
                  {STUDIO.map(([tab, title]) => (
                    <Link
                      key={tab}
                      to={`/dashboard/editor?tab=${tab}`}
                      className={`workspace-nav-item ${currentTab === tab ? "active" : ""}`}
                    >
                      {title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          {(staff?.active || user.role === "founder") && (
            <NavLink
              to="/dashboard/modview"
              data-testid="sidebar-modview"
              className={({ isActive }) =>
                `workspace-nav-item ${isActive ? "active" : ""}`
              }
            >
              <ShieldCheck />
              Modview
            </NavLink>
          )}
        </nav>
        <div className="workspace-account">
          <NavLink
            to={`/${user.username}`}
            className="workspace-nav-item mb-3"
            data-testid="sidebar-view-page"
          >
            <ExternalLink />
            View my page
            <ArrowUpRight className="ml-auto" />
          </NavLink>
          <div
            className="workspace-account-card"
            data-testid="sidebar-profile-box"
          >
            <Avatar
              media={user.profile.media.avatar}
              name={user.username}
              size={32}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">
                {user.profile.displayName || user.username}
              </p>
              <p className="mt-1 truncate text-[10px] text-white/40">
                @{user.username}
              </p>
            </div>
            <button
              onClick={out}
              aria-label="Log out"
              data-testid="sidebar-logout"
              className="text-white/40 hover:text-white"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>
      <header className="workspace-topbar">
        <button
          className="ws-mobile-toggle"
          onClick={() => setOpen((v) => !v)}
          aria-label="Open dashboard menu"
          aria-expanded={open}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <div className="workspace-breadcrumb ws-label">
          <span className="hidden sm:inline">Workspace</span>
          <span className="hidden text-white/20 sm:inline">/</span>
          <span className="text-white/80">
            {NAV.find(([id]) => id === current)?.[1] || current}
          </span>
        </div>
        <button
          className="workspace-search"
          onClick={() => setSearchOpen(true)}
        >
          <Search size={14} />
          <span>Find a setting</span>
          <kbd>⌘ K</kbd>
        </button>
        <span className="hidden items-center gap-1.5 text-[10px] text-white/40 lg:flex">
          {saveState === "error" ? (
            <Circle size={6} className="text-red-400" />
          ) : (
            <Check size={12} className="text-emerald-300/70" />
          )}
          {saveState === "saving"
            ? "Saving…"
            : saveState === "error"
              ? "Save failed"
              : "All changes saved"}
        </span>
        <NavLink
          to={`/${user.username}`}
          className="ws-button ws-button-primary"
        >
          View profile
          <ArrowUpRight />
        </NavLink>
      </header>
      {isPreview && (
        <div className="ws-preview-banner">
          <Sparkles size={12} />
          Design preview · Try every effect. Changes stay in this browser.
          <button
            className="ml-2 underline underline-offset-2"
            onClick={() => {
              localStorage.removeItem("upet-workspace-preview-v1");
              window.location.reload();
            }}
          >
            Reset demo
          </button>
        </div>
      )}
      <main className="workspace-content">
        <Suspense fallback={<RouteLoading label="Opening this section…" />}>
          <Routes>
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<Overview />} />
            <Route path="editor" element={<Editor />} />
            <Route
              path="shop"
              element={<Navigate to="/dashboard/editor" replace />}
            />
            <Route
              path="premium"
              element={<Navigate to="/dashboard/editor" replace />}
            />
            <Route
              path="notifications/*"
              element={<Navigate to="/dashboard/overview" replace />}
            />
            <Route path="profiles" element={<Presets />} />
            <Route path="badges" element={<Badges />} />
            <Route path="leaderboard" element={<Leaderboard />} />
            <Route path="settings" element={<Settings />} />
            <Route path="visitors" element={<VisitorAnalytics />} />
            <Route path="modview/*" element={<Modview />} />
          </Routes>
        </Suspense>{" "}
      </main>
      <nav className="workspace-bottomnav">
        {NAV.filter(([id]) =>
          ["overview", "editor", "profiles", "settings"].includes(id),
        ).map(([id, label, Icon]) => (
          <NavLink
            key={id}
            to={`/dashboard/${id}`}
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            <Icon />
            {id === "editor" ? "Studio" : id === "profiles" ? "Looks" : label}
          </NavLink>
        ))}
      </nav>
      <WorkspaceSearch open={searchOpen} setOpen={setSearchOpen} />
    </div>
  );
}

import { NavLink, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { Suspense, useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  LayoutGrid,
  PenLine,
  Award,
  Trophy,
  Settings as Cog,
  LogOut,
  ArrowUpRight,
  ChartNoAxesCombined,
  Menu,
  ShieldCheck,
  X,
  GalleryVerticalEnd,
  Search,
  Compass,
  Sparkles,
  Globe,
  Share2,
  HandHeart,
} from "lucide-react";
import { useStore } from "../../lib/store";
import { useHelpAuth } from "../../../help/context/HelpAuth.jsx";
import { Logo } from "../../components/Logo";
import { Avatar } from "../../components/ProfileBits";
import { lazyWithRetry } from "../../lib/lazyWithRetry";
import { RouteLoading } from "../../components/RouteState";
import { Dialog, DialogContent, DialogTitle } from "../../components/ui/dialog";
import { EDITOR_TABS, EDITOR_SEARCH } from "./editorTabs";
import UnsavedBar, { SaveStatus, HistoryButtons } from "./UnsavedBar";
import BranchedNav from "../../components/BranchedNav";

const Overview = lazyWithRetry(() => import("./Overview"), "dashboard-overview");
const Editor = lazyWithRetry(() => import("./Editor"), "dashboard-editor");
const Badges = lazyWithRetry(() => import("./Badges"), "dashboard-badges");
const Leaderboard = lazyWithRetry(() => import("./Leaderboard"), "dashboard-leaderboard");
const Settings = lazyWithRetry(() => import("./Settings"), "dashboard-settings");
const VisitorAnalytics = lazyWithRetry(() => import("./VisitorAnalytics"), "dashboard-visitors");
const Modview = lazyWithRetry(() => import("./Modview"), "dashboard-modview");
const Presets = lazyWithRetry(() => import("./Presets"), "dashboard-profiles");
const Domain = lazyWithRetry(() => import("./Domain"), "dashboard-domain");
const Donations = lazyWithRetry(() => import("./Donations"), "dashboard-donations");
const Share = lazyWithRetry(() => import("./Domain").then((module) => ({ default: module.SharePage })), "dashboard-share");

const PAGES = {
  overview: Overview,
  editor: Editor,
  profiles: Presets,
  badges: Badges,
  leaderboard: Leaderboard,
  settings: Settings,
  visitors: VisitorAnalytics,
  modview: Modview,
  domain: Domain,
  share: Share,
  donations: Donations,
};
const warm = (id) => PAGES[id]?.preload?.().catch(() => {});

// [id, label, icon, group, visibility]
const NAV = [
  ["overview", "Overview", LayoutGrid, "Main"],
  ["visitors", "Visitors", ChartNoAxesCombined, "Main", "founder"],
  ["editor", "Profile editor", PenLine, "Your page"],
  ["profiles", "Saved looks", GalleryVerticalEnd, "Your page"],
  ["badges", "Badges", Award, "Your page"],
  ["donations", "Donations", HandHeart, "Your page"],
  ["domain", "Your domain", Globe, "Domain"],
  ["share", "Share settings", Share2, "Domain"],
  ["leaderboard", "Leaderboard", Trophy, "Community"],
  ["explore", "Explore pages", Compass, "Community", "external"],
  ["settings", "Settings", Cog, "Account"],
  ["modview", "Modview", ShieldCheck, "Account", "staff"],
];
const MOBILE_NAV = ['overview', 'editor', 'profiles', 'settings'];
const TITLES = Object.fromEntries(NAV.map(([id, label]) => [id, label]));

function WorkspaceSearch({ open, setOpen, items }) {
  const [query, setQuery] = useState("");
  const nav = useNavigate();
  const results = items.filter((item) =>
    `${item.label} ${item.detail}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const choose = (item) => {
    setOpen(false);
    setQuery("");
    nav(item.to);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-xl gap-0 p-0 sm:p-0">
        <DialogTitle className="sr-only">Find a setting</DialogTitle>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-4 text-faint" aria-hidden="true" />
          <input
            autoFocus
            aria-label="Find a setting"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results[0]) choose(results[0]);
            }}
            placeholder="Find a setting: background, music, links…"
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-foreground outline-hidden"
          />
        </div>
        <div className="scroll-thin max-h-[60vh] overflow-auto p-2">
          {results.length ? (
            results.map((item) => (
              <button key={item.to + item.label} className="ws-search-result" onClick={() => choose(item)}>
                <item.Icon className="size-4 shrink-0 text-faint" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  {item.label}
                  <small>{item.detail}</small>
                </span>
              </button>
            ))
          ) : (
            <p className="p-8 text-center text-sm text-muted-foreground">Nothing matches. Try another word.</p>
          )}
        </div>
        <p className="border-t border-line px-4 py-2.5 text-xs text-faint">Enter opens the first result · Esc closes</p>
      </DialogContent>
    </Dialog>
  );
}

export default function Dashboard() {
  const { user, logout, isPreview } = useStore();
  const { staff } = useHelpAuth();
  const { pathname, search } = useLocation();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const current = pathname.split("/")[2] || "overview";
  const isFounder = user.role === "founder";
  const canModerate = Boolean(staff?.active) || isFounder;
  const items = useMemo(() => NAV.filter(([, , , , only]) => only !== "founder" || isFounder).filter(([, , , , only]) => only !== "staff" || canModerate), [isFounder, canModerate]);

  const railSections = useMemo(() => {
    const groups = [];
    for (const [id, label, Icon, group, only] of items) {
      let section = groups.find((g) => g.title === group);
      if (!section) groups.push((section = { title: group, items: [] }));
      section.items.push(only === "external"
        ? { id, label, Icon, to: "/explore", external: true, trailing: <ArrowUpRight className="size-4 text-faint" aria-hidden="true" /> }
        : { id, label, Icon, to: `/dashboard/${id}`, testid: `sidebar-${id}`, onWarm: () => warm(id) });
    }
    return groups;
  }, [items]);

  const searchItems = useMemo(() => [
    ...items.filter(([id]) => id !== "explore").map(([id, label, Icon]) => ({ label, detail: "Dashboard", to: `/dashboard/${id}`, Icon })),
    ...EDITOR_TABS.map(({ id, label, Icon }) => ({ label, detail: "Profile editor", to: `/dashboard/editor?tab=${id}`, Icon })),
    ...EDITOR_SEARCH.map(([to, label, detail]) => ({ label, detail, to, Icon: Sparkles })),
  ], [items]);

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
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-background/80 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className="ws-rail" data-open={open} data-testid="dashboard-sidebar">
        <div className="ws-rail-brand">
          <NavLink to="/" data-testid="sidebar-logo" aria-label="user.pet home">
            <Logo mark />
          </NavLink>
        </div>
        <nav className="ws-rail-nav" aria-label="Dashboard">
          <BranchedNav sections={railSections} onNavigate={() => setOpen(false)} />
        </nav>
        <div className="ws-rail-foot">
          <a
            href={`/${user.username}`}
            target="_blank"
            rel="noreferrer"
            className="ws-rail-item"
            data-testid="sidebar-view-page"
          >
            <span className="min-w-0 flex-1 truncate text-xs tabular-nums">user.pet/{user.username}</span>
            <ArrowUpRight className="text-faint" aria-hidden="true" />
          </a>
          <div className="ws-account" data-testid="sidebar-profile-box">
            <Avatar media={user.profile.media.avatar} name={user.username} size={32} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-foreground">{user.profile.displayName || user.username}</p>
              <p className="truncate text-xs tabular-nums text-faint">@{user.username}</p>
            </div>
            <button
              onClick={out}
              aria-label="Log out"
              data-testid="sidebar-logout"
              className="grid size-8 place-items-center rounded-md text-faint hover:bg-surface-raised hover:text-foreground"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      <header className="ws-topbar">
        <button
          className="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface-raised lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <p className="truncate text-sm text-foreground lg:hidden">{TITLES[current] || "Dashboard"}</p>
        <button className="ws-search" onClick={() => setSearchOpen(true)} data-testid="workspace-search">
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Find a setting</span>
          <kbd>Ctrl K</kbd>
        </button>
        {current === "editor" && <HistoryButtons />}
        <SaveStatus />
        <a
          href={`/${user.username}`}
          target="_blank"
          rel="noreferrer"
          className="hidden h-9 shrink-0 items-center gap-2 rounded-md border border-line-strong px-3 text-sm text-foreground hover:bg-surface-raised sm:inline-flex"
        >
          View page
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </a>
      </header>

      {isPreview && (
        <div className="ws-preview-banner">
          Design preview. Changes stay in this browser.
          <button
            className="underline underline-offset-2 hover:text-foreground"
            onClick={() => {
              localStorage.removeItem("upet-workspace-preview-v1");
              window.location.reload();
            }}
          >
            Reset demo
          </button>
        </div>
      )}

      <main className="ws-content">
        <Suspense fallback={<RouteLoading label="Opening this section…" />}>
          <Routes>
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<Overview />} />
            <Route path="editor" element={<Editor />} />
            <Route path="shop" element={<Navigate to="/dashboard/editor" replace />} />
            <Route path="premium" element={<Navigate to="/dashboard/editor" replace />} />
            <Route path="notifications/*" element={<Navigate to="/dashboard/overview" replace />} />
            <Route path="profiles" element={<Presets />} />
            <Route path="badges" element={<Badges />} />
            <Route path="domain" element={<Domain />} />
            <Route path="share" element={<Share />} />
            <Route path="donations" element={<Donations />} />
            <Route path="leaderboard" element={<Leaderboard />} />
            <Route path="settings" element={<Settings />} />
            <Route path="visitors" element={isFounder ? <VisitorAnalytics /> : <Navigate to="/dashboard/overview" replace />} />
            <Route path="modview/*" element={<Modview />} />
          </Routes>
        </Suspense>
      </main>

      <UnsavedBar />

      <nav className="ws-bottomnav" aria-label="Dashboard shortcuts">
        {MOBILE_NAV.map((id) => {
          const [, label, Icon] = NAV.find(([key]) => key === id);
          return (
            <NavLink key={id} to={`/dashboard/${id}`} className={({ isActive }) => (isActive ? "active" : "")}>
              <Icon aria-hidden="true" />
              {id === "editor" ? "Editor" : id === "profiles" ? "Looks" : label}
            </NavLink>
          );
        })}
      </nav>
      <WorkspaceSearch open={searchOpen} setOpen={setSearchOpen} items={searchItems} />
    </div>
  );
}

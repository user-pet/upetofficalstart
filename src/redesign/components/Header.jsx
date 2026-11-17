import { Link, NavLink, useNavigate } from "react-router-dom";
import { LayoutGrid, ArrowUpRight, LogOut, Menu } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { useStore } from "../lib/store";
import { Logo } from "./Logo";
import { Avatar } from "./ProfileBits";

// Section links point at the home page; Explore is its own route.
const LINKS = [
  ["Explore", "/explore"],
  ["How it works", "/#walkthrough"],
  ["Effects", "/#effects"],
  ["Pricing", "/#pricing"],
  ["FAQ", "/#faq"],
];

const AccountMenu = () => {
  const { user, logout } = useStore();
  const nav = useNavigate();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button data-testid="header-account-button" className="rounded-full ring-1 ring-line-strong hover:ring-foreground/50" aria-label="Your account">
          <Avatar media={user.profile.media.avatar} name={user.username} size={32} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate text-sm text-foreground">{user.profile.displayName || user.username}</span>
          <span className="block truncate text-xs text-faint">user.pet/{user.username}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem data-testid="menu-dashboard" onClick={() => nav("/dashboard")}><LayoutGrid />Dashboard</DropdownMenuItem>
        <DropdownMenuItem data-testid="menu-go-to-page" onClick={() => nav(`/${user.username}`)}><ArrowUpRight />Your page</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem data-testid="menu-logout" onClick={() => { logout(); nav("/"); }} className="text-danger focus:text-danger"><LogOut />Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

// On phones the section links live in a menu; Log in stays visible beside it.
const MobileMenu = ({ user }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" aria-label="Menu" data-testid="header-menu" className="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface-raised hover:text-foreground md:hidden">
        <Menu className="size-5" aria-hidden="true" />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-52">
      {LINKS.map(([label, to]) => (
        <DropdownMenuItem key={to} asChild>
          {to.startsWith("/#") ? <a href={to}>{label}</a> : <Link to={to}>{label}</Link>}
        </DropdownMenuItem>
      ))}
      {!user && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild><Link to="/login" data-testid="menu-login">Log in</Link></DropdownMenuItem>
        </>
      )}
    </DropdownMenuContent>
  </DropdownMenu>
);

export const Header = () => {
  const { user } = useStore();
  return (
    <header className="glass-bar sticky top-0 z-40 border-b border-line" data-testid="site-header">
      <div className="page flex h-header items-center gap-3 sm:gap-6">
        <Link to="/" data-testid="header-logo" aria-label="user.pet home"><Logo mark /></Link>
        <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map(([label, to]) =>
            to.startsWith("/#") ? (
              <a key={to} href={to} className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground">{label}</a>
            ) : (
              <NavLink key={to} to={to} data-testid={`nav-${label.toLowerCase()}`} className={({ isActive }) => `rounded-md px-3 py-2 text-sm hover:text-foreground ${isActive ? "text-foreground" : "text-muted-foreground"}`}>{label}</NavLink>
            ),
          )}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2 md:ml-0">
          {user ? (
            <>
              <Link to="/dashboard" className="hidden h-9 items-center rounded-md border border-line-strong px-3 text-sm text-foreground hover:bg-surface-raised sm:inline-flex">Dashboard</Link>
              <AccountMenu />
            </>
          ) : (
            <>
              <Link to="/login" data-testid="header-login-button" className="hidden h-9 items-center whitespace-nowrap rounded-md px-2.5 text-sm text-muted-foreground hover:text-foreground min-[360px]:inline-flex sm:px-3">Log in</Link>
              <Link to="/login?mode=signup" className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-md bg-primary px-3.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:px-4">Make yours</Link>
            </>
          )}
          <MobileMenu user={user} />
        </div>
      </div>
    </header>
  );
};

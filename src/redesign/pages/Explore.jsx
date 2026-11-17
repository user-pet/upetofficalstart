import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Eye, Music2, Link2, X } from "lucide-react";
import { useStore } from "../lib/store";
import { Avatar, BadgeIcon } from "../components/ProfileBits";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";

const FILTERS = [
  ["popular", "Most viewed"],
  ["verified", "Verified & Staff"],
  ["music", "With music"],
  ["az", "A–Z"],
];

export default function Explore() {
  const { db, refreshDirectory } = useStore();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    refreshDirectory().then(() => { if (active) setError(''); })
      .catch((reason) => { if (active) setError(reason?.message || 'Profiles could not load.'); });
    return () => { active = false; };
  }, [refreshDirectory]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("popular");
  const users = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = Object.values(db.users).filter((u) => {
      if (u.banned) return false;
      const haystack = `${u.username} ${u.profile.alias || ""} ${u.profile.displayName || ""} ${u.profile.bio || ""}`.toLowerCase();
      if (query && !haystack.includes(query)) return false;
      if (filter === "verified") {
        const badges = u.profile.badges || u.profile.shownBadges || [];
        return badges.some((b) => ["owner", "staff", "verified", "founder"].includes(b));
      }
      if (filter === "music") {
        return Boolean(u.profile.audio?.src || u.profile.audio?.embedUrl || u.profile.audio?.title);
      }
      return true;
    });
    if (filter === "az") {
      return list.sort((a, b) => (a.profile.displayName || a.username).localeCompare(b.profile.displayName || b.username));
    }
    return list.sort((a, b) => (b.profile.views || 0) - (a.profile.views || 0));
  }, [db, q, filter]);

  return (
    <section className="page" data-testid="explore-page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl">Explore</h1>
          <p className="mt-3 text-base text-muted-foreground">Pages people have made on user.pet. Open one to see it the way visitors do.</p>
        </div>
        <span className="text-sm tabular-nums text-faint">{users.length} {users.length === 1 ? "page" : "pages"}</span>
      </div>
      {error && <p role="alert" className="mt-5 rounded-lg border border-danger/40 bg-danger/10 p-4 text-sm text-danger">{error}</p>}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex h-10 w-full max-w-md items-center gap-2 rounded-md border border-line bg-surface-raised px-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input data-testid="explore-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search names and bios" className="min-w-0 flex-1 bg-transparent text-sm outline-hidden" />
          {q && (
            <button type="button" aria-label="Clear search" onClick={() => setQ("")} className="grid h-5 w-5 place-items-center rounded-full bg-surface-raised text-muted-foreground hover:text-foreground">
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList aria-label="Sort and filter">
            {FILTERS.map(([id, label]) => <TabsTrigger key={id} value={id} data-testid={`explore-filter-${id}`}>{label}</TabsTrigger>)}
          </TabsList>
        </Tabs>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {users.map((u, i) => {
          const hasAudio = Boolean(u.profile.audio?.src || u.profile.audio?.embedUrl || u.profile.audio?.title);
          const linkCount = (u.profile.links || []).filter((link) => link.kind !== "section" && !link.hidden).length;
          return (
            <div key={u.username}>
              <Link to={`/${u.username}`} data-testid={`explore-user-${u.username}`} className="panel group flex h-full flex-col justify-between gap-4 p-5 hover:border-line-strong">
                <div className="flex items-start gap-4">
                  <Avatar media={u.profile.media.avatar} name={u.username} size={56} decoration={u.profile.effects.decoration} hue={u.profile.effects.decoHue} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 truncate font-semibold">
                      <span className="truncate">{u.profile.displayName || u.username}</span>
                      {(u.profile.shownBadges || []).slice(0, 3).map((b) => <BadgeIcon key={b} id={b} size={11} />)}
                    </div>
                    <div className="truncate text-xs tabular-nums text-faint">user.pet/{u.username}</div>
                    {u.profile.bio && <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{u.profile.bio}</p>}
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-muted-foreground">
                  <div className="flex items-center gap-3">
                    {linkCount > 0 && <span className="inline-flex items-center gap-1"><Link2 className="h-3 w-3 text-faint" />{linkCount}</span>}
                    {hasAudio && <span className="inline-flex max-w-32 items-center gap-1 truncate"><Music2 className="h-3 w-3 shrink-0 text-faint" /><span className="truncate">{u.profile.audio?.title || "Audio"}</span></span>}
                  </div>
                  <span className="inline-flex items-center gap-1 tabular-nums"><Eye className="h-3.5 w-3.5 text-faint" />{u.profile.views}</span>
                </div>
              </Link>
            </div>
          );
        })}
        {!users.length && (
          <div className="panel col-span-full flex flex-col items-center justify-center gap-3 rounded-lg p-10 text-center text-sm text-muted-foreground" data-testid="explore-empty">
            <p className="text-foreground">{q || filter !== "popular" ? "Nothing matches that." : "No public pages to show yet."}</p>
            {(q || filter !== "popular") && <p>Try another name, or clear the filters.</p>}
            {(q || filter !== "popular") && (
              <button type="button" onClick={() => { setQ(""); setFilter("popular"); }} className="h-9 rounded-md border border-line-strong px-4 text-sm text-foreground hover:bg-surface-raised">
                Reset filters
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LAYOUTS } from "../../lib/effectRegistry";
import { liveCount, realLinks } from "../../lib/links";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { ArrowRight, Check, ChevronDown, Copy, Share2, ArrowUpRight, QrCode } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "../../components/ui/dialog";
import { useStore } from "../../lib/store";
import { Avatar } from "../../components/ProfileBits";
import { overviewSeries, chartGeometry } from "../../lib/overviewModel";
import { EDITOR_TABS } from "./editorTabs";

const number = new Intl.NumberFormat("en-GB");
const shortDate = (day) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
const today = () =>
  new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

function ActivityChart({ history, isPreview, state, onRetry }) {
  const [range, setRange] = useState(14);
  const [hover, setHover] = useState(null);
  const series = useMemo(() => overviewSeries(history, range), [history, range]);
  const { points, path, area } = useMemo(() => chartGeometry(series), [series]);
  const total = series.reduce((sum, row) => sum + row.views, 0);
  const active = points[hover ?? points.length - 1];
  const inspect = (event) => {
    const r = event.currentTarget.getBoundingClientRect();
    const i = Math.round(((((event.clientX - r.left) / r.width) * 700 - 20) / 660) * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  };
  return (
    <section className="panel p-5 sm:p-6" aria-labelledby="overview-activity-title" data-testid="overview-chart">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="overview-activity-title" className="font-display text-2xl">Page activity</h2>
          <p className="mt-1 text-sm text-muted-foreground">{isPreview ? "Sample data for this preview" : "Daily profile views"}</p>
        </div>
        <div className="flex gap-1 rounded-md border border-line p-0.5" role="group" aria-label="Activity period">
          {[7, 14, 30].map((days) => (
            <button
              key={days}
              aria-pressed={range === days}
              onClick={() => { setHover(null); setRange(days); }}
              className={`h-7 rounded-sm px-2.5 text-xs tabular-nums ${range === days ? "bg-surface-raised text-foreground" : "text-faint hover:text-foreground"}`}
            >
              {days}d
            </button>
          ))}
        </div>
      </div>
      <div className="mb-4 mt-6 flex items-end justify-between gap-4">
        <p className="flex items-baseline gap-3">
          <strong className="font-figure text-4xl font-normal">{number.format(total)}</strong>
          <span className="text-sm text-muted-foreground">views in {range} days</span>
        </p>
        <p className="text-right text-xs tabular-nums text-faint" role="status">
          {shortDate(active.day)}
          <span className="block text-foreground">{number.format(active.views)} views</span>
        </p>
      </div>
      {state === "error" ? (
        <div className="flex h-48 flex-col items-center justify-center gap-3 text-sm text-muted-foreground" role="alert">
          <p>Activity couldn't be refreshed.</p>
          <button onClick={onRetry} className="inline-flex items-center gap-2 text-foreground hover:text-primary">
            Try again <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : state === "loading" ? (
        <div className="grid h-48 place-items-center text-sm text-muted-foreground" role="status">Loading your activity…</div>
      ) : !total ? (
        <div className="flex h-48 flex-col items-center justify-center gap-1 text-center text-sm text-muted-foreground">
          <p className="text-foreground">No views in this period yet.</p>
          <p>Share your link and they'll show up here.</p>
        </div>
      ) : (
        <div
          className="h-48 rounded-md outline-offset-4"
          tabIndex={0}
          role="group"
          aria-label="Daily views chart. Use the left and right arrow keys to inspect a day."
          onKeyDown={(e) => {
            if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
            e.preventDefault();
            setHover((i) => Math.max(0, Math.min(points.length - 1, (i ?? points.length - 1) + (e.key === "ArrowLeft" ? -1 : 1))));
          }}
          onPointerMove={inspect}
          onPointerLeave={() => setHover(null)}
        >
          <svg viewBox="0 0 700 190" preserveAspectRatio="none" className="h-40 w-full overflow-visible" role="img" aria-label={`${number.format(total)} profile views in the last ${range} days`}>
            {[0, 1, 2, 3].map((i) => (
              <line key={i} x1="20" x2="680" y1={24 + i * 48} y2={24 + i * 48} className="stroke-line" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
            ))}
            <path d={area} className="fill-primary/10" />
            <path d={path} fill="none" className="stroke-primary" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <line x1={active.x} x2={active.x} y1="16" y2="177" className="stroke-line-strong" vectorEffect="non-scaling-stroke" />
            <circle cx={active.x} cy={active.y} r="4" className="fill-foreground stroke-background" strokeWidth="3" />
          </svg>
          <div className="flex justify-between px-2 pt-2 text-xs tabular-nums text-faint">
            <span>{shortDate(series[0].day)}</span>
            <span>{shortDate(series[Math.floor(range / 2)].day)}</span>
            <span>{shortDate(series.at(-1).day)}</span>
          </div>
        </div>
      )}
      <details className="mt-5 border-t border-line pt-4">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          Daily totals <ChevronDown className="size-4" aria-hidden="true" />
        </summary>
        <div className="scroll-thin mt-3 max-h-48 overflow-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Daily profile views</caption>
            <thead><tr><th className="py-2 text-left font-normal text-faint">Date</th><th className="py-2 text-left font-normal text-faint">Views</th></tr></thead>
            <tbody>
              {series.map((row) => (
                <tr key={row.day} className="border-t border-line"><td className="py-2 text-xs tabular-nums">{shortDate(row.day)}</td><td className="py-2 text-xs tabular-nums">{number.format(row.views)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

// The QR code for your page, drawn as SVG; the library loads only when opened.
function QrDialog({ url, open, onOpenChange }) {
  const [qr, setQr] = useState(null);
  useEffect(() => {
    if (!open || qr) return;
    import("qrcode-generator").then(({ default: qrcode }) => {
      const code = qrcode(0, "M");
      code.addData(url);
      code.make();
      const count = code.getModuleCount();
      let path = "";
      for (let row = 0; row < count; row += 1) for (let col = 0; col < count; col += 1) if (code.isDark(row, col)) path += `M${col} ${row}h1v1h-1z`;
      setQr({ count, path });
    }).catch(() => {});
  }, [open, qr, url]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xs text-center">
        <DialogTitle className="font-display text-xl">Your QR code</DialogTitle>
        <div className="mx-auto grid aspect-square w-full max-w-[14rem] place-items-center rounded-md bg-foreground p-3" data-testid="overview-qr-code">
          {qr ? <svg viewBox={`0 0 ${qr.count} ${qr.count}`} className="size-full" shapeRendering="crispEdges" role="img" aria-label="QR code for your page"><path d={qr.path} className="fill-background" /></svg> : <span className="text-xs text-background">Drawing…</span>}
        </div>
        <p className="text-sm text-muted-foreground">Print it, put it on a sticker, or screenshot it for a story.</p>
      </DialogContent>
    </Dialog>
  );
}

// Where visitors came from and what they clicked, from the latest visits.
function ClickStats({ analytics, links }) {
  const label = (id) => links.find((link) => link.id === id)?.label || "A removed link";
  const top = (map = {}) => Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topLinks = top(analytics?.byLink);
  const sources = top(analytics?.byReferrer);
  const devices = Object.entries(analytics?.byDevice || {});
  const deviceTotal = devices.reduce((sum, [, n]) => sum + n, 0);
  const Bar = ({ name, value, max }) => (
    <li className="text-sm">
      <div className="flex items-baseline justify-between gap-3"><span className="min-w-0 truncate text-foreground">{name}</span><span className="tabular-nums text-faint">{value}</span></div>
      <div className="mt-1 h-1.5 rounded-full bg-surface-raised"><div className="h-full rounded-full bg-primary" style={{ width: `${max ? Math.max(4, (value / max) * 100) : 0}%` }} /></div>
    </li>
  );
  return (
    <section className="panel p-5 sm:p-6" data-testid="overview-clicks" aria-labelledby="clicks-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="clicks-title" className="font-display text-2xl">Clicks and visitors</h2>
          <p className="mt-1 text-sm text-muted-foreground">From your latest {analytics?.sampleLimit || 40} visits and clicks.</p>
        </div>
        {analytics && <p className="text-right"><span className="font-figure text-3xl text-foreground">{number.format(analytics.clicks || 0)}</span><span className="block text-xs text-faint">clicks · {analytics.clickRate || 0}% of views</span></p>}
      </div>
      {!analytics ? (
        <p className="mt-6 text-sm text-muted-foreground">Stats show up once your page has had visitors.</p>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <div><h3 className="label mb-3">Top links</h3>{topLinks.length ? <ul className="space-y-3">{topLinks.map(([id, n]) => <Bar key={id} name={label(id)} value={n} max={topLinks[0][1]} />)}</ul> : <p className="text-sm text-faint">No clicks yet.</p>}</div>
          <div><h3 className="label mb-3">Where they came from</h3>{sources.length ? <ul className="space-y-3">{sources.map(([site, n]) => <Bar key={site} name={site === "direct" ? "Direct or app" : site} value={n} max={sources[0][1]} />)}</ul> : <p className="text-sm text-faint">No visits yet.</p>}</div>
          <div><h3 className="label mb-3">Devices</h3>{deviceTotal ? <ul className="space-y-3">{devices.map(([device, n]) => <Bar key={device} name={device === "mobile" ? "Phone" : "Computer"} value={n} max={deviceTotal} />)}</ul> : <p className="text-sm text-faint">No visits yet.</p>}</div>
        </div>
      )}
    </section>
  );
}

export default function Overview() {
  const { user, refreshProfileAnalytics, isPreview, profileAnalytics } = useStore();
  const p = user.profile;
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [analyticsState, setAnalyticsState] = useState("loading");
  const active = useRef(true);
  const copyTimer = useRef(null);

  const refresh = useCallback(async () => {
    setAnalyticsState("loading");
    try {
      await refreshProfileAnalytics();
      if (active.current) setAnalyticsState("ready");
    } catch {
      if (active.current) setAnalyticsState("error");
    }
  }, [refreshProfileAnalytics]);
  useEffect(() => {
    active.current = true;
    refresh();
    return () => {
      active.current = false;
      clearTimeout(copyTimer.current);
    };
  }, [refresh]);

  const url = `${window.location.origin}/${user.username}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error("Your browser couldn't copy the link.");
    }
  };
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: p.displayName || user.username, text: p.bio, url });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    await copy();
  };

  const joined = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(new Date(Number(user.createdAt) || Date.now()));
  const plan = (p.badges || []).includes("premium") ? "Premium" : "Free";
  const stats = [
    ["views", "Total views", number.format(Number(p.views) || 0)],
    ["links", "Links live", number.format(liveCount(p.links))],
    ["badges", "Badges", number.format((p.badges || []).length)],
    ["plan", "Plan", plan],
  ];

  const tasks = [
    { title: "Add a profile picture", done: !!p.media.avatar.src, to: "/dashboard/editor?tab=media" },
    { title: "Write your bio", done: !!p.bio, to: "/dashboard/editor?tab=media" },
    { title: "Add three links", done: realLinks(p.links).length >= 3, to: "/dashboard/editor?tab=links" },
    { title: "Pick your fonts", done: !!(p.card.font || p.card.nameFont), to: "/dashboard/editor?tab=fonts" },
    { title: "Pick a background", done: p.effects.background !== "none" || !!p.media.background.src, to: "/dashboard/editor?tab=background" },
    { title: "Add a song", done: !!(p.audio.src || p.audio.embedUrl), to: "/dashboard/editor?tab=audio" },
    { title: "Add tiles beside your card", done: p.card.layout === "duo" && (p.tiles || []).length > 0, to: "/dashboard/editor?tab=tiles" },
    { title: "Add a page", done: (p.pages || []).length > 0, to: "/dashboard/editor?tab=pages" },
    { title: "Connect Discord", done: !!user.connections?.discord, to: "/dashboard/settings" },
  ];
  const left = tasks.filter((t) => !t.done).length;
  const shownTasks = showAll ? tasks : [...tasks.filter((t) => !t.done), ...tasks.filter((t) => t.done)].slice(0, 4);

  const quick = EDITOR_TABS.filter(({ id }) => ["media", "links", "card", "tiles", "pages", "fonts"].includes(id));
  const quickDetail = {
    media: p.media.avatar.src ? "Picture set" : "No picture yet",
    links: `${liveCount(p.links)} live`,
    card: `${LAYOUTS.find((layout) => layout.id === p.card.layout)?.name || "Duo"} layout`,
    tiles: (p.tiles || []).length ? `${p.tiles.length} tiles` : "Automatic",
    pages: (p.pages || []).length ? `${p.pages.length} ${p.pages.length === 1 ? "page" : "pages"}` : "None yet",
    fonts: p.card.nameFont || p.card.font ? "Custom type" : "Original type",
  };
  const doneCount = tasks.length - left;

  return (
    <div data-testid="overview-page" className="ws-page space-y-6">
      <header>
        <p className="label mb-3">{today()}</p>
        <h1 className="font-display text-4xl sm:text-5xl">Overview</h1>
        <p className="mt-3 text-base text-muted-foreground">Your page at a glance, and how it did lately.</p>
      </header>

      <section className="panel overflow-hidden" aria-label="Your page">
        <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="min-w-0">
            <p className="label flex items-center gap-2 text-success">
              <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
              Your page is live
            </p>
            <p className="mt-4 break-all font-display text-4xl sm:text-5xl" data-testid="overview-url">
              <span className="text-faint">user.pet/</span>
              {user.username}
            </p>
            {/^[a-z0-9-]+$/.test(user.username) && <p className="mt-2 text-sm tabular-nums text-faint">Also at {user.username}.user.pet</p>}
            <div className="mt-6 flex flex-wrap gap-2">
              <button onClick={copy} data-testid="overview-copy-link" className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? "Copied" : "Copy link"}
              </button>
              <button onClick={share} data-testid="overview-share-btn" className="inline-flex h-10 items-center gap-2 rounded-md border border-line-strong px-4 text-sm text-foreground hover:bg-surface-raised">
                <Share2 className="size-4" aria-hidden="true" />
                Share
              </button>
              <button onClick={() => setQrOpen(true)} data-testid="overview-qr" className="inline-flex h-10 items-center gap-2 rounded-md border border-line-strong px-4 text-sm text-foreground hover:bg-surface-raised">
                <QrCode className="size-4" aria-hidden="true" />
                QR code
              </button>
              <Link to="/dashboard/editor" data-testid="overview-edit-profile" className="inline-flex h-10 items-center gap-2 rounded-md px-3 text-sm text-muted-foreground hover:text-foreground">
                Edit page <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <Link to="/dashboard/editor?tab=media" className="glass block w-full rounded-lg p-5 hover:border-line-strong lg:w-72" data-testid="overview-profile-summary">
            <div className="flex items-center gap-3">
              <Avatar media={p.media.avatar} name={user.username} size={48} />
              <div className="min-w-0">
                <p className="truncate text-base text-foreground" data-testid="overview-owner-name">{p.displayName || user.username}</p>
                <p className="truncate text-xs tabular-nums text-faint">@{user.username}</p>
              </div>
            </div>
            <p className="mt-4 line-clamp-2 text-sm text-muted-foreground" data-testid="overview-bio-summary">{p.bio || "No bio yet."}</p>
            <p className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs tabular-nums text-faint">
              <span>Joined {joined}</span>
              <span>{LAYOUTS.find((layout) => layout.id === p.card.layout)?.name || "Duo"} · {(p.tiles || []).length} tiles · {(p.pages || []).length} pages</span>
            </p>
          </Link>
        </div>
        <dl className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
          {stats.map(([id, label, value], i) => (
            <div key={id} data-testid={`stat-${id}`} className={`p-5 sm:p-6 ${i % 2 ? "border-l border-line" : ""} ${i > 1 ? "border-t border-line sm:border-t-0" : ""} ${i === 2 ? "sm:border-l" : ""}`}>
              <dt className="label">{label}</dt>
              <dd className="mt-2 font-figure text-3xl text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <ActivityChart history={p.viewHistory} isPreview={isPreview} state={analyticsState} onRetry={refresh} />

      <ClickStats analytics={profileAnalytics} links={p.links} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel p-5 sm:p-6" data-testid="overview-suggestions" aria-labelledby="setup-title">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="setup-title" className="font-display text-2xl">Profile setup</h2>
              <p className="mt-1 text-sm text-muted-foreground">A few things that make a page feel finished.</p>
            </div>
            <span className="shrink-0 rounded-sm border border-line px-2 py-1 text-xs tabular-nums text-muted-foreground">{left ? `${left} left` : "Done"}</span>
          </div>
          <div className="mt-4 flex gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={tasks.length} aria-valuenow={doneCount} aria-label="Setup progress">
            {tasks.map((task) => <span key={task.title} className={`h-1.5 flex-1 rounded-full ${task.done ? "bg-primary" : "bg-surface-raised"}`} />)}
          </div>
          <ul className="mt-5 divide-y divide-line border-y border-line" data-testid="overview-checklist">
            {shownTasks.map((task) => (
              <li key={task.title}>
                <Link to={task.to} data-testid={`suggestion-${tasks.indexOf(task)}`} className="group flex items-center gap-3 py-3 text-sm">
                  <span className={`grid size-5 shrink-0 place-items-center rounded-full border ${task.done ? "border-success bg-success/15 text-success" : "border-line-strong"}`}>
                    {task.done && <Check className="size-3" aria-hidden="true" />}
                  </span>
                  <span className={`flex-1 ${task.done ? "text-faint line-through" : "text-foreground"}`}>{task.title}</span>
                  {!task.done && <ArrowRight className="size-4 text-faint group-hover:text-foreground" aria-hidden="true" />}
                </Link>
              </li>
            ))}
          </ul>
          <button onClick={() => setShowAll((v) => !v)} className="mt-3 text-sm text-muted-foreground hover:text-foreground">
            {showAll ? "Show less" : `Show all ${tasks.length}`}
          </button>
        </section>

        <section className="panel p-5 sm:p-6" aria-labelledby="quick-title">
          <h2 id="quick-title" className="font-display text-2xl">Quick actions</h2>
          <p className="mt-1 text-sm text-muted-foreground">Jump straight to a part of your page.</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {quick.map(({ id, label, Icon }) => (
              <Link key={id} to={`/dashboard/editor?tab=${id}`} data-testid={`overview-studio-${id}`} className="group flex items-center gap-3 rounded-md border border-line p-3 hover:border-line-strong hover:bg-surface-raised">
                <span className="grid size-9 shrink-0 place-items-center rounded-md bg-surface-raised text-muted-foreground group-hover:text-foreground">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-foreground">{label}</span>
                  <span className="block truncate text-xs text-faint">{quickDetail[id]}</span>
                </span>
              </Link>
            ))}
          </div>
          <a href={`/${user.username}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            Open your page <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </section>
      </div>
      <QrDialog url={url} open={qrOpen} onOpenChange={setQrOpen} />
    </div>
  );
}

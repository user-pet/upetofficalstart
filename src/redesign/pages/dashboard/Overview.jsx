import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  ImagePlus,
  Link2,
  Music2,
  Palette,
  Share2,
  SlidersHorizontal,
} from "lucide-react";
import { useStore, fileToDataUrl } from "../../lib/store";
import { Avatar, BadgeIcon } from "../../components/ProfileBits";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "../../components/ui/dialog";
import { Field, inputCls, btnCls, ghostCls } from "../../components/Controls";
import { overviewSeries, chartGeometry } from "../../lib/overviewModel";
import { BACKGROUNDS, effectLabel } from "../../lib/effectRegistry";

const number = new Intl.NumberFormat("en-GB");
const shortDate = (day) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`));

function Count({ value }) {
  return <span>{number.format(value)}</span>;
}

function ActivityChart({ history, isPreview, state, onRetry }) {
  const [range, setRange] = useState(14),
    [hover, setHover] = useState(null);
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, "");
  const series = useMemo(
    () => overviewSeries(history, range),
    [history, range],
  );
  const { points, path, area } = useMemo(() => chartGeometry(series), [series]);
  const total = series.reduce((sum, row) => sum + row.views, 0),
    active = points[hover ?? points.length - 1];
  const changeRange = (value) => {
    setHover(null);
    setRange(value);
  };
  const inspect = (event) => {
    const r = event.currentTarget.getBoundingClientRect();
    setHover(
      Math.max(
        0,
        Math.min(
          points.length - 1,
          Math.round(
            ((((event.clientX - r.left) / r.width) * 700 - 20) / 660) *
              (points.length - 1),
          ),
        ),
      ),
    );
  };
  return (
    <section
      className="min-w-0"
      aria-labelledby="overview-activity-title"
      data-testid="overview-chart"
    >
      <div className="flex items-start justify-between gap-4 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_p]:mt-2 [&_p]:text-[13px] [&_p]:text-zinc-500">
        <div>
          <h2 id="overview-activity-title">Page activity</h2>
          <p>
            {isPreview ? "Sample data for this preview" : "Daily profile views"}
          </p>
        </div>
        <div
          className="flex shrink-0 gap-1 rounded-full border border-white/10 p-1 [&_button]:rounded-full [&_button]:px-3 [&_button]:py-2 [&_button]:text-xs [&_button]:text-zinc-500 [&_button[aria-pressed=true]]:bg-white [&_button[aria-pressed=true]]:text-black"
          role="group"
          aria-label="Activity period"
        >
          {[7, 14, 30].map((days) => (
            <button
              key={days}
              aria-pressed={range === days}
              onClick={() => changeRange(days)}
            >
              {days}d
            </button>
          ))}
        </div>
      </div>
      <div className="ov-chart-summary mb-5 mt-8 flex items-end justify-between gap-4 [&>div]:flex [&>div]:items-baseline [&>div]:gap-3 [&_strong]:font-display [&_strong]:text-4xl [&_strong]:font-semibold [&_strong]:tracking-tight [&>div>span]:text-xs [&>div>span]:text-zinc-500">
        <div>
          <strong>
            <Count value={total} />
          </strong>
          <span>views in {range} days</span>
        </div>
        <span
          className="ov-chart-readout flex flex-col items-end gap-1 text-xs tabular-nums text-zinc-500 [&_b]:font-normal [&_b]:text-zinc-300"
          role="status"
        >
          {shortDate(active.day)}
          <b>{number.format(active.views)} views</b>
        </span>
      </div>
      {state === "error" ? (
        <div
          className="flex h-56 flex-col items-center justify-center gap-3 text-center text-sm text-zinc-500 [&_button]:flex [&_button]:items-center [&_button]:gap-2 [&_button]:text-zinc-200"
          role="alert"
        >
          <p>Activity couldn’t be refreshed.</p>
          <button onClick={onRetry}>
            Try again <ArrowRight size={13} />
          </button>
        </div>
      ) : state === "loading" ? (
        <div
          className="flex h-56 flex-col items-center justify-center gap-3 text-center text-sm text-zinc-500 [&_button]:flex [&_button]:items-center [&_button]:gap-2 [&_button]:text-zinc-200"
          role="status"
        >
          Loading your activity…
        </div>
      ) : !total ? (
        <div className="flex h-56 flex-col items-center justify-center gap-3 text-center text-sm text-zinc-500 [&_button]:flex [&_button]:items-center [&_button]:gap-2 [&_button]:text-zinc-200">
          <span className="mb-3 w-3/4 border-t border-dashed border-white/10" />
          <p>No activity in this period.</p>
          <span>Share your profile to start collecting views.</span>
        </div>
      ) : (
        <div
          className="ov-chart h-56 rounded-lg pt-2 outline-offset-4 [&_svg]:h-44 [&_svg]:w-full [&_svg]:overflow-visible"
          tabIndex={0}
          role="group"
          aria-label="Daily views chart. Use left and right arrow keys to inspect a day."
          onKeyDown={(e) => {
            if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
              e.preventDefault();
              setHover((i) =>
                Math.max(
                  0,
                  Math.min(
                    points.length - 1,
                    (i ?? points.length - 1) + (e.key === "ArrowLeft" ? -1 : 1),
                  ),
                ),
              );
            }
          }}
          onPointerMove={inspect}
          onPointerLeave={() => setHover(null)}
        >
          <svg
            viewBox="0 0 700 190"
            preserveAspectRatio="none"
            role="img"
            aria-label={`${number.format(total)} profile views in the last ${range} days`}
          >
            <defs>
              <linearGradient id={`activity-${id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#dedee0" stopOpacity=".16" />
                <stop offset="100%" stopColor="#dedee0" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3].map((i) => (
              <line
                key={i}
                x1="20"
                x2="680"
                y1={24 + i * 48}
                y2={24 + i * 48}
                stroke="#ffffff0a"
                strokeDasharray="3 5"
              />
            ))}
            <motion.path
              key={`area-${range}`}
              d={area}
              fill={`url(#activity-${id})`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduce ? 0 : 0.7 }}
            />
            <motion.path
              key={`line-${range}`}
              d={path}
              fill="none"
              stroke="#dedee0"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: reduce ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{
                duration: reduce ? 0 : 1.1,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
            <line
              x1={active.x}
              x2={active.x}
              y1="16"
              y2="177"
              stroke="#ffffff18"
            />
            <circle
              cx={active.x}
              cy={active.y}
              r="4"
              fill="#eeeeef"
              stroke="#111416"
              strokeWidth="3"
            />
          </svg>
          <div className="flex justify-between px-2 pt-5 text-[11px] tabular-nums text-zinc-600">
            <span>{shortDate(series[0].day)}</span>
            <span>{shortDate(series[Math.floor(range / 2)].day)}</span>
            <span>{shortDate(series.at(-1).day)}</span>
          </div>
        </div>
      )}
      <details className="ov-chart-data mt-5 border-t border-white/10 pt-4 [&_summary]:flex [&_summary]:cursor-pointer [&_summary]:list-none [&_summary]:items-center [&_summary]:gap-2 [&_summary]:text-xs [&_summary]:text-zinc-500">
        <summary>
          Daily totals <ChevronDown size={11} />
        </summary>
        <div className="ov-chart-table mt-4 max-h-48 overflow-auto [&_table]:w-full [&_table]:text-xs [&_td]:border-b [&_td]:border-white/[.06] [&_td]:py-2.5 [&_td]:tabular-nums [&_th]:py-2 [&_th]:text-left [&_th]:font-normal [&_th]:text-zinc-500">
          <table>
            <caption className="sr-only">Daily profile views</caption>
            <thead>
              <tr>
                <th>Date</th>
                <th>Views</th>
              </tr>
            </thead>
            <tbody>
              {series.map((row) => (
                <tr key={row.day}>
                  <td>{shortDate(row.day)}</td>
                  <td>{number.format(row.views)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

export default function Overview() {
  const {
    user,
    setProfile,
    updateProfile,
    refreshProfileAnalytics,
    isPreview,
    saveState,
  } = useStore();
  const nav = useNavigate(),
    file = useRef(null);
  const p = user.profile;
  const reduce = useReducedMotion();
  const [detailsOpen, setDetailsOpen] = useState(false),
    [copied, setCopied] = useState(false),
    [showAll, setShowAll] = useState(false),
    [analyticsState, setAnalyticsState] = useState("loading");
  const active = useRef(true),
    copyTimer = useRef(null);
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
      toast.error("Your browser couldn’t copy the link.");
    }
  };
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: p.displayName || user.username,
          text: p.bio,
          url,
        });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    await copy();
  };
  const createdAt = Number(user.createdAt) || Date.now(),
    days = Math.max(1, Math.floor((Date.now() - createdAt) / 86400000));
  const tasks = [
    {
      title: "Add a profile picture",
      hint: "Upload an image or video.",
      done: !!p.media.avatar.src,
      to: "editor?tab=media",
    },
    {
      title: "Write a short bio",
      hint: "Add a few words about yourself.",
      done: !!p.bio,
      to: "editor?tab=card",
    },
    {
      title: "Add your first link",
      hint: "Add a website or social account.",
      done: p.links.length > 0,
      to: "editor?tab=links",
    },
    {
      title: "Choose a background",
      hint: "Choose a colour, image or effect.",
      done: p.effects.background !== "none" || !!p.media.background.src,
      to: "editor?tab=effects",
    },
    {
      title: "Add a soundtrack",
      hint: "Upload music or add a player.",
      done: !!(p.audio.src || p.audio.embedUrl),
      to: "editor?tab=audio",
    },
    {
      title: "Pick an avatar decoration",
      hint: "Choose a frame for your avatar.",
      done: !!p.effects.decoration,
      to: "editor?tab=effects",
    },
    {
      title: "Try a widget",
      hint: "Add a Discord or TikTok widget.",
      done: p.widgets.discord.enabled || p.widgets.tiktok.enabled,
      to: "editor?tab=links",
    },
    {
      title: "Connect Discord",
      hint: "Link your Discord account.",
      done: !!user.connections?.discord,
      to: "settings",
    },
  ];
  const completed = tasks.filter((t) => t.done).length;
  const shownTasks = showAll
    ? tasks
    : [...tasks.filter((t) => !t.done), ...tasks.filter((t) => t.done)].slice(
        0,
        3,
      );
  const upload = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const src = await fileToDataUrl(f, 400, "avatar");
      updateProfile({
        "media.avatar.src": src,
        "media.avatar.type": f.type.startsWith("video/") ? "video" : "image",
      });
      toast.success("Profile picture updated.");
    } catch (error) {
      toast.error(error?.message || "Could not upload that picture.");
    } finally {
      e.target.value = "";
    }
  };
  const reveal = {
    initial: reduce ? false : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  };
  return (
    <div data-testid="overview-page" className="mx-auto max-w-[1440px]">
      <motion.header
        {...reveal}
        className="mb-8 flex items-end justify-between gap-5 md:mb-10"
      >
        <div>
          <p className="mb-3 text-[13px] text-zinc-500">
            {new Intl.DateTimeFormat("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              timeZone: "Europe/London",
            }).format(new Date())}
          </p>
          <h1 className="font-display text-4xl font-semibold tracking-[-.05em] sm:text-[56px] sm:leading-[1.05]">
            Account overview
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-zinc-500">
            Your page, your activity, and what to work on next.
          </p>
        </div>
        <button
          className={ghostCls + " hidden sm:inline-flex"}
          onClick={() => setDetailsOpen(true)}
        >
          <SlidersHorizontal size={14} />
          Edit details
        </button>
      </motion.header>
      <motion.section
        {...reveal}
        className="overflow-hidden rounded-[24px] border border-white/10 bg-[#111113]"
        aria-label="Your page"
      >
        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.3fr_1fr] lg:gap-12 lg:p-10">
          <div className="flex min-w-0 flex-col justify-center">
            <p className="flex items-center gap-2 text-xs text-zinc-400">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              {isPreview ? "Your preview page" : "Your page is live"}
            </p>
            <h2 className="my-6 break-words font-display text-[clamp(30px,3.6vw,56px)] font-semibold leading-[1.12] tracking-[-.055em]">
              <span className="text-zinc-600">user.pet/</span>
              {user.username}
            </h2>
            <p
              data-testid="overview-bio-summary"
              className="max-w-lg text-sm leading-7 text-zinc-400"
            >
              {p.bio || "Add a short bio to introduce yourself."}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <button
                className={btnCls}
                onClick={copy}
                data-testid="overview-copy-link"
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                <span role="status">{copied ? "Copied" : "Copy link"}</span>
              </button>
              <button
                className={ghostCls}
                onClick={share}
                data-testid="overview-share-btn"
              >
                <Share2 size={15} />
                Share
              </button>
              <button
                className="ml-1 inline-flex items-center gap-2 px-2 py-2 text-[13px] text-zinc-400 hover:text-white"
                onClick={() => nav("/dashboard/editor")}
                data-testid="overview-edit-profile"
              >
                Edit profile
                <ArrowUpRight size={14} />
              </button>
            </div>
          </div>
          <button
            onClick={() => nav(`/${user.username}`)}
            aria-label="Open your profile"
            data-testid="overview-profile-summary"
            className="group flex min-w-0 flex-col justify-between rounded-[20px] border border-white/10 bg-[#18181b] p-6 text-left sm:p-7"
          >
            <div className="mb-7 hidden items-center justify-between sm:flex">
              <span className="text-xs font-medium tracking-wide text-zinc-500">
                user.pet
              </span>
              <ArrowUpRight className="size-4 text-zinc-500 group-hover:text-white" />
            </div>
            <div className="flex items-center gap-4">
              <Avatar
                media={p.media.avatar}
                name={p.username}
                size={60}
                shape={p.card.avatarShape}
                decoration={p.effects.decoration}
                hue={p.effects.decoHue}
                decoSize={p.effects.decoSize}
              />
              <div className="min-w-0">
                <h3
                  data-testid="overview-owner-name"
                  className="truncate font-display text-xl font-semibold tracking-tight"
                >
                  {p.displayName || user.username}
                </h3>
                <p className="mt-1 text-[13px] text-zinc-500">
                  @{user.username}
                </p>
              </div>
            </div>
            <div className="mt-7 hidden items-center justify-between border-t border-white/10 pt-4 sm:flex">
              <span className="text-xs text-zinc-500">
                {days} days on user.pet
              </span>
              <span className="flex gap-1">
                {p.shownBadges
                  .filter((b) => p.badges.includes(b))
                  .slice(0, 3)
                  .map((id) => (
                    <BadgeIcon key={id} id={id} size={12} />
                  ))}
              </span>
            </div>
          </button>
        </div>
        <div className="grid grid-cols-2 divide-x divide-white/[.07] border-t border-white/[.07] sm:grid-cols-4">
          {[
            ["Total views", p.views, "profile-views"],
            ["Links live", p.links.length, "links"],
            ["Badges", p.badges.length, "badges"],
            ["Days active", days, "days-active"],
          ].map(([label, value, id]) => (
            <div
              key={id}
              data-testid={`stat-${id}`}
              className="border-b border-white/[.05] px-6 py-6 sm:border-b-0 lg:px-10"
            >
              <p className="text-xs text-zinc-500">{label}</p>
              <strong className="mt-2 block font-display text-[30px] font-semibold tracking-[-.04em] tabular-nums">
                <Count value={Number(value) || 0} />
              </strong>
            </div>
          ))}
        </div>
      </motion.section>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1.45fr_1fr] lg:gap-12">
        <ActivityChart
          history={p.viewHistory || []}
          isPreview={isPreview}
          state={analyticsState}
          onRetry={refresh}
        />
        <section
          data-testid="overview-suggestions"
          aria-labelledby="overview-setup-title"
          className="min-w-0"
        >
          <div className="mb-6 flex items-start justify-between gap-5">
            <div>
              <h2
                id="overview-setup-title"
                className="font-display text-xl font-semibold tracking-tight"
              >
                Profile setup
              </h2>
              <p className="mt-2 text-[13px] text-zinc-500">
                {completed === tasks.length
                  ? "Your profile is ready."
                  : `${tasks.length - completed} steps left to complete your page.`}
              </p>
            </div>
            <span className="rounded-full border border-white/10 px-3 py-1.5 text-xs tabular-nums text-zinc-400">
              {completed}/{tasks.length}
            </span>
          </div>
          <div
            data-testid="overview-checklist"
            className="divide-y divide-white/[.07] border-y border-white/[.07]"
          >
            {shownTasks.map((task) => (
              <button
                key={task.title}
                data-testid={`suggestion-${tasks.indexOf(task)}`}
                onClick={() => nav(`/dashboard/${task.to}`)}
                className="group flex w-full items-center gap-3.5 py-5 text-left"
              >
                <span
                  className={`grid size-5 shrink-0 place-items-center rounded-full border ${task.done ? "border-white/20 bg-white/10 text-white" : "border-white/20 text-transparent"}`}
                >
                  <Check size={11} />
                </span>
                <span className="min-w-0 flex-1">
                  <strong
                    className={`block text-[13px] font-medium ${task.done ? "text-zinc-500" : "text-zinc-200"}`}
                  >
                    {task.title}
                  </strong>
                  <small className="mt-1.5 block text-xs leading-relaxed text-zinc-500">
                    {task.hint}
                  </small>
                </span>
                <ArrowUpRight
                  size={14}
                  className="text-zinc-600 group-hover:text-white"
                />
              </button>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between">
            <button
              className="flex items-center gap-2 text-xs text-zinc-500 hover:text-white"
              onClick={() => setShowAll((v) => !v)}
              aria-expanded={showAll}
            >
              {showAll ? "Show less" : "View full checklist"}
              <ChevronDown size={13} />
            </button>
            <button
              className="text-xs text-zinc-400 hover:text-white"
              onClick={() => setDetailsOpen(true)}
            >
              Edit your details
              <ArrowUpRight className="ml-1 inline size-3" />
            </button>
          </div>
        </section>
      </div>
      <section
        className="mt-10 border-t border-white/10 pt-8"
        aria-labelledby="overview-studio-title"
      >
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2
              id="overview-studio-title"
              className="font-display text-xl font-semibold tracking-tight"
            >
              Quick actions
            </h2>
            <p className="mt-2 text-[13px] text-zinc-500">
              Jump to the part you want to change.
            </p>
          </div>
          <button
            className="flex items-center gap-2 text-xs text-zinc-400 hover:text-white"
            onClick={() => nav("/dashboard/profiles")}
          >
            Saved looks
            <ArrowUpRight size={13} />
          </button>
        </div>
        <div className="grid divide-y divide-white/10 rounded-2xl border border-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            {
              id: "card",
              title: "Appearance",
              detail: `${effectLabel(BACKGROUNDS, p.effects.background)} · ${p.card.material || "glass"}`,
              Icon: Palette,
            },
            {
              id: "links",
              title: "Links & socials",
              detail: `${p.links.length} links on your page`,
              Icon: Link2,
            },
            {
              id: "audio",
              title: "Music & lyrics",
              detail: p.audio.title || "Add your first track",
              Icon: Music2,
            },
          ].map(({ id, title, detail, Icon }) => (
            <button
              key={id}
              data-testid={`overview-studio-${id}`}
              onClick={() => nav(`/dashboard/editor?tab=${id}`)}
              className="group flex items-center gap-4 px-6 py-6 text-left hover:bg-white/[.025]"
            >
              <Icon size={19} className="shrink-0 text-zinc-500" />
              <span className="min-w-0 flex-1">
                <strong className="block text-sm font-medium">{title}</strong>
                <span className="mt-1.5 block truncate text-xs text-zinc-500">
                  {detail}
                </span>
              </span>
              <ArrowUpRight
                size={15}
                className="shrink-0 text-zinc-600 group-hover:text-white"
              />
            </button>
          ))}
        </div>
      </section>
      <footer className="mt-8 flex items-center justify-between text-xs text-zinc-600">
        <span>
          {isPreview
            ? "Design preview · Saved on this device"
            : saveState === "saving"
              ? "Saving changes…"
              : saveState === "error"
                ? "Could not save your latest changes"
                : "Your changes save automatically"}
        </span>
        <a
          className="flex items-center gap-2 hover:text-zinc-300"
          href={`/${user.username}`}
          target="_blank"
          rel="noreferrer"
        >
          View page
          <ExternalLink size={12} />
        </a>
      </footer>
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent
          className="rounded-2xl border-white/10 bg-[#111113] p-6 text-zinc-100 sm:p-8"
          data-testid="overview-basics"
        >
          <DialogTitle className="font-display text-2xl font-semibold tracking-tight">
            Your details
          </DialogTitle>
          <DialogDescription className="text-sm text-zinc-500">
            The introduction people see on your page.
          </DialogDescription>
          <div className="my-3 flex items-center gap-5">
            <Avatar
              media={p.media.avatar}
              name={p.username}
              size={64}
              decoration={p.effects.decoration}
              hue={p.effects.decoHue}
              decoSize={p.effects.decoSize}
            />
            <input
              ref={file}
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime"
              hidden
              onChange={upload}
            />
            <button
              className={ghostCls}
              data-testid="overview-upload-pfp"
              onClick={() => file.current.click()}
            >
              <ImagePlus size={14} />
              Change picture
            </button>
          </div>
          <Field label="Alias">
            <input
              data-testid="overview-alias"
              className={inputCls}
              value={p.alias}
              maxLength={40}
              onChange={(e) => setProfile("alias", e.target.value)}
            />
          </Field>
          <Field label="Display name">
            <input
              data-testid="overview-display-name"
              className={inputCls}
              value={p.displayName}
              maxLength={40}
              onChange={(e) => setProfile("displayName", e.target.value)}
            />
          </Field>
          <Field label="Bio">
            <textarea
              data-testid="overview-bio"
              className={inputCls}
              rows={3}
              maxLength={500}
              value={p.bio}
              onChange={(e) => setProfile("bio", e.target.value)}
            />
          </Field>
          <div className="mt-3 flex items-center justify-between gap-5 border-t border-white/10 pt-5">
            <span role="status" className="text-xs text-zinc-500">
              {saveState === "error"
                ? "Could not save. Check your connection."
                : saveState === "saving"
                  ? "Saving…"
                  : isPreview
                    ? "Saved on this device"
                    : "Changes saved automatically"}
            </span>
            <button className={btnCls} onClick={() => setDetailsOpen(false)}>
              Done
              <Check size={13} />
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

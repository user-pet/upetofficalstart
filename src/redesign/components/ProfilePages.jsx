import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { tileStyle } from "./ProfileTiles";
import { FxText } from "./ProfileBits";
import { hexA } from "./Widgets";
import { GAME_PLATFORMS, PAGE_STYLE_DEFAULTS } from "../lib/effectRegistry";
export { stacksPages, pageDotsSide } from "../lib/pageNav";

/*
 * Extra pages on a profile (user.pet/name/page). Part of the public profile
 * renderer: colours come from the profile, never from site tokens.
 * Pages that never chose a style use Classic, which is how pages first looked.
 * Widths use container queries (@lg = 32rem) on the profile scene, so the
 * editor's phone preview lays out like a real phone.
 */

// Styles that read as text get a panel behind them when the panel is automatic.
const TEXT_STYLES = ["classic", "magazine", "spine", "numbers"];
const ROTATIONS = [-4, 3, -2, 5, -3, 2, -5, 4];

// A page fades up the first time it scrolls into view.
export function PageReveal({ children, reducedMotion = false, className = "" }) {
  const reduce = useReducedMotion() || reducedMotion;
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  );
}

export function PageDots({ p, active, onChange, side = "left", stacked = false }) {
  const stops = [{ slug: "", title: "Profile" }, ...p.pages];
  return (
    <nav className="upet-page-dots" aria-label="Pages" data-testid="profile-page-dots" data-side={side} data-stacked={stacked || undefined}>
      {stops.map((stop) => {
        const current = (active || "") === stop.slug;
        return (
          <button
            key={stop.slug || "profile"}
            type="button"
            aria-label={stop.title}
            aria-current={current ? "page" : undefined}
            title={stop.title}
            data-testid={`profile-page-dot-${stop.slug || "profile"}`}
            onClick={() => onChange(stop.slug)}
            style={{ "--dot": p.card.textColor }}
          >
            <span>{stop.title}</span>
          </button>
        );
      })}
    </nav>
  );
}

// ── Items: every kind of page, in one shape the styles can draw ──────────────

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric" });
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short" });
const LONG = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const timeOf = (iso) => Date.parse(iso || "");
const named = (item) => Boolean(String(item.title || "").trim());

// The editor shows a draft, so half-filled items are skipped here exactly as
// saving would drop them. Dates read in the visitor's own time zone; one is
// past once its day is over. What's coming comes first, soonest at the top,
// then what's past, most recent first.
export function pageItems(page, now = Date.now()) {
  const items = page.items || [];
  if (page.type === "specs") return (page.rows || []).filter((row) => row.label || row.value).map((row, i) => ({ key: `row-${i}`, title: row.value || row.label, subtitle: row.value ? row.label : "" }));
  if (page.type === "gallery") return items.filter((item) => item.src).map((item) => ({ key: item.id, title: item.title, image: item.src, url: item.url }));
  if (page.type === "games") return items.filter(named).map((item) => ({ key: item.id, title: item.title, subtitle: item.note, image: item.src, fallbacks: [item.wide, item.thumb].filter(Boolean), url: item.url, tall: true }));
  if (page.type === "projects") return items.filter(named).map((item) => ({ key: item.id, title: item.title, subtitle: item.body, tags: item.tags, image: item.src, url: item.url }));
  if (page.type === "dates") {
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    return items
      .filter((item) => named(item) && Number.isFinite(timeOf(item.date)))
      .filter((item) => !page.hidePast || timeOf(item.date) >= today.getTime())
      .sort((a, b) => {
        const pastA = timeOf(a.date) < today.getTime();
        const pastB = timeOf(b.date) < today.getTime();
        if (pastA !== pastB) return pastA ? 1 : -1;
        return pastA ? timeOf(b.date) - timeOf(a.date) : timeOf(a.date) - timeOf(b.date);
      })
      .map((item) => {
        const date = new Date(timeOf(item.date));
        return { key: item.id, title: item.title, subtitle: [LONG.format(date), item.place].filter(Boolean).join(" · "), day: DAY.format(date), month: MONTH.format(date), url: item.url, past: date.getTime() < today.getTime() };
      });
  }
  return [];
}

// A picture that moves on to the next source if one fails (game covers).
function Picture({ item, className = "", style }) {
  const sources = [item.image, ...(item.fallbacks || [])].filter(Boolean);
  const [index, setIndex] = useState(0);
  if (!sources[index]) return null;
  return <img src={sources[index]} alt="" loading="lazy" onError={() => setIndex((n) => n + 1)} className={className} style={style} />;
}

const ItemLink = ({ item, className = "", style, children, label }) =>
  item.url ? (
    <a href={item.url} target="_blank" rel="noreferrer" className={className} style={style} aria-label={label}>{children}</a>
  ) : (
    <div className={className} style={style}>{children}</div>
  );

const Empty = () => <p className="text-center text-[0.875rem]/[1.25rem] opacity-60">Nothing here yet.</p>;
const Tags = ({ tags }) => (tags ? <p className="mt-1.5 text-[0.75rem]/[1rem] opacity-55">{tags}</p> : null);

function Arrow({ dir, onClick }) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button type="button" onClick={onClick} aria-label={dir < 0 ? "Previous" : "Next"} className="grid size-9 shrink-0 place-items-center rounded-full opacity-70 hover:opacity-100">
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}

// ── The styles ────────────────────────────────────────────────────────────────

function ClassicItems({ p, page, items }) {
  if (page.type === "games") {
    return (
      <div className="grid grid-cols-3 gap-3 @lg:grid-cols-4">
        {items.map((item) => (
          <ItemLink key={item.key} item={item} className="group min-w-0" label={item.title}>
            <div className="relative aspect-[2/3] overflow-hidden" style={{ borderRadius: Math.min(p.card.radius, 18), background: hexA(p.card.textColor, 0.06) }}>
              <Picture item={item} className="absolute inset-0 h-full w-full object-cover transition-transform group-hover:scale-[1.03]" />
            </div>
            <p className="mt-2 line-clamp-2 break-words text-[0.8125rem]/[1.125rem] font-semibold">{item.title}</p>
            {item.subtitle && <p className="truncate text-[0.75rem]/[1rem] opacity-60">{item.subtitle}</p>}
          </ItemLink>
        ))}
      </div>
    );
  }
  if (page.type === "dates") {
    return (
      <ul>
        {items.map((item) => (
          <li key={item.key} className="border-t first:border-t-0" style={{ opacity: item.past ? 0.5 : 1, borderColor: hexA(p.card.textColor, 0.1) }}>
            <ItemLink item={item} className="flex items-center gap-4 py-3">
              <span className="grid w-12 shrink-0 place-items-center rounded-[12px] py-1.5" style={{ background: hexA(p.card.accent, 0.15) }}>
                <span className="profile-display text-[1.25rem]/[1.5rem] font-extrabold">{item.day}</span>
                <span className="text-[0.6875rem]/[1rem] uppercase opacity-70">{item.month}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.9375rem]/[1.375rem] font-semibold">{item.title}</span>
                <span className="block truncate text-[0.75rem]/[1rem] opacity-60">{item.subtitle}</span>
              </span>
              {item.url && <ArrowUpRight className="size-4 shrink-0 opacity-60" aria-hidden="true" />}
            </ItemLink>
          </li>
        ))}
      </ul>
    );
  }
  // Projects, and lists or galleries drawn as cards.
  return (
    <div className="grid gap-3">
      {items.map((item) => (
        <ItemLink key={item.key} item={item} className="flex items-start gap-4 rounded-[14px] p-3" style={{ background: hexA(p.card.textColor, 0.05) }}>
          {item.image && <Picture item={item} className="size-16 shrink-0 rounded-[10px] object-cover" />}
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 text-[0.9375rem]/[1.375rem] font-semibold">{item.title}{item.url && <ArrowUpRight className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />}</span>
            {item.subtitle && <span className="mt-0.5 block text-[0.8125rem]/[1.25rem] opacity-70">{item.subtitle}</span>}
            <Tags tags={item.tags} />
          </span>
        </ItemLink>
      ))}
    </div>
  );
}

function MagazineItems({ p, items, bigNumbers }) {
  const line = hexA(p.card.textColor, 0.12);
  return (
    <ol>
      {items.map((item, index) => (
        <li key={item.key} className="border-t first:border-t-0" style={{ borderColor: line, opacity: item.past ? 0.5 : 1 }}>
          <ItemLink item={item} className="flex items-center gap-4 py-4">
            <span className="profile-display shrink-0 tabular-nums font-extrabold opacity-30" style={{ width: bigNumbers ? "3.5rem" : "2rem", fontSize: bigNumbers ? "2.75rem" : "1.25rem", lineHeight: 1 }} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <span className="min-w-0 flex-1">
              <span className="block break-words text-[1.125rem]/[1.5rem] font-bold">{item.title}</span>
              {item.subtitle && <span className="mt-0.5 block text-[0.8125rem]/[1.25rem] opacity-65">{item.subtitle}</span>}
              <Tags tags={item.tags} />
            </span>
            {item.image && <Picture item={item} className={`${item.tall ? "h-16 w-11" : "size-14"} shrink-0 rounded-[10px] object-cover`} />}
            {item.url && !item.image && <ArrowUpRight className="size-4 shrink-0 opacity-60" aria-hidden="true" />}
          </ItemLink>
        </li>
      ))}
    </ol>
  );
}

function SpineItems({ p, items }) {
  return (
    <div className="relative pl-7">
      <span className="absolute bottom-2 left-[9px] top-2 w-[2px] rounded-full" style={{ background: p.card.accent }} aria-hidden="true" />
      <ol className="space-y-5">
        {items.map((item) => (
          <li key={item.key} className="relative" style={{ opacity: item.past ? 0.5 : 1 }}>
            <span className="absolute -left-[23px] top-1.5 size-3.5 rounded-full" style={{ background: p.card.accent, boxShadow: `0 0 0 4px ${p.card.cardColor}` }} aria-hidden="true" />
            <ItemLink item={item} className="flex items-start gap-4">
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-[1rem]/[1.375rem] font-bold">{item.title}{item.url && <ArrowUpRight className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />}</span>
                {item.subtitle && <span className="mt-0.5 block text-[0.8125rem]/[1.25rem] opacity-65">{item.subtitle}</span>}
                <Tags tags={item.tags} />
              </span>
              {item.image && <Picture item={item} className={`${item.tall ? "h-20 w-14" : "h-16 w-20"} shrink-0 rounded-[10px] object-cover`} />}
            </ItemLink>
          </li>
        ))}
      </ol>
    </div>
  );
}

function WallItems({ p, items }) {
  const radius = Math.min(p.card.radius, 18);
  return (
    <div className={`grid grid-cols-2 gap-2 ${items.length > 4 ? "@lg:grid-cols-3" : ""}`}>
      {items.map((item) => (
        <ItemLink key={item.key} item={item} className={`group relative block overflow-hidden ${item.tall ? "aspect-[2/3]" : "aspect-[4/5]"}`} style={{ borderRadius: radius, background: hexA(p.card.textColor, 0.06), opacity: item.past ? 0.5 : 1 }} label={item.title}>
          {item.image ? (
            <>
              <Picture item={item} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
              <span className="absolute inset-x-0 bottom-0 p-3" style={{ background: "linear-gradient(0deg, rgba(0,0,0,.72), transparent)" }}>
                <span className="block truncate text-[0.875rem]/[1.25rem] font-semibold text-white">{item.title}</span>
                {item.subtitle && <span className="block truncate text-[0.75rem]/[1rem] text-white/70">{item.subtitle}</span>}
              </span>
            </>
          ) : (
            <span className="absolute inset-0 flex flex-col justify-end p-3">
              <span className="profile-display break-words text-[1.125rem]/[1.375rem] font-bold">{item.title}</span>
              {item.subtitle && <span className="mt-1 text-[0.75rem]/[1rem] opacity-65">{item.subtitle}</span>}
            </span>
          )}
        </ItemLink>
      ))}
    </div>
  );
}

function CollageItems({ p, items }) {
  return (
    <div className="flex flex-wrap items-start justify-center gap-x-3 gap-y-4 px-2 pt-2">
      {items.map((item, index) => (
        <ItemLink
          key={item.key}
          item={item}
          className={`block shrink-0 p-2 pb-3 transition-transform hover:rotate-0 hover:scale-[1.03] ${index === 0 ? "w-[62%]" : "w-[44%] @lg:w-[30%]"}`}
          style={{ transform: `rotate(${ROTATIONS[index % ROTATIONS.length]}deg)`, background: p.card.cardColor, border: `1px solid ${hexA(p.card.textColor, 0.12)}`, borderRadius: 14, boxShadow: "0 12px 28px rgba(0,0,0,.35)", opacity: item.past ? 0.55 : 1 }}
          label={item.title}
        >
          {item.image && (
            <div className={`relative overflow-hidden rounded-[10px] ${item.tall ? "aspect-[2/3]" : "aspect-[4/3]"}`}>
              <Picture item={item} className="absolute inset-0 h-full w-full object-cover" />
            </div>
          )}
          <p className={`${item.image ? "mt-2 truncate" : "break-words"} text-[0.875rem]/[1.25rem] font-semibold`}>{item.title}</p>
          {item.subtitle && <p className={`${item.image ? "truncate" : ""} text-[0.75rem]/[1rem] opacity-60`}>{item.subtitle}</p>}
        </ItemLink>
      ))}
    </div>
  );
}

// One item at a time: the spotlight for Deck, the big number for Numbers.
function useFocus(count) {
  const [index, setIndex] = useState(0);
  const current = Math.min(index, Math.max(0, count - 1));
  const step = (delta) => setIndex((value) => (Math.min(value, count - 1) + delta + count) % count);
  const onKeyDown = (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
  };
  return { current, setIndex, step, onKeyDown };
}

function DeckItems({ p, items }) {
  const { current, setIndex, step, onKeyDown } = useFocus(items.length);
  const item = items[current];
  return (
    <div className="mx-auto w-full max-w-[560px]" role="region" tabIndex={0} onKeyDown={onKeyDown} aria-roledescription="carousel" aria-label="Items" data-testid="page-deck">
      <ItemLink item={item} className="block" label={item.title}>
        {item.image ? (
          <div className={`relative mx-auto overflow-hidden ${item.tall ? "aspect-[2/3] max-w-[300px]" : "aspect-[16/10] w-full"}`} style={{ borderRadius: Math.min(p.card.radius, 22), boxShadow: "0 18px 40px rgba(0,0,0,.4)" }}>
            <Picture key={item.key} item={item} className="absolute inset-0 h-full w-full object-cover" />
          </div>
        ) : null}
        <p className="profile-display mt-4 break-words text-center text-[1.5rem]/[1.875rem] font-extrabold" aria-live="polite">{item.title}</p>
        {item.subtitle && <p className="mt-1 text-center text-[0.875rem]/[1.25rem] opacity-70">{item.subtitle}</p>}
        <div className="text-center"><Tags tags={item.tags} /></div>
      </ItemLink>
      {items.length > 1 && (
        <div className="mt-5 flex items-center justify-center gap-2">
          <Arrow dir={-1} onClick={() => step(-1)} />
          <div className="scroll-thin flex min-w-0 gap-2 overflow-x-auto p-1">
            {items.map((it, index) => (
              <button key={it.key} type="button" onClick={() => setIndex(index)} aria-label={it.title} aria-pressed={index === current}
                className="relative shrink-0 overflow-hidden rounded-[10px] text-[0.75rem]/[1rem]"
                style={{ outline: index === current ? `2px solid ${p.card.accent}` : "none", outlineOffset: 2, opacity: index === current ? 1 : 0.55, ...(it.image ? { width: it.tall ? 38 : 56, height: 56 } : { padding: "6px 10px", background: hexA(p.card.textColor, 0.08) }) }}>
                {it.image ? <Picture item={it} className="absolute inset-0 h-full w-full object-cover" /> : it.title}
              </button>
            ))}
          </div>
          <Arrow dir={1} onClick={() => step(1)} />
        </div>
      )}
    </div>
  );
}

function NumbersItems({ p, items, bigNumbers }) {
  const { current, setIndex, step, onKeyDown } = useFocus(items.length);
  const item = items[current];
  const number = String(current + 1).padStart(2, "0");
  return (
    <div role="region" tabIndex={0} onKeyDown={onKeyDown} aria-roledescription="carousel" aria-label="Items" data-testid="page-numbers">
      <ItemLink item={item} className="flex flex-wrap items-center gap-x-5 gap-y-4" label={item.title}>
        {item.image && (
          <span className="basis-full @lg:order-last @lg:basis-auto">
            <Picture key={item.key} item={item} className={`${item.tall ? "h-36 w-24 @lg:h-28 @lg:w-20" : "h-32 w-full max-w-[18rem] @lg:h-24 @lg:w-32"} rounded-[12px] object-cover`} />
          </span>
        )}
        {bigNumbers && <span className="profile-display shrink-0 font-extrabold tabular-nums" style={{ fontSize: "clamp(3.5rem, 20cqw, 5.5rem)", lineHeight: 0.9, color: p.card.accent }} aria-hidden="true">{number}</span>}
        <span className="min-w-[9rem] flex-1">
          {!bigNumbers && <span className="block text-[0.75rem]/[1rem] tabular-nums opacity-55">{number} / {String(items.length).padStart(2, "0")}</span>}
          <span className="profile-display block break-words text-[1.5rem]/[1.875rem] font-extrabold" aria-live="polite">{item.title}</span>
          {item.subtitle && <span className="mt-1 block text-[0.875rem]/[1.25rem] opacity-70">{item.subtitle}</span>}
          <Tags tags={item.tags} />
        </span>
      </ItemLink>
      {items.length > 1 && (
        <div className="mt-5 flex flex-wrap items-center gap-1.5">
          {items.map((it, index) => (
            <button key={it.key} type="button" onClick={() => setIndex(index)} aria-label={`${index + 1}: ${it.title}`} aria-pressed={index === current}
              className="grid h-8 min-w-8 place-items-center rounded-full px-2 text-[0.75rem]/[1rem] font-semibold tabular-nums"
              style={index === current ? { background: p.card.accent, color: p.card.cardColor } : { background: hexA(p.card.textColor, 0.08) }}>
              {String(index + 1).padStart(2, "0")}
            </button>
          ))}
          <span className="ml-auto flex"><Arrow dir={-1} onClick={() => step(-1)} /><Arrow dir={1} onClick={() => step(1)} /></span>
        </div>
      )}
    </div>
  );
}

const STYLE_VIEWS = { magazine: MagazineItems, spine: SpineItems, wall: WallItems, collage: CollageItems, deck: DeckItems, numbers: NumbersItems };

// ── Classic gallery and list, as pages first looked ──────────────────────────

function Gallery({ p, page }) {
  const [index, setIndex] = useState(0);
  const items = page.items.filter((item) => item.src);
  if (!items.length) return <Empty />;
  const current = items[Math.min(index, items.length - 1)];
  const step = (delta) => setIndex((value) => (value + delta + items.length) % items.length);
  const Main = current.url ? "a" : "div";
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <Main
        {...(current.url ? { href: current.url, target: "_blank", rel: "noreferrer" } : {})}
        className="relative block aspect-[4/3] w-full overflow-hidden"
        style={{ borderRadius: Math.min(p.card.radius, 28), border: tileStyle(p).border }}
      >
        <img src={current.src} alt={current.title || ""} className="absolute inset-0 h-full w-full object-cover" />
      </Main>
      {current.title && <p className="profile-display mt-3 text-center text-[1.0625rem]/[1.5rem] font-semibold">{current.title}</p>}
      {items.length > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          <Arrow dir={-1} onClick={() => step(-1)} />
          <div className="scroll-thin flex min-w-0 gap-2 overflow-x-auto py-1">
            {items.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(itemIndex)}
                aria-label={item.title || `Picture ${itemIndex + 1}`}
                aria-pressed={itemIndex === index}
                className="relative size-14 shrink-0 overflow-hidden rounded-[10px]"
                style={{ outline: itemIndex === index ? `2px solid ${p.card.accent}` : "none", outlineOffset: 2, opacity: itemIndex === index ? 1 : 0.6 }}
              >
                <img src={item.src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <Arrow dir={1} onClick={() => step(1)} />
        </div>
      )}
    </div>
  );
}

function Rows({ rows }) {
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {rows.map((row, rowIndex) => (
        <div key={rowIndex} className="min-w-0">
          <dt className="text-[0.6875rem]/[1rem] font-medium uppercase tracking-[0.12em] opacity-55">{row.label}</dt>
          <dd className="mt-0.5 break-words text-[0.9375rem]/[1.375rem]">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// ── The page ───────────────────────────────────────────────────────────────────

function PageHeading({ p, page, index, total, s, left }) {
  const glow = s.glowColor || p.card.accent;
  const shadow = [s.headingShadow && "0 2px 14px rgba(0,0,0,.55)", s.headingGlow > 0 && `0 0 ${Math.round(s.headingGlow * 28)}px ${hexA(glow, 0.85)}`].filter(Boolean).join(", ") || undefined;
  const size = (left ? 2.75 : 2.25) * (s.headingSize / 100);
  const line = s.counter ? `Page ${index + 1} of ${total}${page.eyebrow ? ` · ${page.eyebrow}` : ""}` : page.eyebrow;
  const ink = s.headingColor || p.card.textColor;
  return (
    <header className={`${s.hideHeadings ? "sr-only" : ""} ${left ? "text-left" : "text-center"}`} data-testid="page-heading">
      {line && <p className="text-[0.6875rem]/[1rem] font-medium uppercase tracking-[0.2em] opacity-55">{line}</p>}
      <h2 className="profile-display mt-2 break-words font-extrabold" style={{ fontSize: `${size}rem`, lineHeight: `${size + 0.25}rem`, ...(s.headingColor ? { color: s.headingColor } : {}), textShadow: shadow }}>
        {s.headingEffect && s.headingEffect !== "none" ? (
          <FxText key={`${s.headingEffect}-${page.id}`} fx={s.headingEffect} speed={p.effects.speed} reducedMotion={p.effects.reducedMotion} text={page.title} style={{ color: ink, "--fx-color": glow }} />
        ) : page.title}
      </h2>
    </header>
  );
}

const SubHeading = ({ children }) => <h3 className="profile-display mb-4 text-[0.8125rem]/[1.125rem] font-bold uppercase tracking-[0.14em]">{children}</h3>;

export function PageView({ p, page }) {
  const s = { ...PAGE_STYLE_DEFAULTS, ...(p.pageStyle || {}) };
  const style = page.style || s.style || "classic";
  const index = p.pages.findIndex((item) => item.id === page.id);
  const items = pageItems(page);
  const classicGallery = style === "classic" && page.type === "gallery";
  // Text pages keep their box in every style unless the panel is turned off.
  const panel = s.panel === "always" || (s.panel === "auto" && (page.type === "text" || (TEXT_STYLES.includes(style) && !classicGallery)));
  const box = (children) => (panel ? <div className="p-5 sm:p-6" style={tileStyle(p)}>{children}</div> : <div>{children}</div>);
  const View = STYLE_VIEWS[style];
  let body;
  if (page.type === "text") {
    body = box(
      <>
        {page.heading && <h3 className="profile-display mb-3 text-[1.0625rem]/[1.5rem] font-bold">{page.heading}</h3>}
        <p className="whitespace-pre-line break-words text-[0.9375rem]/[1.5rem] opacity-90">{page.body || "Nothing here yet."}</p>
      </>,
    );
  } else if (classicGallery) {
    body = <Gallery p={p} page={page} />;
  } else if (style === "classic" && page.type === "specs") {
    body = box(
      <>
        {page.heading && <SubHeading>{page.heading}</SubHeading>}
        {page.rows.length ? <Rows rows={page.rows} /> : <p className="text-[0.875rem]/[1.25rem] opacity-60">Nothing here yet.</p>}
      </>,
    );
  } else {
    body = box(
      <>
        {page.heading && page.type !== "games" && <SubHeading>{page.heading}</SubHeading>}
        {!items.length ? <Empty /> : View ? <View p={p} page={page} items={items} bigNumbers={s.bigNumbers} /> : <ClassicItems p={p} page={page} items={items} />}
      </>,
    );
  }
  // Games pages show where they're played above the games, and the setup below.
  const platforms = page.type === "games" ? GAME_PLATFORMS.filter((entry) => (page.platforms || []).includes(entry.id)) : [];
  const gear = page.type === "games" ? (page.rows || []).filter((row) => row.value) : [];
  return (
    <section className="upet-page mx-auto w-full" data-testid={`profile-page-${page.slug}`} data-page-style={style} style={{ color: p.card.textColor, maxWidth: page.type === "gallery" || style === "wall" || style === "collage" ? 720 : 680 }}>
      <PageHeading p={p} page={page} index={index} total={p.pages.length} s={s} left={style === "magazine"} />
      {platforms.length > 0 && (
        <ul className={`mt-4 flex flex-wrap gap-1.5 ${style === "magazine" ? "" : "justify-center"}`} aria-label="Plays on" data-testid="page-platforms">
          {platforms.map((entry) => <li key={entry.id} className="rounded-full px-2.5 py-1 text-[0.75rem]/[1rem] font-medium" style={{ background: hexA(p.card.textColor, 0.08), border: `1px solid ${hexA(p.card.textColor, 0.12)}` }}>{entry.name}</li>)}
        </ul>
      )}
      <div className={s.hideHeadings && !platforms.length ? "" : "mt-7"}>{body}</div>
      {gear.length > 0 && (
        <div className="mt-4" data-testid="page-setup">
          {box(
            <>
              <SubHeading>{page.heading || "Setup"}</SubHeading>
              <Rows rows={gear} />
            </>,
          )}
        </div>
      )}
    </section>
  );
}

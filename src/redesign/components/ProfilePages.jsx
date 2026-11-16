import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { tileStyle } from "./ProfileTiles";

/*
 * Extra pages on a profile (user.pet/name/page). Part of the public profile
 * renderer: colours come from the profile, never from site tokens.
 */
export function PageDots({ p, active, onChange }) {
  const stops = [{ slug: "", title: "Profile" }, ...p.pages];
  return (
    <nav className="upet-page-dots" aria-label="Pages" data-testid="profile-page-dots">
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

function Gallery({ p, page }) {
  const [index, setIndex] = useState(0);
  const items = page.items;
  if (!items.length) return <p className="text-center text-[0.875rem]/[1.25rem] opacity-60">Nothing here yet.</p>;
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
          <button type="button" onClick={() => step(-1)} aria-label="Previous" className="grid size-9 shrink-0 place-items-center rounded-full opacity-70 hover:opacity-100">
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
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
          <button type="button" onClick={() => step(1)} aria-label="Next" className="grid size-9 shrink-0 place-items-center rounded-full opacity-70 hover:opacity-100">
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export function PageView({ p, page }) {
  const index = p.pages.findIndex((item) => item.id === page.id);
  return (
    <section className="upet-page mx-auto w-full" data-testid={`profile-page-${page.slug}`} style={{ color: p.card.textColor, maxWidth: page.type === "gallery" ? 720 : 680 }}>
      <p className="text-center text-[0.6875rem]/[1rem] font-medium uppercase tracking-[0.2em] opacity-55">
        Page {index + 1} of {p.pages.length}{page.eyebrow ? ` · ${page.eyebrow}` : ""}
      </p>
      <h2 className="profile-display mt-2 text-center text-[2.25rem]/[2.5rem] font-extrabold">{page.title}</h2>
      <div className="mt-7">
        {page.type === "gallery" && <Gallery p={p} page={page} />}
        {page.type === "specs" && (
          <div className="p-5 sm:p-6" style={tileStyle(p)}>
            {page.heading && <h3 className="profile-display mb-4 text-[0.8125rem]/[1.125rem] font-bold uppercase tracking-[0.14em]">{page.heading}</h3>}
            {page.rows.length ? (
              <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {page.rows.map((row, rowIndex) => (
                  <div key={rowIndex} className="min-w-0">
                    <dt className="text-[0.6875rem]/[1rem] font-medium uppercase tracking-[0.12em] opacity-55">{row.label}</dt>
                    <dd className="mt-0.5 break-words text-[0.9375rem]/[1.375rem]">{row.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-[0.875rem]/[1.25rem] opacity-60">Nothing here yet.</p>
            )}
          </div>
        )}
        {page.type === "text" && (
          <div className="p-5 sm:p-6" style={tileStyle(p)}>
            {page.heading && <h3 className="profile-display mb-3 text-[1.0625rem]/[1.5rem] font-bold">{page.heading}</h3>}
            <p className="whitespace-pre-line break-words text-[0.9375rem]/[1.5rem] opacity-90">{page.body || "Nothing here yet."}</p>
          </div>
        )}
      </div>
    </section>
  );
}

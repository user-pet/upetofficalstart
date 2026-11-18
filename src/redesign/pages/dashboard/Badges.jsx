import { Eye, EyeOff, Lock } from "lucide-react";
import { useStore } from "../../lib/store";
import { BADGES } from "../../lib/catalog";
import { REFERRAL_BADGES } from "../../lib/profileGrants";
import { BadgeIcon } from "../../components/ProfileBits";
import { PageTitle } from "../../components/Controls";
import { SortableList } from "../../components/ui/sortable-list";

// One list: the order here is the order visitors see; the eye hides a badge.
export default function Badges() {
  const { user, updateProfile } = useStore();
  const p = user.profile;
  const ownedIds = [
    ...(p.badgeOrder || []).filter((id) => id !== "owner" && p.badges.includes(id)),
    ...p.badges.filter((id) => id !== "owner" && !(p.badgeOrder || []).includes(id)),
  ].filter((id, index, rows) => rows.indexOf(id) === index);
  const owned = ownedIds.map((id) => BADGES.find((badge) => badge.id === id)).filter(Boolean);
  // Referral tiers you've already passed aren't "still to earn".
  const referralTier = Math.max(-1, ...ownedIds.map((id) => REFERRAL_BADGES.indexOf(id)));
  const locked = BADGES.filter((badge) => !ownedIds.includes(badge.id) && !(REFERRAL_BADGES.includes(badge.id) && REFERRAL_BADGES.indexOf(badge.id) <= referralTier));
  const hidden = new Set(Array.isArray(p.hiddenBadges) ? p.hiddenBadges : ownedIds.filter((id) => !p.shownBadges.includes(id)));
  const shownCount = ownedIds.filter((id) => !hidden.has(id)).length;

  const save = (order, nextHidden = hidden) => updateProfile({
    hiddenBadges: [...nextHidden],
    badgeOrder: order,
    badges: order,
    shownBadges: order.filter((id) => !nextHidden.has(id)),
  });
  const toggle = (id) => {
    const next = new Set(hidden);
    if (next.has(id)) next.delete(id); else next.add(id);
    save(ownedIds, next);
  };

  return (
    <div data-testid="badges-page" className="ws-page">
      <PageTitle title="Badges" sub="Drag to set the order visitors see. Use the eye to hide a badge without losing it." />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="panel p-5 sm:p-6" data-testid="badge-order-panel">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">Your badges</h2>
            <span className="text-sm tabular-nums text-faint">{shownCount} of {owned.length} shown</span>
          </div>
          <div className="mt-4 flex min-h-12 flex-wrap items-center gap-1.5 rounded-md border border-line bg-surface-sunken px-3 py-2" aria-label="How they look on your page">
            {ownedIds.filter((id) => !hidden.has(id)).map((id) => <BadgeIcon key={id} id={id} cfg={p.badgeStyle} />)}
            {!shownCount && <span className="text-sm text-faint">No badges shown on your page.</span>}
          </div>
          {owned.length ? (
            <SortableList
              className="mt-4 grid gap-2"
              items={owned}
              getKey={(badge) => badge.id}
              getLabel={(badge) => badge.label}
              label="Badge order"
              onReorder={(rows) => save(rows.map((badge) => badge.id))}
              renderItem={(badge) => {
                const off = hidden.has(badge.id);
                return (
                  <div className={`flex items-center gap-3 ${off ? "opacity-50" : ""}`} data-testid={`badge-order-${badge.id}`}>
                    <BadgeIcon id={badge.id} size={16} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-foreground">{badge.label}</span>
                      <span className="block truncate text-xs text-faint">{badge.desc}</span>
                    </span>
                    <button type="button" onClick={() => toggle(badge.id)} aria-pressed={!off} aria-label={`${off ? "Show" : "Hide"} ${badge.label}`} data-testid={`badge-toggle-${badge.id}`} className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface-raised hover:text-foreground">
                      {off ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                    </button>
                  </div>
                );
              }}
            />
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">No badges yet. They show up here as you earn them.</p>
          )}
        </section>

        <section className="panel p-5 sm:p-6" aria-labelledby="locked-title">
          <h2 id="locked-title" className="text-lg font-semibold">Still to earn</h2>
          {locked.length ? (
            <ul className="mt-4 divide-y divide-line">
              {locked.map((badge) => (
                <li key={badge.id} className="flex items-center gap-3 py-3" data-testid={`badge-card-${badge.id}`}>
                  <span className="opacity-40"><BadgeIcon id={badge.id} size={16} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-foreground">{badge.label}</span>
                    <span className="block text-xs text-faint">{badge.desc}</span>
                  </span>
                  <Lock className="size-4 shrink-0 text-faint" aria-label="Locked" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">You have every badge there is.</p>
          )}
        </section>
      </div>
    </div>
  );
}

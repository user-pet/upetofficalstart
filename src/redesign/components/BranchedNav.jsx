import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";

/*
 * Branched navigation for the dashboard rail. Adapted from "branched menu"
 * by ashif_6672 on Uiverse.io (MIT), rebuilt with real links and design tokens.
 *
 * Each section has a spine with a curved branch to every item; the branch to
 * the current page is drawn in the accent colour.
 */
const ROW = 40; // matches .bm-item height (h-10) in svg units
const PAD = 4;
const SPINE = 12;

const branch = (i) => {
  const y = PAD + i * ROW + ROW / 2;
  return `M ${SPINE} 0 V ${y - 8} Q ${SPINE} ${y} ${SPINE + 8} ${y} H ${SPINE + 18}`;
};

function Section({ title, items, defaultOpen = true, onNavigate }) {
  const [open, setOpen] = useState(defaultOpen);
  const { pathname } = useLocation();
  const activeIndex = items.findIndex((item) => !item.external && pathname.startsWith(item.to));
  const height = PAD * 2 + items.length * ROW;
  const id = `bm-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div className="bm-section" data-open={open} data-active={activeIndex >= 0 || undefined}>
      <span className="bm-marker" aria-hidden="true" />
      <button type="button" className="bm-head" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
        {title}
        <ChevronDown className="bm-chevron" aria-hidden="true" />
      </button>
      <div className="bm-body" id={id}>
        <div className="bm-fold">
          <div className="bm-tree" style={{ height }}>
            <svg className="bm-lines" width={SPINE + 20} height={height} viewBox={`0 0 ${SPINE + 20} ${height}`} aria-hidden="true">
              {items.map((item, i) => <path key={`base-${item.id}`} className="bm-base" d={branch(i)} />)}
              {items.map((item, i) => (
                <path key={`reach-${item.id}`} className="bm-reach" d={branch(i)} pathLength="1" data-on={i === activeIndex || undefined} />
              ))}
            </svg>
            {items.map((item) => {
              const content = (
                <>
                  <item.Icon className="bm-icon" aria-hidden="true" />
                  <span className="bm-label">{item.label}</span>
                  {item.trailing}
                </>
              );
              return item.external ? (
                <a key={item.id} href={item.to} className="bm-item" tabIndex={open ? undefined : -1} onClick={onNavigate}>{content}</a>
              ) : (
                <NavLink
                  key={item.id}
                  to={item.to}
                  className={({ isActive }) => `bm-item ${isActive ? "active" : ""}`}
                  data-testid={item.testid}
                  tabIndex={open ? undefined : -1}
                  onMouseEnter={item.onWarm}
                  onFocus={item.onWarm}
                  onClick={onNavigate}
                >
                  {content}
                </NavLink>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BranchedNav({ sections, onNavigate }) {
  return (
    <div className="branched-menu">
      {sections.map((section) => (
        <Section key={section.title} {...section} onNavigate={onNavigate} />
      ))}
    </div>
  );
}

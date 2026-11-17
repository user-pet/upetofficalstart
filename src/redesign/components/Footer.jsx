import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { DISCORD_URL } from "../../shared/links.js";

const COLUMNS = [
  ["Product", [["Explore pages", "/explore"], ["How it works", "/#walkthrough"], ["Pricing", "/#pricing"], ["Changelog", "/changelog"]]],
  ["Help", [["FAQ", "/#faq"], ["Support", "/support"], ["Discord", DISCORD_URL]]],
  ["Legal", [["Privacy", "/privacy"], ["Terms", "/terms"], ["Legal", "/legal"]]],
];

export const Footer = ({ className = "" }) => (
  <footer data-testid="site-footer" className={`border-t border-line ${className}`}>
    <div className="page grid gap-10 py-14 md:grid-cols-[minmax(0,1fr)_auto]">
      <div className="max-w-xs">
        <Logo className="text-2xl" />
        <p className="mt-3 text-sm text-muted-foreground">A link-in-bio page that looks like you.</p>
      </div>
      <nav className="grid grid-cols-2 gap-8 sm:grid-cols-3" aria-label="Footer">
        {COLUMNS.map(([title, links]) => (
          <div key={title}>
            <p className="label mb-3">{title}</p>
            <ul className="space-y-2">
              {links.map(([label, to]) => (
                <li key={label}>
                  {/^(https?:|\/#)/.test(to) ? (
                    <a href={to} {...(to.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})} data-testid={`footer-link-${label.toLowerCase()}`} className="text-sm text-muted-foreground hover:text-foreground">{label}</a>
                  ) : (
                    <Link to={to} data-testid={`footer-link-${label.toLowerCase()}`} className="text-sm text-muted-foreground hover:text-foreground">{label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </div>
    <div className="page flex justify-between border-t border-line py-5 text-xs text-faint">
      <span>© {new Date().getFullYear()} user.pet</span>
      <span>Made for people, not templates.</span>
    </div>
  </footer>
);

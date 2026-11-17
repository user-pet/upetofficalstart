import { Link } from "react-router-dom";
import { CHANGES, SECTIONS, TERMS_UPDATED } from "../../shared/terms.js";

const Body = ({ items }) =>
  items.map((item, index) =>
    Array.isArray(item) ? (
      <ul key={index} className="mt-3 list-disc space-y-1.5 pl-5 text-muted-foreground marker:text-primary">
        {item.map((line) => <li key={line}>{line}</li>)}
      </ul>
    ) : (
      <p key={index} className="mt-3 text-muted-foreground">{item}</p>
    ),
  );

export default function Terms() {
  return (
    <article className="page max-w-3xl py-16 leading-relaxed" data-testid="terms-page">
      <p className="text-sm text-faint">Last updated {TERMS_UPDATED}</p>
      <h1 className="mt-3 font-display text-5xl">Terms of Service</h1>
      <p className="mt-5 text-lg text-muted-foreground">The rules for using user.pet, in plain words. Please read them: by using user.pet you agree to them, together with our <Link to="/privacy" className="text-foreground underline underline-offset-4 hover:text-primary">Privacy Policy</Link>.</p>
      <nav aria-label="On this page" className="mt-10 rounded-lg border border-line bg-surface p-5">
        <p className="text-sm font-medium text-foreground">On this page</p>
        <ol className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
          {SECTIONS.map((section, index) => (
            <li key={section.id}><a href={`#${section.id}`} className="text-muted-foreground hover:text-primary"><span className="font-figure tabular-nums text-faint">{index + 1}.</span> {section.title}</a></li>
          ))}
        </ol>
      </nav>
      {SECTIONS.map((section, index) => (
        <section key={section.id} id={section.id} className="mt-12 scroll-mt-24">
          <h2 className="font-display text-2xl"><span className="font-figure text-faint">{index + 1}.</span> {section.title}</h2>
          <Body items={section.body} />
        </section>
      ))}
      <section className="mt-14 border-t border-line pt-8" id="changes">
        <h2 className="font-display text-2xl">What changed</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {CHANGES.map(([date, text]) => <li key={date + text} className="flex gap-4"><span className="w-36 shrink-0 text-faint">{date}</span><span className="text-muted-foreground">{text}</span></li>)}
        </ul>
      </section>
    </article>
  );
}

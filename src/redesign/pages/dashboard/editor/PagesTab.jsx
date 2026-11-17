import { useState } from "react";
import { FileUpload } from "../../../components/ui/file-upload-2";
import { Image01Icon } from "@hugeicons/core-free-icons";
import { FileStack, ListOrdered, Images, AlignLeft, Plus, Trash2, ArrowUpRight, X } from "lucide-react";
import { toast } from "sonner";
import { useStore, fileToDataUrl } from "../../../lib/store";
import { Panel, Field, inputCls, ghostCls } from "../../../components/Controls";
import { SortableList } from "../../../components/ui/sortable-list";
import { PAGE_TYPES } from "../../../lib/effectRegistry";

const ICONS = { specs: ListOrdered, gallery: Images, text: AlignLeft };
const MAX_PAGES = 6;
const newId = (prefix) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const slugify = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24);
const STARTERS = {
  specs: { title: "Setup", heading: "My desk", rows: [{ label: "", value: "" }] },
  gallery: { title: "Gallery", items: [] },
  text: { title: "About", body: "" },
};

function Rows({ page, onChange }) {
  const rows = page.rows || [];
  const set = (index, key, value) => onChange({ rows: rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)) });
  return (
    <div className="grid gap-2">
      {rows.map((row, index) => (
        <div key={index} className="grid grid-cols-[minmax(0,.7fr)_minmax(0,1fr)_auto] gap-2">
          <input className={inputCls} aria-label="Label" maxLength={40} value={row.label} onChange={(e) => set(index, "label", e.target.value)} placeholder="CPU" />
          <input className={inputCls} aria-label="Value" maxLength={120} value={row.value} onChange={(e) => set(index, "value", e.target.value)} placeholder="Ryzen 7 9800X3D" />
          <button type="button" aria-label="Remove row" onClick={() => onChange({ rows: rows.filter((_, i) => i !== index) })} className="grid size-10 place-items-center rounded-md text-faint hover:bg-danger/10 hover:text-danger"><X className="size-4" aria-hidden="true" /></button>
        </div>
      ))}
      {rows.length < 24 && <button type="button" className={`${ghostCls} justify-self-start`} onClick={() => onChange({ rows: [...rows, { label: "", value: "" }] })}><Plus className="size-4" aria-hidden="true" />Add a row</button>}
    </div>
  );
}

function Pictures({ page, onChange }) {
  const items = page.items || [];
  const [busy, setBusy] = useState(false);
  const addFiles = async (picked) => {
    const files = [...picked].slice(0, 16 - items.length);
    if (!files.length) return;
    setBusy(true);
    const added = [];
    for (const file of files) {
      if (file.size > 10 * 1024 * 1024) { toast.error(`${file.name} is over 10 MB.`); continue; }
      try { added.push({ id: newId("g"), src: await fileToDataUrl(file, 10, "image"), title: file.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 80), url: "" }); } catch (error) { toast.error(error?.message || `${file.name} could not be uploaded.`); }
    }
    onChange({ items: [...items, ...added] });
    setBusy(false);
  };
  const set = (id, patch) => onChange({ items: items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  return (
    <div className="grid gap-3">
      <div className={items.length ? "grid grid-cols-2 gap-2 sm:grid-cols-4" : "hidden"}>
        {items.map((item) => (
          <div key={item.id} className="min-w-0 rounded-md border border-line bg-surface-sunken p-1.5">
            <div className="relative aspect-[4/3] overflow-hidden rounded-sm">
              <img src={item.src} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <button type="button" aria-label="Remove picture" onClick={() => onChange({ items: items.filter((i) => i.id !== item.id) })} className="absolute right-1 top-1 grid size-7 place-items-center rounded-sm bg-background/85 text-foreground hover:text-danger"><X className="size-3.5" aria-hidden="true" /></button>
            </div>
            <input className="mt-1.5 w-full bg-transparent px-1 text-xs text-foreground outline-hidden" aria-label="Caption" maxLength={80} value={item.title} onChange={(e) => set(item.id, { title: e.target.value })} placeholder="Caption" />
          </div>
        ))}
      </div>
      {items.length < 16 ? (
        <FileUpload
          testid="gallery-upload"
          accept="image/*"
          acceptedFileTypes={[{ label: "Picture", icon: Image01Icon }]}
          multiple
          showFileList={false}
          busy={busy}
          busyLabel="Uploading…"
          title="Click to add pictures, or drop them here"
          description={`${16 - items.length} more can go in this gallery, up to 10 MB each.`}
          browseLabel="Choose pictures"
          onFilesAccepted={addFiles}
        />
      ) : (
        <p className="text-xs text-faint">This gallery is full: 16 pictures.</p>
      )}
    </div>
  );
}

export default function PagesTab() {
  const { user, setProfile } = useStore();
  const p = user.profile;
  const pages = p.pages || [];
  const [openId, setOpenId] = useState(pages[0]?.id || null);
  const save = (next) => setProfile("pages", next);
  const add = (type) => {
    if (pages.length >= MAX_PAGES) return toast.error(`A page can have up to ${MAX_PAGES} extra pages.`);
    const starter = STARTERS[type];
    let slug = slugify(starter.title);
    if (pages.some((page) => page.slug === slug)) slug = `${slug}-${pages.length + 1}`;
    const page = { id: newId("p"), type, slug, eyebrow: "", heading: "", body: "", rows: [], items: [], ...starter };
    save([...pages, page]);
    setOpenId(page.id);
  };
  const change = (id, patch) => save(pages.map((page) => (page.id === id ? { ...page, ...patch } : page)));

  return (
    <>
      <Panel title="Add a page" desc="Pages sit behind your profile at their own address, with a small rail so visitors can flick between them." testid="pages-add">
        <div className="grid gap-2 sm:grid-cols-3">
          {PAGE_TYPES.map((type) => {
            const Icon = ICONS[type.id];
            return (
              <button key={type.id} type="button" data-testid={`page-add-${type.id}`} onClick={() => add(type.id)} className="flex min-w-0 flex-col items-start gap-2 rounded-lg border border-line bg-surface p-3 text-left hover:border-line-strong hover:bg-surface-raised">
                <span className="flex w-full items-center justify-between"><Icon className="size-5 text-foreground" aria-hidden="true" /><Plus className="size-4 text-faint" aria-hidden="true" /></span>
                <span className="text-sm text-foreground">{type.name}</span>
                <span className="text-xs leading-4 text-faint">{type.description}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel title="Your pages" desc={pages.length ? "Drag to change the order of the rail." : "No extra pages yet. Your profile works fine without them."} testid="pages-list">
        {pages.length ? (
          <SortableList
            items={pages}
            getKey={(page) => page.id}
            getLabel={(page) => page.title}
            onReorder={save}
            label="Pages"
            className="grid gap-2"
            renderItem={(page) => {
              const Icon = ICONS[page.type] || FileStack;
              const open = openId === page.id;
              return (
                <div data-testid={`page-row-${page.type}`}>
                  <div className="flex items-center gap-3">
                    <Icon className="size-4 shrink-0 text-faint" aria-hidden="true" />
                    <button type="button" onClick={() => setOpenId(open ? null : page.id)} aria-expanded={open} className="min-w-0 flex-1 truncate text-left text-sm text-foreground hover:text-primary">{page.title}</button>
                    <a href={`/${p.username}/${page.slug}`} target="_blank" rel="noreferrer" className="hidden items-center gap-1 text-xs tabular-nums text-faint hover:text-foreground sm:inline-flex">/{page.slug}<ArrowUpRight className="size-3.5" aria-hidden="true" /></a>
                    <button type="button" onClick={() => save(pages.filter((item) => item.id !== page.id))} aria-label={`Remove ${page.title}`} className="grid size-8 shrink-0 place-items-center rounded-md text-faint hover:bg-danger/10 hover:text-danger"><Trash2 className="size-4" aria-hidden="true" /></button>
                  </div>
                  {open && (
                    <div className="mt-3 grid gap-3 border-t border-line pt-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Title"><input className={inputCls} maxLength={40} value={page.title} onChange={(e) => change(page.id, { title: e.target.value })} /></Field>
                        <Field label="Address" hint={`user.pet/${p.username}/${page.slug || "…"}`}><input className={inputCls} maxLength={24} value={page.slug} onChange={(e) => change(page.id, { slug: slugify(e.target.value) })} /></Field>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Small line above the title (optional)"><input className={inputCls} maxLength={40} value={page.eyebrow || ""} onChange={(e) => change(page.id, { eyebrow: e.target.value })} placeholder="My favourites" /></Field>
                        {page.type !== "gallery" && <Field label="Box heading (optional)"><input className={inputCls} maxLength={40} value={page.heading || ""} onChange={(e) => change(page.id, { heading: e.target.value })} /></Field>}
                      </div>
                      {page.type === "specs" && <Rows page={page} onChange={(patch) => change(page.id, patch)} />}
                      {page.type === "gallery" && <Pictures page={page} onChange={(patch) => change(page.id, patch)} />}
                      {page.type === "text" && <Field label="Text" hint={`${(page.body || "").length}/2000`}><textarea className={`${inputCls} min-h-40`} maxLength={2000} value={page.body || ""} onChange={(e) => change(page.id, { body: e.target.value })} /></Field>}
                    </div>
                  )}
                </div>
              );
            }}
          />
        ) : (
          <div className="rounded-lg border border-dashed border-line-strong p-6 text-center text-sm text-muted-foreground">Add a page above to get started.</div>
        )}
      </Panel>
    </>
  );
}

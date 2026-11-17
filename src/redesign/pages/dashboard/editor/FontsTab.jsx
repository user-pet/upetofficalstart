import { useEffect, useMemo, useRef, useState } from "react";
import { TextFontIcon } from "@hugeicons/core-free-icons";
import { FileUpload } from "../../../components/ui/file-upload-2";
import { Check, Upload, X, Search } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "../../../lib/store";
import { Panel, ChoiceChips, Field, inputCls, ghostCls } from "../../../components/Controls";
import { PROFILE_FONTS, FONT_GROUPS, FONT_PAIRS, profileFontFamily, loadFontSpecimens, loadProfileFonts, readFontFile, nameStyle } from "../../../lib/profileFonts";
import { Tabs, TabsList, TabsTrigger } from "../../../components/ui/tabs";

const SIZES = [["sm", "Small"], ["md", "Medium"], ["lg", "Large"], ["xl", "Huge"]];
const WEIGHTS = [["", "Default"], ["regular", "Regular"], ["bold", "Bold"], ["black", "Black"]];
const SPACING = [["", "Normal"], ["tight", "Tight"], ["wide", "Wide"], ["wider", "Wider"]];
const CASES = [["", "As typed"], ["upper", "UPPER"], ["lower", "lower"]];
const BIO = [["normal", "Plain"], ["italic", "Italic"], ["quote", "“Quoted”"]];

// One font as a specimen: the person's own name, set in that face.
function FontCard({ font, sample, active, onPick, testid }) {
  const family = font.id ? font.family : "var(--upet-font-sans)";
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      data-testid={testid}
      className={`group flex min-w-0 flex-col rounded-lg border p-3 text-left hover:border-line-strong ${active ? "border-primary bg-primary/5" : "border-line bg-surface"}`}
    >
      <span className="block truncate text-2xl leading-9 text-foreground" style={{ fontFamily: family }}>{sample}</span>
      <span className="mt-2 flex items-center justify-between gap-2 text-xs text-faint">
        <span className="truncate">{font.name}</span>
        {active && <Check className="size-3.5 shrink-0 text-primary" aria-label="Selected" />}
      </span>
    </button>
  );
}

function FontGrid({ value, onPick, sample, testid, custom }) {
  const [group, setGroup] = useState("All");
  const [query, setQuery] = useState("");
  const shown = PROFILE_FONTS.filter((font) => (group === "All" || font.group === group || (!font.id && group === "Clean")) && font.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={group} onValueChange={setGroup} className="min-w-0 max-w-full">
          <TabsList className="scroll-thin max-w-full overflow-x-auto" aria-label="Font style">
            {["All", ...FONT_GROUPS].map((name) => <TabsTrigger key={name} value={name}>{name}</TabsTrigger>)}
          </TabsList>
        </Tabs>
        <label className="ml-auto flex h-9 min-w-40 flex-1 items-center gap-2 rounded-md border border-line bg-surface-raised px-3 sm:max-w-56 sm:flex-none">
          <Search className="size-4 shrink-0 text-faint" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a font" aria-label="Find a font" className="min-w-0 flex-1 bg-transparent text-sm outline-hidden" />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {shown.map((font) => (
          <FontCard key={font.id || "original"} font={font} sample={sample} active={value === font.id} onPick={() => onPick(font.id)} testid={`${testid}-${font.id || "original"}`} />
        ))}
        {custom && (group === "All") && (
          <FontCard font={{ id: "custom", name: custom.name || "Your font", family: custom.family }} sample={sample} active={value === "custom"} onPick={() => onPick("custom")} testid={`${testid}-custom`} />
        )}
      </div>
      {!shown.length && <p className="text-sm text-muted-foreground">No fonts match that name.</p>}
    </div>
  );
}

export default function FontsTab() {
  const { user, setProfile, updateProfile } = useStore();
  const p = user.profile;
  const c = p.card;
  const fileRef = useRef(null);
  const [urlDraft, setUrlDraft] = useState(c.customFontUrl?.startsWith("data:") ? "" : c.customFontUrl || "");
  const name = (p.displayName || p.username || "Your name").slice(0, 18);
  const set = (key) => (value) => setProfile(`card.${key}`, value);
  const custom = c.customFontUrl ? { name: c.customFontName, family: profileFontFamily("custom", c.customFontUrl) } : null;

  // Specimens: every family, but only the letters of the name, so it stays light.
  useEffect(() => { loadFontSpecimens(`${name}Aa`); }, [name]);
  useEffect(() => { if (c.customFontUrl) loadProfileFonts(["custom"], c.customFontUrl); }, [c.customFontUrl]);

  const textFamily = useMemo(() => profileFontFamily(c.font, c.customFontUrl), [c.font, c.customFontUrl]);
  const headFamily = useMemo(() => profileFontFamily(c.nameFont, c.customFontUrl) || textFamily, [c.nameFont, c.customFontUrl, textFamily]);
  useEffect(() => { loadProfileFonts([c.font, c.nameFont].filter(Boolean), c.customFontUrl); }, [c.font, c.nameFont, c.customFontUrl]);

  const uploadFile = async (file) => {
    if (!file) return;
    try {
      const url = await readFontFile(file);
      updateProfile({ "card.customFontUrl": url, "card.customFontName": file.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 40), "card.nameFont": "custom" });
      toast.success("Font added. It's set as your headline font.");
    } catch (error) {
      toast.error(error.message);
    }
  };
  const upload = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    uploadFile(file);
  };
  const useUrl = () => {
    if (!/^https:\/\/\S+\.(woff2?|ttf|otf)(\?\S*)?$/i.test(urlDraft.trim())) return toast.error("Paste a full https:// link ending in .woff2, .woff, .ttf or .otf.");
    updateProfile({ "card.customFontUrl": urlDraft.trim(), "card.customFontName": c.customFontName || "Linked font", "card.nameFont": "custom" });
  };
  const removeCustom = () => updateProfile({
    "card.customFontUrl": "",
    "card.customFontName": "",
    ...(c.font === "custom" ? { "card.font": "" } : {}),
    ...(c.nameFont === "custom" ? { "card.nameFont": "" } : {}),
  });
  const pairActive = (pair) => c.nameFont === pair.headline && c.font === pair.text;

  return (
    <div data-testid="editor-fonts-panel">
      <Panel title="Font pairings" desc="A headline font and a text font that work together. Pick one to start, then change either below." testid="font-pairs">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {FONT_PAIRS.map((pair) => {
            const head = PROFILE_FONTS.find((f) => f.id === pair.headline);
            const body = PROFILE_FONTS.find((f) => f.id === pair.text);
            return (
              <button
                key={pair.id}
                type="button"
                data-testid={`font-pair-${pair.id}`}
                aria-pressed={pairActive(pair)}
                onClick={() => { loadProfileFonts([pair.headline, pair.text]); updateProfile({ "card.nameFont": pair.headline, "card.font": pair.text }); }}
                className={`flex min-w-0 flex-col rounded-lg border p-3 text-left hover:border-line-strong ${pairActive(pair) ? "border-primary bg-primary/5" : "border-line bg-surface"}`}
              >
                <span className="block truncate text-xl leading-8 text-foreground" style={{ fontFamily: head.family }}>{name}</span>
                <span className="block truncate text-xs leading-5 text-muted-foreground" style={{ fontFamily: body.family }}>Links, bio and the rest.</span>
                <span className="mt-2 text-xs text-faint">{pair.name}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel title="Headline font" desc="Your name and the titles on your page. Every card shows your own name." testid="font-headline">
        <FontGrid value={c.nameFont || ""} onPick={(id) => { loadProfileFonts([id], c.customFontUrl); set("nameFont")(id); }} sample={name} testid="font-headline" custom={custom} />
      </Panel>

      <Panel title="Text font" desc="Your bio, links, tiles and everything else. Original keeps the type you have now." testid="font-text">
        <FontGrid value={c.font || ""} onPick={(id) => { loadProfileFonts([id], c.customFontUrl); set("font")(id); }} sample="Hello there" testid="fonts-option" custom={custom} />
      </Panel>

      <Panel title="Your own font" desc="Upload a .woff2, .woff, .ttf or .otf up to 250 KB, or link to one. Only use fonts you're allowed to share on the web." testid="font-custom">
        <input ref={fileRef} type="file" accept=".woff2,.woff,.ttf,.otf" hidden onChange={upload} data-testid="upload-custom-font-input" />
        {custom ? (
          <div className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface-raised p-4">
            <span className="min-w-0 flex-1 truncate text-3xl text-foreground" style={{ fontFamily: custom.family }}>{name}</span>
            <span className="text-xs text-faint">{custom.name || "Your font"}</span>
            <button type="button" className={ghostCls} onClick={() => fileRef.current.click()}><Upload className="size-4" aria-hidden="true" />Replace</button>
            <button type="button" className={ghostCls} onClick={removeCustom} data-testid="remove-custom-font"><X className="size-4" aria-hidden="true" />Remove</button>
          </div>
        ) : (
          <FileUpload
            testid="upload-custom-font-btn"
            accept=".woff2,.woff,.ttf,.otf"
            acceptedFileTypes={[{ label: "Font", icon: TextFontIcon }]}
            multiple={false}
            showFileList={false}
            title="Click to upload a font, or drop it here"
            description=".woff2, .woff, .ttf or .otf, up to 250 KB. .woff2 is smallest."
            browseLabel="Choose a font"
            onFilesAccepted={(files) => uploadFile(files[0])}
          />
        )}
        <div className="mt-4 flex flex-wrap items-end gap-2">
          <Field label="Or link to a font file">
            <input className={`${inputCls} min-w-64`} value={urlDraft} onChange={(e) => setUrlDraft(e.target.value)} placeholder="https://example.com/font.woff2" />
          </Field>
          <button type="button" className={`${ghostCls} h-[2.6rem]`} onClick={useUrl}>Use link</button>
        </div>
      </Panel>

      <Panel title="Name style" desc="How your name sits on the page." testid="font-name-style">
        <div className="mb-6 grid min-h-28 place-items-center overflow-hidden rounded-lg border border-line px-4 py-6" style={{ background: c.bgColor }}>
          <span
            className={`max-w-full truncate text-center ${{ sm: "text-2xl", md: "text-3xl", lg: "text-4xl", xl: "text-5xl" }[c.nameSize || "md"]}`}
            style={{ fontFamily: headFamily || "Archivo, sans-serif", fontWeight: 800, color: p.effects.textColor || c.textColor, ...nameStyle(c) }}
            data-testid="font-name-preview"
          >
            {p.displayName || p.username}
          </span>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Size"><ChoiceChips testid="card-name-size" value={c.nameSize || "md"} options={SIZES} onChange={set("nameSize")} /></Field>
          <Field label="Weight"><ChoiceChips testid="card-name-weight" value={c.nameWeight || ""} options={WEIGHTS} onChange={set("nameWeight")} /></Field>
          <Field label="Letter spacing"><ChoiceChips testid="card-name-spacing" value={c.nameSpacing || ""} options={SPACING} onChange={set("nameSpacing")} /></Field>
          <Field label="Capitals"><ChoiceChips testid="card-name-case" value={c.nameCase || ""} options={CASES} onChange={set("nameCase")} /></Field>
        </div>
      </Panel>

      <Panel title="Bio and entry screen" desc="Smaller touches." testid="font-bio">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Bio style"><ChoiceChips testid="card-bio-style" value={c.bioStyle || "normal"} options={BIO} onChange={set("bioStyle")} /></Field>
          <Field label="Entry screen font">
            <select data-testid="entry-font-select" className={inputCls} value={p.entry.font || ""} onChange={(e) => { loadProfileFonts([e.target.value]); setProfile("entry.font", e.target.value); }}>
              <option value="">Same as the rest of the page</option>
              {FONT_GROUPS.map((group) => (
                <optgroup key={group} label={group}>
                  {PROFILE_FONTS.filter((f) => f.id && f.group === group).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </optgroup>
              ))}
            </select>
          </Field>
        </div>
      </Panel>
    </div>
  );
}

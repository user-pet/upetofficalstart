import { useSearchParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Image,
  Wand2,
  CreditCard,
  Link2,
  Music,
  DoorOpen,
  Captions,
} from "lucide-react";
import { PageTitle } from "../../components/Controls";
import EditorPreview from "./editor/EditorPreview";
import MediaTab from "./editor/MediaTab";
import EffectsTab from "./editor/EffectsTab";
import CardTab from "./editor/CardTab";
import LinksTab from "./editor/LinksTab";
import AudioTab from "./editor/AudioTab";
import LyricsTab from "./editor/LyricsTab";
import EntryTab from "./editor/EntryTab";

const TABS = [
  ["media", "Media", Image, MediaTab],
  ["entry", "Entry", DoorOpen, EntryTab],
  ["effects", "Effects / VFX", Wand2, EffectsTab],
  ["card", "Card", CreditCard, CardTab],
  ["links", "Links", Link2, LinksTab],
  ["audio", "Audio", Music, AudioTab],
  ["lyrics", "Lyrics", Captions, LyricsTab],
];

export default function Editor() {
  const reduce = useReducedMotion();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t[0] === params.get("tab"))
    ? params.get("tab")
    : "media";
  const setTab = (id) => setParams({ tab: id });
  const Active = TABS.find((t) => t[0] === tab)[3];
  return (
    <div data-testid="editor-page">
      <div className="workspace-intro">
        <div>
          <span className="ws-label">Customize</span>
          <PageTitle
            title="Profile studio"
            sub="Edit your profile, appearance and the way your page feels."
          />
        </div>
        <span className="ws-editor-note">
          <CheckCircle2 size={13} />
          Preview updates as you edit
        </span>
      </div>
      <div
        className="workspace-editor-tabs"
        role="tablist"
        aria-label="Profile editor sections"
      >
        {TABS.map(([id, label, Icon]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            data-testid={`editor-tab-${id}`}
            onClick={() => setTab(id)}
          >
            <Icon />
            {id === "effects" ? "Effects & motion" : label}
          </button>
        ))}
      </div>
      <div className="workspace-editor-grid">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: reduce ? 0 : 0.16 }}
            className="min-w-0 space-y-3 md:space-y-4"
          >
            <Active />
          </motion.div>
        </AnimatePresence>
        <EditorPreview tab={tab} />
      </div>
    </div>
  );
}

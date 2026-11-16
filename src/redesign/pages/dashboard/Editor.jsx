import { useSearchParams } from "react-router-dom";
import { useStore } from "../../lib/store";
import { PageTitle } from "../../components/Controls";
import EditorPreview from "./editor/EditorPreview";
import MediaTab from "./editor/MediaTab";
import EffectsTab from "./editor/EffectsTab";
import CardTab from "./editor/CardTab";
import LinksTab from "./editor/LinksTab";
import AudioTab from "./editor/AudioTab";
import LyricsTab from "./editor/LyricsTab";
import EntryTab from "./editor/EntryTab";
import { EDITOR_TABS } from "./editorTabs";

const PANELS = {
  media: MediaTab,
  card: CardTab,
  effects: EffectsTab,
  links: LinksTab,
  audio: AudioTab,
  lyrics: LyricsTab,
  entry: EntryTab,
};

export default function Editor() {
  const { user } = useStore();
  const [params, setParams] = useSearchParams();
  const tab = PANELS[params.get("tab")] ? params.get("tab") : "media";
  const Active = PANELS[tab];
  const select = (id) => setParams({ tab: id });
  const onKeyDown = (event) => {
    const index = EDITOR_TABS.findIndex((t) => t.id === tab);
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = EDITOR_TABS[(index + step + EDITOR_TABS.length) % EDITOR_TABS.length];
    select(next.id);
    document.getElementById(`editor-tab-${next.id}`)?.focus();
  };
  return (
    <div data-testid="editor-page" className="ws-page">
      <div className="ws-editor">
        <div className="min-w-0">
          <PageTitle
            eyebrow="Your page"
            title="Profile editor"
            sub={`Everything here changes user.pet/${user.username}. The preview updates as you go; press Save to publish.`}
          />
          <div className="ws-tabs" role="tablist" aria-label="Editor sections" onKeyDown={onKeyDown}>
            {EDITOR_TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                id={`editor-tab-${id}`}
                role="tab"
                aria-selected={tab === id}
                aria-controls="editor-panel"
                tabIndex={tab === id ? 0 : -1}
                data-testid={`editor-tab-${id}`}
                onClick={() => select(id)}
              >
                <Icon aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
          <div id="editor-panel" role="tabpanel" aria-labelledby={`editor-tab-${tab}`} className="editor-sections mt-8">
            <Active />
          </div>
        </div>
        <EditorPreview tab={tab} />
      </div>
    </div>
  );
}

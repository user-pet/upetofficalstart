import { useSearchParams } from "react-router-dom";
import { useStore } from "../../lib/store";
import { PageTitle } from "../../components/Controls";
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";
import EditorPreview from "./editor/EditorPreview";
import MediaTab from "./editor/MediaTab";
import EffectsTab from "./editor/EffectsTab";
import CardTab from "./editor/CardTab";
import LinksTab from "./editor/LinksTab";
import AudioTab from "./editor/AudioTab";
import LyricsTab from "./editor/LyricsTab";
import EntryTab from "./editor/EntryTab";
import FontsTab from "./editor/FontsTab";
import TilesTab from "./editor/TilesTab";
import PagesTab from "./editor/PagesTab";
import { EDITOR_TABS, TAB_ALIASES } from "./editorTabs";

const Background = () => <EffectsTab scope="background" />;
// Music has two parts: the track and its player, and the lyrics.
const Music = () => {
  const [params, setParams] = useSearchParams();
  // Old links to the Lyrics tab (tab=lyrics) open this part too.
  const part = params.get("part") === "lyrics" || params.get("tab") === "lyrics" ? "lyrics" : "track";
  return (
    <>
      <Tabs value={part} onValueChange={(value) => setParams({ tab: "audio", ...(value === "lyrics" ? { part: "lyrics" } : {}) })}>
        <TabsList aria-label="Music sections" data-testid="music-parts">
          <TabsTrigger value="track" data-testid="music-part-track">Track and player</TabsTrigger>
          <TabsTrigger value="lyrics" data-testid="music-part-lyrics">Lyrics</TabsTrigger>
        </TabsList>
      </Tabs>
      {part === "lyrics" ? <LyricsTab /> : <AudioTab />}
    </>
  );
};

const PANELS = {
  media: MediaTab,
  links: LinksTab,
  card: CardTab,
  tiles: TilesTab,
  pages: PagesTab,
  fonts: FontsTab,
  background: Background,
  effects: EffectsTab,
  audio: Music,
  entry: EntryTab,
};

export default function Editor() {
  const { user } = useStore();
  const [params, setParams] = useSearchParams();
  const asked = TAB_ALIASES[params.get("tab")] || params.get("tab");
  const tab = PANELS[asked] ? asked : "media";
  const Active = PANELS[tab];
  return (
    <div data-testid="editor-page" className="ws-page">
      <div className="ws-editor">
        <div className="min-w-0">
          <PageTitle
            eyebrow="Your page"
            title="Profile editor"
            sub={`Everything here changes user.pet/${user.username}. The preview updates as you go; press Save to publish.`}
          />
          <Tabs value={tab} onValueChange={(id) => setParams({ tab: id })}>
            <TabsList variant="underline" aria-label="Editor sections" className="ws-tabs flex h-11 gap-0 overflow-x-auto">
              {EDITOR_TABS.map(({ id, label, Icon }) => (
                <TabsTrigger key={id} value={id} id={`editor-tab-${id}`} data-testid={`editor-tab-${id}`} className="h-11 shrink-0 gap-2 px-3 text-sm [&_svg]:size-4">
                  <Icon aria-hidden="true" />
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div id="editor-panel" role="tabpanel" aria-labelledby={`editor-tab-${tab}`} className="editor-sections mt-6">
            <Active />
          </div>
        </div>
        <EditorPreview tab={tab} />
      </div>
    </div>
  );
}

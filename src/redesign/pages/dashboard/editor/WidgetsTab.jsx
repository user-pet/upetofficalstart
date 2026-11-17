import { Loader2, RefreshCw, Unplug } from "lucide-react";
import { useStore } from "../../../lib/store";
import { useDiscordConnect } from "../../../lib/discordConnect";
import { iconUrl } from "../../../lib/catalog";
import { Panel, SliderRow, ColorRow, ToggleRow, ChoiceChips, Field, inputCls, btnCls, ghostCls } from "../../../components/Controls";
import { DiscordWidget, TikTokWidget } from "../../../components/Widgets";

// Accent presets: Discord's own colour, the page's accent, or a quiet grey.
const accentPresets = (pageAccent) => [["#5865f2", "Discord"], [pageAccent, "Your accent"], ["#9aa0a6", "Grey"]];

function DiscordPanel() {
  const { user, setProfile } = useStore();
  const { connection, busy, connect, disconnect } = useDiscordConnect();
  const widget = user.profile.widgets.discord;
  const set = (key) => (value) => setProfile(`widgets.discord.${key}`, value);
  return (
    <Panel title="Discord" desc="A card with your Discord name, picture and badges, and a button to add you as a friend." testid="widget-panel-discord">
      {!connection ? (
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface-sunken p-4" data-testid="discord-connect">
          <img src={iconUrl("discord", "5865f2")} alt="" className="size-8" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-foreground">Connect your Discord account</p>
            <p className="mt-0.5 text-sm text-muted-foreground">A Discord window opens so you can approve it. We only read your public name, picture, banner and badges.</p>
          </div>
          <button type="button" className={btnCls} onClick={connect} disabled={busy} data-testid="discord-connect-button">
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}{busy ? "Waiting for Discord…" : "Connect Discord"}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface-sunken p-3" data-testid="discord-connected">
            <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-raised">{connection.avatar ? <img src={connection.avatar} alt="" className="h-full w-full object-cover" /> : <img src={iconUrl("discord", "5865f2")} alt="" className="size-5" />}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-foreground">{connection.username}</p>
              <p className="truncate text-xs text-success">@{connection.handle || connection.username} · connected</p>
            </div>
            <button type="button" className={ghostCls} onClick={connect} disabled={busy} title="Fetch your latest name, picture and badges from Discord"><RefreshCw className={`size-4 ${busy ? "animate-spin" : ""}`} aria-hidden="true" />Refresh</button>
            <button type="button" className={ghostCls} onClick={disconnect}><Unplug className="size-4" aria-hidden="true" />Disconnect</button>
          </div>
          <ToggleRow testid="widget-discord-enabled" label="Show on my page" checked={widget.enabled} onChange={set("enabled")} />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
            <div className="max-w-sm"><DiscordWidget cfg={widget} /></div>
            <div className="space-y-5">
              <div><p className="label">Size</p><div className="mt-2"><ChoiceChips testid="widget-discord-layout" value={widget.layout || "compact"} options={[["compact", "Compact"], ["expanded", "Expanded"]]} onChange={set("layout")} /></div></div>
              <div className="rounded-lg border border-line px-4">
                <ToggleRow testid="widget-discord-banner" label="Your Discord banner" checked={widget.showBanner !== false} onChange={set("showBanner")} />
                <ToggleRow testid="widget-discord-badges" label="Public Discord badges" checked={widget.showBadges !== false} onChange={set("showBadges")} />
              </div>
              <div>
                <p className="label">Button colour</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {accentPresets(user.profile.card.accent).map(([value, name]) => (
                    <button key={name} type="button" aria-pressed={widget.accent === value} onClick={() => set("accent")(value)} className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm ${widget.accent === value ? "border-primary bg-primary/5 text-foreground" : "border-line text-muted-foreground hover:border-line-strong"}`}>
                      <span className="size-3.5 rounded-full" style={{ background: value }} aria-hidden="true" />{name}
                    </button>
                  ))}
                </div>
                <div className="mt-3"><ColorRow testid="widget-discord-accent" label="Or your own" value={widget.accent} onChange={set("accent")} /></div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <SliderRow testid="widget-discord-alpha" label="Opacity" value={widget.alpha} min={0} max={1} step={0.01} onChange={set("alpha")} />
                <SliderRow testid="widget-discord-radius" label="Rounding" value={widget.radius} min={0} max={40} unit="px" onChange={set("radius")} />
                <SliderRow testid="widget-discord-glow" label="Glow" value={widget.glow || 0} min={0} max={1} step={0.05} onChange={set("glow")} />
              </div>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}

const tiktokHandle = (value) => String(value || "").trim().replace(/^https?:\/\/(www\.)?tiktok\.com\/@?/i, "").replace(/^@/, "").replace(/[/?#].*$/, "").slice(0, 40);
const tiktokVideoOk = (value) => !value || /^https:\/\/(www\.)?tiktok\.com\/@[\w.\-]+\/video\/\d+/i.test(value);

function TikTokPanel() {
  const { user, setProfile } = useStore();
  const widget = user.profile.widgets.tiktok;
  const set = (key) => (value) => setProfile(`widgets.tiktok.${key}`, value);
  const videoBad = !tiktokVideoOk(widget.videoUrl);
  return (
    <Panel title="TikTok" desc="Your TikTok name with a Follow button, and one video if you like." testid="widget-panel-tiktok">
      <div className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="TikTok username"><input data-testid="widget-tiktok-username" className={inputCls} value={widget.username ? `@${widget.username}` : ""} onChange={(e) => set("username")(tiktokHandle(e.target.value))} placeholder="@yourname" autoCapitalize="none" spellCheck={false} /></Field>
          <Field label="A video to show (optional)" hint={videoBad ? "Paste the link from Share › Copy link on a TikTok video." : "Leave it empty for just your name."}><input data-testid="widget-tiktok-videoUrl" className={inputCls} value={widget.videoUrl} onChange={(e) => set("videoUrl")(e.target.value.trim())} placeholder="https://www.tiktok.com/@you/video/…" spellCheck={false} /></Field>
        </div>
        <ToggleRow testid="widget-tiktok-enabled" label="Show on my page" checked={widget.enabled && Boolean(widget.username)} onChange={(v) => set("enabled")(v && Boolean(widget.username))} hint={widget.username ? undefined : "Add your username first."} />
        {widget.username && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
            <div className="max-w-sm"><TikTokWidget cfg={{ ...widget, videoUrl: videoBad ? "" : widget.videoUrl }} /></div>
            <div className="space-y-4">
              <ColorRow testid="widget-tiktok-accent" label="Button colour" value={widget.accent} onChange={set("accent")} />
              <div className="grid gap-4 md:grid-cols-2">
                <SliderRow testid="widget-tiktok-alpha" label="Opacity" value={widget.alpha} min={0} max={1} step={0.01} onChange={set("alpha")} />
                <SliderRow testid="widget-tiktok-radius" label="Rounding" value={widget.radius} min={0} max={32} unit="px" onChange={set("radius")} />
              </div>
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}

export default function WidgetsTab() {
  return (
    <div data-testid="widgets-tab">
      <DiscordPanel />
      <TikTokPanel />
      <p className="text-sm text-muted-foreground">On the Wall layout, widgets can also sit among your tiles: add them in the Tiles tab.</p>
    </div>
  );
}

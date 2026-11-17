import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { auth } from "../../shared/firebase.js";
import { useStore } from "./store";

const WIDGET_FIELDS = ["userId", "username", "handle", "avatar", "banner", "decoration", "guildTag", "guildBadge"];

// A result that comes back in the address is only trusted when this tab
// started a connection a moment ago, so a link someone sends you can't put
// made-up Discord details (or messages) into your page.
const PENDING_KEY = "upet-discord-pending";
const markPending = () => { try { sessionStorage.setItem(PENDING_KEY, String(Date.now())); } catch { /* private mode */ } };
const takePending = () => {
  try {
    const at = Number(sessionStorage.getItem(PENDING_KEY));
    sessionStorage.removeItem(PENDING_KEY);
    return Boolean(at) && Date.now() - at < 15 * 60 * 1000;
  } catch {
    return false;
  }
};

// Connecting Discord: a popup to Discord, back through /api/discord-callback,
// which hands the public account details (never tokens) to this page.
// Used where the widget lives (editor › Widgets) and in Settings.
export function useDiscordConnect() {
  const { user, setUser, updateProfile } = useStore();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const receiveResult = (result) => {
      if (result?.type === "upet-discord-error") {
        setBusy(false);
        toast.error(result.error || "Discord didn't connect. Try again.");
        return;
      }
      if (result?.type !== "upet-discord-connected" || result.uid !== user.uid || !/^\d{17,20}$/.test(String(result.connection?.id || ""))) return;
      const c = result.connection;
      updateProfile({
        "integrations.discord": c,
        "widgets.discord.userId": c.id,
        "widgets.discord.username": c.username,
        "widgets.discord.handle": c.handle,
        "widgets.discord.avatar": c.avatar,
        "widgets.discord.banner": c.banner,
        "widgets.discord.decoration": c.decoration,
        "widgets.discord.guildTag": c.guildTag,
        "widgets.discord.guildBadge": c.guildBadge,
        "widgets.discord.publicFlags": c.publicFlags,
        "widgets.discord.enabled": true,
      });
      setBusy(false);
      toast.success(`Discord connected as ${c.username}. Press Save to publish.`);
    };
    const receive = (event) => {
      if (event.origin !== window.location.origin || !["upet-discord-connected", "upet-discord-error"].includes(event.data?.type)) return;
      takePending();
      receiveResult(event.data);
    };
    // Without a popup, the callback comes back with the result in the address.
    const hash = window.location.hash;
    if (hash.startsWith("#discord-result=")) {
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${window.location.search}`);
      if (takePending()) {
        try { receiveResult(JSON.parse(decodeURIComponent(hash.slice("#discord-result=".length)))); }
        catch { toast.error("Discord couldn't finish connecting. Try again."); }
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [updateProfile, user.uid]);

  const connect = useCallback(async () => {
    const popup = window.open("", "upet-discord-connect", "popup,width=520,height=760");
    markPending();
    setBusy(true);
    try {
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error("Sign in again before connecting Discord.");
      const response = await fetch("/api/discord-auth", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.url) throw new Error(result.error || "Discord connection couldn't start.");
      if (popup) popup.location.href = result.url;
      else window.location.href = result.url;
    } catch (error) {
      popup?.close();
      setBusy(false);
      toast.error(error?.message || "Discord connection couldn't start.");
    }
  }, []);

  const disconnect = useCallback(() => {
    const next = { ...user.connections };
    delete next.discord;
    setUser("connections", next);
    updateProfile({
      ...Object.fromEntries(WIDGET_FIELDS.map((key) => [`widgets.discord.${key}`, ""])),
      "widgets.discord.publicFlags": 0,
      "widgets.discord.enabled": false,
    });
    toast.success("Discord disconnected. Press Save to publish.");
  }, [setUser, updateProfile, user.connections]);

  return { connection: user.connections.discord || null, busy, connect, disconnect };
}

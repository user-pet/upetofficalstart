import { Image, CreditCard, Wand2, Link2, Music, Captions, DoorOpen } from "lucide-react";

// The single list of editor sections. The tab row and Ctrl+K both read it,
// so the editor has exactly one navigation.
export const EDITOR_TABS = [
  { id: "media", label: "Media", Icon: Image },
  { id: "card", label: "Card", Icon: CreditCard },
  { id: "effects", label: "Effects & motion", Icon: Wand2 },
  { id: "links", label: "Links", Icon: Link2 },
  { id: "audio", label: "Audio", Icon: Music },
  { id: "lyrics", label: "Lyrics", Icon: Captions },
  { id: "entry", label: "Entry screen", Icon: DoorOpen },
];

export const EDITOR_SEARCH = [
  ["/dashboard/editor?tab=media", "Avatar, banner, background and cursor", "Media"],
  ["/dashboard/editor?tab=card", "Card look, layout and colours", "Card"],
  ["/dashboard/editor?tab=effects&group=background", "Backgrounds: rays, galaxy, snow, glitch", "Effects & motion"],
  ["/dashboard/editor?tab=effects&group=text", "Name and bio text effects", "Effects & motion"],
  ["/dashboard/editor?tab=effects&group=overlay", "Overlays: grain, VHS, scanlines", "Effects & motion"],
  ["/dashboard/editor?tab=effects&group=cursor", "Cursor trails", "Effects & motion"],
  ["/dashboard/editor?tab=effects&group=card", "Card motion and entrance", "Effects & motion"],
  ["/dashboard/editor?tab=links", "Links and widgets", "Links"],
  ["/dashboard/editor?tab=audio", "Music player", "Audio"],
  ["/dashboard/editor?tab=lyrics", "Synced lyrics", "Lyrics"],
  ["/dashboard/editor?tab=entry", "Click-to-enter screen and password", "Entry screen"],
];

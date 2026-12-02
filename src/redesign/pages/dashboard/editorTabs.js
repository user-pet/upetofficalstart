import { UserRound, CreditCard, Wand2, Link2, Music, DoorOpen, LayoutGrid, FileStack, Type, Image, Puzzle, Palette, LayoutTemplate } from "lucide-react";

// The single list of editor sections. The tab row and Ctrl+K both read it,
// so the editor has exactly one navigation.
export const EDITOR_TABS = [
  { id: "media", label: "You", Icon: UserRound },
  { id: "links", label: "Links", Icon: Link2 },
  { id: "widgets", label: "Widgets", Icon: Puzzle },
  { id: "card", label: "Card", Icon: CreditCard },
  { id: "tiles", label: "Tiles", Icon: LayoutGrid },
  { id: "pages", label: "Pages", Icon: FileStack },
  { id: "fonts", label: "Fonts & text", Icon: Type },
  { id: "background", label: "Background", Icon: Image },
  { id: "effects", label: "Effects", Icon: Wand2 },
  { id: "audio", label: "Music", Icon: Music },
  { id: "entry", label: "Entry", Icon: DoorOpen },
];
// The editor's top bar: a few groups, each with its parts in a row underneath.
// Parts keep their own addresses (?tab=pages), so old links still work.
export const EDITOR_GROUPS = [
  { id: "you", label: "You", Icon: UserRound, tabs: ["media"] },
  { id: "links", label: "Links", Icon: Link2, tabs: ["links", "widgets"] },
  { id: "layout", label: "Layout", Icon: LayoutTemplate, tabs: ["card", "tiles", "pages"] },
  { id: "style", label: "Style", Icon: Palette, tabs: ["background", "fonts", "effects"] },
  { id: "music", label: "Music", Icon: Music, tabs: ["audio"] },
  { id: "entry", label: "Entry", Icon: DoorOpen, tabs: ["entry"] },
];
export const groupOf = (tab) => EDITOR_GROUPS.find((group) => group.tabs.includes(tab)) || EDITOR_GROUPS[0];

// Older addresses that still open the right section.
export const TAB_ALIASES = { lyrics: "audio" };
// tab=lyrics opens Music › Lyrics (see Editor.jsx).

export const EDITOR_SEARCH = [
  ["/dashboard/editor?tab=media", "Name, bio, pictures and location", "You"],
  ["/dashboard/editor?tab=links", "Links: add, reorder, highlight, hide", "Links"],
  ["/dashboard/editor?tab=links", "Section headings and copy-to-clipboard links", "Links"],
  ["/dashboard/editor?tab=links", "Import links from Linktree", "Links"],
  ["/dashboard/editor?tab=widgets", "Discord card and connecting Discord", "Widgets"],
  ["/dashboard/editor?tab=widgets", "TikTok widget", "Widgets"],
  ["/dashboard/editor?tab=card", "Card look, layout and colours", "Card"],
  ["/dashboard/editor?tab=card", "Card frame: glow wire, circuit, corners", "Card"],
  ["/dashboard/editor?tab=tiles", "Wall tiles: clock, notes, countdown, pictures", "Tiles"],
  ["/dashboard/editor?tab=pages", "Extra pages: lists, gallery, text, dates, projects", "Pages"],
  ["/dashboard/editor?tab=pages", "Games page with real covers, platforms and your setup", "Pages"],
  ["/dashboard/editor?tab=pages", "Page templates: about me, gaming setup, calendar, developer", "Pages"],
  ["/dashboard/editor?tab=pages&part=style", "Page styles: magazine, spine, wall, collage, deck, numbers", "Pages"],
  ["/dashboard/editor?tab=pages&part=style", "Page titles: size, colour, glow, effects, counter", "Pages"],
  ["/dashboard/editor?tab=fonts", "Fonts, name size and bio style", "Fonts & text"],
  ["/dashboard/editor?tab=fonts", "Upload your own font", "Fonts & text"],
  ["/dashboard/editor?tab=background", "Backgrounds: rays, galaxy, snow, glitch", "Background"],
  ["/dashboard/editor?tab=effects&group=text", "Name and bio text effects", "Effects"],
  ["/dashboard/editor?tab=effects&group=overlay", "Overlays: grain, VHS, scanlines", "Effects"],
  ["/dashboard/editor?tab=effects&group=cursor", "Cursor shapes and trails", "Effects"],
  ["/dashboard/editor?tab=effects&group=card", "Card motion and entrance", "Effects"],
  ["/dashboard/editor?tab=audio", "Music player", "Music"],
  ["/dashboard/editor?tab=audio&part=lyrics", "Find and sync lyrics", "Music"],
  ["/dashboard/editor?tab=entry", "Click-to-enter screen and password", "Entry"],
  ["/dashboard/share", "Browser tab: icon, titles and title effects", "Share settings"],
  ["/dashboard/share", "Search engines: listing and description", "Share settings"],
  ["/dashboard/share", "Link previews: picture, blur, colour, Discord, X and iMessage", "Share settings"],
  ["/dashboard/domain", "Your own address and Discord domain verification", "Your domain"],
  ["/dashboard/donations", "Donations: PayPal, donation page and donate button", "Donations"],
  ["/dashboard/donations", "Support user.pet", "Donations"],
  ["/dashboard/editor?tab=audio&part=lyrics", "Lyric placement: captions, under the player, beside the card", "Music"],
  ["/dashboard/editor?tab=pages&part=style", "Scroll down to pages, page dots", "Pages"],
];

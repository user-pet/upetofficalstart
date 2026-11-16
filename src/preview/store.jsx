import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  defaultProfile,
  sanitizeRedesignProfile,
} from "../redesign/lib/profileModel";
import { changedPaths } from "../redesign/lib/profileDiff";
const Context = createContext(null);
const KEY = "upet-workspace-preview-v1";
// Production sanitization rejects temporary URLs. This isolated fixture additionally
// permits browser-local file data so a preview upload survives a reload.
function localProfile(source) {
  const profile = sanitizeRedesignProfile(source, "yourname");
  const localAsset = (value) =>
    /^data:(?:image|audio|video)\/[a-z0-9.+-]+;base64,/i.test(value || "");
  for (const slot of ["avatar", "banner", "background", "cursor"]) {
    if (localAsset(source.media?.[slot]?.src))
      profile.media[slot].src = source.media[slot].src;
  }
  for (const key of ["src", "cover"]) {
    if (localAsset(source.audio?.[key])) profile.audio[key] = source.audio[key];
  }
  return profile;
}
function fixture() {
  const p = defaultProfile("yourname");
  return {
    ...p,
    alias: "Your space",
    displayName: "yourname",
    bio: "Design, music, and things I’m building.",
    location: "Somewhere online",
    audio: {
      ...p.audio,
      src: new URL("./ambient.wav", import.meta.url).href,
      title: "Somewhere, softly",
      artist: "user.pet preview",
      autoplay: false,
      expandedEnabled: true,
      expandedStyle: "artwork",
      lyrics: {
        ...p.audio.lyrics,
        enabled: true,
        lines: [
          { id: "a", time: 0, text: "A little space to call your own." },
          { id: "b", time: 3, text: "A soundtrack for the in-between." },
          { id: "c", time: 6, text: "Your favourite kind of quiet." },
          { id: "d", time: 9, text: "A whole world behind one link." },
          { id: "e", time: 12, text: "Make yourself at home." },
        ],
      },
    },
    badges: ["og", "verified"],
    shownBadges: ["og", "verified"],
    views: 1284,
    viewHistory: [
      ["2026-10-23", 24],
      ["2026-10-24", 32],
      ["2026-10-25", 21],
      ["2026-10-26", 48],
      ["2026-10-27", 41],
      ["2026-10-28", 67],
      ["2026-10-29", 54],
      ["2026-10-30", 82],
      ["2026-10-31", 63],
      ["2026-11-01", 93],
      ["2026-11-02", 74],
      ["2026-11-03", 110],
      ["2026-11-04", 98],
      ["2026-11-05", 126],
    ].map(([day, count]) => ({ day, count })),
    effects: {
      ...p.effects,
      background: "aurora",
      backgroundColor: "#78bbdd",
      color2: "#997edd",
      textColor: "#e1edf8",
    },
    card: {
      ...p.card,
      cardColor: "#111720",
      bgColor: "#090c12",
      accent: "#a2d7f5",
      alpha: 0.7,
      radius: 24,
    },
    links: [
      {
        id: "portfolio",
        platform: "website",
        label: "My little corner of the web",
        url: "https://example.com",
      },
      {
        id: "music",
        platform: "spotify",
        label: "On repeat",
        url: "https://open.spotify.com",
      },
      {
        id: "photos",
        platform: "instagram",
        label: "Life lately",
        url: "https://instagram.com",
      },
    ],
  };
}
const setPath = (obj, path, value) => {
  let target = obj;
  const keys = path.replace(/\[(\d+)\]/g, ".$1").split(".");
  for (const k of keys.slice(0, -1)) target = target[k] ?? (target[k] = {});
  target[keys.at(-1)] = value;
};
const noop = async () => {};
const unavailable = async () => ({
  ok: false,
  error:
    "Account changes are unavailable in this browser-local design preview.",
});
export function StoreProvider({ children }) {
  const [saved, setSaved] = useState(() => {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? localProfile(JSON.parse(raw)) : fixture();
    } catch {
      return fixture();
    }
  });
  const [profile, setDraft] = useState(saved);
  const [storageError, setStorageError] = useState(false);
  const [theme, setTheme] = useState("dark");
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
      setStorageError(false);
    } catch {
      setStorageError(
        "Browser storage is full. This preview cannot remember your changes.",
      );
    }
  }, [saved]);
  const unsavedChanges = useMemo(() => changedPaths(saved, profile), [saved, profile]);
  const saveChanges = useCallback(() => setSaved(profile), [profile]);
  const revertChanges = useCallback(() => setDraft(saved), [saved]);
  const updateProfile = useCallback(
    (changes) =>
      setDraft((old) => {
        const next = structuredClone(old);
        for (const [path, value] of Object.entries(changes))
          setPath(next, path, value);
        return next;
      }),
    [],
  );
  const setProfile = useCallback(
    (path, value) => updateProfile({ [path]: value }),
    [updateProfile],
  );
  const replaceProfile = useCallback((p) => setDraft(localProfile(p)), []);
  const user = useMemo(
    () => ({
      uid: "design-preview",
      username: "yourname",
      email: "preview@example.test",
      role: "member",
      isLocalDev: true,
      createdAt: Date.now() - 86400000 * 42,
      profile,
      connections: {},
    }),
    [profile],
  );
  const value = {
    user,
    db: { users: { yourname: user } },
    session: { current: "yourname", accounts: ["yourname"] },
    theme,
    ready: true,
    needsClaim: false,
    isPreview: true,
    saveState: storageError ? "error" : "saved",
    unsavedChanges,
    saveChanges,
    revertChanges,
    storageError,
    setProfile,
    updateProfile,
    replaceProfile,
    setUser: () => {},
    toggleTheme: () => setTheme((v) => (v === "dark" ? "light" : "dark")),
    refreshProfileAnalytics: noop,
    refreshDirectory: noop,
    recordView: noop,
    logout: () => {},
    changePassword: unavailable,
    renameUser: unavailable,
    deleteUser: unavailable,
    grantFounder: unavailable,
    login: unavailable,
    register: unavailable,
    isTaken: async () => false,
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useStore = () => useContext(Context);
export { defaultProfile };
export function fileToDataUrl(file) {
  if (file.size > 20 * 1024 * 1024)
    return Promise.reject(new Error("Choose a file under 20 MB."));
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error("Could not read file."));
    r.readAsDataURL(file);
  });
}

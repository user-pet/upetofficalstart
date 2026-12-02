import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { subscribePublicRedesign } from "../lib/firebaseStore";
import { ProfileScene } from "../components/ProfileCard";
import { DonateView, donateScene } from "../components/DonateView";
import { Logo } from "../components/Logo";

const siteHome = () => {
  if (typeof window === "undefined") return "/";
  const { protocol, hostname, port } = window.location;
  return hostname.startsWith("donate.") ? `${protocol}//${hostname.slice(7)}${port ? `:${port}` : ""}/` : "/";
};

// Totals, recent supporters and whether PayPal is connected, from our server.
// Missing (local dev, no API) means "not connected": the page still works
// with a PayPal.me link.
export function useDonateLive(username) {
  const [live, setLive] = useState(null);
  useEffect(() => {
    if (!username) return undefined;
    let active = true;
    fetch(`/api/donate?action=page&username=${encodeURIComponent(username)}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => active && setLive(result))
      .catch(() => active && setLive(null));
    return () => { active = false; };
  }, [username]);
  return live;
}

// donate.user.pet/name (and user.pet/name/donate).
export default function DonatePage({ username: fixed = "" }) {
  const params = useParams();
  const username = String(fixed || params.username || "").toLowerCase();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const live = useDonateLive(username);

  useEffect(() => {
    setLoading(true);
    return subscribePublicRedesign(username, (result) => {
      setProfile(result);
      setLoading(false);
    }, () => {
      setProfile(null);
      setLoading(false);
    });
  }, [username]);

  useEffect(() => {
    if (!profile) return;
    const name = profile.displayName || profile.username;
    document.title = `Support ${name} (@${profile.username}) · user.pet`;
  }, [profile]);

  if (loading) return <div className="grid min-h-screen place-items-center"><Loader2 className="size-5 animate-spin text-faint" aria-label="Loading" /></div>;
  if (!profile) {
    return (
      <div className="grid min-h-screen place-items-center px-6 text-center" data-testid="donate-not-found">
        <div>
          <p className="text-sm text-faint">Page not found</p>
          <h1 className="mt-3 break-all font-display text-4xl">{username || "Nobody"}</h1>
          <p className="mt-4 text-muted-foreground">There's no donation page here.</p>
          <a href={siteHome()} className="mt-8 inline-flex h-11 items-center rounded-md bg-primary px-5 text-base font-medium text-primary-foreground hover:bg-primary/90">Go home</a>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-0 h-[100dvh]" data-testid="donate-page">
      <ProfileScene p={donateScene(profile)} scrollable pageNav={false} className="h-full w-full">
        <div className="w-full pt-[4vh]">
          <DonateView p={profile} live={live} />
        </div>
      </ProfileScene>
      <a href={siteHome()} className="absolute bottom-[max(.75rem,env(safe-area-inset-bottom))] right-4 z-20 text-white/70"><Logo className="scale-75" /></a>
    </div>
  );
}

import { useEffect, useState } from "react";
import { Navigate, useLocation, useParams } from "react-router-dom";
import { signInWithCustomToken } from "firebase/auth";
import { useStore } from "../../lib/store";
import { RouteLoading } from "../../components/RouteState";
import { auth } from "../../../shared/firebase.js";
import { isDonateHost } from "../../../shared/donate.js";
import { mainSite } from "./donationsKit";
import DonationsApp from "./DonationsApp";

/*
 * Who may open /name/donations: only name, signed in. On donate.user.pet the
 * main site hands over the sign-in with a one-time code in the address
 * (#h=…), which our server swaps for a sign-in token. The code lasts a
 * minute, works once, and is wiped from the address straight away.
 */
const takeCode = () => {
  if (typeof window === "undefined") return "";
  const match = window.location.hash.match(/^#h=([A-Za-z0-9_-]{32})$/);
  if (!match) return "";
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  return match[1];
};

export default function DonationsRoute() {
  const { username: param = "" } = useParams();
  const { user, ready, needsClaim } = useStore();
  const { pathname } = useLocation();
  const donateHost = typeof window !== "undefined" && isDonateHost(window.location.hostname);
  const [code] = useState(() => (donateHost ? takeCode() : ""));
  const [handing, setHanding] = useState(Boolean(code));

  useEffect(() => {
    if (!code) return;
    let active = true;
    fetch("/api/donate?action=redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("expired"))))
      .then(({ token }) => signInWithCustomToken(auth, token))
      .catch(() => {})
      .finally(() => active && setHanding(false));
    return () => { active = false; };
  }, [code]);

  if (handing || !ready || (code && !user)) {
    if (!handing && ready && !user) return <SignInFirst />;
    return <RouteLoading label="Opening your donations…" />;
  }
  if (needsClaim) return donateHost ? <SignInFirst /> : <Navigate to="/claim" replace />;
  if (!user) return donateHost ? <SignInFirst /> : <Navigate to={`/login?next=${pathname}`} replace />;
  const username = String(param).toLowerCase();
  if (user.username !== username) return <Navigate to={`/${encodeURIComponent(user.username)}/donations`} replace />;
  return <DonationsApp username={username} />;
}

function SignInFirst() {
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center" data-testid="donations-signin">
      <div>
        <h1 className="font-display text-3xl text-foreground">Sign in first</h1>
        <p className="mt-3 text-muted-foreground">Open Donations from your user.pet dashboard.</p>
        <a href={mainSite("/login?next=/dashboard/donations")} className="mt-8 inline-flex h-11 items-center rounded-md bg-primary px-5 text-base font-medium text-primary-foreground hover:bg-primary/90">Sign in</a>
      </div>
    </div>
  );
}

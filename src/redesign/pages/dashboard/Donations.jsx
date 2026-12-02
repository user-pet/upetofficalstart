import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../../lib/store";
import { RouteLoading } from "../../components/RouteState";
import { donationsDashboardPath } from "../../../shared/donate.js";
import { donateApi } from "../donations/donationsKit";

// Donations has its own dashboard. On user.pet that's
// donate.user.pet/name/donations, signed in with a one-time code; anywhere
// else (previews, localhost) it's /name/donations on the same site.
export default function Donations() {
  const { user } = useStore();
  const navigate = useNavigate();
  useEffect(() => {
    const path = donationsDashboardPath(user.username);
    const host = window.location.hostname;
    if (host !== "user.pet" && host !== "www.user.pet") {
      navigate(path, { replace: true });
      return;
    }
    const target = `https://donate.user.pet${path}`;
    donateApi("handoff", {})
      .then(({ code }) => window.location.replace(`${target}#h=${code}`))
      .catch(() => window.location.replace(target));
  }, [user.username, navigate]);
  return <RouteLoading label="Opening donations…" />;
}

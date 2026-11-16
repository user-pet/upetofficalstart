import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { Toaster } from "sonner";
import { StoreProvider, useStore } from "./store";
import DashboardRoute from "../redesign/pages/dashboard/DashboardRoute";
import { ProfileScene } from "../redesign/components/ProfileCard";
import "@fontsource-variable/fraunces/opsz.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "../redesign/index.css";
// Static demo: API requests are answered locally, never forwarded to a live service.
const nativeFetch = window.fetch.bind(window);
window.fetch = (input, options) => {
  const url = new URL(
    typeof input === "string"
      ? input
      : input instanceof Request
        ? input.url
        : String(input),
    location.origin,
  );
  if (url.origin === location.origin && url.pathname.startsWith("/api/"))
    return Promise.resolve(
      new Response(
        JSON.stringify(
          url.pathname === "/api/top-profiles"
            ? { profiles: [] }
            : { error: "This action is unavailable in the design preview." },
        ),
        {
          status: url.pathname === "/api/top-profiles" ? 200 : 403,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );
  return nativeFetch(input, options);
};
localStorage.setItem("upet-analytics-optout", "yes");
document.title = "user.pet · Workspace preview";
function PublicPreview() {
  const { user } = useStore();
  return (
    <>
      <ProfileScene
        p={{
          ...user.profile,
          audio: { ...user.profile.audio, autoplay: false },
        }}
        className="h-[100dvh] w-full"
        scrollable
        fitDesktop
      />
      <Link
        to="/dashboard/editor?tab=effects"
        className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/20 bg-black/80 px-5 py-3 text-xs text-white backdrop-blur"
      >
        ← Back to your workspace
      </Link>
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <StoreProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/dashboard/*" element={<DashboardRoute />} />
        <Route path="/yourname" element={<PublicPreview />} />
        <Route
          path="*"
          element={<Navigate to="/dashboard/overview" replace />}
        />
      </Routes>
    </BrowserRouter>
    <Toaster theme="dark" richColors />
  </StoreProvider>,
);

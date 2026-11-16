import { useId, useState } from "react";
import { FxText } from "./ProfileBits";
import { verifyEntryPassword } from "../lib/entryPassword";
import { useProfileFont } from "../lib/profileFonts";

export default function EntryGate({
  entry,
  accent,
  onEnter,
  reducedMotion = false,
  speed = 1,
}) {
  const passwordId = useId();
  const fontFamily = useProfileFont(entry?.font);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [failures, setFailures] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const mode =
    entry?.mode === "password" && entry.passwordHash && entry.passwordSalt
      ? "password"
      : entry?.mode === "anywhere"
        ? "anywhere"
        : "button";
  const title = entry?.title || "click to enter";

  const checkPassword = async (event) => {
    event.preventDefault();
    if (Date.now() < lockedUntil) {
      setError("Too many attempts. Please wait a few seconds and try again.");
      return;
    }
    setChecking(true);
    try {
      if (await verifyEntryPassword(password, entry)) {
        setFailures(0);
        onEnter();
      } else {
        const nextFailures = failures + 1;
        setFailures(nextFailures);
        if (nextFailures >= 5) setLockedUntil(Date.now() + 10_000);
        setError("That password is incorrect.");
        setPassword("");
      }
    } catch {
      setError("Could not check that password. Try again.");
    } finally {
      setChecking(false);
    }
  };

  const directEntry = mode !== "password";
  return (
    <div
      data-testid="profile-entry-screen"
      className={`absolute inset-0 flex flex-col items-center justify-center gap-5 px-6 text-center ${directEntry ? "cursor-pointer" : ""}`}
      style={fontFamily ? { fontFamily } : undefined}
      onClick={directEntry ? onEnter : undefined}
      onKeyDown={
        directEntry
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onEnter();
              }
            }
          : undefined
      }
      role={directEntry ? "button" : undefined}
      tabIndex={directEntry ? 0 : undefined}
      aria-label={directEntry ? "Enter profile" : undefined}
    >
      <div
        className="max-w-xl text-[1.5rem]/[2rem] font-black text-white sm:text-[2.25rem]/[2.5rem]"
        style={{ textShadow: `0 0 32px ${accent}99` }}
      >
        <FxText
          reducedMotion={reducedMotion}
          speed={speed}
          fx={entry?.textEffect || "none"}
          text={title}
        />
      </div>
      {entry?.subtitle && (
        <p className="max-w-md text-[0.875rem]/[1.25rem] text-white/75">{entry.subtitle}</p>
      )}
      {mode === "password" ? (
        <form
          onSubmit={checkPassword}
          onClick={(event) => event.stopPropagation()}
          className="flex w-full max-w-xs flex-col gap-3"
        >
          <label
            className="text-[0.75rem]/[1rem] font-medium uppercase tracking-widest text-white/70"
            htmlFor={passwordId}
          >
            Password
          </label>
          <input
            id={passwordId}
            data-testid="profile-entry-password"
            type="password"
            autoComplete="off"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setError("");
            }}
            className="rounded-[0.75rem] border border-white/25 bg-black/50 px-4 py-3 text-center text-white outline-hidden focus:border-white"
          />
          <button
            data-testid="profile-enter"
            disabled={checking}
            className="rounded-[0.75rem] px-5 py-3 text-[0.875rem]/[1.25rem] font-bold text-black disabled:opacity-50"
            style={{ background: accent }}
          >
            {checking ? "Checking…" : "Enter profile"}
          </button>
          {error && (
            <p role="alert" className="text-[0.875rem]/[1.25rem] text-red-300">
              {error}
            </p>
          )}
        </form>
      ) : (
        <span data-testid="profile-enter" className="sr-only">
          Enter profile
        </span>
      )}
    </div>
  );
}

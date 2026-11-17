import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { TERMS_VERSION } from '../../shared/terms.js';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  deleteUser as deleteFirebaseAuthUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
} from 'firebase/auth';
import { auth, firebaseConfigured, persistAuthLocally } from '../../shared/firebase.js';
import { firestore } from '../../shared/firebase.js';
import { deleteDoc, doc, onSnapshot } from 'firebase/firestore';
import { changedPaths } from './profileDiff.js';
import { isFirebaseFounder as isApprovedFounder } from '../../shared/firebaseClaims.js';
import { getSiteAccess } from './siteAccess.js';
import { claimUsername as claimFirebaseUsername, getAccountForUser, isUsernameAvailable } from '../../data/accountStore.js';
import { getProfileAnalytics, recordProfileEvent } from '../../data/analyticsStore.js';
import { getEditableRedesign, getPublicRedesign, listDirectoryProfiles, saveRedesignProfile, subscribeEditableRedesign } from './firebaseStore.js';
import { defaultProfile, sanitizeRedesignProfile } from './profileModel.js';
import { RATE_LIMITS } from '../../shared/rateLimits.js';

export const ADMIN = { username: '', password: '' };
export const RESERVED = ['auth', 'admin', 'explore', 'marketplace', 'legal', 'login', 'dashboard', 'business', 'business-verification', 'biz', 'api', 'settings', 'help', 'support', 'user', 'pet', 'claim', 'shop-auth', 'welcome', 'create-account', 'assets'];

const Ctx = createContext(null);

function clone(value) {
  return globalThis.structuredClone ? structuredClone(value) : JSON.parse(JSON.stringify(value));
}

function setAtPath(target, path, value) {
  const keys = String(path).replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean);
  let cursor = target;
  keys.slice(0, -1).forEach((key, index) => {
    const nextKey = keys[index + 1];
    if (!cursor[key] || typeof cursor[key] !== 'object') cursor[key] = /^\d+$/.test(nextKey) ? [] : {};
    cursor = cursor[key];
  });
  cursor[keys[keys.length - 1]] = value;
}

function getAtPath(target, path) {
  return String(path).replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean)
    .reduce((value, key) => value?.[key], target);
}

function timestampMs(value) {
  if (typeof value?.toMillis === 'function') return value.toMillis();
  const number = Number(value);
  return Number.isFinite(number) ? number : Date.now();
}

const LOCAL_DEV_SESSION_KEY = 'upet_local_dev_session_v1';
const LOCAL_DEV_PROFILE_KEY = 'upet_local_dev_profile_v1';
const DELETED_ACCOUNTS_KEY = 'upet_deleted_accounts_v1';
const FOUNDER_BADGES = ['founder', 'verified', 'staff', 'og', 'premium', 'booster', 'bughunter', 'donor', 'seller'];

function isLocalDevAllowed() {
  return Boolean(import.meta.env?.DEV) && typeof window !== 'undefined';
}

function readDeletedAccounts() {
  if (typeof window === 'undefined') return new Set(['amber']);
  try {
    const raw = window.localStorage.getItem(DELETED_ACCOUNTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return new Set(['amber', ...(Array.isArray(list) ? list : []).map((u) => String(u).toLowerCase())]);
  } catch {
    return new Set(['amber']);
  }
}

function markAccountDeleted(username) {
  if (typeof window === 'undefined' || !username) return;
  try {
    const cleaned = String(username).trim().toLowerCase();
    const set = readDeletedAccounts();
    set.add(cleaned);
    window.localStorage.setItem(DELETED_ACCOUNTS_KEY, JSON.stringify([...set]));
    window.localStorage.removeItem(`${LOCAL_DEV_PROFILE_KEY}_${cleaned}`);
  } catch {}
}

function unmarkAccountDeleted(username) {
  if (typeof window === 'undefined' || !username) return;
  try {
    const cleaned = String(username).trim().toLowerCase();
    if (cleaned === 'amber') return;
    const set = readDeletedAccounts();
    set.delete(cleaned);
    window.localStorage.setItem(DELETED_ACCOUNTS_KEY, JSON.stringify([...set]));
  } catch {}
}

function purgeAmberAccount() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${LOCAL_DEV_PROFILE_KEY}_amber`);
    const raw = window.localStorage.getItem(LOCAL_DEV_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.username === 'amber' || parsed?.email === 'amberepis0de.f@gmail.com') {
        window.localStorage.removeItem(LOCAL_DEV_SESSION_KEY);
        window.localStorage.removeItem(LOCAL_DEV_PROFILE_KEY);
        window.localStorage.removeItem('upet_local_dev_presets_v1');
      }
    }
    if (!window.localStorage.getItem('upet_amber_purged_v3')) {
      window.localStorage.removeItem(LOCAL_DEV_SESSION_KEY);
      window.localStorage.removeItem(LOCAL_DEV_PROFILE_KEY);
      window.localStorage.removeItem('upet_local_dev_presets_v1');
      window.localStorage.setItem('upet_amber_purged_v3', '1');
    }
  } catch {}
}

function readLocalDevSession() {
  if (!isLocalDevAllowed()) return null;
  purgeAmberAccount();
  try {
    const raw = window.localStorage.getItem(LOCAL_DEV_SESSION_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    const deleted = readDeletedAccounts();
    if (!parsed?.username || deleted.has(String(parsed.username).toLowerCase())) return null;
    return parsed;
  } catch {
    return null;
  }
}

function buildLocalDevUser(sessionInput, initialProfile = null) {
  const username = String(sessionInput?.username || '').trim().toLowerCase();
  const email = String(sessionInput?.email || `${username}@user.pet`).trim().toLowerCase();
  const role = sessionInput?.role === 'member' ? 'member' : 'founder';
  let profile = initialProfile || defaultProfile(username);
  try {
    const rawProfile = window.localStorage.getItem(`${LOCAL_DEV_PROFILE_KEY}_${username}`) || window.localStorage.getItem(LOCAL_DEV_PROFILE_KEY);
    if (!initialProfile && rawProfile) {
      const saved = JSON.parse(rawProfile);
      if (!saved.username || saved.username === username) {
        // Run the same checks as a saved profile, so local data can't hold shapes the renderer doesn't expect.
        profile = sanitizeRedesignProfile({ ...saved, username }, username);
      }
    }
    if (role === 'founder') {
      const mergedBadges = [...new Set([...(profile.badges || []), ...FOUNDER_BADGES])];
      profile = { ...profile, username, badges: mergedBadges, shownBadges: profile.shownBadges?.length ? profile.shownBadges : mergedBadges.slice(0, 4) };
    }
    window.localStorage.setItem(`${LOCAL_DEV_PROFILE_KEY}_${username}`, JSON.stringify(profile));
    window.localStorage.setItem(LOCAL_DEV_PROFILE_KEY, JSON.stringify(profile));
  } catch {}
  return {
    uid: sessionInput?.uid || `local-user-${username}`,
    isLocalDev: true,
    username,
    email,
    role,
    banned: false,
    createdAt: Number(sessionInput?.createdAt) || Date.now(),
    usernameChangedAt: 0,
    twofa: { enabled: false, secret: '' },
    connections: profile.integrations || {},
    profile,
  };
}

function friendlyAuthError(error) {
  const messages = {
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/too-many-requests': 'Too many attempts. Wait a little and try again.',
    'auth/network-request-failed': 'Check your connection and try again.',
    'auth/requires-recent-login': 'Sign out, sign back in, then try that again.',
    'auth/weak-password': 'Use a password with at least 8 characters.',
    'auth/missing-email': 'Enter your email first.',
    'auth/expired-action-code': 'This link has expired. Ask for a new one.',
    'auth/invalid-action-code': 'This link has already been used or is broken. Ask for a new one.',
    'auth/user-disabled': 'This account has been turned off. Contact support.',
    'auth/unauthorized-continue-uri': 'Password reset links can only be sent from user.pet itself.',
    'auth/email-already-in-use': 'An account already exists for this email. Log in instead.',
    'auth/unauthorized-domain': 'Add "localhost" to Firebase Console -> Authentication -> Settings -> Authorized domains for upet-c480b, or sign in with your Email & Password.',
    'auth/popup-blocked': 'Your browser blocked the Google sign-in popup. Allow popups for localhost and try again.',
    'auth/popup-closed-by-user': 'Google sign-in popup was closed before finishing.',
  };
  return messages[error?.code] || error?.message || 'Authentication could not finish.';
}

export function StoreProvider({ children }) {
  const initialLocalSession = useMemo(() => readLocalDevSession(), []);
  const initialLocalUser = useMemo(() => (initialLocalSession ? buildLocalDevUser(initialLocalSession) : null), [initialLocalSession]);
  const [firebaseUser, setFirebaseUser] = useState(() => (
    initialLocalUser
      ? { uid: initialLocalUser.uid, email: initialLocalUser.email, emailVerified: true, isLocalDev: true }
      : null
  ));
  const [siteRole, setSiteRole] = useState(() => (initialLocalUser ? initialLocalUser.role : 'member'));
  const [user, setUserState] = useState(() => initialLocalUser);
  const [directory, setDirectory] = useState(() => (initialLocalUser ? [{ ...initialLocalUser, profile: initialLocalUser.profile }] : []));
  const [ready, setReady] = useState(() => Boolean(initialLocalUser));
  const [needsClaim, setNeedsClaim] = useState(false);
  // The site is dark-only for now; a light palette would be one more token block.
  const theme = 'dark';
  const [storageError, setStorageError] = useState(false);
  const [saveState, setSaveState] = useState('saved');
  const dirty = useRef(false);
  const editVersion = useRef(0);
  // Edits are held as a draft until the owner presses Save (one combined write).
  const [baseline, setBaseline] = useState(null);
  const baselineRef = useRef(null);
  baselineRef.current = baseline;
  const commitRequested = useRef(false);
  const lastSaveAt = useRef(0);
  const [commitTick, setCommitTick] = useState(0);
  const saveTimer = useRef(null);
  const profileSaveQueue = useRef(Promise.resolve());
  const registeringRef = useRef(false);
  const directoryRequest = useRef(null);
  const directoryLoadedAt = useRef(0);
  const accountLoad = useRef(null);
  const profileAnalyticsLoad = useRef(null);
  const currentUserRef = useRef(null);
  currentUserRef.current = user;

  const refreshDirectory = useCallback(async (force = false) => {
    if (directoryRequest.current) return directoryRequest.current;
    if (!force && Date.now() - directoryLoadedAt.current < 5 * 60 * 1000) return;
    directoryRequest.current = (async () => {
      const deleted = readDeletedAccounts();
      const rawProfiles = await listDirectoryProfiles();
      const profiles = rawProfiles.filter((entry) => !deleted.has(String(entry.username || '').toLowerCase()));
      try {
        const response = await fetch('/api/top-profiles');
        if (!response.ok) throw new Error('Could not load profile views.');
        const payload = await response.json();
        const viewsByUsername = new Map((payload.profiles || []).map((entry) => [entry.username, Number(entry.views) || 0]));
        setDirectory(profiles.map((entry) => ({
          ...entry,
          profile: { ...entry.profile, views: viewsByUsername.get(entry.username) ?? 0 },
        })));
      } catch {
        setDirectory(profiles);
      }
      directoryLoadedAt.current = Date.now();
    })();
    try { await directoryRequest.current; }
    finally { directoryRequest.current = null; }
  }, []);

  const loadAccount = useCallback((authUser, force = false) => {
    const previous = accountLoad.current;
    if (!force && previous?.uid === authUser.uid) {
      if (previous.promise) return previous.promise;
      if (Date.now() - previous.loadedAt < 3000) return Promise.resolve(previous.result);
    }
    const promise = (async () => {
      const account = await getAccountForUser(authUser);
      if (!account?.username) {
        setNeedsClaim(true);
        setUserState(null);
        return null;
      }
      let profile = await getEditableRedesign(authUser, account.username);
      const role = (isApprovedFounder(authUser) || isLocalDevAllowed()) ? 'founder' : 'member';
      if (role === 'founder') {
        const mergedBadges = [...new Set([...(profile.badges || []), ...FOUNDER_BADGES])];
        profile = {
          ...profile,
          badges: mergedBadges,
          shownBadges: profile.shownBadges?.length ? profile.shownBadges : mergedBadges.slice(0, 4),
        };
      }
      const next = {
        uid: authUser.uid,
        username: account.username,
        email: authUser.email || '',
        role,
        banned: false,
        createdAt: timestampMs(account.createdAt),
        usernameChangedAt: account.usernameChangedAt ? timestampMs(account.usernameChangedAt) : 0,
        twofa: { enabled: false, secret: '' },
        connections: profile.integrations || {},
        profile,
      };
      dirty.current = false;
      setNeedsClaim(false);
      setSiteRole(role);
      setUserState(next);
      setDirectory((rows) => {
        const listed = rows.find((row) => row.username === next.username);
        const views = Number(listed?.profile?.views ?? next.profile.views) || 0;
        return [{ ...next, profile: { ...next.profile, views } }, ...rows.filter((row) => row.username !== next.username)];
      });
      return next;
    })();
    accountLoad.current = { uid: authUser.uid, promise, loadedAt: 0, result: null };
    promise.then((result) => {
      if (accountLoad.current?.promise === promise) accountLoad.current = { uid: authUser.uid, promise: null, loadedAt: Date.now(), result };
    }, () => {
      if (accountLoad.current?.promise === promise) accountLoad.current = null;
    });
    return promise;
  }, []);

  const switchToAccount = useCallback(async (accountInput) => {
    const rawObj = typeof accountInput === 'string'
      ? (accountInput.includes('@') ? { email: accountInput } : { username: accountInput })
      : (accountInput || {});
    const rawEmail = String(rawObj.email || '').trim().toLowerCase();
    const rawUsername = String(rawObj.username || (rawEmail ? rawEmail.split('@')[0] : '')).trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
    if (!rawUsername || rawUsername === 'amber') {
      return { ok: false, error: 'Enter a valid username or email address.' };
    }
    unmarkAccountDeleted(rawUsername);
    const email = rawEmail || `${rawUsername}@user.pet`;
    const role = rawObj.role === 'member' ? 'member' : 'founder';

    let initialProfile = null;
    let hasSavedLocal = false;
    try {
      const savedLocal = window.localStorage.getItem(`${LOCAL_DEV_PROFILE_KEY}_${rawUsername}`);
      if (savedLocal) {
        initialProfile = JSON.parse(savedLocal);
        hasSavedLocal = true;
      }
    } catch {}

    const sessionData = {
      uid: `local-user-${rawUsername}`,
      email,
      username: rawUsername,
      role,
      createdAt: Date.now(),
    };
    try {
      window.localStorage.setItem(LOCAL_DEV_SESSION_KEY, JSON.stringify(sessionData));
      window.dispatchEvent(new Event('upet-local-auth-change'));
    } catch {}
    const localUser = buildLocalDevUser(sessionData, initialProfile);
    setSiteRole(role);
    setFirebaseUser({ uid: localUser.uid, email: localUser.email, emailVerified: true, isLocalDev: true });
    setNeedsClaim(false);
    setUserState(localUser);
    setStorageError(false);
    setSaveState('saved');
    setDirectory((rows) => [
      { ...localUser, profile: localUser.profile },
      ...rows.filter((row) => row.username !== localUser.username),
    ]);
    setReady(true);

    if (!hasSavedLocal) {
      getPublicRedesign(rawUsername).then((remote) => {
        if (!remote || currentUserRef.current?.username !== rawUsername) return;
        const hydrated = buildLocalDevUser(sessionData, remote);
        setUserState(hydrated);
        setDirectory((rows) => [
          { ...hydrated, profile: hydrated.profile },
          ...rows.filter((row) => row.username !== hydrated.username),
        ]);
      }).catch(() => {});
    }

    return { ok: true, needsClaim: false, username: rawUsername, user: localUser };
  }, []);

  useEffect(() => {
    purgeAmberAccount();
    const localSession = readLocalDevSession();
    if (localSession?.username) {
      switchToAccount(localSession);
      return undefined;
    }
    if (!auth || !firebaseConfigured) {
      setReady(true);
      return undefined;
    }
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      if (!active) return;
      if (readLocalDevSession()) return;
      if (!authUser) {
        accountLoad.current = null;
        setFirebaseUser(null);
        setUserState(null);
        setNeedsClaim(false);
        setReady(true);
        return;
      }
      if (registeringRef.current) return;
      // "No access" signs you out; "couldn't check" (a phone losing signal, a
      // slow token refresh) must not. Retry, then carry on: Firestore rules and
      // the server still check access on every request.
      let access = null;
      let unchecked = false;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try { access = await getSiteAccess(authUser); unchecked = false; break; }
        catch { unchecked = true; await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1))); }
      }
      if (!active) return;
      if (unchecked) access = { role: 'unverified', source: 'offline' };
      if (!access) {
        accountLoad.current = null;
        await signOut(auth).catch(() => {});
        if (active) {
          setFirebaseUser(null);
          setUserState(null);
          setReady(true);
        }
        return;
      }
      setSiteRole(isLocalDevAllowed() ? 'founder' : access.role);
      setFirebaseUser(authUser);
      try {
        await loadAccount(authUser);
        if (active) setStorageError(false);
      } catch (error) {
        if (active) setStorageError(error?.message || 'Could not load your profile.');
      } finally {
        if (active) setReady(true);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadAccount, switchToAccount]);

  useEffect(() => {
    if (!firebaseUser?.email || firebaseUser?.isLocalDev || siteRole !== 'member' || !firestore) return undefined;
    return onSnapshot(doc(firestore, 'accessInvites', firebaseUser.email.trim().toLowerCase()), (snapshot) => {
      if (snapshot.exists() && snapshot.data().active === true && snapshot.data().role === 'member') return;
      signOut(auth).catch(() => {}).finally(() => {
        setFirebaseUser(null);
        setUserState(null);
        setNeedsClaim(false);
      });
    }, () => {});
  }, [firebaseUser?.uid, firebaseUser?.email, firebaseUser?.isLocalDev, siteRole]);
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  // Whatever is on screen while nothing is pending is the saved profile.
  useEffect(() => {
    if (!user?.profile) { setBaseline(null); return; }
    if (!dirty.current) setBaseline(user.profile);
  }, [user?.profile]);

  const unsavedChanges = useMemo(() => (
    user?.profile && baseline && dirty.current ? changedPaths(baseline, user.profile) : []
  ), [baseline, user?.profile]);

  useEffect(() => {
    if (!unsavedChanges.length) return undefined;
    const warn = (event) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsavedChanges.length]);

  useEffect(() => {
    if (!dirty.current || !commitRequested.current || !firebaseUser || !user?.username) return undefined;
    clearTimeout(saveTimer.current);
    setSaveState('saving');
    saveTimer.current = setTimeout(async () => {
      const savingVersion = editVersion.current;
      if (firebaseUser.isLocalDev || user.isLocalDev) {
        try {
          const nextProfile = clone(currentUserRef.current.profile);
          window.localStorage.setItem(`${LOCAL_DEV_PROFILE_KEY}_${user.username}`, JSON.stringify(nextProfile));
          window.localStorage.setItem(LOCAL_DEV_PROFILE_KEY, JSON.stringify(nextProfile));
          window.dispatchEvent(new Event('upet-local-profile-saved'));
          commitRequested.current = false;
          setBaseline(nextProfile);
          if (savingVersion === editVersion.current) {
            dirty.current = false;
            setSaveState('saved');
          } else setSaveState('saved');
          setStorageError(false);
          setDirectory((rows) => rows.map((row) => row.username === user.username ? {
            ...row,
            profile: { ...nextProfile, views: Number(row.profile?.views ?? nextProfile.views) || 0 },
          } : row));
        } catch (error) {
          commitRequested.current = false;
          setSaveState('error');
          setStorageError(error?.message || 'Your local profile changes could not be saved.');
        }
        return;
      }
      try {
        const snapshot = clone(currentUserRef.current.profile);
        const pending = profileSaveQueue.current.catch(() => {}).then(() => saveRedesignProfile(firebaseUser, user.username, snapshot, { publish: true }));
        profileSaveQueue.current = pending;
        const saved = await pending;
        const isLatest = savingVersion === editVersion.current;
        commitRequested.current = false;
        setBaseline(saved);
        if (!isLatest) setSaveState('saved');
        if (isLatest) {
          dirty.current = false;
          setSaveState('saved');
          setUserState((current) => current && current.uid === firebaseUser.uid
            ? { ...current, profile: saved, connections: saved.integrations || {} }
            : current);
        }
        setStorageError(false);
        setDirectory((rows) => rows.map((row) => row.username === user.username ? {
          ...row,
          profile: { ...saved, views: Number(row.profile?.views ?? saved.views) || 0 },
        } : row));
      } catch (error) {
        if (isLocalDevAllowed()) {
          try {
            const nextProfile = clone(currentUserRef.current.profile);
            window.localStorage.setItem(`${LOCAL_DEV_PROFILE_KEY}_${user.username}`, JSON.stringify(nextProfile));
            window.localStorage.setItem(LOCAL_DEV_PROFILE_KEY, JSON.stringify(nextProfile));
            commitRequested.current = false;
            setBaseline(nextProfile);
            if (savingVersion === editVersion.current) dirty.current = false;
            setSaveState('saved');
            setStorageError(false);
            return;
          } catch {}
        }
        commitRequested.current = false;
        setSaveState('error');
        setStorageError(error?.message || 'Your changes could not be saved.');
      } finally {
        lastSaveAt.current = Date.now();
      }
    }, Math.max(0, lastSaveAt.current + RATE_LIMITS.profileSaveDelayMs - Date.now()));
    return () => clearTimeout(saveTimer.current);
  }, [firebaseUser, user, commitTick]);

  // Save: publish the draft in one write. Unchanged drafts are not written.
  const saveChanges = useCallback(() => {
    const current = currentUserRef.current;
    if (!dirty.current || !current) return;
    if (baselineRef.current && !changedPaths(baselineRef.current, current.profile).length) {
      dirty.current = false;
      setBaseline(current.profile);
      return;
    }
    commitRequested.current = true;
    setCommitTick((tick) => tick + 1);
  }, []);

  // Revert: drop the draft and show the last saved profile again.
  const revertChanges = useCallback(() => {
    const saved = baselineRef.current;
    if (!saved || saveState === 'saving') return;
    clearTimeout(saveTimer.current);
    dirty.current = false;
    commitRequested.current = false;
    editVersion.current += 1;
    if (currentUserRef.current) {
      history.current.past.push(currentUserRef.current.profile);
      history.current.future = [];
    }
    setUserState((current) => current ? { ...current, profile: clone(saved), connections: saved.integrations || {} } : current);
    setHistoryTick((tick) => tick + 1);
    setSaveState('saved');
    setStorageError(false);
  }, [saveState]);

  useEffect(() => {
    if (!firebaseUser?.uid || firebaseUser?.isLocalDev || !user?.username || !firestore) return undefined;
    return subscribeEditableRedesign(firebaseUser, user.username, (profile) => {
      if (!profile || dirty.current) return;
      setUserState((current) => {
        if (!current || current.uid !== firebaseUser.uid || current.username !== user.username) return current;
        return { ...current, profile, connections: profile.integrations || {} };
      });
      setDirectory((rows) => rows.map((row) => row.username === user.username ? {
        ...row,
        profile: { ...profile, views: Number(row.profile?.views ?? profile.views) || 0 },
      } : row));
    }, (error) => setStorageError(error?.message || 'Live profile sync stopped.'));
  }, [firebaseUser?.uid, firebaseUser?.isLocalDev, user?.username]);

  const login = useCallback(async (email, password) => {
    const rawInput = String(email || '').trim();
    if (!rawInput) return { ok: false, error: 'Enter your email address.' };
    if (!auth || !firebaseConfigured) {
      return { ok: false, error: 'Firebase is not configured.' };
    }
    try {
      await persistAuthLocally();
      const credential = await signInWithEmailAndPassword(auth, rawInput, password || '');
      const access = await getSiteAccess(credential.user);
      if (!access) {
        await signOut(auth);
        return { ok: false, error: 'This account has no active Upet access invitation.' };
      }
      setSiteRole(isLocalDevAllowed() ? 'founder' : access.role);
      setFirebaseUser(credential.user);
      const loaded = await loadAccount(credential.user);
      return { ok: true, needsClaim: !loaded };
    } catch (error) {
      return { ok: false, code: error?.code, error: friendlyAuthError(error) };
    }
  }, [loadAccount]);

  const loginWithGoogle = useCallback(async () => {
    if (!auth || !firebaseConfigured) {
      return { ok: false, error: 'Firebase is not configured.' };
    }
    try {
      await persistAuthLocally();
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const credential = await signInWithPopup(auth, provider);
      const access = await getSiteAccess(credential.user);
      if (!access) {
        await signOut(auth);
        return { ok: false, error: 'This Google account has no active Upet access invitation.' };
      }
      setSiteRole(isLocalDevAllowed() ? 'founder' : access.role);
      setFirebaseUser(credential.user);
      const loaded = await loadAccount(credential.user);
      return { ok: true, needsClaim: !loaded };
    } catch (error) {
      return { ok: false, code: error?.code, error: friendlyAuthError(error) };
    }
  }, [loadAccount]);

  // Invite-only sign-up: the server checks the invite before creating the
  // account, then we sign straight in with the new password.
  const register = useCallback(async (email, password) => {
    if (!auth || !firebaseConfigured) {
      return { ok: false, error: 'Firebase is not configured.' };
    }
    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: String(email).trim().toLowerCase(), password: password || '', terms: TERMS_VERSION }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const wait = Number(response.headers.get('Retry-After')) || 0;
        return { ok: false, error: result.error || 'Your account could not be created.', retryAfter: wait };
      }
    } catch {
      return { ok: false, error: 'Check your connection and try again.' };
    }
    return login(email, password);
  }, [login]);

  const logout = useCallback(async () => {
    try {
      window.localStorage.removeItem(LOCAL_DEV_SESSION_KEY);
      window.dispatchEvent(new Event('upet-local-auth-change'));
    } catch {}
    if (auth) await signOut(auth).catch(() => {});
    accountLoad.current = null;
    setFirebaseUser(null);
    setSiteRole('member');
    setUserState(null);
    setNeedsClaim(false);
  }, []);

  const claimUsername = useCallback(async (rawUsername) => {
    if (!firebaseUser) return { ok: false, error: 'Sign in first.' };
    if (firebaseUser.isLocalDev) {
      const cleaned = String(rawUsername || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
      if (cleaned.length < 3) return { ok: false, error: 'Use at least 3 characters.' };
      await switchToAccount({ email: firebaseUser.email, username: cleaned });
      return { ok: true, username: cleaned };
    }
    try {
      const result = await claimFirebaseUsername(firebaseUser, rawUsername, siteRole);
      const loaded = await loadAccount(firebaseUser, true);
      if (loaded) await saveRedesignProfile(firebaseUser, result.username, loaded.profile, { publish: true });
      return { ok: true, username: result.username };
    } catch (error) {
      return { ok: false, error: error?.message || 'That username could not be claimed.' };
    }
  }, [firebaseUser, loadAccount, siteRole, switchToAccount]);

  // Undo history for the draft. Quick edits to the same setting (a slider
  // drag, typing) group into one step; anything else starts a new step.
  const history = useRef({ past: [], future: [], lastKey: '', lastAt: 0 });
  const [historyTick, setHistoryTick] = useState(0);
  const remember = (profile, key) => {
    const h = history.current;
    const now = Date.now();
    if (!(key === h.lastKey && now - h.lastAt < 800)) {
      h.past.push(profile);
      if (h.past.length > 60) h.past.shift();
    }
    h.future = [];
    h.lastKey = key;
    h.lastAt = now;
    setHistoryTick((tick) => tick + 1);
  };
  const stepHistory = useCallback((from, to) => {
    const h = history.current;
    if (!h[from].length) return;
    const current = currentUserRef.current;
    if (!current) return;
    const profile = h[from].pop();
    h[to].push(current.profile);
    h.lastKey = '';
    dirty.current = true;
    editVersion.current += 1;
    setUserState((state) => (state ? { ...state, profile, connections: profile.integrations || {} } : state));
    setHistoryTick((tick) => tick + 1);
  }, []);
  const undo = useCallback(() => stepHistory('past', 'future'), [stepHistory]);
  const redo = useCallback(() => stepHistory('future', 'past'), [stepHistory]);
  const canUndo = historyTick >= 0 && history.current.past.length > 0;
  const canRedo = historyTick >= 0 && history.current.future.length > 0;

  const updateProfile = useCallback((updates) => {
    const before = currentUserRef.current;
    if (before && !Object.entries(updates).every(([path, value]) => Object.is(getAtPath(before.profile, path), value))) {
      remember(before.profile, Object.keys(updates).sort().join('|'));
    }
    setUserState((current) => {
      if (!current) return current;
      if (Object.entries(updates).every(([path, value]) => Object.is(getAtPath(current.profile, path), value))) return current;
      const next = clone(current);
      Object.entries(updates).forEach(([path, value]) => setAtPath(next.profile, path, value));
      if (Object.keys(updates).some((path) => path === 'integrations' || path.startsWith('integrations.'))) next.connections = next.profile.integrations;
      dirty.current = true;
      editVersion.current += 1;
      return next;
    });
  }, []);

  const setProfile = useCallback((path, value) => updateProfile({ [path]: value }), [updateProfile]);

  const setUser = useCallback((path, value) => {
    if (path === 'email' || path === 'password' || path === 'twofa') return;
    if (path === 'connections' || path.startsWith('connections.')) {
      setProfile(path.replace(/^connections/, 'integrations'), value);
      return;
    }
    setUserState((current) => {
      if (!current) return current;
      const next = clone(current);
      setAtPath(next, path, value);
      return next;
    });
  }, [setProfile]);

  const replaceProfile = useCallback((profile) => {
    setUserState((current) => {
      if (!current) return current;
      const nextProfile = clone(profile);
      dirty.current = true;
      editVersion.current += 1;
      return { ...current, profile: nextProfile, connections: nextProfile.integrations || {} };
    });
  }, []);

  const changePassword = useCallback(async (currentPassword, nextPassword) => {
    if (!auth?.currentUser?.email) return { ok: false, error: 'Sign in again first.' };
    try {
      const credential = EmailAuthProvider.credential(auth.currentUser.email, currentPassword);
      await reauthenticateWithCredential(auth.currentUser, credential);
      await updatePassword(auth.currentUser, nextPassword);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: friendlyAuthError(error) };
    }
  }, []);

  const resetPassword = useCallback(async (email = firebaseUser?.email) => {
    const address = String(email || '').trim().toLowerCase();
    if (!address) return { ok: false, error: 'Enter your email first.' };
    if (!auth) return { ok: false, error: 'Password reset is not available here.' };
    try {
      // On user.pet the email's link brings people back to the login page
      // afterwards. Other hosts (previews) aren't allowed as a return address.
      const onSite = /^(www\.)?user\.pet$/.test(window.location.hostname);
      await sendPasswordResetEmail(auth, address, onSite ? { url: `${window.location.origin}/login?reset=done` } : undefined);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: friendlyAuthError(error) };
    }
  }, [firebaseUser]);

  const isTaken = useCallback(async (name) => {
    if (RESERVED.includes(String(name).toLowerCase())) return true;
    if (firebaseUser?.isLocalDev) return false;
    try { return !(await isUsernameAvailable(name, firebaseUser)); }
    catch { return firebaseUser?.isLocalDev ? false : true; }
  }, [firebaseUser]);

  const recordView = useCallback((username) => recordProfileEvent(username, 'view'), []);
  const recordClick = useCallback((username, linkId) => recordProfileEvent(username, 'click', linkId), []);
  const [profileAnalytics, setProfileAnalytics] = useState(null);
  const refreshProfileAnalytics = useCallback(async () => {
    const username = currentUserRef.current?.username;
    if (!username || firebaseUser?.isLocalDev) return;
    const previous = profileAnalyticsLoad.current;
    if (previous?.username === username && previous.until > Date.now()) return previous.promise;
    const promise = (async () => {
      const analytics = await getProfileAnalytics(username);
      setUserState((current) => current?.username === username ? {
        ...current,
        profile: {
          ...current.profile,
          views: analytics.views,
          viewHistory: Object.entries(analytics.byDay || {}).sort(([a], [b]) => String(a).localeCompare(String(b))).map(([day, count]) => ({ day, count })),
        },
      } : current);
      setProfileAnalytics({ clicks: analytics.clicks, clickRate: analytics.clickRate, byLink: analytics.byLink, byDevice: analytics.byDevice, byReferrer: analytics.byReferrer, sampleLimit: analytics.sampleLimit });
    })();
    profileAnalyticsLoad.current = { username, until: Date.now() + 5 * 60 * 1000, promise };
    try { await promise; }
    catch (error) {
      if (profileAnalyticsLoad.current?.promise === promise) profileAnalyticsLoad.current = null;
      throw error;
    }
  }, [firebaseUser?.isLocalDev]);

  const renameUser = useCallback(async (rawUsername) => {
    if (!firebaseUser || !currentUserRef.current?.username) return { ok: false, error: 'Sign in again first.' };
    if (firebaseUser.isLocalDev) {
      const cleaned = String(rawUsername || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
      if (cleaned.length < 3) return { ok: false, error: 'Use at least 3 characters.' };
      if (RESERVED.includes(cleaned)) return { ok: false, error: 'That username is reserved.' };
      const oldUsername = currentUserRef.current.username;
      const currentProfile = clone(currentUserRef.current.profile);
      currentProfile.username = cleaned;
      try {
        window.localStorage.setItem(`${LOCAL_DEV_PROFILE_KEY}_${cleaned}`, JSON.stringify(currentProfile));
        window.localStorage.removeItem(`${LOCAL_DEV_PROFILE_KEY}_${oldUsername}`);
      } catch {}
      await switchToAccount({ email: firebaseUser.email, username: cleaned });
      setDirectory((rows) => rows.filter((r) => r.username !== oldUsername));
      return { ok: true, username: cleaned, nextChangeAt: Date.now() };
    }
    const current = currentUserRef.current;
    clearTimeout(saveTimer.current);
    try {
      if (dirty.current) {
        setSaveState('saving');
        await saveRedesignProfile(firebaseUser, current.username, current.profile, { publish: true });
        dirty.current = false;
      }
      const token = await firebaseUser.getIdToken();
      const response = await fetch('/api/username', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: rawUsername }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Username could not be changed.');
      await loadAccount(firebaseUser, true);
      await refreshDirectory(true);
      setSaveState('saved');
      setStorageError(false);
      return { ok: true, username: result.username, nextChangeAt: result.nextChangeAt };
    } catch (error) {
      setSaveState(dirty.current ? 'error' : 'saved');
      return { ok: false, error: error?.message || 'Username could not be changed.' };
    }
  }, [firebaseUser, loadAccount, refreshDirectory, switchToAccount]);

  const grantFounder = useCallback(() => {
    // Refreshes badges for an account that is already a founder. The role
    // itself only ever comes from signed token claims (or local dev).
    if (currentUserRef.current?.role !== 'founder') return { ok: false, error: 'Only founders can do this.' };
    setSiteRole('founder');
    setUserState((current) => {
      if (!current) return current;
      const mergedBadges = [...new Set([...(current.profile?.badges || []), ...FOUNDER_BADGES])];
      const nextProfile = {
        ...current.profile,
        badges: mergedBadges,
        shownBadges: current.profile?.shownBadges?.length ? current.profile.shownBadges : mergedBadges.slice(0, 4),
      };
      try {
        const sessionRaw = window.localStorage.getItem(LOCAL_DEV_SESSION_KEY);
        if (sessionRaw) {
          const parsed = JSON.parse(sessionRaw);
          window.localStorage.setItem(LOCAL_DEV_SESSION_KEY, JSON.stringify({ ...parsed, role: 'founder' }));
        }
        window.localStorage.setItem(`${LOCAL_DEV_PROFILE_KEY}_${current.username}`, JSON.stringify(nextProfile));
        window.localStorage.setItem(LOCAL_DEV_PROFILE_KEY, JSON.stringify(nextProfile));
        window.dispatchEvent(new Event('upet-local-auth-change'));
      } catch {}
      dirty.current = true;
      editVersion.current += 1;
      return { ...current, role: 'founder', profile: nextProfile };
    });
    commitRequested.current = true;
    setCommitTick((tick) => tick + 1);
    return { ok: true };
  }, []);

  const deleteUser = useCallback(async (targetUsername) => {
    const usernameToDelete = String(targetUsername || currentUserRef.current?.username || '').trim().toLowerCase();
    clearTimeout(saveTimer.current);
    dirty.current = false;
    try {
      if (usernameToDelete) markAccountDeleted(usernameToDelete);
      window.localStorage.removeItem(LOCAL_DEV_SESSION_KEY);
      window.localStorage.removeItem(LOCAL_DEV_PROFILE_KEY);
      if (usernameToDelete) window.localStorage.removeItem(`${LOCAL_DEV_PROFILE_KEY}_${usernameToDelete}`);
      window.localStorage.removeItem('upet_local_dev_presets_v1');
      window.dispatchEvent(new Event('upet-local-auth-change'));
    } catch {}
    if (firestore && auth?.currentUser?.uid) {
      await deleteDoc(doc(firestore, 'profileDrafts', auth.currentUser.uid)).catch(() => {});
    }
    if (auth?.currentUser) {
      await deleteFirebaseAuthUser(auth.currentUser).catch(() => signOut(auth).catch(() => {}));
    }
    accountLoad.current = null;
    setFirebaseUser(null);
    setSiteRole('member');
    setUserState(null);
    setNeedsClaim(false);
    if (usernameToDelete) {
      setDirectory((rows) => rows.filter((row) => row.username !== usernameToDelete));
    }
    return { ok: true, deletedUsername: usernameToDelete };
  }, []);

  const adminSet = useCallback((username, path, value) => {
    setDirectory((rows) => rows.map((row) => {
      if (row.username !== username) return row;
      const next = clone(row);
      setAtPath(next, path, value);
      return next;
    }));
    if (currentUserRef.current?.username === username) {
      setUserState((current) => {
        if (!current) return current;
        const next = clone(current);
        setAtPath(next, path, value);
        return next;
      });
    }
  }, []);

  const switchTo = useCallback((accountInput) => switchToAccount(accountInput), [switchToAccount]);

  const db = useMemo(() => ({ users: Object.fromEntries(directory.map((entry) => [entry.username, entry])) }), [directory]);
  const session = useMemo(() => ({ current: user?.username || null, accounts: user ? [user.username] : [] }), [user]);
  const value = {
    db, user, session, theme, ready, needsClaim, saveState, storageError,
    unsavedChanges, saveChanges, revertChanges, undo, redo, canUndo, canRedo,
    toggleTheme: () => {},
    login,
    loginWithGoogle,
    register,
    logout,
    claimUsername,
    setProfile,
    updateProfile,
    replaceProfile,
    setUser,
    changePassword,
    resetPassword,
    adminSet,
    deleteUser,
    grantFounder,
    renameUser,
    isTaken,
    recordView,
    refreshProfileAnalytics,
    profileAnalytics,
    recordClick,
    switchTo,
    switchToAccount,
    refreshDirectory,
  };
  return createElement(Ctx.Provider, { value }, children);
}

export const useStore = () => useContext(Ctx);

export async function fileToDataUrl(file, _max = 900, kind = 'image') {
  if (!auth?.currentUser) {
    if (readLocalDevSession() && typeof FileReader !== 'undefined') {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file locally.'));
        reader.readAsDataURL(file);
      });
    }
    throw new Error('Sign in before uploading files.');
  }
  const normalizedKind = file?.type?.startsWith('audio/') ? 'audio' : kind;
  const { uploadProfileAsset } = await import('../../data/mediaStore.js');
  return uploadProfileAsset(auth.currentUser, normalizedKind, file);
}

export { defaultProfile };

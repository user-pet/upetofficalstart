import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, MailCheck, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useStore } from '../lib/store';
import { inputCls, btnCls, ghostCls } from '../components/Controls';
import { DISCORD_URL } from "../../shared/links.js";
import { auth } from "../../shared/firebase.js";
import { acceptTerms } from "../lib/terms";


// Only paths on this site: a link like /login?next=//evil.com must not send
// someone elsewhere right after they log in.
const safeNext = (value) => {
  const path = String(value || '');
  return /^\/(?![/\\])/.test(path) ? path : '';
};

export default function Login() {
  const { login, loginWithGoogle, register, resetPassword } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(() => params.get('mode') === 'signup');
  // New accounts accept the Terms before they're created.
  const [agreed, setAgreed] = useState(false);
  const [domainHint, setDomainHint] = useState(false);
  // Password reset: 'off', 'ask' (email form) or 'sent'.
  const [reset, setReset] = useState(() => (params.get('forgot') ? 'ask' : 'off'));
  const [resendIn, setResendIn] = useState(0);
  useEffect(() => {
    if (params.get('reset') === 'done') toast.success('Password changed. Log in with your new one.');
  }, [params]);
  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setTimeout(() => setResendIn((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const submit = async (event) => {
    event.preventDefault();
    if (creating && !agreed) return toast.error('Please accept the Terms of Service to create your account.');
    setBusy(true);
    const result = creating ? await register(email, password) : await login(email, password);
    if (result.ok && creating) await acceptTerms(auth?.currentUser?.uid).catch(() => {});
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(creating ? 'Your account is ready.' : 'Welcome back');
    const requested = safeNext(params.get('next'));
    navigate(result.needsClaim ? `/claim${params.get('claim') ? `?username=${encodeURIComponent(params.get('claim'))}` : ''}` : requested || '/dashboard');
  };

  const sendReset = async (event) => {
    event?.preventDefault();
    setBusy(true);
    const result = await resetPassword(email.trim());
    setBusy(false);
    if (!result.ok) return toast.error(result.error);
    setReset('sent');
    setResendIn(60);
  };

  const googleLogin = async () => {
    setBusy(true);
    setDomainHint(false);
    const result = await loginWithGoogle();
    setBusy(false);
    if (!result.ok) {
      if (result.code === 'auth/unauthorized-domain') setDomainHint(true);
      toast.error(result.error);
      return;
    }
    toast.success('Welcome back');
    navigate(result.needsClaim ? '/claim' : safeNext(params.get('next')) || '/dashboard');
  };

  return (
    <section className="page grid min-h-[calc(100dvh-var(--upet-header-h))] items-center gap-12 py-16 lg:grid-cols-2">
      <div className="hidden lg:block">
        <p className="label">{creating ? 'Invite-only for now' : 'Welcome back'}</p>
        <h1 className="mt-4 font-display text-6xl">{creating ? <>Make a page that looks like <span className="text-primary">you.</span></> : <>Your page missed <span className="text-primary">you.</span></>}</h1>
        <p className="mt-5 max-w-md text-lg text-muted-foreground">{creating ? 'New accounts open with an invite from the team. Use the email address your invite was sent to.' : 'Log in to change your look, your links and your music.'}</p>
      </div>
      {reset !== 'off' ? (
        <div className="panel mx-auto w-full max-w-sm p-6 sm:p-8" data-testid="reset-box">
          <button type="button" onClick={() => setReset('off')} className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden="true" />Back to log in</button>
          {reset === 'ask' ? (
            <>
              <h2 className="font-display text-3xl">Reset your password</h2>
              <p className="mt-2 text-sm text-muted-foreground">Enter the email you log in with. We'll send a link to choose a new password.</p>
              <form onSubmit={sendReset} className="mt-6 space-y-3">
                <label className="block [&>input]:mt-2"><span className="text-sm font-medium">Email</span>
                  <input data-testid="reset-email-input" type="email" className={inputCls} value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required autoFocus />
                </label>
                <button data-testid="reset-send-button" disabled={busy} className={`${btnCls} w-full`}>{busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}Send reset link</button>
              </form>
            </>
          ) : (
            <>
              <MailCheck className="size-6 text-success" aria-hidden="true" />
              <h2 className="mt-3 font-display text-3xl">Check your email</h2>
              <p className="mt-2 text-sm text-muted-foreground" data-testid="reset-sent">If <span className="text-foreground">{email.trim()}</span> has a user.pet account, a reset link is on its way. It works for one hour.</p>
              <ul className="mt-4 space-y-1.5 text-sm text-muted-foreground">
                <li>It can take a few minutes to arrive.</li>
                <li>Look in spam or junk, and in Gmail's Promotions or Updates tabs.</li>
                <li>It comes from <span className="text-foreground">noreply@upet-c480b.firebaseapp.com</span>.</li>
              </ul>
              <button type="button" disabled={busy || resendIn > 0} onClick={sendReset} className={`${ghostCls} mt-6 w-full`} data-testid="reset-resend">{resendIn > 0 ? `Send again in ${resendIn}s` : 'Send again'}</button>
              <button type="button" onClick={() => setReset('ask')} className="mt-3 w-full text-center text-sm text-muted-foreground hover:text-foreground">Use a different email</button>
            </>
          )}
        </div>
      ) : (
      <div className="panel mx-auto w-full max-w-sm p-6 sm:p-8" data-testid="login-box">
        <h2 className="font-display text-3xl">{creating ? 'Create your account' : 'Log in'}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{creating ? 'Use the email address your invite was sent to, then choose a password (8 characters or more).' : 'Use the email and password for your user.pet account.'}</p>
        <form onSubmit={submit} className="mt-6 space-y-3">
          <label className="block [&>input]:mt-2"><span className="text-sm font-medium">Email</span>
            <input data-testid="login-email-input" type="email" className={inputCls} value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
          </label>
          <label className="block [&>input]:mt-2"><span className="text-sm font-medium">{creating ? 'Choose a password' : 'Password'}</span>
            <input data-testid="login-password-input" type="password" minLength={creating ? 8 : undefined} className={inputCls} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={creating ? 'new-password' : 'current-password'} required />
          </label>
          {creating && (
            <label className="flex items-start gap-2.5 pt-1 text-sm text-muted-foreground" data-testid="signup-terms">
              <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} required className="mt-0.5 size-4 shrink-0 accent-[var(--upet-accent)]" data-testid="signup-terms-checkbox" />
              <span>I'm 13 or older and I agree to the <Link to="/terms" target="_blank" className="text-foreground underline underline-offset-2 hover:text-primary">Terms of Service</Link> and <Link to="/privacy" target="_blank" className="text-foreground underline underline-offset-2 hover:text-primary">Privacy Policy</Link>.</span>
            </label>
          )}
          <button data-testid="login-submit-button" disabled={busy || (creating && !agreed)} className={`${btnCls} !mt-2 w-full`}>
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}{creating ? 'Create account' : 'Log in'}
          </button>
        </form>
        {!creating && <button type="button" data-testid="google-login-button" disabled={busy} onClick={googleLogin} className={`${ghostCls} mt-3 w-full`}>Continue with Google</button>}
        {domainHint && !creating && (
          <div role="alert" className="mt-3 rounded-md border border-warning/40 bg-warning/10 p-3 text-xs text-warning">
            Google sign-in only works on user.pet itself, not on this test address. Log in with your email and password instead.
          </div>
        )}
        {!creating && <button type="button" onClick={() => setReset('ask')} data-testid="forgot-password" className="mt-4 w-full text-center text-sm text-muted-foreground hover:text-foreground">Forgot password?</button>}
        <p className="mt-6 border-t border-line pt-5 text-center text-sm text-muted-foreground">
          {creating ? 'Already have an account? ' : 'Have an invite? '}
          <button type="button" onClick={() => setCreating(!creating)} className="text-foreground underline underline-offset-4 hover:text-primary">{creating ? 'Log in' : 'Create your account'}</button>
        </p>
        {creating && <p className="mt-3 text-center text-xs text-faint">No invite yet? <a href={DISCORD_URL} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">Join the Discord</a> to ask for one.</p>}
        <p className="mt-4 text-center text-xs text-faint"><Link to="/terms" className="hover:text-foreground">Terms</Link> · <Link to="/privacy" className="hover:text-foreground">Privacy</Link></p>
      </div>
      )}
    </section>
  );
}

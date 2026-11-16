import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useStore } from '../lib/store';
import { inputCls, btnCls, ghostCls } from '../components/Controls';

export default function Login() {
  const { login, loginWithGoogle, register, resetPassword } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(() => params.get('mode') === 'signup');
  const [domainHint, setDomainHint] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const result = creating ? await register(email, password) : await login(email, password);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(creating ? 'Your account is ready.' : 'Welcome back');
    const requested = params.get('next');
    navigate(result.needsClaim ? `/claim${params.get('claim') ? `?username=${encodeURIComponent(params.get('claim'))}` : ''}` : requested || '/dashboard');
  };

  const forgot = async () => {
    const result = await resetPassword(email.trim());
    result.ok ? toast.success('Password reset email sent') : toast.error(result.error);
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
    navigate(result.needsClaim ? '/claim' : params.get('next') || '/dashboard');
  };

  return (
    <section className="page grid min-h-[calc(100dvh-var(--upet-header-h))] items-center gap-12 py-16 lg:grid-cols-2">
      <div className="hidden lg:block">
        <p className="label">{creating ? 'Invite-only for now' : 'Welcome back'}</p>
        <h1 className="mt-4 font-display text-6xl">{creating ? <>Make a page that looks like <span className="text-primary">you.</span></> : <>Your page missed <span className="text-primary">you.</span></>}</h1>
        <p className="mt-5 max-w-md text-lg text-muted-foreground">{creating ? 'New accounts open with an invite from the team. Use the email address your invite was sent to.' : 'Log in to change your look, your links and your music.'}</p>
      </div>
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
          <button data-testid="login-submit-button" disabled={busy} className={`${btnCls} !mt-2 w-full`}>
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}{creating ? 'Create account' : 'Log in'}
          </button>
        </form>
        {!creating && <button type="button" data-testid="google-login-button" disabled={busy} onClick={googleLogin} className={`${ghostCls} mt-3 w-full`}>Continue with Google</button>}
        {domainHint && !creating && (
          <div role="alert" className="mt-3 rounded-md border border-warning/40 bg-warning/10 p-3 text-xs text-warning">
            Google sign-in isn't allowed from this address. Add it under <strong>Firebase Console › Authentication › Settings › Authorized domains</strong>, or log in with email and password.
          </div>
        )}
        {!creating && <button type="button" onClick={forgot} className="mt-4 w-full text-center text-sm text-muted-foreground hover:text-foreground">Forgot password?</button>}
        <p className="mt-6 border-t border-line pt-5 text-center text-sm text-muted-foreground">
          {creating ? 'Already have an account? ' : 'Have an invite? '}
          <button type="button" onClick={() => setCreating(!creating)} className="text-foreground underline underline-offset-4 hover:text-primary">{creating ? 'Log in' : 'Create your account'}</button>
        </p>
        {creating && <p className="mt-3 text-center text-xs text-faint">No invite yet? <a href="https://discord.gg/upet" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-foreground">Join the Discord</a> to ask for one.</p>}
        <p className="mt-4 text-center text-xs text-faint"><Link to="/privacy" className="hover:text-foreground">Privacy</Link></p>
      </div>
    </section>
  );
}

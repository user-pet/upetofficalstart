import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, Check, CircleAlert } from 'lucide-react';
import { applyActionCode, confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth';
import { auth } from '../../shared/firebase';
import { useStore } from '../lib/store';
import { inputCls, btnCls, ghostCls } from '../components/Controls';

const MESSAGES = {
  'auth/expired-action-code': 'This link has expired. Links work for an hour; ask for a new one below.',
  'auth/invalid-action-code': 'This link has already been used or was cut off. Ask for a new one below.',
  'auth/user-disabled': 'This account has been turned off. Contact support.',
  'auth/user-not-found': 'There is no account for this link any more.',
  'auth/weak-password': 'Use a password with at least 8 characters.',
};
const message = (error) => MESSAGES[error?.code] || 'Something went wrong. Try the link again, or ask for a new one.';

// Where links from Firebase's account emails land: password resets and
// email checks. Works whether the email links here or to Firebase's own page.
export default function AuthAction() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useStore();
  const mode = params.get('mode');
  const code = params.get('oobCode') || '';
  const [state, setState] = useState({ step: 'checking', email: '', error: '' });
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!auth || !code) {
      setState({ step: 'error', email: '', error: 'This link is missing its code. Open it straight from the email, or ask for a new one.' });
      return;
    }
    if (mode === 'resetPassword') {
      verifyPasswordResetCode(auth, code)
        .then((email) => setState({ step: 'choose', email, error: '' }))
        .catch((error) => setState({ step: 'error', email: '', error: message(error) }));
    } else if (mode === 'verifyEmail' || mode === 'verifyAndChangeEmail') {
      applyActionCode(auth, code)
        .then(() => setState({ step: 'verified', email: '', error: '' }))
        .catch((error) => setState({ step: 'error', email: '', error: message(error) }));
    } else {
      setState({ step: 'error', email: '', error: "This link isn't one we recognise." });
    }
  }, [mode, code]);

  const save = async (event) => {
    event.preventDefault();
    if (password.length < 8) return setState((s) => ({ ...s, error: 'Use at least 8 characters.' }));
    if (password !== confirm) return setState((s) => ({ ...s, error: "The two passwords don't match." }));
    setBusy(true);
    try {
      await confirmPasswordReset(auth, code, password);
      const result = await login(state.email, password);
      if (result?.ok) {
        navigate(result.needsClaim ? '/claim' : '/dashboard', { replace: true });
        return;
      }
      setState({ step: 'done', email: state.email, error: '' });
    } catch (error) {
      setState((s) => ({ ...s, error: message(error) }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="page grid min-h-[calc(100dvh-var(--upet-header-h))] place-items-center py-16" data-testid="auth-action">
      <div className="panel w-full max-w-sm p-6 sm:p-8">
        {state.step === 'checking' && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden="true" />Checking your link…</p>}

        {state.step === 'choose' && (
          <>
            <h1 className="font-display text-3xl">Choose a new password</h1>
            <p className="mt-2 text-sm text-muted-foreground">For <span className="text-foreground">{state.email}</span>. You'll be logged in straight after.</p>
            <form onSubmit={save} className="mt-6 space-y-3">
              <label className="block [&>input]:mt-2"><span className="text-sm font-medium">New password</span>
                <input data-testid="reset-new-password" type="password" className={inputCls} minLength={8} maxLength={128} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </label>
              <label className="block [&>input]:mt-2"><span className="text-sm font-medium">Type it again</span>
                <input data-testid="reset-confirm-password" type="password" className={inputCls} minLength={8} maxLength={128} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
              </label>
              {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
              <button type="submit" disabled={busy} className={`${btnCls} w-full`} data-testid="reset-save">{busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}Save and log in</button>
            </form>
          </>
        )}

        {state.step === 'done' && (
          <>
            <Check className="size-6 text-success" aria-hidden="true" />
            <h1 className="mt-3 font-display text-3xl">Password changed</h1>
            <p className="mt-2 text-sm text-muted-foreground">Log in with your new password.</p>
            <Link to="/login" className={`${btnCls} mt-6 w-full`}>Log in</Link>
          </>
        )}

        {state.step === 'verified' && (
          <>
            <Check className="size-6 text-success" aria-hidden="true" />
            <h1 className="mt-3 font-display text-3xl">Email confirmed</h1>
            <p className="mt-2 text-sm text-muted-foreground">Thanks. You can close this tab or carry on.</p>
            <Link to="/dashboard" className={`${btnCls} mt-6 w-full`}>Go to your dashboard</Link>
          </>
        )}

        {state.step === 'error' && (
          <>
            <CircleAlert className="size-6 text-warning" aria-hidden="true" />
            <h1 className="mt-3 font-display text-3xl">That link didn't work</h1>
            <p className="mt-2 text-sm text-muted-foreground" data-testid="auth-action-error">{state.error}</p>
            <Link to="/login?forgot=1" className={`${ghostCls} mt-6 w-full`}>Send a new link</Link>
          </>
        )}
      </div>
    </section>
  );
}

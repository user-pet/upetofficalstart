import { Component } from 'react';

export const RouteLoading = ({ label = 'Opening your page…' }) => (
  <div className="mx-auto flex min-h-[60vh] w-full max-w-4xl items-center justify-center px-5" role="status" aria-live="polite">
    <div className="w-full max-w-md rounded-lg border border-line bg-surface p-6 ">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary text-lg font-semibold text-primary-foreground ">U</span>
        <div className="min-w-0 flex-1"><div className="h-3 w-28 animate-pulse rounded-full bg-surface-raised" /><div className="mt-2 h-2 w-44 max-w-full animate-pulse rounded-full bg-foreground/10" /></div>
      </div>
      <p className="mt-5 text-sm text-muted-foreground">{label}</p>
      <div className="mt-4 grid gap-2"><div className="h-11 animate-pulse rounded-lg bg-foreground/[.06]" /><div className="h-11 animate-pulse rounded-lg bg-foreground/[.04]" /></div>
    </div>
  </div>
);

export class RouteErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) { return { error }; }

  componentDidCatch(error) { console.error('Route failed to load', error); }

  render() {
    if (!this.state.error) return this.props.children;
    return <div className="grid min-h-screen place-items-center px-5"><div className="w-full max-w-md rounded-lg border border-danger/40 bg-surface p-6 text-center "><div className="mx-auto grid h-12 w-12 place-items-center rounded-lg bg-danger/10 text-xl text-danger">!</div><h1 className="mt-4 font-display text-xl font-bold">This page did not finish loading</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Your work is safe. Reload the latest version of user.pet and try again.</p><div className="mt-5 flex justify-center gap-2"><button type="button" onClick={() => window.location.reload()} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Reload page</button><a href="/" className="rounded-lg border px-4 py-2.5 text-sm font-semibold">Go home</a></div></div></div>;
  }
}

// What an error may say to the person who made the request. Our own errors
// (plain `new Error('Readable sentence.')`) pass through. Errors from Firebase,
// Google APIs, Stripe or Node carry a `code` and can mention internals (index
// links, project ids, paths), so those get the fallback and go to the log.
export function publicMessage(error, fallback = 'Something went wrong. Try again.') {
  const message = error instanceof Error ? String(error.message || '') : '';
  const fromLibrary = error && (error.code !== undefined || error.errorInfo || error.details || error.name !== 'Error');
  if (!message || fromLibrary || message.length > 240 || /https?:\/\/|projects\/|\/home\/|\bat \w+ \(/i.test(message)) {
    if (error) console.error('Request failed:', error?.code || '', error?.message || error);
    return fallback;
  }
  return message;
}

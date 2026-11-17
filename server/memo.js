// A small per-instance cache for public reads. While a server instance is
// warm, the same answer isn't read from the database again, so URLs that dodge
// the CDN cache (?x=1, ?x=2…) can't turn into a stream of billable reads.
const stores = new Map();

export function remember(bucket, key, ttlMs, load, max = 500) {
  let store = stores.get(bucket);
  if (!store) {
    store = new Map();
    stores.set(bucket, store);
  }
  const now = Date.now();
  const hit = store.get(key);
  if (hit && now - hit.at < ttlMs) return hit.promise;
  const promise = Promise.resolve().then(load);
  store.set(key, { at: now, promise });
  promise.catch(() => { if (store.get(key)?.promise === promise) store.delete(key); });
  if (store.size > max) {
    for (const [oldKey, value] of store) {
      if (store.size <= max) break;
      if (oldKey !== key && (now - value.at >= ttlMs || store.size > max)) store.delete(oldKey);
    }
  }
  return promise;
}

const STORAGE_KEY = 'relay_changelog_releases_v1';

export const INITIAL_RELEASES = [
  {
    id: 'rel-2140',
    version: 'v2.14.0',
    title: 'Zero-downtime schema migration runner for multi-tenant clusters',
    category: 'Feature',
    channel: 'Production',
    author: 'Elena Rostova',
    date: 'Dec 08, 2026',
    commit: '9f4a21c',
    rollout: '100% of regions',
    summary:
      'Added phased shadow-table verification and automatic lock-timeout guards to database migrations. Teams can now preview lock duration before executing production DDL changes.',
    upvotes: 18,
    upvoted: false,
  },
  {
    id: 'rel-2134',
    version: 'v2.13.4',
    title: 'Fix webhook retry backoff jitter during burst traffic',
    category: 'Fix',
    channel: 'Production',
    author: 'Marcus Vance',
    date: 'Dec 05, 2026',
    commit: '3b8e90d',
    rollout: '100% of regions',
    summary:
      'Resolved an edge case where exponential backoff collapsed to fixed 500ms intervals when downstream endpoints returned HTTP 429 without a Retry-After header.',
    upvotes: 11,
    upvoted: false,
  },
  {
    id: 'rel-2130',
    version: 'v2.13.0',
    title: 'Sub-second log index streaming across regional edge nodes',
    category: 'Improvement',
    channel: 'Staging',
    author: 'Priya Nair',
    date: 'Dec 02, 2026',
    commit: '71c04af',
    rollout: 'Staging US-East & EU-West',
    summary:
      'Reduced cold-query tail latency by 42% using compressed columnar segments and incremental prefetching on live tail subscriptions.',
    upvotes: 14,
    upvoted: true,
  },
  {
    id: 'rel-2120',
    version: 'v2.12.0',
    title: 'Deprecate legacy v1 HMAC signature header on inbound hooks',
    category: 'Breaking',
    channel: 'Beta',
    author: 'Devon Brooks',
    date: 'Nov 28, 2026',
    commit: '5d12e88',
    rollout: 'Beta opt-in workspaces',
    summary:
      'Inbound webhook verification now requires the X-Relay-Signature-256 header with timestamp tolerance under 300 seconds. Legacy SHA-1 headers return HTTP 400.',
    upvotes: 7,
    upvoted: false,
  },
];

export function loadReleases() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(INITIAL_RELEASES);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return structuredClone(INITIAL_RELEASES);
    return parsed;
  } catch {
    return structuredClone(INITIAL_RELEASES);
  }
}

export function saveReleases(releases) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(releases));
  } catch {
    // Ignore quota errors in restricted environments
  }
}

export function resetReleases() {
  const fresh = structuredClone(INITIAL_RELEASES);
  saveReleases(fresh);
  return fresh;
}

export function formatCurrentDate() {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(new Date());
}

export function generateShortCommit() {
  return Math.random().toString(16).slice(2, 9);
}

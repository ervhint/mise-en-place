// Runs before every test file: Forge is mocked, so no test reaches Atlassian.
// @forge/resolver is used as it is: it only routes a call to the right function and never leaves the process.
import { beforeEach, vi } from 'vitest';

// Forge storage, kept in memory and emptied before each test.
vi.mock('@forge/kvs', () => {
  const data = new Map<string, unknown>();
  const kvs = {
    get: async (key: string) => structuredClone(data.get(key)),
    set: async (key: string, value: unknown) => void data.set(key, structuredClone(value)),
    delete: async (key: string) => void data.delete(key),
    clear: () => data.clear(),
    // Just what the app uses: keys that begin with a prefix, in pages (limit, cursor).
    query: () => {
      let prefix = '';
      let size = 1e9;
      let from = 0;
      const q = {
        where: (_p: string, c: { value: string }) => ((prefix = c.value), q),
        limit: (n: number) => ((size = n), q),
        cursor: (c: string) => ((from = Number(c)), q),
        getMany: async () => {
          const all = [...data].filter(([k]) => k.startsWith(prefix)).map(([key, value]) => ({ key, value: structuredClone(value) }));
          const end = from + size;
          return { results: all.slice(from, end), nextCursor: end < all.length ? String(end) : undefined };
        },
      };
      return q;
    },
  };
  return { kvs, default: kvs, WhereConditions: { beginsWith: (value: string) => ({ value }) } };
});

// Calls to Confluence and Jira: each test says what they answer with mockResolvedValue.
vi.mock('@forge/api', async (importOriginal) => {
  const real = await importOriginal<typeof import('@forge/api')>();
  const calls = { requestConfluence: vi.fn(), requestJira: vi.fn() };
  const api = { ...real.default, asUser: () => calls, asApp: () => calls };
  // The environment the app runs in: development, as on the developer site; a test can say otherwise.
  const getAppContext = vi.fn(() => ({ environmentType: 'DEVELOPMENT' }));
  return { ...real, default: api, asUser: api.asUser, asApp: api.asApp, getAppContext };
});

// What the screens call (for screen tests in later units).
vi.mock('@forge/bridge', () => ({
  invoke: vi.fn(),
  router: { navigate: vi.fn(), open: vi.fn() },
  view: { close: vi.fn(), getContext: vi.fn() },
}));

// Forge LLM: each test says what the AI answers with mockResolvedValue.
vi.mock('@forge/llm', () => ({ chat: vi.fn() }));

// The AI job queue: push is recorded, nothing runs. A test runs the worker itself.
vi.mock('@forge/events', () => {
  const push = vi.fn(async () => ({ jobId: 'job-1' }));
  return { Queue: class { push = push; }, push };
});

beforeEach(async () => {
  const { kvs } = (await import('@forge/kvs')) as unknown as { kvs: { clear: () => void } };
  kvs.clear();
  vi.clearAllMocks();
});

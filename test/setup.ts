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
  };
  return { kvs, default: kvs };
});

// Calls to Confluence and Jira: each test says what they answer with mockResolvedValue.
vi.mock('@forge/api', async (importOriginal) => {
  const real = await importOriginal<typeof import('@forge/api')>();
  const calls = { requestConfluence: vi.fn(), requestJira: vi.fn() };
  const api = { ...real.default, asUser: () => calls, asApp: () => calls };
  return { ...real, default: api, asUser: api.asUser, asApp: api.asApp };
});

// What the screens call (for screen tests in later units).
vi.mock('@forge/bridge', () => ({
  invoke: vi.fn(),
  router: { navigate: vi.fn(), open: vi.fn() },
  view: { close: vi.fn(), getContext: vi.fn() },
}));

beforeEach(async () => {
  const { kvs } = (await import('@forge/kvs')) as unknown as { kvs: { clear: () => void } };
  kvs.clear();
  vi.clearAllMocks();
});

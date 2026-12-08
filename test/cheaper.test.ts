// 8 Dec: cheaper AI calls. Cut 1: a change check gets only the questions about this doc's data. Cut 2: docs go to the AI
// as plain text, one line per heading, paragraph, list item and table row. Each test makes up its own small project.
import { describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { chat } from '@forge/llm';
import { trigger } from '../src/events';
import { worker } from '../src/index';
import { docText } from '../src/confluence';
import * as store from '../src/store';

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as never;
const tool = (name: string, args: unknown) =>
  ({ choices: [{ finish_reason: 'tool_use', message: { role: 'assistant', content: '', tool_calls: [{ id: 't', type: 'function', function: { name, arguments: args } }] } }], usage: { input_tokens: 10, output_tokens: 10 } }) as never;
const row = (entity: string) => ({ entity, field: 'Total', letters: ['C' as const] });
const page = (pageId: string, title: string, table: string) =>
  store.putPage({ pageId, spaceId: 's1', title, state: 'ready', readyVersion: 2, fns: [{ fn: `Use ${table}`, tickets: [], rows: [row(table)] }] });
const ask = (id: string, pageId: string, text: string, table?: string) =>
  store.putQuestion({ id, spaceId: 's1', pageId: table ? '' : pageId, doc: table ? 'CRUD Check' : pageId, text, ...(table ? { table, letter: 'D' as const } : {}), at: '2026-12-01T00:00:00.000Z' });

describe('cut 2: a doc as plain text', () => {
  it('one line per heading, paragraph, list item and table row; cells split by |; no tags; entities read; Jira keys kept', () => {
    const html =
      '<h2>Fields</h2><p>The total &amp; tax are &lt;rounded&gt;.</p><ul><li><p>First</p></li><li>Second</li></ul>' +
      '<table><tbody><tr><th><p>Field</p></th><th>Type</th></tr><tr><td>Total</td><td>Number</td></tr></tbody></table>' +
      '<p>See <ac:structured-macro ac:name="jira"><ac:parameter ac:name="key">SHOP-1</ac:parameter></ac:structured-macro></p>' +
      '<ac:structured-macro ac:name="code"><ac:plain-text-body><![CDATA[total = a + b]]></ac:plain-text-body></ac:structured-macro>';
    expect(docText(html)).toBe(['## Fields', 'The total & tax are <rounded>.', '- First', '- Second', 'Field | Type', 'Total | Number', 'See SHOP-1', 'total = a + b'].join('\n'));
  });

  it('a change check sends both versions as plain text, not Confluence markup', async () => {
    await page('p1', 'Orders', 'Order');
    vi.mocked(api.asUser().requestConfluence).mockImplementation(async (url) => {
      const u = (url as { value: string }).value;
      if (u.includes('users-bulk')) return ok({ results: [{ publicName: 'Ann' }] });
      const v = Number(u.match(/version=(\d+)/)?.[1] ?? 3);
      return ok({ title: 'Orders', spaceId: 's1', version: { number: v, createdAt: '2026-12-08T10:00:00.000Z' }, body: { storage: { value: `<table><tr><td>Total</td><td>v${v}</td></tr></table>` } } });
    });
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat).mockResolvedValueOnce(tool('save_change', { headline: 'x', changes: [], functions: [] }));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    const sent = vi.mocked(chat).mock.calls[0][0].messages[1].content as string;
    expect(sent).toContain('Total | v2');
    expect(sent).toContain('Total | v3');
    expect(sent).not.toContain('<td>');
  });
});

describe('cut 1: a change check gets only the questions about its own data', () => {
  it("this doc's questions, those of docs that use the same tables, and CRUD Check questions about its tables; nothing else", async () => {
    await page('p1', 'Orders', 'Order');
    await page('p2', 'Invoices', 'Order'); // uses the same table
    await page('p3', 'Customers', 'Customer'); // unrelated data
    await ask('mine', 'p1', 'Q from this doc');
    await ask('near', 'p2', 'Q from a doc on the same table');
    await ask('far', 'p3', 'Q from an unrelated doc');
    await ask('gapNear', '', 'Q about a gap in Order', 'order');
    await ask('gapFar', '', 'Q about a gap in Customer', 'Customer');
    await ask('closedNear', 'p2', 'Closed Q from a doc on the same table');
    await ask('closedFar', 'p3', 'Closed Q from an unrelated doc');
    await store.putAnswer('closedNear', { status: 'Not Needed', closedAt: '2026-12-02T00:00:00.000Z' });
    await store.putAnswer('closedFar', { status: 'Not Needed', closedAt: '2026-12-02T00:00:00.000Z' });
    vi.mocked(api.asUser().requestConfluence).mockImplementation(async (url) => {
      const u = (url as { value: string }).value;
      if (u.includes('users-bulk')) return ok({ results: [{ publicName: 'Ann' }] });
      const v = Number(u.match(/version=(\d+)/)?.[1] ?? 3);
      return ok({ title: 'Orders', spaceId: 's1', version: { number: v, createdAt: '2026-12-08T10:00:00.000Z' }, body: { storage: { value: `<p>v${v}</p>` } } });
    });
    await trigger({ page: { id: 'p1' } });
    vi.mocked(chat).mockResolvedValueOnce(tool('save_change', { headline: 'x', changes: [], functions: [], questions: ['Q from an unrelated doc'] }));
    await worker({ body: { pageId: 'p1', kind: 'change' } });
    const sent = vi.mocked(chat).mock.calls[0][0].messages[1].content as string;
    for (const q of ['Q from this doc', 'Q from a doc on the same table', 'Q about a gap in Order', 'Closed Q from a doc on the same table']) expect(sent).toContain(q);
    for (const q of ['Q from an unrelated doc', 'Q about a gap in Customer', 'Closed Q from an unrelated doc']) expect(sent).not.toContain(q);
    // a question it wasn't shown is still never asked twice
    expect((await store.getPage('p1'))?.draft?.questions).toEqual([]);
  });
});

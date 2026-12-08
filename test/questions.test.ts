// U4: the AI's questions at Learn. Each test makes up its own small project (never the prepared sample docs).
import { describe, expect, it, vi } from 'vitest';
import api from '@forge/api';
import { chat } from '@forge/llm';
import { handler } from '../src/resolvers';
import { worker } from '../src/learnDoc';
import * as store from '../src/store';
import type { AskedQuestion, Learned } from '../src/types';

const ctx = (space: string) => ({ extension: { space: { id: space } } });
const call = (functionKey: string, payload: object, space = 's1') =>
  handler({ call: { functionKey, payload }, context: ctx(space) } as never, { principal: { accountId: 'acc-1' } } as never);
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body }) as never;

const confluence = (spaceId = 's1') =>
  vi.mocked(api.asUser().requestConfluence).mockImplementation(async (url) => {
    const u = (url as { value: string }).value;
    if (u.includes('users-bulk')) return ok({ results: [{ publicName: 'Bea Analyst' }] });
    const id = u.split('/pages/')[1].split('?')[0];
    return ok({ title: `Page ${id}`, spaceId, version: { number: 4, createdAt: '2026-12-07T10:00:00.000Z' }, body: { storage: { value: '<p>A doc</p>' } } });
  });

const reply = (name: string, args: object) =>
  ({ choices: [{ finish_reason: 'tool_use', message: { role: 'assistant', content: '', tool_calls: [{ id: 't', type: 'function', function: { name, arguments: args } }] } }], usage: { input_tokens: 1000, output_tokens: 100 } }) as never;

// The AI's reading of a doc: one function that creates, reads and updates an Order total, and these questions.
const reading = (questions: string[], fn = 'Place order') =>
  reply('save_functions', { functions: [{ name: fn, tickets: [], rows: [{ table: 'Order', field: 'Total', letters: ['C', 'R', 'U'] }] }], questions });

// Reads and saves one doc, the way the window does.
async function learnDoc(pageId: string, space = 's1') {
  confluence(space);
  await call('readPage', { pageId }, space);
  await worker({ body: { pageId } });
  const job = (await call('getJob', { pageId }, space)) as { fns: Learned[] };
  await call('saveLearned', { pageId, fns: job.fns }, space);
}
const questionsOf = async (space = 's1') => ((await call('getSpaceView', {}, space)) as { questions: AskedQuestion[] }).questions;

describe('questions at Learn (AC-4.1, AC-4.2)', () => {
  it('the reading also writes the doc’s questions; they appear in New after Save, linked to the page', async () => {
    vi.mocked(chat).mockResolvedValueOnce(reading(['How long are orders kept?'])).mockResolvedValueOnce(reply('save_gap_questions', { questions: [] }));
    confluence();
    await call('readPage', { pageId: 'p1' });
    await worker({ body: { pageId: 'p1' } });
    expect(await questionsOf()).toEqual([]); // nothing shows before the BA saves
    const job = (await call('getJob', { pageId: 'p1' })) as { fns: Learned[] };
    await call('saveLearned', { pageId: 'p1', fns: job.fns });
    expect(await questionsOf()).toMatchObject([{ text: 'How long are orders kept?', pageId: 'p1', doc: 'Page p1', status: 'New' }]);
  });

  it('writes a question for a gap it thinks is worth asking, linked to its table; only gaps it was given', async () => {
    vi.mocked(chat).mockResolvedValueOnce(reading([])).mockResolvedValueOnce(
      reply('save_gap_questions', {
        questions: [
          { table: 'Order', letter: 'D', text: 'Can an order be deleted?' },
          { table: 'Order', letter: 'C', text: 'Not a gap, dropped' }, // the doc already creates Order
          { table: 'Ghost', letter: 'R', text: 'Not a table here, dropped' },
        ],
      }),
    );
    await learnDoc('p1');
    expect(await questionsOf()).toMatchObject([{ text: 'Can an order be deleted?', table: 'Order', letter: 'D', doc: 'CRUD Check', pageId: '' }]);
    const gapCall = vi.mocked(chat).mock.calls[1][0].messages[1].content as string;
    expect(gapCall).toContain('[{"table":"Order","letter":"D"}]'); // the one gap the doc leaves, nothing else
  });

  it('the AI writes the questions as text, or not as a list at all: read the same, or none; the reading is kept (8 Dec bug)', async () => {
    vi.mocked(chat)
      .mockResolvedValueOnce(reply('save_functions', { functions: [{ name: 'Place order', tickets: [], rows: [{ table: 'Order', field: 'Total', letters: ['C', 'R', 'U'] }] }], questions: JSON.stringify(['Who approves?']), answered: 'none' }))
      .mockResolvedValueOnce(reply('save_gap_questions', { questions: JSON.stringify([{ table: 'Order', letter: 'D', text: 'Can an order be deleted?' }]) }));
    await learnDoc('p1');
    expect((await questionsOf()).map((q) => q.text).sort()).toEqual(['Can an order be deleted?', 'Who approves?']);
    vi.mocked(chat)
      .mockResolvedValueOnce(reply('save_functions', { functions: [{ name: 'Send invoice', tickets: [], rows: [{ table: 'Invoice', field: 'Amount', letters: ['C'] }] }] }))
      .mockResolvedValueOnce(reply('save_gap_questions', { questions: { nope: true } })); // Invoice has new gaps, so the gap call runs
    await learnDoc('p2');
    expect((await store.getPage('p2'))?.state).toBe('ready');
  });

  it('never asks the same gap again, and asks the AI nothing when no new gap is left', async () => {
    vi.mocked(chat).mockResolvedValueOnce(reading([])).mockResolvedValueOnce(reply('save_gap_questions', { questions: [{ table: 'Order', letter: 'D', text: 'Can an order be deleted?' }] }));
    await learnDoc('p1');
    vi.mocked(chat).mockResolvedValueOnce(reading([], 'Change order')); // same gap: Order D
    await learnDoc('p2');
    expect(chat).toHaveBeenCalledTimes(3); // no second gap call for p2
    expect((await questionsOf()).filter((q) => q.table === 'Order')).toHaveLength(1);
  });

  it('a failed gap call keeps the reading and the doc’s own questions', async () => {
    vi.mocked(chat).mockResolvedValueOnce(reading(['Who approves?'])).mockRejectedValueOnce(new Error('model down'));
    await learnDoc('p1');
    expect(await questionsOf()).toMatchObject([{ text: 'Who approves?' }]);
    expect((await store.getPage('p1'))?.state).toBe('ready');
  });
});

describe('questions the BA already moved (AC-4.3)', () => {
  it('keep their place when another doc is learned, and the same question is not asked again', async () => {
    vi.mocked(chat).mockResolvedValueOnce(reading(['Who approves?'])).mockResolvedValueOnce(reply('save_gap_questions', { questions: [] }));
    await learnDoc('p1');
    const [q] = await questionsOf();
    await call('answerQuestion', { id: q.id, action: 'Ask the Client' });
    // the AI repeats it (in other letters) for the next doc, and adds a new one
    vi.mocked(chat).mockResolvedValueOnce(reading(['who approves? ', 'Is tax included?'], 'Change order'));
    await learnDoc('p2');
    expect(vi.mocked(chat).mock.calls[2][0].messages[1].content).toContain('Who approves?'); // told what was already asked
    const all = await questionsOf();
    expect(all.map((x) => x.text).sort()).toEqual(['Is tax included?', 'Who approves?']);
    expect(all.find((x) => x.text === 'Who approves?')).toMatchObject({ status: 'Waiting' });
  });
});

describe('many questions (AC-4.4) and two spaces (AC-4.5)', () => {
  it('1,000 questions and answers are one key each and all come back', async () => {
    const { kvs } = (await import('@forge/kvs')) as unknown as { kvs: { get: (k: string) => Promise<unknown> } };
    for (let i = 0; i < 1000; i++) {
      await store.putQuestion({ id: `q${i}`, spaceId: 's1', pageId: 'p1', doc: 'Page p1', text: `Question ${i}`, at: new Date(2026, 11, 1, 0, 0, i).toISOString() });
      if (i % 2) await store.putAnswer(`q${i}`, { status: 'Not Needed', closedAt: '2026-12-08T00:00:00.000Z' });
    }
    expect(await kvs.get('question:q999')).toMatchObject({ text: 'Question 999' });
    expect(await kvs.get('answer:q999')).toMatchObject({ status: 'Not Needed' });
    const all = await questionsOf();
    expect(all).toHaveLength(1000);
    expect(all.filter((q) => q.status === 'New')).toHaveLength(500);
    await call('answerQuestion', { id: 'q1', action: 'Move Back' });
    expect((await questionsOf()).filter((q) => q.status === 'New')).toHaveLength(501);
  });

  it('a space sees only its own questions, gap questions included', async () => {
    await store.putQuestion({ id: 'a', spaceId: 's1', pageId: 'p1', doc: 'Page p1', text: 'Mine', at: '2026-12-01T00:00:00.000Z' });
    await store.putQuestion({ id: 'b', spaceId: 's1', pageId: '', doc: 'CRUD Check', table: 'Order', letter: 'D', text: 'My gap', at: '2026-12-02T00:00:00.000Z' });
    await store.putQuestion({ id: 'c', spaceId: 's2', pageId: 'p9', doc: 'Page p9', text: 'Theirs', at: '2026-12-03T00:00:00.000Z' });
    await store.putQuestion({ id: 'd', spaceId: 's2', pageId: '', doc: 'CRUD Check', table: 'Order', letter: 'D', text: 'Their gap', at: '2026-12-04T00:00:00.000Z' });
    expect((await questionsOf('s1')).map((q) => q.text)).toEqual(['Mine', 'My gap']);
    expect((await questionsOf('s2')).map((q) => q.text)).toEqual(['Theirs', 'Their gap']);
  });
});

describe('a new doc answers open questions (T-9.3, AC-9.3)', () => {
  it('the same reading closes the open questions the doc answers and names the doc; nothing else moves, nothing is deleted', async () => {
    const q = (id: string, text: string, spaceId = 's1') => store.putQuestion({ id, spaceId, pageId: 'p1', doc: 'Page p1', text, at: '2026-12-01T00:00:00.000Z' });
    await q('new', 'Who approves a refund?');
    await q('wait', 'How long is a receipt kept?');
    await q('done', 'Is tax shown?');
    await q('far', 'Who approves a refund?', 's2');
    await q('known', 'Can a refund be partial?');
    await call('answerQuestion', { id: 'wait', action: 'Ask the Client' });
    await call('answerQuestion', { id: 'known', action: 'Known, Not Written Yet' });
    expect((await questionsOf()).find((x) => x.id === 'known')).toMatchObject({ status: 'To Write', askedAt: expect.any(String) });
    await call('answerQuestion', { id: 'done', action: 'Not Needed' });
    vi.mocked(chat)
      .mockResolvedValueOnce(
        reply('save_functions', {
          functions: [{ name: 'Refund', tickets: [], rows: [{ table: 'Refund', field: 'Amount', letters: ['C', 'R', 'U', 'D'] }] }],
          answered: [
            { id: 'new', answer: 'A manager approves refunds.' },
            { id: 'wait', answer: 'Receipts are kept for a year.' },
            { id: 'known', answer: 'A refund can be partial.' },
            { id: 'done', answer: 'Closed already: left as it is' },
            { id: 'far', answer: 'Another space: left as it is' },
            { id: 'ghost', answer: 'No such question' },
          ],
        }),
      )
      .mockResolvedValueOnce(reply('save_gap_questions', { questions: [] }));
    await learnDoc('p2');
    const sent = vi.mocked(chat).mock.calls[0][0].messages[1].content as string;
    expect(sent).toContain('"id":"new"');
    expect(sent).toContain('"id":"wait"');
    expect(sent).toContain('"id":"known"'); // known but not written yet is still open
    expect(sent).not.toContain('"id":"done"'); // only open questions are checked
    expect(sent.split('How long is a receipt kept?')).toHaveLength(2); // each question is sent once
    expect(sent).toContain('Already asked and closed: ["Is tax shown?"]');
    expect(chat).toHaveBeenCalledTimes(1); // no extra AI call (no gap is left, so no gap call either)
    const all = await questionsOf();
    expect(all).toHaveLength(4);
    expect(all.find((x) => x.id === 'known')).toMatchObject({ status: 'Answered', answer: 'A refund can be partial.', by: { pageId: 'p2' } });
    expect(all.find((x) => x.id === 'new')).toMatchObject({ status: 'Answered', answer: 'A manager approves refunds.', by: { pageId: 'p2', title: 'Page p2' } });
    expect(all.find((x) => x.id === 'wait')).toMatchObject({ status: 'Answered', answer: 'Receipts are kept for a year.', askedAt: expect.any(String), by: { pageId: 'p2' } });
    expect(all.find((x) => x.id === 'done')).toMatchObject({ status: 'Not Needed' });
    expect((await questionsOf('s2'))[0]).toMatchObject({ status: 'New' });
    await call('answerQuestion', { id: 'new', action: 'Move Back' }); // the BA can move it back
    expect((await questionsOf()).find((x) => x.id === 'new')).toMatchObject({ status: 'New' });
  });
});

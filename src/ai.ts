// The one function every AI call goes through: it checks this month's spend against the site's cap first,
// calls Forge LLM, and adds the call's real cost after (docs/PLAN.md §4 rule 4).
import { chat } from '@forge/llm';
import type { Prompt } from '@forge/llm';
import { addSpend, addUsage, getSpend } from './store';
import type { Usage } from './types';

declare const process: { env: Record<string, string | undefined> }; // Forge's Node runtime; no @types/node here

// Forge LLM prices in $ per million tokens in / out, checked 2 Dec 2026 (pricing page of 17 Nov).
export const MODEL = 'claude-opus-5-5'; // T-3.9: the most complete reader, $0.014 a reading (PLAN §5)
export const MODEL_NAME = 'Claude Opus 5.5'; // the name the BA sees
// Step 3 of reading an answer (8 Dec, Laras): the model that tidies an answer the code can't read. Half Opus's price.
export const TIDY_MODEL = 'claude-sonnet-5-5';
export const TIDY_NAME = 'Claude Sonnet 5.5';
// What one job's calls cost, and who tidied an answer (U14: one row per job).
export type Paid = { usd: number; tidiedBy?: string };
const PRICE: Record<string, [number, number]> = { 'claude-haiku-5-5': [0.5, 2.5], 'claude-sonnet-5-5': [2, 10], 'claude-opus-5-5': [4, 20] };

// The cap per site per month: a Forge variable per environment ($15 development, $3 production). Unset = the judge's $3.
export const cap = () => Number(process.env.AI_CAP_USD || 3);
export const budgetLeft = async () => (await getSpend()) < cap();

// A rough price before a call, at about 4 characters a token.
export const estimate = (inChars: number, outTokens: number) => {
  const [i, o] = PRICE[MODEL];
  return ((inChars / 4) * i + outTokens * o) / 1e6;
};

export class BudgetUsedUp extends Error {}

// `paid` adds up what one job's calls cost, for its row in AI Usage (U14).
export async function askAI(req: Omit<Prompt, 'model'>, paid?: Paid, model = MODEL) {
  if (!(await budgetLeft())) throw new BudgetUsedUp();
  const res = await chat({ model, ...req });
  const u = res.usage ?? {};
  const [i, o] = PRICE[model];
  const usd = ((u.input_tokens ?? 0) * i + (u.output_tokens ?? 0) * o) / 1e6;
  await addSpend(usd);
  if (paid) paid.usd += usd;
  // Each call's size and how it ended, so `forge logs` shows how close an answer came to its limit.
  const fin = res.choices[0]?.finish_reason;
  console.log(`AI call: ${model}, ${u.input_tokens ?? '?'} tokens in, ${u.output_tokens ?? '?'} out of ${req.max_completion_tokens ?? 'no'} max, stopped: ${fin}`);
  // PayPal Soul's lesson (Nov 2026): an answer cut off at its token limit came back empty for the judges. A cut-off answer
  // is never used: the job fails (Couldn't Read / Couldn't Check, Try Again) instead of saving half of it.
  if (fin === 'max_tokens' || fin === 'length') throw new Error(`The AI's answer was cut off at ${req.max_completion_tokens} tokens`);
  return res;
}

// U14: the job's row in AI Usage, once (the tally goes back to 0). A job that cost nothing gets no row; a row that can't
// be saved never stops the job (AC-14.5).
export async function record(paid: Paid, row: Omit<Usage, 'at' | 'model' | 'usd' | 'tidiedBy'>) {
  if (!paid.usd) return;
  const { usd, tidiedBy } = paid;
  paid.usd = 0;
  delete paid.tidiedBy;
  try {
    await addUsage({ ...row, at: new Date().toISOString(), model: MODEL_NAME, usd, ...(tidiedBy ? { tidiedBy } : {}) });
  } catch (e) {
    console.error('Saving AI usage failed', e);
  }
}

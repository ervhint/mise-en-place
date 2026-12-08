// PayPal Soul's lesson: an AI answer cut off at its token limit must never be used as if it were whole.
import { describe, expect, it, vi } from 'vitest';
import { chat } from '@forge/llm';
import { askAI } from '../src/ai';

const answer = (finish_reason: string) => ({ choices: [{ finish_reason, message: { role: 'assistant', content: '', tool_calls: [] } }], usage: { input_tokens: 10, output_tokens: 100 } }) as never;

describe('an answer cut off at its token limit', () => {
  it('is refused, so the job fails and can be tried again', async () => {
    vi.mocked(chat).mockResolvedValueOnce(answer('max_tokens'));
    await expect(askAI({ messages: [], max_completion_tokens: 100 })).rejects.toThrow('cut off at 100 tokens');
    vi.mocked(chat).mockResolvedValueOnce(answer('length'));
    await expect(askAI({ messages: [], max_completion_tokens: 100 })).rejects.toThrow('cut off');
  });

  it('a whole answer goes through', async () => {
    vi.mocked(chat).mockResolvedValueOnce(answer('tool_use'));
    await expect(askAI({ messages: [], max_completion_tokens: 100 })).resolves.toBeTruthy();
  });
});

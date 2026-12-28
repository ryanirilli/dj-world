import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Singer } from '../src/audio/Singer';
import { FakeWorker, openBrowser } from './support/browser';

let singer: Singer;
let worker: FakeWorker;
const answer = (data: unknown) => worker.onmessage!({ data });
/** Lets promises that are ready run on. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

beforeEach(() => {
  openBrowser();
  singer = new Singer();
  worker = FakeWorker.made.at(-1)!;
});
afterEach(() => vi.unstubAllGlobals());

describe('the voices', () => {
  it('answer each line with its own sound', async () => {
    answer({ type: 'ready' });
    const lines = [singer.say('one', 0), singer.say('two', 1)];
    await settle();
    const [one, two] = worker.asked.filter((m) => m.type === 'say');
    answer({ type: 'said', id: two!.id, samples: new Float32Array(2), syllables: [] });
    answer({ type: 'said', id: one!.id, samples: null, syllables: [] });
    expect(await lines[0]).toBe(null);
    expect((await lines[1])!.samples).toHaveLength(2);
  });
  it('refuse a line when they could not load', async () => {
    const line = singer.say('one', 0);
    answer({ type: 'failed', message: 'offline' });
    await expect(line).rejects.toThrow('offline');
    expect(worker.terminated).toBe(true);
  });
  it('leave nobody waiting when they break down later', async () => {
    answer({ type: 'ready' });
    const line = singer.say('one', 0);
    await settle();
    worker.onerror!({ message: 'out of memory' });
    await expect(line).rejects.toThrow('out of memory');
    await expect(singer.say('two', 0)).rejects.toThrow('out of memory');
  });
});

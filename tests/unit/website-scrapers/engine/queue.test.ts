import { describe, expect, it } from 'vitest'
import { createRunQueue } from '../../../../src/All-Scrapping/tester-website-scrapers/shared-website-scraper'

const gate = () => { let open!: () => void; const p = new Promise<void>((r) => { open = r }); return { p, open } }

describe('run queue', () => {
  it('never runs more than the limit at once and finishes everything', async () => {
    let active = 0; let peak = 0; let done = 0
    const q = createRunQueue<number>(async () => { active++; peak = Math.max(peak, active); await new Promise((r) => setTimeout(r, 5)); active--; done++ }, 3)
    for (let i = 0; i < 10; i++) q.enqueue(i)
    await q.idle()
    expect(peak).toBe(3); expect(done).toBe(10); expect(q.size()).toBe(0)
  })
  it('a manual run goes before the scheduled ones that are waiting', async () => {
    const order: string[] = []; const g = gate()
    const q = createRunQueue<string>(async (j) => { order.push(j); if (j === 'first') await g.p }, 1)
    q.enqueue('first'); q.enqueue('s1'); q.enqueue('s2'); q.enqueue('manual', 'manual')
    g.open(); await q.idle()
    expect(order).toEqual(['first', 'manual', 's1', 's2'])
  })
  it('a job that throws does not stop the queue; stop() drops what has not started', async () => {
    const seen: number[] = []; const g = gate()
    const q = createRunQueue<number>(async (j) => { seen.push(j); if (j === 1) { await g.p; throw new Error('x') } }, 1)
    q.enqueue(1); q.enqueue(2); q.enqueue(3); q.stop(); g.open(); await q.idle()
    expect(seen).toEqual([1])
  })
})

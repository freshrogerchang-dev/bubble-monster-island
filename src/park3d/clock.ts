/** 公園裡所有動作共用的時鐘。離開公園後不再前進，未完成的動作永遠不會繼續。 */
export class Clock {
  private readonly jobs = new Set<(dt: number) => boolean>();
  tick(ms: number): void {
    for (const job of [...this.jobs]) if (job(ms)) this.jobs.delete(job);
  }
  /** 在 ms 毫秒內把 k 從 0 帶到 1 */
  run(ms: number, step: (k: number) => void): Promise<void> {
    return new Promise((resolve) => {
      let t = 0;
      this.jobs.add((dt) => {
        t += dt;
        const k = ms <= 0 ? 1 : Math.min(1, t / ms);
        step(k);
        if (k >= 1) resolve();
        return k >= 1;
      });
    });
  }
  wait(ms: number): Promise<void> { return this.run(ms, () => undefined); }
}
export const ease = (k: number): number => k * k * (3 - 2 * k);

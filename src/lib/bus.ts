/* Tiny event bus for split-view scroll sync between the editor and the preview. */
type Src = 'editor' | 'preview';
type Fn = (src: Src, ratio: number) => void;
const subs = new Set<Fn>();
let lockUntil = 0, lockSrc: Src | null = null;

export const scrollBus = {
  on(fn: Fn) { subs.add(fn); return () => { subs.delete(fn); }; },
  emit(src: Src, ratio: number) {
    const now = Date.now();
    if (lockSrc && lockSrc !== src && now < lockUntil) return; // ignore the echo of our own programmatic scroll
    lockSrc = src; lockUntil = now + 120;
    subs.forEach(f => f(src, ratio));
  },
};

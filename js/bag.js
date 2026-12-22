'use strict';
// Shuffle bag: deals everything once before anything repeats, and remembers its place between visits.
function shuffleBag(items, storageKey) {
  let left = [], previous;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    left = saved.left.filter(i => items.includes(i)); previous = saved.previous;
  } catch { /* first visit, or storage blocked */ }
  return {
    next(allowed = () => true) {
      if (!left.some(allowed)) {
        left = [...items];
        for (let i = left.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; }
        if (left[0] === previous) left.push(left.shift());
      }
      const at = left.findIndex(allowed);
      return at < 0 ? undefined : this.take(left[at]);
    },
    take(item) {
      left = left.filter(i => i !== item); previous = item;
      try { localStorage.setItem(storageKey, JSON.stringify({ left, previous })); } catch { /* not remembered */ }
      return item;
    },
  };
}

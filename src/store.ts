// A plain JavaScript store — it knows nothing about React.
// State is immutable: every mutation creates a NEW state object, so a
// selector returning a field is === stable when that field didn't change.

export type State = { count: number; ticks: number; last: string };

let state: State = { count: 0, ticks: 0, last: "init" };
const listeners = new Set<() => void>();

function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l()); // notify every subscriber
}

export const store = {
  // the two functions useSyncExternalStore needs:
  getSnapshot: () => state,
  subscribe: (cb: () => void) => {
    listeners.add(cb);
    return () => listeners.delete(cb); // React calls this to unsubscribe
  },
  // mutations — plain method calls, no React involved:
  increment: () => setState({ count: state.count + 1, last: "increment()" }),
  decrement: () => setState({ count: state.count - 1, last: "decrement()" }),
  reset: () => setState({ count: 0, last: "reset()" }),
  subscriberCount: () => listeners.size,
};

// An external source of truth mutating on its own — a timer OUTSIDE React.
// Every second it bumps `ticks`; any subscribed component that reads ticks
// re-renders, with zero React state driving it.
setInterval(() => setState({ ticks: state.ticks + 1 }), 1000);

// Expose it so you can mutate from the browser console: __store.increment()
;(window as unknown as { __store: typeof store }).__store = store;

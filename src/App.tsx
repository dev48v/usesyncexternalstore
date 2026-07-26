import { useRef, useSyncExternalStore } from "react";
import { store, type State } from "./store";

/* one tiny hook to read a slice of the external store */
function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.getSnapshot()));
}

export default function App() {
  return (
    <div className="wrap">
      <header>
        <h1><span className="logo">🔌</span> useSyncExternalStore</h1>
        <a className="ghbtn" href="https://github.com/dev48v/usesyncexternalstore" target="_blank" rel="noopener">★ Star on GitHub</a>
      </header>
      <p className="sub">
        Sometimes state lives <b>outside React</b> — a store, a browser API, a WebSocket, a cache. React 18's{" "}
        <code>useSyncExternalStore</code> is the official way to subscribe to it: give it a <code>subscribe</code> and a{" "}
        <code>getSnapshot</code>, and React keeps your component in sync — safely, with no tearing. It's what Redux, Zustand
        and Jotai use under the hood.
      </p>

      <div className="grid">
        <Consumer label="Component A" tint="a" />
        <Consumer label="Component B" tint="b" />
        <Ticker />
      </div>

      <section className="card controls">
        <h2>mutate the store — no React state involved</h2>
        <p className="hint">These buttons call plain methods on the JS store object (<code>store.increment()</code> …). They set no React state — yet both A and B update, in sync, because they're <b>subscribed</b>.</p>
        <div className="btnrow">
          <button className="primary" onClick={() => store.increment()}>store.increment()</button>
          <button onClick={() => store.decrement()}>store.decrement()</button>
          <button onClick={() => store.reset()}>store.reset()</button>
        </div>
        <p className="hint" style={{ marginTop: 12 }}>Or open the console and type <code>__store.increment()</code> — the UI still updates. The store doesn't care who mutates it.</p>
      </section>

      <section className="card wide">
        <h2>how little it takes</h2>
        <div className="split">
          <pre className="code"><span className="cmt">{`// the store — plain JS, zero React`}</span>{`
let state = { count: 0 };
const listeners = new Set();

const store = {
  getSnapshot: () => state,
  subscribe: (cb) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
  increment: () => {
    state = { ...state, count: state.count + 1 };
    listeners.forEach((l) => l());   `}<span className="cmt">{`// notify`}</span>{`
  },
};`}</pre>
          <pre className="code"><span className="cmt">{`// the component — one hook`}</span>{`
function Counter() {
  const count = useSyncExternalStore(
    store.subscribe,                 `}<span className="cmt">{`// how to listen`}</span>{`
    () => store.getSnapshot().count  `}<span className="cmt">{`// what to read`}</span>{`
  );
  return <span>{count}</span>;
}

`}<span className="cmt">{`// selector returns a primitive → React skips`}</span>{`
`}<span className="cmt">{`// the re-render when count didn't change.`}</span>{`
`}<span className="cmt">{`// (that's why A/B ignore the 1s ticker.)`}</span></pre>
        </div>
      </section>

      <section className="card wide">
        <h2>why not just useState + useEffect?</h2>
        <div className="split">
          <div>
            <div className="badlabel">😬 the old pattern</div>
            <pre className="code bad">{`const [snap, setSnap] = useState(store.getSnapshot());
useEffect(() => {
  return store.subscribe(() =>
    setSnap(store.getSnapshot())
  );
}, []);`}</pre>
            <p className="note">Works for simple cases, but under React 18 <b>concurrent</b> rendering it can <b>tear</b>: different components (or different parts of one render) can read the store at different moments and show <i>inconsistent</i> values in the same frame. You also hand-manage the subscribe/unsubscribe and initial read.</p>
          </div>
          <div>
            <div className="goodlabel">✅ useSyncExternalStore</div>
            <pre className="code good">{`const snap = useSyncExternalStore(
  store.subscribe,
  store.getSnapshot
);`}</pre>
            <p className="note">React guarantees every component reads the <b>same consistent snapshot</b> within a render (no tearing), forces the update to be synchronous when needed, and manages the subscription for you. It also takes an optional third arg, <code>getServerSnapshot</code>, for SSR.</p>
          </div>
        </div>
      </section>

      <footer>
        Built by <a href="https://dev48v.infy.uk" target="_blank" rel="noopener">dev48v</a> · React 19 + TypeScript + Vite ·
        a real external store + <code>useSyncExternalStore</code> ·{" "}
        <a href="https://github.com/dev48v/usesyncexternalstore" target="_blank" rel="noopener">source</a>
      </footer>
    </div>
  );
}

function Consumer({ label, tint }: { label: string; tint: string }) {
  const count = useStore((s) => s.count);   // selects a primitive → stable
  const renders = useRef(0);
  renders.current++;
  return (
    <section className={"card consumer " + tint}>
      <h2>{label}</h2>
      <div className="big">{count}</div>
      <div className="meta">
        <span>reads <code>count</code> from the store</span>
        <span className="rc">renders: <b>{renders.current}</b></span>
      </div>
      <div className="localbtns">
        <button onClick={() => store.decrement()}>−</button>
        <button onClick={() => store.increment()}>+</button>
      </div>
      <div className="synced">A and B always show the same number — one source of truth</div>
    </section>
  );
}

function Ticker() {
  const ticks = useStore((s) => s.ticks);   // only THIS component re-renders each second
  const renders = useRef(0);
  renders.current++;
  return (
    <section className="card consumer t">
      <h2>Ticker</h2>
      <div className="big">{ticks}s</div>
      <div className="meta">
        <span>reads <code>ticks</code>, bumped by a <code>setInterval</code> <b>outside React</b></span>
        <span className="rc">renders: <b>{renders.current}</b></span>
      </div>
      <div className="synced">Its render count climbs on its own — an external source drives it. A and B don't re-render on ticks, because their <code>count</code> selector is unchanged.</div>
    </section>
  );
}

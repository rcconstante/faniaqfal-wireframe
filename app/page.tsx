'use client';
import { useState, useEffect, useRef } from 'react';
import {
  GitFork,
  Layers,
  ChevronDown,
  X,
  Sun,
  Moon,
  Search,
  ArrowLeft,
  ArrowRight,
  Download,
  Share2,
  Check,
  Workflow,
  LayoutGrid,
  ArrowUpRight,
} from 'lucide-react';
import Canvas from './Canvas';
import {
  boards,
  frames,
  number,
  shot,
  names,
  roles,
  byId,
  asset,
  neighbors,
  type Frame,
} from './model';

function Inspect({
  node,
  dark,
  open,
  close,
  focus,
}: {
  node: Frame;
  dark: boolean;
  open: (n: Frame) => void;
  close: () => void;
  focus: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = modal.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const b = boards[node.board];
  const list = frames.filter((f) => f.id[0] === b.role);
  const back = node.from ? byId.get(node.from) : undefined;
  const next = neighbors(node);
  const [copied, mark] = useState(false);
  const share = async () => {
    if (location.protocol === 'file:') {
      await navigator.clipboard.writeText(
        node.title + ' · ' + b.title + ' #' + node.id,
      );
    } else await navigator.clipboard.writeText(location.href);
    mark(true);
    setTimeout(() => mark(false), 1800);
  };
  const jump = (step: number) => {
    const dest = list[node.index + step];
    if (dest) open(dest);
  };
  return (
    <dialog
      ref={modal}
      onCancel={close}
      onClick={(e) => {
        if (e.target === modal.current) close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') jump(-1);
        if (e.key === 'ArrowRight') jump(1);
      }}
    >
      <div className="inspector">
        <div className="preview" key={node.id} tabIndex={0}>
          <img alt={node.title} src={shot(node, dark)} />
        </div>
        <div className="info">
          <div className="row">
            <small>
              {names[b.role]} / {number(node.index)}
            </small>
            <button className="square" title="Close" onClick={close}>
              <X />
            </button>
          </div>
          <h2>{node.title}</h2>
          <p>{b.title}</p>
          <div className="row actions">
            <button onClick={focus}>
              <Workflow /> Show flow
            </button>
            <a
              title="Download screenshot"
              href={shot(node, dark)}
              download={node.id + '.webp'}
            >
              <Download />
            </a>
            <button
              title="Copy reference"
              onClick={() =>
                share().catch(() => window.prompt('Copy link', location.href))
              }
            >
              {copied ? <Check /> : <Share2 />}
            </button>
          </div>
          <div className="paths" key={node.id}>
            {node.map && (
              <a
                className="credit"
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
              >
                Map data © OpenStreetMap contributors <ArrowUpRight />
              </a>
            )}
            {back && (
              <>
                <small>From</small>
                <button onClick={() => open(back)}>
                  <ArrowLeft />
                  {back.title}
                </button>
              </>
            )}
            <small>Destinations</small>
            {next.map((n) => (
              <button key={n.id} onClick={() => open(n)}>
                {n.title}
                <ArrowUpRight />
              </button>
            ))}
            {!next.length && <p>End of this branch</p>}
          </div>
          <div className="row pageNav">
            <button
              title="Previous screen"
              disabled={node.index === 0}
              onClick={() => jump(-1)}
            >
              <ArrowLeft />
            </button>
            {node.index + 1} / {list.length}
            <button
              title="Next screen"
              disabled={node.index + 1 === list.length}
              onClick={() => jump(1)}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

export default function App() {
  const [index, setIndex] = useState(0),
    [dark, theme] = useState(false),
    [wires, wire] = useState(true);
  const [grid, all] = useState(false),
    [query, search] = useState(''),
    [selected, select] = useState<Frame>();
  const board = boards[index],
    role = board.role;
  const current = frames.filter((n) => n.id[0] === role);
  const visible = current.filter((n) =>
    (n.title + ' ' + n.route + ' ' + boards[n.board].title + ' ' + n.label)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const flows = boards.filter((b) => b.role === role);
  const change = (id: number) => {
    setIndex(id);
    all(false);
    search('');
  };
  const open = (n: Frame) => {
    select(n);
    history.replaceState(null, '', '#' + n.id);
  };
  function close() {
    select(undefined);
    history.replaceState(null, '', location.pathname + location.search);
  }
  useEffect(() => {
    const read = () => {
      const node = byId.get(location.hash.slice(1));
      if (node) {
        setIndex(node.board);
        select(node);
      }
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return (
    <main>
      <header>
        <div className="brand">
          <img src={asset('/fa.png')} alt="" />
          <div>
            Fani Aqfal<small>Wireframes</small>
          </div>
        </div>
        <div className="seg roles">
          {roles.map((r) => (
            <button
              key={r}
              aria-pressed={r === role}
              onClick={() => change(boards.findIndex((b) => b.role === r))}
            >
              {names[r]}
            </button>
          ))}
        </div>
        <div className="seg modes">
          <button
            title="Canvas"
            aria-pressed={!grid}
            onClick={() => all(false)}
          >
            <Workflow />
            <span>Canvas</span>
          </button>
          <button
            title="All screens"
            aria-pressed={grid}
            onClick={() => {
              all(true);
              search('');
            }}
          >
            <LayoutGrid />
            <span>All screens ({current.length})</span>
          </button>
        </div>
        <button
          className="theme"
          aria-label="Switch theme"
          onClick={() => theme(!dark)}
        >
          {dark ? <Moon /> : <Sun />}
          <span>{dark ? 'Dark' : 'Light'}</span>
        </button>
      </header>
      <div className="bar">
        {!grid ? (
          <>
            <div className="select">
              <Layers />
              <select
                aria-label="Choose flow"
                value={index}
                onChange={(e) => change(Number(e.target.value))}
              >
                {flows.map((b, i) => (
                  <option value={b.index} key={b.index}>
                    {number(i)} {b.title}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </div>
            <span className="count">{board.nodes.length} screens</span>
            <button
              className="wire"
              aria-pressed={wires}
              onClick={() => wire(!wires)}
            >
              <GitFork /> Wiring <b>{wires ? 'on' : 'off'}</b>
            </button>
          </>
        ) : (
          <>
            <label>
              <Search />
              <input
                aria-label="Find a screen"
                value={query}
                placeholder="Search screens and flows"
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <span className="count">{visible.length} screens</span>
          </>
        )}
      </div>
      {grid ? (
        <div className="gallery">
          {flows.map((b) => {
            const items = visible.filter((n) => n.board === b.index);
            if (!items.length) return null;
            return (
              <section key={b.title}>
                <h2>
                  {b.title}
                  <button onClick={() => change(b.index)}>
                    View flow <ArrowUpRight />
                  </button>
                </h2>
                <div>
                  {items.map((n) => (
                    <button key={n.id} onClick={() => open(n)}>
                      <img loading="lazy" src={shot(n, dark)} alt="" />
                      <span>
                        {number(n.index)} · {n.title}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
          {!visible.length && <p>No matching screens.</p>}
        </div>
      ) : (
        <Canvas
          key={index}
          board={board}
          open={open}
          dark={dark}
          wires={wires}
          change={change}
        />
      )}
      {selected && (
        <Inspect
          node={selected}
          dark={dark}
          close={close}
          open={open}
          focus={() => {
            change(selected.board);
            close();
          }}
        />
      )}
    </main>
  );
}

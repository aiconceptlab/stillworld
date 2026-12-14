import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  Lightbulb,
  RotateCcw,
  List,
  Check,
  Hand,
  ChevronRight,
  MousePointer2,
  PackageOpen,
  Maximize2,
  Minimize2,
  X,
} from "lucide-react";
import {
  type Adventure,
  type Event,
  type Hotspot,
  type State,
} from "../domain/schema";
import {
  dispatch,
  start,
  eventsAt,
  visible,
  restore,
  solve,
} from "../domain/game";
import { Modal, art, imageUrl, icons, read, write } from "./common";
export function file(a: Adventure) {
  return "save:" + a.id + ":" + a.version;
}
export function loadSave(a: Adventure) {
  return restore(a, read(file(a))?.state);
}
export function Player({
  a,
  leave,
  next,
  preview = false,
  relaxed = false,
  fresh = false,
}: {
  a: Adventure;
  leave: () => void;
  next?: () => void;
  preview?: boolean;
  relaxed?: boolean;
  fresh?: boolean;
}) {
  const saved = preview || fresh ? null : loadSave(a);
  const [s, set] = useState<State>(saved ?? start(a)),
    [show, toggle] = useState(relaxed),
    [object, select] = useState(""),
    [selected, pick] = useState(""),
    [message, say] = useState(
      saved ? "You pick up the trail where you left off." : a.opening,
    ),
    [modal, open] = useState(""),
    [hint, setHint] = useState(0),
    [wide, expand] = useState(false),
    [error, fail] = useState(""),
    [touched, mark] = useState(false);
  const scene = a.scenes.find((c) => c.id === s.sceneId)!,
    index = a.scenes.indexOf(scene),
    hot = visible(a, s),
    active = hot.find((h) => h.id === object),
    item = a.items.find((it) => it.id === selected),
    quest = a.objectives.find((o) => !s.completedObjectives.includes(o.id));
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const asset of a.assets) {
      const im = new Image();
      im.src = imageUrl(asset.uri);
    }
  }, [a]);
  function save(n: State) {
    set(n);
    if (preview) return;
    if (!write(file(a), { state: n, relaxed }) || !write("last", a.id))
      fail("Storage unavailable. This session cannot be saved.");
  }
  useEffect(() => {
    if (!saved) save(s);
  }, []);
  function act(e: Event, chosen?: string) {
    const r = dispatch(a, s, { eventId: e.id, itemId: chosen });
    say(r.text);
    pick("");
    setHint(0);
    mark(true);
    if (r.ok) {
      save(r.state);
      if (r.state.sceneId !== s.sceneId) {
        select("");
        say(
          r.text +
            " " +
            a.scenes.find((c) => c.id === r.state.sceneId)!.description,
        );
      }
    }
  }
  function inspect(h: Hotspot) {
    open("");
    select(h.id);
    mark(true);
    setHint(0);
    const es = eventsAt(a, h.id);
    if (selected) {
      const use = es.find((e) => e.trigger.itemId === selected);
      if (use) {
        act(use, selected);
        return;
      }
      say(
        "The " +
          item!.name.toLowerCase() +
          " has no effect here. Try another object.",
      );
      pick("");
      return;
    }
    const taken = es.find(
      (e) => e.trigger.verb === "take" && s.firedEventIds.includes(e.id),
    );
    if (taken) {
      say(
        "You’ve already collected " +
          (a.items.find((i) =>
            taken.effects.some((f) => f.op === "addItem" && f.id === i.id),
          )?.name ?? "the item") +
          " here.",
      );
      return;
    }
    const e = es.find(
      (e) => e.trigger.verb === "inspect" || e.trigger.verb === "move",
    );
    if (e && s.firedEventIds.includes(e.id)) {
      say(e.successText);
      return;
    }
    if (e) act(e);
  }
  const more = active
    ? eventsAt(a, active.id).filter(
        (e) =>
          !["inspect", "move", "use"].includes(e.trigger.verb) &&
          !s.firedEventIds.includes(e.id) &&
          !(
            e.trigger.verb === "choose" &&
            (s.flags.includes("aligned") || s.flags.includes("spoken"))
          ),
      )
    : [];
  function help() {
    const next = solve(a, s).trace[0],
      e = a.events.find((e) => e.id === next?.eventId);
    if (!e) {
      say("There is no verified route from here.");
      return;
    }
    const h = hot.find((h) => h.id === e.trigger.hotspotId)!;
    const obj = a.items.find((i) => i.id === next.itemId);
    const step = relaxed ? 2 : Math.min(hint, 2);
    select("");
    pick("");
    mark(true);
    say(
      [
        quest?.description ?? "Look around once more.",
        "Take a closer look at " + h.label + ".",
        obj
          ? "Select " + obj.name + ", then touch " + h.label + "."
          : h.label + " · " + e.caption,
      ][step],
    );
    setHint(step + 1);
  }
  function reset() {
    open("");
    select("");
    pick("");
    setHint(0);
    mark(false);
    say(a.opening);
    save(start(a));
  }
  if (s.ended)
    return (
      <div className="finale">
        <img className="backdrop" src={art(a, 2)} alt="" />
        <div>
          <div className="emblem">✧</div>
          <span className="eyebrow">The end · {a.title}</span>
          <h1>
            {a.id.startsWith("book-")
              ? ["Daybreak", "Check-out", "Lunch is served"][
                  ["fantasy", "horror", "comedy"].indexOf(a.genre)
                ]
              : "Story complete"}
          </h1>
          <p>{a.endings.find((e) => e.id === s.ended)?.text}</p>
          {(s.inventory.includes("token") ||
            s.discoveredClues.includes("aside")) && (
            <p className="bonus">{a.bonus}</p>
          )}
          <ul>
            {a.objectives.map((o) => (
              <li key={o.id}>
                <Check />
                {o.title}
              </li>
            ))}
          </ul>
          <div className="line">
            <button className="gold" onClick={next ?? leave}>
              {preview ? "Back to editor" : "New Game"}
              <ArrowRight />
            </button>
            <button onClick={() => open("restart")}>
              <RotateCcw />
              Replay
            </button>
          </div>
        </div>
        {modal === "restart" && restart()}
      </div>
    );
  function restart() {
    return (
      <Modal label="Restart adventure" close={() => open("")}>
        <h2>Start over?</h2>
        <p>Your progress in this story will be replaced.</p>
        <div className="line">
          <button onClick={() => open("")}>Cancel</button>
          <button className="gold" onClick={reset}>
            Restart
          </button>
        </div>
      </Modal>
    );
  }
  return (
    <main
      className={"player " + (wide ? "wide" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          pick("");
          expand(false);
        }
      }}
    >
      <div className="gameNav">
        <button className="plain" onClick={leave}>
          <ArrowLeft />
          {preview ? "Editor" : "Library"}
        </button>
        <span className="booktitle">
          {preview ? "Preview · " : ""}
          {a.title}
        </span>
        <div className="line">
          <button className="plain" onClick={() => open("journal")}>
            <BookOpen /> Journal{" "}
            <span className="count">
              {s.completedObjectives.length}/{a.objectives.length}
            </span>
          </button>
          <button
            className="circle"
            aria-label="Restart"
            onClick={() => open("restart")}
          >
            <RotateCcw />
          </button>
        </div>
      </div>
      <div className="playGrid">
        <div className="viewport">
          <div className="sceneHeader">
            <h2>{scene.title}</h2>
            <div className="line">
              <button
                className="plain"
                title="List places and objects"
                onClick={() => open("places")}
              >
                <List /> Explore
              </button>
              <button
                className={"circle " + (show ? "lit" : "")}
                aria-pressed={show}
                aria-label="Reveal hotspots"
                title="Reveal hotspots"
                onClick={() => toggle(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
              <button
                className="circle enlarge"
                title="Expand scene"
                aria-label="Expand scene"
                onClick={() => expand(!wide)}
              >
                {wide ? <Minimize2 /> : <Maximize2 />}
              </button>
            </div>
          </div>
          <div
            className={
              "frame " + (show ? "reveal " : "") + (item ? "using" : "")
            }
            key={scene.assetId}
          >
            <img
              src={art(a, index)}
              alt={scene.title + ". " + scene.description}
              draggable={false}
            />
            {hot.map((h, k) => {
              const [l, t, r, b] = h.region.rect;
              const exit = eventsAt(a, h.id).some(
                (e) => e.trigger.verb === "move",
              );
              return (
                <button
                  key={h.id}
                  data-hotspot={h.id}
                  aria-label={h.accessibleLabel}
                  className={
                    "target " +
                    (exit ? "exit " : "") +
                    (active?.id === h.id ? "focused" : "")
                  }
                  style={{
                    left: l * 100 + "%",
                    top: t * 100 + "%",
                    width: (r - l) * 100 + "%",
                    height: (b - t) * 100 + "%",
                    zIndex: hot.length - k,
                  }}
                  onClick={() => inspect(h)}
                >
                  <i>{exit ? <ArrowRight /> : <span />}</i>
                  <span
                    className="tooltip"
                    style={{
                      left: r + l > 1.65 ? "auto" : r + l < 0.3 ? 0 : "50%",
                      right: r + l > 1.65 ? 0 : "auto",
                      transform:
                        r + l > 1.65 || r + l < 0.3
                          ? "none"
                          : "translateX(-50%)",
                    }}
                  >
                    {h.label}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="inventory">
            <div className="eyebrow">
              <PackageOpen /> Inventory
            </div>
            <div className="items">
              {s.inventory.map((id) => {
                const it = a.items.find((i) => i.id === id)!,
                  Icon = icons[it.icon];
                return (
                  <button
                    key={id}
                    title={it.description}
                    aria-pressed={selected === id}
                    className={selected === id ? "lit" : ""}
                    onClick={() => {
                      pick(selected === id ? "" : id);
                      select("");
                      setHint(0);
                      say(
                        selected === id
                          ? "Item put away."
                          : it.description + " Choose a place to use it.",
                      );
                    }}
                  >
                    <Icon />
                    {it.name}
                  </button>
                );
              })}
              {!s.inventory.length && <span>Your bag is empty.</span>}
            </div>
          </div>
        </div>
        <section className="notes" ref={panel}>
          <div className="objective">
            <div className="eyebrow">
              <span className="diamond" /> Current objective
            </div>
            <h3>{quest?.title}</h3>
          </div>
          <div aria-live="polite" className="feedback">
            <div className="eyebrow">
              {item
                ? "Using " + item.name
                : hint
                  ? "A hint"
                  : (active?.label ?? (touched ? scene.title : "Your story"))}
            </div>
            <p>{message}</p>
            {more.map((e) => (
              <button key={e.id} className="choice" onClick={() => act(e)}>
                {e.trigger.verb === "take" ? <Hand /> : <ChevronRight />}
                {e.caption}
              </button>
            ))}
            {item && (
              <button
                className="plain"
                onClick={() => {
                  pick("");
                  say(scene.description);
                }}
              >
                <X />
                Put away
              </button>
            )}
          </div>
          <div className="controls">
            <div>
              <MousePointer2 />
              {item
                ? "Touch an object to use your item."
                : "Explore the picture or select Explore."}
            </div>
            <button className="hint" onClick={help}>
              <Lightbulb />
              {hint > 0 && hint < 3 ? "More help" : "Get a hint"}
            </button>
          </div>
        </section>
      </div>
      {error && <p role="alert">{error}</p>}
      {modal === "places" && (
        <Modal label="Explore" close={() => open("")}>
          <span className="eyebrow">Explore</span>
          <h2>{scene.title}</h2>
          {hot.map((h) => (
            <button className="entry" key={h.id} onClick={() => inspect(h)}>
              {h.label}
              <ChevronRight />
            </button>
          ))}
        </Modal>
      )}
      {modal === "journal" && (
        <Modal label="Journal" close={() => open("")}>
          <span className="eyebrow">{a.title}</span>
          <h2>Journal</h2>
          {a.objectives.map((o) =>
            s.completedObjectives.includes(o.id) ? (
              <div className="done" key={o.id}>
                <Check />
                {o.title}
              </div>
            ) : o === quest ? (
              <p key={o.id}>
                <b>{o.title}</b>
                <br />
                {o.description}
              </p>
            ) : null,
          )}
          <hr />
          <span className="eyebrow">Discovered clues</span>
          {s.discoveredClues.length ? (
            s.discoveredClues.map((id) => {
              const c = a.clues.find((n) => n.id === id)!;
              return (
                <p key={id}>
                  <b>{c.title}</b>
                  <br />
                  {c.text}
                </p>
              );
            })
          ) : (
            <p>Your first discovery will appear here.</p>
          )}
        </Modal>
      )}
      {modal === "restart" && restart()}
    </main>
  );
}

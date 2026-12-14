import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  Clock3,
  Layers3,
  Volume2,
  VolumeX,
  Settings2,
  Sparkles,
  BookOpen,
  Feather,
  Play,
  ArrowUpRight,
  Check,
} from "lucide-react";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/cinzel/latin-500.css";
import "./style.css";
import { Adventure, type Genre } from "../domain/schema";
import { newWorld } from "../domain/campaign";
import { getMany, keys, set as persist, createStore } from "idb-keyval";
import { samples } from "../fixtures";
import { Player, file, loadSave } from "./Player";
import { api, art, GenreTag, Modal, read, write, makeAmbience } from "./common";
import Studio from "./Studio";
import "./library.css";
export function Sigil() {
  return (
    <svg
      className="sigil"
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="22" />
      <circle cx="32" cy="32" r="17" strokeDasharray="1 4" />
      <path
        d="M32 1L38 26L63 32L38 38L32 63L26 38L1 32L26 26Z"
        fill="#121921"
      />
      <path
        d="M32 9L35 29L55 32L35 35L32 55L29 35L9 32L29 29Z"
        fill="currentColor"
        stroke="none"
      />
      <path d="M9 9L23 23M41 41L55 55M55 9L41 23M23 41L9 55" />
    </svg>
  );
}
const standalone = location.protocol === "file:" || !!window.stillworldArt;
const shelf = createStore("stillworld-v1", "campaigns");
async function localBooks() {
  const entries = await getMany(await keys(shelf), shelf);
  return entries
    .sort((a, b) => b.timestamp - a.timestamp)
    .map((r) => Adventure.safeParse(r.data))
    .flatMap((o) => (o.success ? [o.data] : []));
}
function App() {
  const [local, books] = useState<Adventure[]>([]),
    [pending, wait] = useState(false),
    [genre, selectGenre] = useState<Genre>("fantasy"),
    [live, setLive] = useState<Genre>(),
    [difficulty, diff] = useState(false),
    [error, fail] = useState("");

  const [guard, setGuard] = useState(false);
  const [worlds, library] = useState(samples),
    [choice, choose] = useState<string>(read("last") || samples[0].id),
    [game, play] = useState<Adventure | null>(null),
    [studio, edit] = useState(false),
    [modal, open] = useState(""),
    [relax, setRelax] = useState(read("relaxed") === true),
    [quiet, motion] = useState(
      read("motion") ?? matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [sound, audio] = useState(false),
    [offline, setOffline] = useState(false);
  const stop = useRef<() => void>(undefined);
  const all = [...local, ...worlds],
    current = all.find((x) => x.id === choice) ?? worlds[0],
    save = loadSave(current);
  async function create() {
    if (pending) return;
    wait(true);
    fail("");
    try {
      const latest = await localBooks();
      const a = newWorld(genre, latest);
      await persist(a.id, { timestamp: Date.now(), data: a }, shelf);
      books([a, ...latest]);
      enter(a, relax);
    } catch (e) {
      fail(
        "Could not save this campaign. Check browser storage and try again.",
      );
    } finally {
      wait(false);
    }
  }
  function setup(g: Genre) {
    selectGenre(g);
    fail("");
    open("create");
  }
  async function refresh() {
    try {
      const j = await api("library");
      library([...samples, ...Adventure.array().parse(j)]);
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }
  useEffect(() => {
    if (!standalone) refresh();
    localBooks()
      .then(books)
      .catch(() => fail("Local campaign storage is unavailable."));
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("still", quiet);
    write("motion", quiet);
  }, [quiet]);
  function toggle() {
    if (sound) stop.current?.();
    else stop.current = makeAmbience();
    audio(!sound);
  }
  function enter(a: Adventure, level = relax) {
    choose(a.id);
    diff(level);
    play(a);
    open("");
    window.scrollTo(0, 0);
  }
  function home() {
    if (guard && !confirm("Discard unsaved edits?")) return;
    setGuard(false);
    setLive(undefined);
    edit(false);
    play(null);
    window.scrollTo(0, 0);
  }
  function pick(id: string) {
    choose(id);
    window.scrollTo({ top: 0, behavior: quiet ? "instant" : "smooth" });
  }
  return (
    <>
      <header className={game || studio ? "solid" : ""}>
        <div className="nav">
          <button className="logo" onClick={home}>
            <Sigil />
            Stillworld
          </button>
          <div className="line">
            {!game && !standalone && (
              <button
                aria-label={studio ? "Library" : "Creator studio"}
                className="plain studio-btn"
                onClick={() => (studio ? home() : edit(true))}
              >
                {studio ? <BookOpen /> : <Feather />}
                {studio ? "Library" : "Creator studio"}
              </button>
            )}
            <button
              title="Ambience"
              className={"circle " + (sound ? "lit" : "")}
              aria-pressed={sound}
              aria-label="Ambient sound"
              onClick={toggle}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              title="Settings"
              className="circle"
              aria-label="Settings"
              onClick={() => open("settings")}
            >
              <Settings2 />
            </button>
          </div>
        </div>
      </header>
      {game ? (
        <Player
          a={game}
          leave={home}
          next={() => {
            home();
            setup(game.genre);
          }}
          fresh={!!loadSave(game)?.ended}
          relaxed={
            loadSave(game) && !loadSave(game)?.ended
              ? read(file(game))?.relaxed
              : difficulty
          }
        />
      ) : studio ? (
        <Studio
          fallback={(g) => {
            home();
            setup(g);
          }}
          guard={setGuard}
          leave={home}
          refresh={refresh}
          enter={(a, r) => {
            edit(false);
            enter(a, r);
          }}
          initial={live}
          relaxed={relax}
        />
      ) : (
        <main className="home">
          <div className="hero">
            <img
              className="vista"
              key={current.id}
              alt=""
              src={art(current, current.id === "book-fantasy" ? 2 : 0)}
            />
            <div className="shade" />
            <div className="dust">
              {Array.from({ length: 25 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: ((i * 17.33) % 100) + "%",
                    top: ((i * 31.21) % 90) + "%",
                    animationDelay: -i * 0.71 + "s",
                  }}
                />
              ))}
            </div>
            <div className="wrap">
              <div className="intro" key={current.id}>
                <div className="kicker">
                  <i /> Every world hides a story.
                </div>
                <h1 className={current.title.length > 20 ? "long" : ""}>
                  {current.title}
                </h1>
                <div className="facts">
                  <GenreTag genre={current.genre} />
                  <span>
                    <Clock3 />
                    Self-paced
                  </span>
                  <span>
                    <Layers3 />
                    {current.scenes.length} scenes
                  </span>
                </div>
                <p>{current.premise}</p>
                <div className="line start">
                  <button className="gold" onClick={() => setup(current.genre)}>
                    <Sparkles />
                    New Game
                  </button>
                  <button
                    className="glass"
                    onClick={() =>
                      save?.ended ? open("replay") : enter(current)
                    }
                  >
                    <Play size={16} fill="currentColor" />
                    {save?.ended
                      ? "Replay"
                      : save
                        ? "Continue"
                        : current.id.startsWith("book-")
                          ? "Play trial"
                          : "Begin adventure"}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <section className="wrap shelf">
            <div className="rule">
              <h2>Choose your world</h2>
              <i />
              <span className="eyebrow">New campaign</span>
            </div>
            <div className="books">
              {samples.map((a, i) => {
                const label = ["Epic Fantasy", "Horror", "Comedy"][i];
                return (
                  <button
                    aria-label={i === 0 ? "Epic fantasy" : label}
                    className="cover"
                    key={a.id}
                    onClick={() => setup(a.genre)}
                  >
                    <img alt="" src={art(a, i === 2 ? 2 : 0)} />
                    <span className="roman">{["I", "II", "III"][i]}</span>
                    <div>
                      <h3>{label}</h3>
                    </div>
                    <i>
                      <ArrowUpRight />
                    </i>
                  </button>
                );
              })}
            </div>
            <div className="rule myshelf">
              <h2>My adventures</h2>
              <i />
              <button
                className="plain"
                onClick={() => {
                  pick("book-fantasy");
                }}
              >
                The Last Ember · Trial
              </button>
            </div>
            {all
              .filter((x) => !x.id.startsWith("book-") || loadSave(x))
              .map((a) => (
                <button
                  key={a.id}
                  className="entry saved"
                  onClick={() => {
                    choose(a.id);
                    loadSave(a)?.ended ? open("replay") : enter(a);
                  }}
                >
                  <img src={art(a, 0)} alt="" />
                  <span>{a.title}</span>
                  <small>
                    {loadSave(a)?.ended
                      ? "Finished"
                      : loadSave(a)
                        ? "Continue"
                        : "Play"}
                  </small>
                  <ArrowRight />
                </button>
              ))}
            {!local.length && !loadSave(samples[0]) && worlds.length === 3 && (
              <p>New games and their progress will appear here.</p>
            )}
            <footer>
              <span>AI Concept Lab</span>
              <span>
                Illustrated adventures · Progress saved on this device
              </span>
            </footer>
          </section>
        </main>
      )}
      {modal === "create" && (
        <Modal label="New Game" close={() => open("")}>
          <span className="eyebrow">New Game</span>
          <h2>A fresh mystery</h2>
          <div className="genres">
            {samples.map((a) => (
              <button
                key={a.id}
                className={genre === a.genre ? "lit" : ""}
                onClick={() => selectGenre(a.genre)}
              >
                <GenreTag genre={a.genre} />
              </button>
            ))}
          </div>
          <p>
            Play free with the illustrated rooms. Each case gets a fresh puzzle
            route and clue trail. Your earlier adventures stay in the library.
          </p>
          <div className="line">
            {["Standard", "Relaxed"].map((m, i) => (
              <button
                key={m}
                className={relax === !!i ? "lit" : ""}
                onClick={() => {
                  setRelax(!!i);
                  write("relaxed", !!i);
                }}
              >
                {m}
              </button>
            ))}
          </div>
          <p>
            {relax
              ? "Visible objects and direct hints."
              : "Discover objects yourself, with hints on request."}
          </p>
          {error && <p role="alert">{error}</p>}
          <button disabled={pending} className="gold create" onClick={create}>
            {pending ? "Checking the solution…" : "Generate & play"}
            <ArrowRight />
          </button>
          {!standalone && !offline && (
            <button
              className="live"
              onClick={() => {
                setLive(genre);
                open("");
                edit(true);
              }}
            >
              <Feather />
              <span>
                Generate with AI
                <small>Custom premise and new artwork · Your API keys</small>
              </span>
              <ArrowUpRight />
            </button>
          )}
        </Modal>
      )}
      {modal === "settings" && (
        <Modal label="Settings" close={() => open("")}>
          <div className="eyebrow">Preferences</div>
          <h2>Settings</h2>
          <button className="entry" onClick={() => motion(!quiet)}>
            Reduce motion {quiet ? <Check /> : "Off"}
          </button>
          <button className="entry" onClick={toggle}>
            Ambient sound {sound ? <Check /> : "Off"}
          </button>
          <p>New adventures</p>
          <div className="line">
            {["Standard", "Relaxed"].map((m, i) => (
              <button
                key={m}
                className={relax === !!i ? "lit" : ""}
                onClick={() => {
                  setRelax(!!i);
                  write("relaxed", !!i);
                }}
              >
                {m}
              </button>
            ))}
          </div>
          <p>
            {relax
              ? "Objects are marked from the start. Hints go straight to the next action."
              : "Explore freely. Hints become more specific each time you ask."}{" "}
            Existing saves keep their difficulty.
          </p>
        </Modal>
      )}
      {modal === "replay" && (
        <Modal label="Play again" close={() => open("")}>
          <h2>Play again?</h2>
          <p>This replaces your completed save for {current.title}.</p>
          <button className="gold" onClick={() => enter(current)}>
            Begin again
            <ArrowRight />
          </button>
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

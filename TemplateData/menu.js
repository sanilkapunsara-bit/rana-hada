import "./rainfall.js?v=7";
import { inventory } from "./pack.js?v=7";
import { menuMusic } from "./theme.js?v=7";
const $ = (id) => document.getElementById(id),
  dialog = document.querySelector("dialog"),
  canvas = $("view"),
  aside = document.querySelector("aside");
const defaults = {
  forward: "KeyW",
  left: "KeyA",
  back: "KeyS",
  right: "KeyD",
  sprint: "ShiftLeft",
  walk: "ControlLeft",
  jump: "Space",
  crouch: "KeyB",
  prone: "KeyZ",
  fire: "Mouse0",
  aim: "Mouse2",
  reload: "KeyR",
  use: "KeyF",
  drop: "KeyX",
  grenade: "KeyG",
  holster: "KeyH",
  shoulder: "KeyT",
  leanLeft: "KeyQ",
  leanRight: "KeyE",
  mode: "KeyC",
  binoculars: "KeyN",
  skip: "Enter",
  free: "AltLeft",
  slot1: "Digit1",
  slot2: "Digit2",
  slot3: "Digit3",
  slot4: "Digit4",
  slot5: "Digit5",
  slot6: "Digit6",
  inventory: "Tab",
  map: "KeyM",
  perspective: "KeyV",
  pause: "Escape",
};
const labels = {
  free: "Free look",
  use: "Interact / Pick up",
  mode: "Fire mode",
  binoculars: "Binoculars",
  skip: "Skip cinematic",
  shoulder: "Swap shoulder",
  leanLeft: "Lean left",
  leanRight: "Lean right",
  prone: "Cycle stance",
  slot1: "Primary",
  map: "Tactical map",
  perspective: "First / third person",
  slot2: "Secondary",
  slot3: "Field knife",
  slot4: "Launcher",
  slot5: "Claymore",
  slot6: "Hand grenade",
};
const storage = "monsoon-v1-" + location.pathname;
function load(key) {
  try {
    return JSON.parse(localStorage.getItem(storage + key)) || {};
  } catch {
    return {};
  }
}
function write(key, value) {
  try {
    localStorage.setItem(storage + key, JSON.stringify(value));
  } catch {
    notice("Local saving unavailable");
  }
}
const cfg = {
  lang: "en",
  quality: 1,
  music: 0.5,
  voice: 1,
  sfx: 1,
  bloom: true,
  shafts: true,
  reflections: true,
  grade: 1,
  mouse: 1,
  dist: 3.4,
  muted: false,
  fps: true,
  ...load("cfg"),
};
const storedKeys = cfg.keys || {};
if (storedKeys.shoulder === "KeyQ" && !storedKeys.leanLeft)
  storedKeys.shoulder = "KeyT";
cfg.keys = { ...defaults, ...storedKeys };
if (
  storedKeys.mode === "KeyB" &&
  storedKeys.crouch === "KeyC" &&
  !storedKeys.binoculars
) {
  cfg.keys.mode = "KeyC";
  cfg.keys.crouch = "KeyB";
}
for (const name of [
  "map",
  "perspective",
  "binoculars",
  "skip",
  "leanLeft",
  "leanRight",
]) {
  if (storedKeys[name]) continue;
  const conflict = Object.keys(storedKeys).find(
    (k) => storedKeys[k] === defaults[name],
  );
  if (conflict)
    cfg.keys[name] = [defaults[conflict], "KeyN", "KeyP", "KeyJ"].find(
      (k) => k && !Object.values(cfg.keys).includes(k),
    );
}
function language() {
  const si = cfg.lang === "si";
  document.documentElement.lang = cfg.lang;
  $("language").value = cfg.lang;
  for (const [selector, en, sinhala] of [
    ["#play span", "Play Now", "ක්‍රීඩා කරන්න"],
    ["#controls span", "Controls", "පාලනය"],
    ["#settings span", "Settings", "සැකසුම්"],
    [".mode", "Single Player", "තනි ක්‍රීඩක"],
  ]) {
    const el = document.querySelector(selector);
    el.textContent = si ? sinhala : en;
    el.lang = cfg.lang;
  }
  const loc = document.querySelector(".location");
  loc.querySelector("svg").nextSibling.textContent = si
    ? "මධ්‍යම කඳුකරය "
    : "Central Highlands ";
  loc.lastChild.textContent = si ? " ශ්‍රී ලංකාව" : " Sri Lanka";
}
$("language").onchange = (e) => {
  cfg.lang = e.target.value;
  write("cfg", cfg);
  language();
};
language();
const siLabels = {
  forward: "ඉදිරියට",
  back: "පසුපසට",
  left: "වමට",
  right: "දකුණට",
  sprint: "වේගයෙන් දුවන්න",
  walk: "ඇවිදින්න",
  jump: "පනින්න",
  crouch: "නැමෙන්න",
  prone: "ඉරියව්ව මාරු කරන්න",
  leanLeft: "වමට නැමෙන්න",
  leanRight: "දකුණට නැමෙන්න",
  fire: "වෙඩි තබන්න",
  aim: "ඉලක්ක කරන්න",
  reload: "නැවත පුරවන්න",
  use: "ගන්න",
  drop: "බිම තබන්න",
  grenade: "අත් බෝම්බය",
  holster: "අවිය තබන්න",
  shoulder: "උරහිස මාරු කරන්න",
  mode: "වෙඩි තැබීමේ ක්‍රමය",
  binoculars: "දුරදක්නය",
  skip: "දර්ශනය මඟ හරින්න",
  free: "වටපිට බලන්න",
  slot1: "ප්‍රධාන අවිය",
  slot2: "අමතර අවිය",
  slot3: "පිහිය",
  slot4: "රොකට් විදිනය",
  slot5: "බිම් බෝම්බය",
  slot6: "අත් බෝම්බය",
  inventory: "බඩු මල්ල",
  pause: "විරාමය",
  missions: "මෙහෙයුම්",
  map: "උපාය සිතියම",
  perspective: "දසුන මාරු කරන්න",
};
const music = menuMusic(cfg, () => {
  write("cfg", cfg);
  sound();
});
let game,
  audio,
  binding,
  current,
  busy = false,
  active = false,
  timeout,
  locked = false;
function notice(msg) {
  $("notice").hidden = false;
  $("notice").textContent = msg;
  clearTimeout(timeout);
  timeout = setTimeout(() => ($("notice").hidden = true), 5500);
}
function sound() {
  music.update();
  const btn = $("volume");
  $("waves").setAttribute(
    "d",
    cfg.muted ? "M16 9l6 6m0-6-6 6" : "M16 9q3 3 0 6m3-9q6 6 0 12",
  );
  btn.title = cfg.muted ? "Enable audio" : "Mute audio";
  btn.setAttribute("aria-label", btn.title);
  if (audio) {
    if (active && !cfg.muted) audio.resume().catch(() => {});
    else audio.suspend().catch(() => {});
  }
}
sound();
$("volume").onclick = () => {
  cfg.muted = !cfg.muted;
  sound();
  write("cfg", cfg);
};
$("screen").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    notice("Fullscreen unavailable in this window");
  }
};
function lock() {
  canvas.focus();
  try {
    canvas
      .requestPointerLock()
      ?.catch(() => game?.say("Click the game to capture the mouse"));
  } catch {
    notice("Mouse capture unavailable");
  }
}
function resume() {
  dialog.close();
  current = binding = null;
  active = true;
  aside.hidden = true;
  $("menu").hidden = true;
  game.resize();
  game.pause(false);
  sound();
  if (document.pointerLockElement !== canvas) lock();
}
function back() {
  if (binding) return panel("controls");
  if (current === "inventory" || current === "pause") return resume();
  if (active) return panel("pause");
  dialog.close();
  current = null;
}
$("back").onclick = back;
dialog.oncancel = (e) => {
  e.preventDefault();
  back();
};
const pretty = (k) =>
  ({
    Mouse0: "Left Mouse",
    Mouse2: "Right Mouse",
    Mouse1: "Middle Mouse",
    ControlLeft: "Left Ctrl",
    ShiftLeft: "Left Shift",
    AltLeft: "Left Alt",
  })[k] || k.replace(/^(Key|Digit)/, "");
function panel(type) {
  binding = null;
  current = type;
  if (active) {
    game.pause(true);
    if (type === "inventory" && !cfg.muted) audio?.resume().catch(() => {});
    else audio?.suspend().catch(() => {});
    locked = false;
    document.exitPointerLock?.();
  }
  const box = $("body"),
    si = cfg.lang === "si";
  dialog.dataset.panel = type;
  box.replaceChildren();
  document.querySelector("h2").textContent = si
    ? {
        settings: "සැකසුම්",
        controls: "පාලනය",
        pause: "විරාමය",
        missions: "මෙහෙයුම්",
        inventory: "බඩු මල්ල",
      }[type]
    : {
        settings: "Settings",
        controls: "Controls",
        pause: "Paused",
        missions: "Missions",
        inventory: "Inventory",
      }[type];
  if (!dialog.open) dialog.showModal();
  const button = (label, fn, parent = box) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    parent.append(b);
    return b;
  };
  if (type === "pause") {
    button(si ? "නැවත ක්‍රීඩා කරන්න" : "Resume", resume).className = "primary";

    button(si ? "පාලනය" : "Controls", () => panel("controls"));
    button(si ? "මෙහෙයුම්" : "Missions", () => panel("missions"));
    button(si ? "මෙහෙයුම යළි අරඹන්න" : "Restart mission", () =>
      game.replay(game.currentMission),
    );
    button(si ? "දර්ශන සහ ශබ්ද" : "Graphics & sound", () => panel("settings"));
    button(si ? "සුරකා මෙනුවට යන්න" : "Save & exit to menu", () => {
      game.save();
      location.reload();
    });
  }
  if (type === "missions") {
    for (const [id, en, title] of [
      ["training", "Gamunu training", "ගැමුණු පුහුණුව"],
      ["solo", "Silent Canopy · Solo", "නිහඬ වියන · තනි"],
      ["dawn", "Silent Dawn · Squad", "නිහඬ උදාව · කණ්ඩායම"],
    ]) {
      const done = game.completed[id],
        current = id === game.currentMission;
      const status = done
        ? si
          ? "✓ සම්පූර්ණයි · නැවත"
          : "✓ Completed · Replay"
        : current
          ? si
            ? "යළි අරඹන්න"
            : "Restart"
          : si
            ? "අවසන් කර නැත"
            : "Incomplete";
      const b = button((si ? title : en) + "   /   " + status, () =>
        game.replay(id),
      );
      b.disabled = !done && !current;
      b.dataset.mission = id;
    }
  }
  if (type === "inventory")
    inventory(game, box, () => panel("inventory"), resume, pretty);
  if (type === "controls") {
    box.innerHTML =
      "<p>Select a binding, then press a key or mouse button. Assigning a used key swaps the two bindings. Escape always releases the mouse.</p>";
    if (si) box.querySelector("p").textContent = "කාර්යයක් තෝරා අලුත් යතුර ඔබන්න.";
    button(si ? "යතුරු යළි සකසන්න" : "Reset bindings", () => {
      cfg.keys = { ...defaults };
      write("cfg", cfg);
      panel(type);
    });
    for (const [name, key] of Object.entries(cfg.keys)) {
      let l = document.createElement("label");
      l.textContent = si ? siLabels[name] : labels[name] || name;
      box.append(l);
      const b = button(
        pretty(key),
        () => {
          binding = name;
          b.textContent = si ? "යතුරක් ඔබන්න" : "Press a key";
        },
        l,
      );
    }
  }
  if (type === "settings") {
    box.innerHTML =
      '<label>Menu music <output></output><input id="music" type="range" min="0" max="1" step=".01"></label><label>Effects <output></output><input id="sfx" type="range" min="0" max="1" step=".01"></label><label>Radio voices <output></output><input id="voice" type="range" min="0" max="1" step=".01"></label><label>Graphics<select id="quality"><option>Low</option><option>Medium</option><option>High</option></select></label><label>Mouse sensitivity <output></output><input id="mouse" type="range" min=".2" max="3" step=".1"></label><label>Camera distance <output></output><input id="dist" type="range" min="1.8" max="6" step=".1"></label><label>Water reflections<input id="reflections" type="checkbox"></label><label>Emissive bloom<input id="bloom" type="checkbox"></label><label>Volumetric sunlight<input id="shafts" type="checkbox"></label><label>Color grading<select id="grade"><option>Neutral</option><option>Highlands</option><option>Cool</option></select></label><label>FPS counter<input id="fps" type="checkbox"></label><label>Mute audio<input id="muted" type="checkbox"></label>';
    const titles = {
      music: "මෙනු සංගීතය",
      sfx: "ශබ්ද ප්‍රයෝග",
      voice: "ගුවන් විදුලි හඬ",
      quality: "දර්ශන තත්ත්වය",
      mouse: "මූසික සංවේදීතාව",
      dist: "කැමරා දුර",
      reflections: "ජල පරාවර්තන",
      bloom: "දීප්තිය",
      shafts: "ආලෝක කිරණ",
      grade: "වර්ණ සැකසුම",
      fps: "රාමු වේගය",
      muted: "ශබ්දය නිහඬ කරන්න",
    };
    for (const id of [
      "quality",
      "mouse",
      "dist",
      "fps",
      "muted",
      "music",
      "sfx",
      "voice",
      "bloom",
      "shafts",
      "reflections",
      "grade",
    ]) {
      const el = $(id),
        prop =
          id === "quality" || id === "grade"
            ? "selectedIndex"
            : el.type === "checkbox"
              ? "checked"
              : "valueAsNumber";
      const label = el.parentElement;
      const text = label.firstChild;
      const title = document.createElement("span");
      title.lang = "si";
      title.className = "si-setting";
      title.textContent = titles[id];
      const caption = document.createElement("small");
      caption.textContent = text.textContent;
      if (!si) {
        title.lang = "en";
        title.textContent = caption.textContent;
      }
      if (si && el.options)
        Array.from(el.options).forEach(
          (o, j) =>
            (o.textContent = (
              id === "grade"
                ? ["සාමාන්‍ය", "කඳුකරය", "සිසිල්"]
                : ["අඩු", "මධ්‍යම", "ඉහළ"]
            )[j]),
        );
      text.replaceWith(title);
      el[prop] = cfg[id];
      const out = el.parentNode.querySelector("output");
      el.oninput = () => {
        cfg[id] = el[prop];
        if (id === "quality") {
          $("shafts").disabled = cfg.quality === 0;
          $("shafts").parentElement.title =
            cfg.quality === 0 ? "Requires Medium or High graphics" : "";
        }
        if (out)
          out.value = ["music", "sfx", "voice"].includes(id)
            ? Math.round(cfg[id] * 100) + "%"
            : cfg[id];
        if (id === "music") music.update();
        game?.sound.setLevels(cfg);
        write("cfg", cfg);
        if (id === "muted" && !active) sound();
      };
      el.oninput();
    }
    button(si ? "පූර්ණ තිරය" : "Fullscreen", () => $("screen").click());
  }
  dialog.scrollTop = 0;
}
for (let id of ["settings", "controls"]) $(id).onclick = () => panel(id);
function key(e, code, down) {
  if (binding && down) {
    e.preventDefault();
    e.stopPropagation();
    const other = Object.keys(cfg.keys).find((a) => cfg.keys[a] === code);
    if (other) cfg.keys[other] = cfg.keys[binding];
    cfg.keys[binding] = code;
    write("cfg", cfg);
    let scroll = dialog.scrollTop;
    panel("controls");
    dialog.scrollTop = scroll;
    return;
  }
  if (!active) return;
  const name = Object.keys(cfg.keys).find((a) => cfg.keys[a] === code);
  if (!name) return;
  if (!down) {
    game.action(name, false);
    return;
  }
  if (e.repeat) {
    if (!dialog.open) e.preventDefault();
    return;
  }
  if (dialog.open) {
    if (down && name === "inventory" && current === "inventory") {
      e.preventDefault();
      resume();
    }
    return;
  }
  e.preventDefault();
  if (game.campaign.film && name === "inventory") return;
  if (down && (name === "inventory" || name === "pause")) return panel(name);
  if (
    down &&
    e.type === "mousedown" &&
    document.pointerLockElement !== canvas
  ) {
    lock();
    return;
  }
  game.action(name, down);
}
for (const type of ["keydown", "keyup", "mousedown", "mouseup"])
  window.addEventListener(
    type,
    (e) => key(e, e.code || "Mouse" + e.button, type.endsWith("down")),
    true,
  );
window.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("pointerlockerror", () => {
  if (active && !game.paused) game.say("Click the game to capture the mouse");
});
window.addEventListener("mousemove", (e) => {
  if (locked && active && !game.paused)
    game.player.look(e.movementX, e.movementY);
});
document.addEventListener("pointerlockchange", () => {
  const was = locked;
  locked = document.pointerLockElement === canvas;
  if (was && !locked && active && !game.paused) panel("pause");
});
const pause = () => {
  if (active && !game.paused) panel("pause");
};
window.addEventListener("blur", pause);
window.addEventListener(
  "wheel",
  (e) => {
    if (!active || game.paused || game.mapOpen || game.campaign.film) return;
    e.preventDefault();
    const c = game.combat,
      dir = Math.sign(e.deltaY);
    if (game.scoped || game.binoculars) {
      game.zoom = Math.max(1, Math.min(3, (game.zoom || 1) - dir * 0.25));
      return;
    }
    for (let j = 1; j <= c.slots.length; j++) {
      const n = (c.slot + dir * j + c.slots.length * 2) % c.slots.length;
      if (c.slots[n]) {
        c.select(n);
        break;
      }
    }
  },
  { passive: false },
);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
window.addEventListener("pagehide", () => game?.save());
window.addEventListener("resize", () => game?.resize());
canvas.addEventListener("webglcontextlost", () => {
  pause();
  notice("Graphics device lost. Reload the page to restore your checkpoint.");
});
async function progress(n, label) {
  $("stage").textContent =
    cfg.lang === "si"
      ? {
          Initializing: "ආරම්භ කරමින්",
          "Preparing range": "පුහුණු බිම සකසමින්",
          "Mapping terrain": "සිතියම සකසමින්",
          Deploying: "යොදවමින්",
          Ready: "සූදානම්",
        }[label]
      : label;
  $("percent").textContent = n + "%";
  document.querySelector("progress").value = n;
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 20)));
}
$("play").onclick = async () => {
  if (busy) return;
  if (
    !window.WebAssembly ||
    !document.createElement("canvas").getContext("webgl2") ||
    !canvas.requestPointerLock
  )
    return notice(
      "WebGL 2, WebAssembly and mouse capture required. Enable hardware acceleration in a supported desktop browser.",
    );
  busy = true;
  music.update();
  $("actions").hidden = aside.hidden = true;
  $("loading").hidden = false;
  lock();
  try {
    try {
      if (window.AudioContext) audio = new AudioContext();
    } catch {
      notice("Audio unavailable. Starting silently.");
    }
    await progress(6, "Initializing");
    const read = async (url) => {
      const r = await fetch(url);
      if (!r.ok) throw Error(url + " " + r.status);
      return r;
    };
    const [{ Game }, wasm, defs] = await Promise.all([
      import("../Build/game.js?v=7"),
      read("./Build/island.wasm").then((r) => r.arrayBuffer()),
      read("./StreamingAssets/weapons.json").then((r) => r.json()),
    ]);
    await progress(32, "Preparing range");
    game = await Game.create(
      canvas,
      $("hud"),
      (await WebAssembly.instantiate(wasm)).instance.exports,
      cfg,
      audio,
      load("save"),
      defs.weapons,
      (s) => write("save", s),
    );
    for (let i = 0; i < 9; i++) {
      game.world.stream(game.player.p, cfg.quality);
      if (i % 3 === 0) await progress(42 + i * 6, "Mapping terrain");
    }
    await progress(88, "Deploying");
    game.player.follow(1);
    game.render();
    await progress(100, "Ready");
    if (new URLSearchParams(location.search).has("test"))
      window.testGame = game;
    music.stop();
    resume();
    game.start();
    if (document.hidden || !document.hasFocus()) pause();
  } catch (e) {
    console.error(e);
    document.exitPointerLock?.();
    audio?.close();
    busy = false;
    music.restart();
    $("actions").hidden = aside.hidden = false;
    $("loading").hidden = true;
    notice(
      "Unable to load game. Check WebGL 2 and the hosted files, then retry.",
    );
  }
};

try {
  const key = "ranaReplay" + location.pathname;
  if (sessionStorage.getItem(key)) {
    sessionStorage.removeItem(key);
    $("play").click();
  }
} catch {}

import { menuMusic } from "./theme.js";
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
  crouch: "KeyC",
  prone: "KeyZ",
  fire: "Mouse0",
  aim: "Mouse2",
  reload: "KeyR",
  use: "KeyF",
  drop: "KeyX",
  grenade: "KeyG",
  holster: "KeyH",
  shoulder: "KeyQ",
  mode: "KeyB",
  free: "AltLeft",
  slot1: "Digit1",
  slot2: "Digit2",
  slot3: "Digit3",
  slot4: "Digit4",
  slot5: "Digit5",
  slot6: "Digit6",
  inventory: "Tab",
  pause: "Escape",
};
const labels = {
  free: "Free look",
  use: "Interact / Pick up",
  mode: "Fire mode",
  shoulder: "Swap shoulder",
  slot1: "Type 56-1",
  slot2: "Type 56-2",
  slot3: "PKMG",
  slot4: "RPG",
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
  quality: 1,
  music: 0.5,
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
cfg.keys = { ...defaults, ...cfg.keys };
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
    audio?.suspend().catch(() => {});
    locked = false;
    document.exitPointerLock?.();
  }
  const box = $("body");
  box.replaceChildren();
  document.querySelector("h2").textContent = {
    settings: "සැකසුම් · Settings",
    controls: "පාලනය · Controls",
    pause: "Paused",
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
    button("Resume", resume).className = "primary";
    button("Inventory", () => panel("inventory"));
    button("Controls", () => panel("controls"));
    button("Settings", () => panel("settings"));
    button("Save & exit to menu", () => {
      game.save();
      location.reload();
    });
  }
  if (type === "inventory") {
    const b = game.combat;
    box.innerHTML =
      "<p>Choose a weapon to equip. Supply boxes restore health and ammunition and set your checkpoint.</p>";
    b.defs.forEach((d, i) => {
      const el = button(
        pretty(cfg.keys["slot" + (i + 1)]) +
          "   /   " +
          d.title +
          "    ·    " +
          b.ammo[i].join(" / "),
        () => {
          b.select(i);
          resume();
        },
      );
      el.disabled = b.drops.some((t) => t.i === i);
      if (el.disabled) el.textContent += " · Dropped";
      else if (b.index === i) el.className = "primary";
    });
    button("Drop equipped weapon", () => {
      b.drop();
      resume();
    }).disabled = b.index < 0;
  }
  if (type === "controls") {
    box.innerHTML =
      "<p>Select a binding, then press a key or mouse button. Assigning a used key swaps the two bindings. Escape always releases the mouse.</p>";
    button("Reset bindings", () => {
      cfg.keys = { ...defaults };
      write("cfg", cfg);
      panel(type);
    });
    for (const [name, key] of Object.entries(cfg.keys)) {
      let l = document.createElement("label");
      l.textContent = labels[name] || name;
      box.append(l);
      const b = button(
        pretty(key),
        () => {
          binding = name;
          b.textContent = "Press a key";
        },
        l,
      );
    }
  }
  if (type === "settings") {
    box.innerHTML =
      '<label>Menu music <output></output><input id="music" type="range" min="0" max="1" step=".01"></label><label>Graphics<select id="quality"><option>Low</option><option>Medium</option><option>High</option></select></label><label>Mouse sensitivity <output></output><input id="mouse" type="range" min=".2" max="3" step=".1"></label><label>Camera distance <output></output><input id="dist" type="range" min="1.8" max="6" step=".1"></label><label>Water reflections<input id="reflections" type="checkbox"></label><label>Emissive bloom<input id="bloom" type="checkbox"></label><label>Volumetric sunlight<input id="shafts" type="checkbox"></label><label>Color grading<select id="grade"><option>Neutral</option><option>Highlands</option><option>Cool</option></select></label><label>FPS counter<input id="fps" type="checkbox"></label><label>Mute audio<input id="muted" type="checkbox"></label>';
    const titles = {
      music: "මෙනු සංගීතය",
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
      title.append(caption);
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
          out.value =
            id === "music" ? Math.round(cfg[id] * 100) + "%" : cfg[id];
        if (id === "music") music.update();
        write("cfg", cfg);
        if (id === "muted" && !active) sound();
      };
      el.oninput();
    }
    button("පූර්ණ තිරය · Fullscreen", () => $("screen").click());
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
  if (down && (name === "inventory" || name === "pause")) return panel(name);
  if (down && e.type === "mousedown" && !locked) {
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
  $("stage").textContent = label;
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
  music.stop();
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
      import("../Build/game.js"),
      read("./Build/island.wasm").then((r) => r.arrayBuffer()),
      read("./StreamingAssets/weapons.json").then((r) => r.json()),
    ]);
    await progress(32, "Preparing range");
    game = new Game(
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

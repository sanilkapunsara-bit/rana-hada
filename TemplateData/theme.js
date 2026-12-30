// Shared by the Pages build and the Unity Web template.
export function menuMusic(cfg, save) {
  const el = (id) => document.getElementById(id);
  const song = el("theme"),
    button = el("trackToggle"),
    seek = el("seek");
  let enabled = true,
    paused = false,
    waiting = false;
  const icon = () => {
    const label = song.paused ? "Play menu music" : "Pause menu music";
    button.title = label;
    button.setAttribute("aria-label", label);
    el("trackIcon").setAttribute(
      "d",
      song.paused ? "M6 3 20 12 6 21Z" : "M5 4H10V20H5ZM14 4H19V20H14Z",
    );
  };
  const timeline = () => {
    const t = song.currentTime || 0;
    seek.value = song.duration ? (100 * t) / song.duration : 0;
    seek.style.setProperty("--progress", seek.value + "%");
    el("clock").textContent =
      Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  };
  const update = () => {
    song.volume = cfg.music;
    if (!enabled || paused || cfg.muted || !cfg.music || document.hidden) {
      song.pause();
      return;
    }
    if (!song.paused || waiting) return;
    waiting = true;
    song
      .play()
      .catch((error) => {
        if (error.name === "NotSupportedError")
          el("clock").textContent = "Audio unavailable";
      })
      .finally(() => {
        waiting = false;
        icon();
      });
  };
  song.addEventListener("playing", icon);
  song.addEventListener("pause", icon);
  song.addEventListener("timeupdate", timeline);
  seek.oninput = () => {
    if (song.duration) song.currentTime = (song.duration * seek.value) / 100;
    timeline();
  };
  button.onclick = () => {
    paused = !song.paused;
    if (!paused) {
      cfg.muted = false;
      if (!cfg.music) cfg.music = 0.5;
      save();
    }
    update();
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#play,#trackToggle,#volume")) update();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") update();
  });
  document.addEventListener("visibilitychange", update);
  window.addEventListener("pagehide", () => song.pause());
  update();
  return {
    update,
    stop() {
      enabled = false;
      song.pause();
      song.currentTime = 0;
      el("musicBar").hidden = true;
    },
    restart() {
      enabled = true;
      el("musicBar").hidden = false;
      update();
    },
  };
}

// Shared by the Pages build and the Unity Web template.
export function menuMusic(cfg, save) {
  const song = document.getElementById("theme"),
    slider = document.getElementById("musicVolume");
  let enabled = true;
  function update() {
    song.volume = cfg.music;
    slider.value = cfg.music;
    if (!enabled || document.hidden || cfg.muted || !cfg.music) {
      song.pause();
      return;
    }
    // A browser can require user activation before playing audible media.
    if (song.paused)
      song.play().catch((error) => {
        if (!["NotAllowedError", "AbortError"].includes(error.name))
          console.warn(error);
      });
  }
  slider.oninput = () => {
    cfg.music = Number(slider.value);
    if (cfg.music) cfg.muted = false;
    save();
    update();
  };
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#play,#volume")) update();
  });
  document.addEventListener("keydown", update);
  document.addEventListener("visibilitychange", update);
  window.addEventListener("pagehide", () => song.pause());
  window.addEventListener("pageshow", update);
  update();
  return {
    update,
    stop() {
      enabled = false;
      song.pause();
      song.currentTime = 0;
    },
    restart() {
      enabled = true;
      update();
    },
  };
}

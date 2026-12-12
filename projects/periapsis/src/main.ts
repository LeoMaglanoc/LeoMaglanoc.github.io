import { Mission, chapters, dt, clamp } from "./sim.ts";
import { audio, init, cue } from "./sound.ts";
async function boot() {
  const { canvas, resize, draw, impact, screen, resolution } = await (document
    .createElement("canvas")
    .getContext("webgl2")
    ? import("./world.ts").catch(() => import("./lite.ts"))
    : import("./lite.ts"));
  const el = (s: string) => document.querySelector<HTMLElement>("#" + s)!,
    hud = el("hud") as HTMLCanvasElement,
    c = hud.getContext("2d")!;
  let m = new Mission(),
    mode = "menu",
    sound = true,
    pov = false,
    info = false,
    drag = -1,
    ox = 0,
    oy = 0,
    dx = 0,
    dy = 0,
    t = 0,
    last = 0,
    acc = 0,
    quality = 1,
    avg = 17;
  const keys = new Set<string>();
  function layout() {
    resize();
    quality = 1;
    let r = Math.min(devicePixelRatio, 2);
    hud.width = innerWidth * r;
    hud.height = innerHeight * r;
    c.setTransform(r, 0, 0, r, 0, 0);
  }
  window.onresize = layout;
  layout();
  function state(next: string) {
    mode = next;
    keys.clear();
    drag = -1;
    dx = dy = 0;
    const play = mode === "play";
    el("menu").hidden = play;
    hud.hidden = !play;
    for (const s of ["pause", "view", "inspect"]) el(s).hidden = !play;
    document.querySelector("aside")!.hidden =
      !play || !matchMedia("(pointer:coarse)").matches;
    if (mode === "pause" || mode === "end") {
      el("episode").textContent =
        mode === "pause"
          ? "FLIGHT PAUSED"
          : m.hp <= 0
            ? "HULL LOST"
            : !m.ships
              ? "CONVOY LOST"
              : "JUMP COMPLETE";
      el("story").textContent =
        m.ships +
        " transports  /  " +
        m.kills +
        " drones cleared  /  " +
        m.gates +
        " gates";
      el("start").textContent = mode === "pause" ? "Resume" : "Fly again";
      el("guide").textContent = mode === "pause" ? "Restart" : "Flight manual";
    }
    audio(sound && play, false);
  }
  function start() {
    init();
    if (mode !== "pause") {
      m = new Mission();
      m.sound = (s) => {
        if (sound) cue(s);
      };
      m.hit = (b) => impact(b.x, b.y, b.z, b.hp === 1 ? 32 : 10);
      pov = false;
    }
    state("play");
    if (sound) cue("start");
  }
  el("start").onclick = start;
  el("start").removeAttribute("disabled");
  el("pause").onclick = () => state("pause");
  const manual = document.querySelector("article")!;
  el("guide").onclick = () => {
    if (mode === "pause") {
      mode = "end";
      start();
    } else manual.hidden = false;
  };
  el("back").onclick = () => (manual.hidden = true);
  el("audio").onclick = () => {
    sound = !sound;
    el("audio").textContent = sound ? "Sound on" : "Sound off";
    audio(sound && mode === "play", false);
  };
  el("view").onclick = () => (pov = !pov);
  el("inspect").onclick = () => (info = !info);
  window.onkeydown = (e) => {
    if (!manual.hidden) {
      if (e.code === "Escape") manual.hidden = true;
      return;
    }
    if (e.code === "Space") e.preventDefault();
    if (e.repeat) return;
    if (e.code === "Escape") {
      if (mode === "play") state("pause");
      else if (mode === "pause") start();
      return;
    }
    if (mode !== "play") return;
    if (e.code === "KeyC") pov = !pov;
    if (e.code === "KeyI") info = !info;
    keys.add(e.code);
  };
  window.onkeyup = (e) => keys.delete(e.code);
  window.onblur = () => {
    if (mode === "play") state("pause");
  };
  for (let s of ["fire", "boost"]) {
    const button = el(s);
    button.onpointerdown = (e) => {
      button.setPointerCapture(e.pointerId);
      keys.add(s);
    };
    button.onlostpointercapture = () => keys.delete(s);
  }
  canvas.onpointerdown = (e) => {
    if (mode !== "play") return;
    canvas.setPointerCapture(e.pointerId);
    drag = e.pointerId;
    ox = e.clientX;
    oy = e.clientY;
    if (e.pointerType === "mouse") keys.add("fire");
  };
  canvas.onpointermove = (e) => {
    if (drag === e.pointerId) {
      dx = clamp((e.clientX - ox) / 52);
      dy = clamp((oy - e.clientY) / 52);
    }
  };
  canvas.onlostpointercapture = (e) => {
    if (e.pointerId === drag) {
      drag = -1;
      dx = dy = 0;
      if (e.pointerType === "mouse") keys.delete("fire");
    }
  };
  const cyan = "#71faff",
    orange = "#ff9763",
    white = "#efffff";
  function text(
    s: string,
    x: number,
    y: number,
    color = white,
    size = 12,
    align: CanvasTextAlign = "left",
  ) {
    c.font = "bold " + size + "px monospace";
    c.textAlign = align;
    c.fillStyle = color;
    c.shadowColor = "#030916";
    c.shadowBlur = 5;
    c.fillText(s, x, y);
    c.shadowBlur = 0;
  }
  function circle(x: number, y: number, r: number, col: string) {
    c.strokeStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.stroke();
  }
  function overlay(stats: { calls: number; triangles: number }) {
    const w = innerWidth,
      h = innerHeight,
      tall = w < h,
      short = h < 500;
    c.clearRect(0, 0, w, h);
    if (mode !== "play") return;
    if (m.flash > 0) {
      c.fillStyle = "rgba(255,60,30," + m.flash * 0.54 + ")";
      c.fillRect(0, 0, w, h);
    }
    const left = Math.ceil(480 - m.time),
      phase = chapters[m.phase];
    c.lineWidth = 1.5;
    const target = m.target();
    for (const b of m.bodies) {
      let [x, y] = screen(b.x, b.y, b.z);
      const col =
        b.kind === "gate" ? cyan : b.kind === "ice" ? orange : "#ff5844";
      const u = clamp(x, 16, w - 16),
        v = clamp(y, 70, h - 40);
      if (x !== u || y !== v) {
        text("◆", u, v, col);
        continue;
      }
      if (b.kind === "gate") circle(x, y, 12, col);
      else if (b.kind === "ice") circle(x, y, 10, col);
      else {
        c.save();
        c.translate(x, y);
        c.rotate(Math.PI / 4);
        c.strokeStyle = col;
        c.strokeRect(-10, -10, 20, 20);
        if (target === b) {
          c.fillStyle = "#ff4437bb";
          c.fillRect(-6, -6, 12, 12);
        }
        c.restore();
      }
      if (info || b.z < 100)
        text(Math.ceil(b.z) + "m", x, y - 19, col, 11, "center");
      if (info) {
        const [tx, ty] = screen(b.tx, b.ty, b.z - 24);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(tx, ty);
        c.strokeStyle = cyan;
        c.stroke();
      }
    }
    const [ax, ay] = screen(m.x, m.y, 120);
    circle(ax, ay, 6, white);
    circle(ax, ay, 2, cyan);
    if (drag >= 0) {
      circle(ox, oy, 44, "#ffffff88");
      circle(ox + dx * 44, oy - dy * 44, 14, cyan);
    }
    text(
      Math.floor(left / 60) +
        ":" +
        String(left % 60).padStart(2, "0") +
        "  /  " +
        phase[1].toUpperCase(),
      16,
      30,
      white,
      tall ? 12 : 15,
    );
    text("CONVOY " + m.ships + "/5   KILLS " + m.kills, 16, 49, cyan, 11);
    const msg =
      m.time < 6
        ? matchMedia("(pointer:coarse)").matches
          ? "Drag to steer • " + (tall ? "auto fire" : "hold Fire")
          : "WASD to steer • Space to fire • Shift to boost"
        : phase[2];
    if (m.time - phase[0] < 10 || m.time < 10)
      text(
        msg,
        w / 2,
        short ? 78 : 95,
        white,
        Math.min(15, w / (msg.length * 0.69)),
        "center",
      );
    for (const [i, n] of [m.hp, m.charge].entries()) {
      let y = h - 48 + i * 23;
      text(i ? "BOOST" : "HULL", 16, y, white, 11);
      c.fillStyle = "#414f5d";
      c.fillRect(61, y - 8, 90, 7);
      c.fillStyle = i ? orange : cyan;
      c.fillRect(61, y - 8, n * 0.9, 7);
    }
    if (info)
      for (const [i, s] of [
        Math.round(avg) + " ms  /  " + Math.round(quality * 100) + "%",
        stats.calls + " draws",
        stats.triangles + " tris",
        "X " + m.x.toFixed(1) + " Y " + m.y.toFixed(1),
        m.bodies.length + " contacts",
      ].entries())
        text(s, 16, 118 + i * 15, cyan, 11);
  }
  function frame(now: number) {
    let delta = Math.min((now - last) / 1000, 0.25);
    last = now;
    t += delta;
    if (mode === "play") {
      acc += delta;
      const key = (...s: string[]) => s.some((k) => keys.has(k));
      while (acc >= dt && !m.done) {
        m.step(
          dx +
            Number(key("KeyD", "ArrowRight")) -
            Number(key("KeyA", "ArrowLeft")),
          dy +
            Number(key("KeyW", "ArrowUp")) -
            Number(key("KeyS", "ArrowDown")),
          key("Space", "fire") || innerHeight > innerWidth,
          key("ShiftLeft", "ShiftRight", "boost"),
        );
        acc -= dt;
      }
      audio(sound, m.boost);
      if (m.done) state("end");
    }
    if (mode !== "pause") {
      let stats = draw(m, mode === "menu" ? t : m.time, mode === "menu", pov);
      overlay(stats);
      avg += 0.045 * (delta * 1000 - avg);
      if (avg > 38 && quality > 0.56) {
        quality -= 0.1;
        resolution(quality);
        avg = 22;
      } else if (avg < 18 && quality < 0.99) {
        quality += 0.1;
        resolution(quality);
        avg = 26;
      }
    } else c.clearRect(0, 0, innerWidth, innerHeight);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
void boot();

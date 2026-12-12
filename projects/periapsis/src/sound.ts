let ac: AudioContext, out: GainNode, osc: OscillatorNode;
export function init() {
  if (!ac) {
    ac = new AudioContext();
    out = ac.createGain();
    out.gain.value = 0.18;
    out.connect(ac.destination);
    osc = ac.createOscillator();
    osc.frequency.value = 43;
    osc.type = "triangle";
    osc.connect(out);
    osc.start();
  }
  ac.resume();
}
export function audio(on: boolean, boost: boolean) {
  if (ac) {
    out.gain.setTargetAtTime(on ? 0.17 : 0, ac.currentTime, 0.05);
    osc.frequency.setTargetAtTime(boost ? 83 : 42, ac.currentTime, 0.14);
  }
}
export function cue(key: string) {
  if (!ac) return;
  let now = ac.currentTime;
  const [f, end, d] = (
    {
      pulse: [830, 148, 0.126],
      burst: [132, 22, 0.55],
      hurt: [84, 12, 0.8],
      ring: [392, 784, 0.62],
    } as Record<string, number[]>
  )[key] ?? [196, 293, 2];
  let g = ac.createGain(),
    o = ac.createOscillator();
  o.type = f < 150 ? "sawtooth" : "sine";
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(end, now + d);
  g.gain.value = 0.68;
  g.gain.exponentialRampToValueAtTime(0.001, now + d);
  o.connect(g);
  g.connect(out);
  o.start();
  o.stop(now + d);
}

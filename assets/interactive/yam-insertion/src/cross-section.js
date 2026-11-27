// Draw a section through the live fixture when a WebGL context is unavailable.
export class CrossSection {
  constructor(canvas, sim) {
    this.original = canvas;
    this.canvas = canvas.cloneNode();
    canvas.replaceWith(this.canvas);
    this.canvas.setAttribute('aria-label', 'Live cross-section of the YAM peg and fixture.');
    this.ctx = this.canvas.getContext('2d');
    if (!this.ctx) throw Error('Canvas 2D rendering is unavailable');
    this.sim = sim;
    this.pegGeom = sim.id('geom', 'peg');
    this.links = sim.spec.arm.map(name => sim.id('body', name.replace('joint', 'link_')));
  }

  update() {
    const { sim, canvas, ctx } = this;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const pixels = [Math.round(width * dpr), Math.round(height * dpr)];
    if (canvas.width !== pixels[0] || canvas.height !== pixels[1]) {
      [canvas.width, canvas.height] = pixels;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#17282a';
    ctx.fillRect(0, 0, width, height);
    const scale = Math.min(width / .23, height / .22);
    const x = coordinate => width * .5 + coordinate * scale;
    const z = coordinate => height * .72 - coordinate * scale;
    const box = (x0, z0, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x(x0), z(z0 + h), w * scale, h * scale);
    };
    const segment = (a, b, color, lineWidth, cap = 'round') => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = cap;
      ctx.beginPath();
      ctx.moveTo(x(a[0]), z(a[1]));
      ctx.lineTo(x(b[0]), z(b[1]));
      ctx.stroke();
    };

    const [centerX] = sim.spec.origin;
    const referenceZ = sim.data.xpos[sim.fixture * 3 + 2];
    const wallHeight = sim.spec.rim - referenceZ;
    const radius = sim.model.geom_size[this.pegGeom * 3];
    const length = 2 * sim.model.geom_size[this.pegGeom * 3 + 1];
    const [tipX, , tipZ] = sim.tip();
    const tip = [tipX - centerX, tipZ - referenceZ];
    const axis = [sim.data.site_xmat[sim.site * 9 + 2], sim.data.site_xmat[sim.site * 9 + 8]];
    const alongPeg = distance => [tip[0] - distance * axis[0], tip[1] - distance * axis[1]];
    const fixture = sim.offset[0];
    const wall = .04;
    const hole = radius + sim.spec.radialSlack;

    box(-width / scale, -.008, 2 * width / scale, .008, '#748f92');
    box(fixture - wall, 0, wall - hole, wallHeight, '#438e8e');
    box(fixture + hole, 0, wall - hole, wallHeight, '#438e8e');
    box(fixture - hole, 0, 2 * hole, sim.spec.floor - referenceZ, '#326266');
    const wrist = this.links.map(id => [
      sim.data.xpos[id * 3] - centerX, sim.data.xpos[id * 3 + 2] - referenceZ,
    ]);
    const links = [...wrist, alongPeg(.082)];
    for (let i = 1; i < links.length; i++) {
      segment(links[i - 1], links[i], '#8da4a0', .022 * scale);
    }
    segment(alongPeg(.082), alongPeg(length), '#6e8883', .012 * scale);
    segment(alongPeg(length), tip, '#e8b968', 2 * radius * scale, 'butt');

    ctx.fillStyle = '#c6d7d3';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Live X–Z cross-section', width - 12, 22);
  }

  dispose() {
    this.canvas.replaceWith(this.original);
  }
}

// Theme 29 ink renderer. The worker and the main-thread fallback share
// the same deterministic paths, independent of frame rate or direction.
export async function createRenderer(canvas, images, mobile) {
  const W = 900,
    H = 600;
  // A CPU-backed canvas avoids a GPU texture upload and rescale on every
  // putImageData. The worker hands the finished canvas to the compositor.
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, t) {
    const f = clamp((t - a) / (b - a));
    return f * f * (3 - 2 * f);
  }
  let seed = 1721;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pictures = [];
  const transfers = [];
  // Keep the dot spacing proportional to the display. The resting
  // portraits are independent of this grid and retain their fine detail.
  const columns = mobile ? 240 : 300;
  const rows = mobile ? 160 : 200;
  const cell = W / columns;
  const grain = cell / 3;
  const count = columns * rows;
  const radii = Float32Array.from({ length: 256 }, (_, i) => grain * 1.91 * (i / 255) ** 0.72);
  const density = mobile ? 0.68 : 1;
  function surface(w, h) {
    if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
    const sheet = document.createElement('canvas');
    sheet.width = w;
    sheet.height = h;
    return sheet;
  }
  let featherMap;
  // Let the outermost dots of each plate thin out into the same paper.
  function prepare(image) {
    const w = Math.min(image.width, mobile ? 960 : 1536);
    const sheet = surface(w, Math.round((w * H) / W));
    const c = sheet.getContext('2d', { willReadFrequently: true });
    c.drawImage(image, 0, 0, sheet.width, sheet.height);
    const pixels = c.getImageData(0, 0, sheet.width, sheet.height);
    const data = pixels.data;
    if (!featherMap || featherMap.length !== data.length / 4) {
      featherMap = new Uint8Array(data.length / 4);
      const falloff = Float32Array.from({ length: sheet.width }, (_, x) => ((2 * x) / sheet.width - 1) ** 8);
      for (let y = 0, k = 0; y < sheet.height; y++) {
        const v = ((2 * y) / sheet.height - 1) ** 8;
        for (let x = 0; x < sheet.width; x++, k++) {
          const edge = falloff[x] + v;
          featherMap[k] =
            edge < 0.001 ? 255 : Math.round(smooth(1, 0.11, edge + (random() - 0.5) * 0.22) * 255);
        }
      }
    }
    for (let k = 0, i = 0; i < data.length; k++, i += 4) {
      const ink = clamp((244 - data[i + 1]) / 224);
      data[i] = 28;
      data[i + 1] = 26;
      data[i + 2] = 23;
      data[i + 3] = ink * featherMap[k];
    }
    c.putImageData(pixels, 0, 0);
    // A small density map lets the ink under an actual printed mark become a particle.
    const map = surface(columns, rows).getContext('2d', { willReadFrequently: true });
    map.drawImage(sheet, 0, 0, columns, rows);
    return { sheet, map: map.getImageData(0, 0, columns, rows).data };
  }
  // All shapes are sampled in their own coordinates before perspective projection.
  function drawing() {
    const dots = [];
    function add(x, y, r, layer = 0, red = false) {
      dots.push({ x, y, r: r * (0.74 + 0.52 * random()), layer, red });
    }
    function line(x, y, X, Y, r = 1.35, layer = 0, red = false, weight = 1) {
      const n = Math.ceil((Math.hypot(X - x, Y - y) * density * weight) / 3.1);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        add(
          mix(x, X, t) + (random() - 0.5) * 0.85 * weight,
          mix(y, Y, t) + (random() - 0.5) * 0.85 * weight,
          r,
          layer,
          red,
        );
      }
    }
    function box(x, y, w, h, r, layer, red, weight) {
      line(x, y, x + w, y, r, layer, red, weight);
      line(x + w, y, x + w, y + h, r, layer, red, weight);
      line(x + w, y + h, x, y + h, r, layer, red, weight);
      line(x, y + h, x, y, r, layer, red, weight);
    }
    function wash(x, y, w, h, spacing, r, layer = 0, red = false) {
      const n = Math.round((w * h * density) / (spacing * spacing));
      for (let i = 0; i < n; i++) add(x + random() * w, y + random() * h, r, layer, red);
    }
    return { dots, add, line, box, wash };
  }
  // The first passage is one continuous point cloud. Only its two resting
  // states use the high-resolution prints. All locations below are in the
  // same 900 x 600 coordinates as the ink maps made in prepare().
  function makeApproach() {
    let state = 1902;
    function noise() {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    }

    // Match the arch and staircase to the Rutgers print, including the lamp
    // and the near edge of the hand crossing the bottom of the opening.
    function classify(x, y) {
      const side = Math.abs(x - 619);
      const hoop = Math.hypot((x - 619) / 1.06, y - 255);
      const iron = y < 257 && hoop > 87 && hoop < 150;
      const lamp = side < 19 && y >= 134 && y <= 228;
      const post = side > 109 && side < 144 && y >= 250 && y < 449;
      const pillar =
        side >= 142 && ((side < 225 && y >= 272 && y < 463) || Math.hypot(side - 180, y - 240) < 24);
      const hand = (x < 530 && y > 401 && y < 496) || (x >= 530 && x < 639 && y > 353 && y < 437);
      if (!hand && (iron || lamp || post || pillar)) return 2;
      if (!hand && y > 310 && side < Math.min(188, 47 + (y - 310) * 0.76)) return 3;
      if (x < 393 || hand) return 0;
      return 1;
    }

    // Sort small index vectors instead of allocating two objects per grain.
    const start = new Uint32Array(count),
      end = new Uint32Array(count);
    const coords = new Float32Array(count * 4);
    const layers = new Uint8Array(count);
    const releaseAt = new Float64Array(count),
      ranks = new Float64Array(count);
    for (let k = 0; k < count; k++) {
      const x = cell * ((k % columns) + 0.5),
        y = cell * (Math.floor(k / columns) + 0.5);
      const layer = classify(x + 9 * (noise() - 0.5), y + 10 * (noise() - 0.5));
      const offset = noise();
      const ripple = 0.024 * Math.sin(y * 0.025 + x * 0.011) + 0.011 * Math.cos(y * 0.042 - x * 0.016);
      const release =
        layer === 0
          ? 0.037 + (0.245 * x) / W + (0.066 * y) / H + ripple + 0.06 * offset
          : layer === 1
            ? 0.175 + 0.13 * offset + 0.04 * Math.sin(x * 0.02 + y * 0.015)
            : 0.455 + 0.085 * offset + 0.02 * Math.cos(y * 0.028);
      start[k] = end[k] = k;
      layers[k] = layer;
      releaseAt[k] = release;
      coords[k * 4] = x + grain * (noise() * 1.8 - 0.9);
      coords[k * 4 + 1] = y + grain * (noise() * 1.8 - 0.9);
      // Land around the eyes and nose first. Arms and chalkboard follow
      // the contours of the lecturer rather than an across-screen wipe.
      const dx = x - 449,
        dy = y - 185;
      const face = Math.hypot(dx, dy * 0.85);
      const body = Math.hypot((x - 523) * 0.84, y - 411);
      const distance = Math.min(face, body * 0.82 + 80);
      const portrait = Math.hypot((x - 460) * 0.93, (y - 181) * 0.72) < 130;
      const rank =
        (portrait ? face * 0.84 : distance + 38) + noise() * 72 + 19 * Math.sin(x * 0.036 + y * 0.026);

      ranks[k] = rank;
      coords[k * 4 + 2] = x + grain * (noise() * 1.9 - 0.95);
      coords[k * 4 + 3] = y + grain * (noise() * 1.9 - 0.95);
    }
    start.sort((a, b) => releaseAt[a] - releaseAt[b]);
    end.sort((a, b) => ranks[a] - ranks[b]);
    // Pack in launch order for a linear pass during playback.
    const stride = 18;
    const tracks = new Float32Array(count * stride);
    for (let i = 0, k = 0; i < count; i++, k += stride) {
      const p = start[i],
        q = end[i];
      const track = Math.floor(noise() * 8);
      tracks[k] = coords[p * 4];
      tracks[k + 1] = coords[p * 4 + 1];
      tracks[k + 2] = radii[pictures[0].map[p * 4 + 3]] * (1.88 / 1.91);
      tracks[k + 3] = releaseAt[p];
      tracks[k + 4] = coords[q * 4 + 2];
      tracks[k + 5] = coords[q * 4 + 3];
      tracks[k + 6] = radii[pictures[1].map[q * 4 + 3]];
      tracks[k + 7] = 0.515 + 0.428 * clamp((ranks[q] - 31) / 522);
      tracks[k + 8] = layers[p];
      tracks[k + 9] = track / 7 - 0.5;
      tracks[k + 10] = (noise() + noise() - 1) * (noise() < 0.82 ? 0.082 : 0.81);
      tracks[k + 11] = noise();
      tracks[k + 12] = noise() ** 2;
      tracks[k + 13] = (noise() - 0.5) * 0.56 + 0.055;
      tracks[k + 14] = grain * clamp((tracks[k + 2] / grain - 0.05) * 1.1) * smooth(0.185, 0.06, noise());
      tracks[k + 15] = (noise() - 0.5) * 1.6;
      tracks[k + 16] = layers[p] === 3 ? clamp((451 - tracks[k + 1]) / 142) : 0;
      tracks[k + 17] = Number(track === 2 && tracks[k + 12] > 0.125);
    }

    return function throughGate(t) {
      pixels.fill(0);
      const pan = smooth(0.15, 0.485, t);
      const cx = mix(619, 450, pan);
      const cy = mix(294, 275, pan);
      const zoom = 1 / (1 - 0.915 * smooth(0.237, 0.64, t));
      const follow = smooth(0.21, 0.525, t);
      const open = smooth(0.12, 0.28, t);
      const feather = smooth(0.05, 0.27, t) * (1 - smooth(0.76, 0.96, t));
      const pass = smooth(0.465, 0.64, t);
      const gateScale = Math.min(2.45, zoom ** 0.69);
      const turnAtEdge = smooth(0.62, 0.94, pass);
      const gateOpacity = 1 - smooth(0.07, 0.62, pass);
      for (let k = 0; k < tracks.length; k += stride) {
        const layer = tracks[k + 8];
        const turn = tracks[k + 15];
        const age = t - tracks[k + 3];
        const left = tracks[k + 7] - t;
        if (left <= 0) {
          dot(tracks[k + 4], tracks[k + 5], tracks[k + 6], false);
          continue;
        }
        if (layer < 2 && !tracks[k + 14] && age >= 0.123 && left >= 0.18) continue;
        if (layer >= 2 && !gateOpacity && left >= 0.18) continue;
        const lift = smooth(0, 0.123, age);
        const land = smooth(0.18, 0, left);
        let x = tracks[k],
          y = tracks[k + 1],
          r = tracks[k + 2];
        if (layer >= 2) {
          // Each point of the ironwork passes the camera at the same
          // depth. The stair treads have their own receding perspective.
          const depth = tracks[k + 16];
          const s = zoom / (1 + depth * (zoom - 1) * 0.68);
          x = cx + (tracks[k] - 619) * s;
          y = cy + (tracks[k + 1] - 294) * s;
          r *= depth === 0 ? gateScale : Math.min(2.45, s ** 0.69);

          // At the edges of the field these same dots bank around to
          // complete the board and the dark edges of the sweater.
          const edgeX = tracks[k + 4] < W / 2 ? -28 : W + 28;
          const edgeY = tracks[k + 5] + 85 * turn;
          x = mix(x, edgeX, turnAtEdge);
          y = mix(y, edgeY, turnAtEdge);
          r *= gateOpacity;
        } else {
          if (layer === 1) {
            x = cx + (tracks[k] - 619) * (1 + 0.34 * pan);
            y = cy + (tracks[k + 1] - 294) * (1 + 0.34 * pan);
            r *= 1 - open * 0.55;
          }
          if (age > 0) {
            if (tracks[k + 14] === 0 && lift >= 0.78 && land <= 0.12) continue;
            // The wave that lifts from the portrait follows the gesture,
            // curls over the palm, and narrows along the actual path.
            // Different release speeds spread the points along the whole
            // length of each streamline, even when the camera overtakes it.
            const phase = age / (tracks[k + 7] - tracks[k + 3]);
            const u = clamp(phase + tracks[k + 13] * 4 * phase * (1 - phase));
            const v = 1 - u;
            const lane = tracks[k + 9] + tracks[k + 10];
            const strand = Math.sin(tracks[k + 9] * 8 + u * 4.8 + t * 3.1);
            const taper = (0.13 + 0.87 * v) * (1 + 0.49 * follow);
            const sweepX = 30 * v * v * v + 3 * 213 * v * v * u + 3 * 572 * v * u * u + 620 * u * u * u;
            const sweepY = 104 * v * v * v + 3 * 566 * v * v * u + 3 * 548 * v * u * u + 295 * u * u * u;
            const ascentX = -125 * v * v * v + 3 * 1010 * v * v * u + 3 * 277 * v * u * u + 450 * u * u * u;
            const ascentY = 709 * v * v * v + 3 * 554 * v * v * u + 3 * 420 * v * u * u + 247 * u * u * u;
            const dx = (lane * 253 + 87 * strand) * taper;
            const dy = (lane * 139 + 95 * strand) * taper;
            const flowX = mix(sweepX, ascentX, follow) + dx * (u + follow * 0.7);
            const flowY = mix(sweepY, ascentY, follow) + dy * (1 - u * 0.81) + turn * (4 + 12 * v);
            const curl = 4 * lift * (1 - lift);
            x = mix(x, flowX, lift) + curl * (turn * 35 - 20);
            y = mix(y, flowY, lift) + curl * (tracks[k + 9] * 68 + turn * 34 - 28);
            // Let the finest grains recede in depth while a smaller number
            // of large, widely spaced marks carry the gesture.
            const size = (1.13 + 2.25 * tracks[k + 12]) * (0.46 + v * 1.14);
            r = mix(r, size * tracks[k + 14], smooth(0, 0.78, lift));
          }
        }
        if (land > 0) {
          const curl = 4 * land * (1 - land);
          const bend = (tracks[k + 4] - 450) * 0.1 + turn * 72;
          x = mix(x, tracks[k + 4], land) + curl * bend;
          y = mix(y, tracks[k + 5], land) - curl * (19 + 77 * tracks[k + 11]);
          r = mix(r, tracks[k + 6], smooth(0.12, 0.94, land));
        }
        const edge = clamp(Math.min(x, W - x, y, H - y) / 28);
        dot(x, y, r * mix(1, edge, feather), tracks[k + 17] && lift > 0.7 && land < 0.4 && layer < 2);
      }
      resolvePrint(0, t);
    };
  }
  let warming = false;
  function resolvePrint(i, t) {
    if (warming) return;
    // At the two ends all marks are nearly monochrome. Blend coverage
    // directly in the ink buffer; never read the displayed canvas back.
    const moving = smooth(0, 0.113, t) * (1 - smooth(0.895, 1, t));
    if (moving < 1) {
      const print = pictures[t < 0.5 ? i : i + 1].preview.data;
      const data = frame.data;
      for (let offset = 0; offset < data.length; offset += 4) {
        const alpha = data[offset + 3];
        // Keep the few accent dots in the outgoing wave.
        if (!alpha || data[offset] < 100) {
          data[offset] = 28 + 9 * moving;
          data[offset + 1] = 26 + 8 * moving;
          data[offset + 2] = 23 + 7 * moving;
        }
        data[offset + 3] = mix(print[offset + 3], alpha, moving);
      }
    }
    ctx.putImageData(frame, 0, 0);
  }
  // Four corners in the 900 x 600 prints, clockwise from the far left.
  // These are shared by the incoming and outgoing motion at each stop.
  const keysOnDesk = [368, 556, 659, 511, 724, 521, 468, 568];
  const stackOnDesk = [14, 496, 145, 476, 274, 509, 113, 537];
  const inHands = [293, 351, 370, 369, 412, 459, 337, 441];
  const inPaws = [583, 352, 654, 358, 652, 405, 581, 399];

  const between = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  function onSurface(c, u, v, out) {
    out.x = mix(mix(c[0], c[2], u), mix(c[6], c[4], u), v);
    out.y = mix(mix(c[1], c[3], u), mix(c[7], c[5], u), v);
  }

  // A sheet masks the points behind it. Leave the outside transparent
  // so that the website's paper colour shows through the spaces in the ink.
  function reserve(c, amount) {
    if (amount <= 0) return;
    const y0 = Math.max(0, Math.floor(Math.min(c[1], c[3], c[5], c[7]) * ratio));
    const y1 = Math.min(pixelHeight, Math.ceil(Math.max(c[1], c[3], c[5], c[7]) * ratio));
    for (let row = y0; row < y1; row++) {
      const y = (row + 0.5) / ratio;
      let l = W,
        r = 0;
      for (let a = 0; a < 8; a += 2) {
        const b = (a + 2) % 8;
        if (c[a + 1] > y === c[b + 1] > y) continue;
        const x = mix(c[a], c[b], (y - c[a + 1]) / (c[b + 1] - c[a + 1]));
        l = Math.min(l, x);
        r = Math.max(r, x);
      }
      const offset = row * pixelWidth;
      const end = (offset + Math.min(pixelWidth, Math.round(r * ratio))) * 4;
      for (let j = 4 * (offset + Math.max(0, Math.round(l * ratio))) + 3; j < end; j += 4)
        frame.data[j] *= 1 - amount;
    }
  }

  function makeKeyboard() {
    const { dots, box, line, wash } = drawing();
    box(0, 0, 650, 247, 1.6, -1, false, 2);
    line(0, 257, 650, 257, 1.35, -1);
    wash(0, 248, 650, 10, 2.8, 1.15, -1);
    const rows = [
      [...Array(12).fill(1), 2],
      [1.5, ...Array(11).fill(1), 1.5],
      [1.8, ...Array(10).fill(1), 2.2],
      [2.3, ...Array(9).fill(1), 2.7],
      [1.3, 1.3, 1.4, 6, 1.4, 1.3, 1.3],
    ];
    rows.forEach((row, j) => {
      let x = 10;
      for (const units of row) {
        const y = 9 + j * 47,
          w = 45 * units - 5,
          k = j + x / 630;
        box(x, y, w, 37, 1.42, k);
        line(x + 1, y + 40, x + w - 1, y + 40, 1.13, k);
        wash(x + 1, y + 32, w - 2, 5, 2.8, 1, k);
        if (units < 3) line(x + 7, y + 10, x + 15, y + 10, 1.5, k);
        x += 45 * units;
      }
    });
    const chalk = [59, 144, 254, 139, 253, 304, 60, 304];
    const raised = [119, 245, 649, 115, 818, 347, 145, 482];
    const angled = [104, 272, 675, 188, 809, 357, 196, 486];
    const pos = {};
    return function keyboard(t) {
      const build = smooth(0.13, 0.405, t);
      const turn = smooth(0.37, 0.61, t);
      const lower = smooth(0.505, 0.795, t);
      const seated = smooth(0.805, 0.942, t);
      const c = between(between(chalk, between(raised, angled, turn), build), keysOnDesk, lower);
      reserve(c, build * (1 - smooth(0.68, 0.826, t)));
      const hit = mix(-0.4, 5.2, smooth(0.335, 0.705, t));
      for (const p of dots) {
        const u = p.x / 650,
          v = p.y / 247;
        const press = p.layer < 0 ? 0 : 1 - smooth(0, 0.25, Math.abs(p.layer - hit));
        const appear = smooth(0.11 + 0.13 * u, 0.28 + 0.13 * u, t);
        if (!appear) continue;
        onSurface(c, u, v, pos);
        // The scatterplot's diagonal opens into rows of keys. Once the
        // frame is on the desk the fingers cover the back rows.
        const draw = smooth(0.1 + 0.1 * u, 0.32 + 0.09 * u, t);
        const x = mix(77 + 178 * u, pos.x, draw);
        const y = mix(285 - 95 * u + 23 * (v - 0.5), pos.y, draw) + press * 4;
        const cover = smooth(0.69, 0.81, t) * (1 - smooth(0.26, 0.64, v));
        dot(x, y, p.r * appear * (1 - 0.48 * lower) * (1 - seated) * (1 - cover), press > 0.27);
      }
    };
  }

  function makePaper() {
    const { dots, box, line, add } = drawing();
    box(0, 0, 258, 337, 1.52, 0, false, 2);
    line(0, 340, 258, 340, 0.88);
    for (let j = 0; j < 3; j++) line(22, 28 + j * 4, 182 - j * 9, 28 + j * 4, 1.49, 0, true);
    line(22, 50, 102, 50, 1.18);
    for (const left of [22, 136]) {
      for (let row = 0; row < 28; row++) {
        if (left === 136 && row < 9) continue;
        const y = 69 + 8.8 * row;
        const width = row % 6 === 5 ? 59 : 99;
        for (let x = 0; x < width; x += 3.1) if (random() > 0.13) add(left + x, y + random(), 1.08);
      }
    }
    line(139, 67, 139, 134, 1.18);
    line(139, 134, 235, 134, 1.18);
    for (let j = 0; j < 54; j++) add(146 + 1.57 * j, 121 - 0.79 * j + 25 * (random() - 0.5), 1.7, 0, true);
    const pos = {};
    return function sheet(c, scale, flex, tilt, visibility, accent) {
      if (visibility <= 0) return;
      reserve(c, visibility);
      for (const p of dots) {
        const u = p.x / 258,
          v = p.y / 337;
        onSurface(c, u, v, pos);
        // A travelling bend lifts the free corner first. The last bow
        // follows the shallow concavity of the paper in the print.
        const bend = 4 * u * (1 - u);
        const wave = Math.sin(Math.PI * v);
        const x = pos.x + flex * (17 * wave - 10 * bend);
        const y = pos.y + bend * tilt * (1 - 0.66 * v) + flex * wave * (56 * u - 31);
        dot(x, y, p.r * scale * visibility, p.red && accent);
      }
    };
  }

  function makeReading(sheet) {
    // Pan along the tabletop, past the mug and keyboard. Only the top
    // leaf lifts off. The other sheets stay together at the lower left.
    const below = [235, 615, 481, 578, 717, 631, 419, 685];
    const desk = [151, 345, 471, 290, 708, 418, 321, 502];
    const air = [323, 96, 591, 144, 507, 483, 247, 410];
    return function reading(t) {
      const pan = smooth(0.045, 0.34, t);
      const lift = smooth(0.315, 0.556, t);
      const take = smooth(0.526, 0.777, t);
      const release = smooth(0.805, 0.933, t);
      const move = smooth(0.32, 0.738, t);
      const stack = between(between(below, desk, pan), stackOnDesk, move);
      const visible = smooth(0.06, 0.23, t) * (1 - release);
      for (let i = 3; i > 0; i--) {
        const corner = stack.map((a, k) => a + i * (k % 2 ? 6 : (i === 2 ? 11 : -6) + (k < 4 ? 6 : -4)));
        sheet(corner, 0.94 - 0.36 * move, 0, 0, visible, false);
      }
      const c = between(between(between(below, desk, pan), air, lift), inHands, take);
      const bend = Math.sin(Math.PI * lift) - 0.44 * Math.sin(Math.PI * take);
      sheet(c, 0.96 + 0.18 * lift - 0.6 * take, bend, 8 * take + 12 * bend, visible, t > 0.27 && t < 0.713);
    };
  }

  function makeDelivery(sheet) {
    // The letter and its pocket share a fold line. The pocket closes
    // around the page, then lands in the squirrel's paws.
    const { dots, box, line, add } = drawing();
    box(0, 0, 358, 224, 1.65, 0, false, 2);
    for (const sign of [-1, 1]) {
      const x = sign < 0 ? 0 : 358;
      line(x, 224, 179 + sign * 53, 94, 1.28, 0, false, 2);
      line(x, 0, 179, 143, 1.1);
      line(x, 0, 179, -143, 1.63, 1, false, 2);
      for (let j = 0; j < 900; j++) {
        const u = random(),
          v = random() * u;
        add(mix(x, 179, u), -143 * v, 0.87, 1);
      }
    }
    for (let i = 0; i < 250; i++) {
      const a = random() * Math.PI * 2,
        r = 14 * Math.sqrt(random());
      add(179 + r * Math.cos(a), -141 + r * Math.sin(a), 1.5, 2, true);
    }
    const unfolded = [303, 96, 575, 71, 614, 431, 339, 460];
    const pocket = [264, 254, 624, 217, 646, 439, 285, 479];
    const sealed = [259, 207, 624, 187, 640, 416, 276, 439];
    const pos = {};
    return function delivery(t) {
      const lift = smooth(0.115, 0.361, t);
      const tuck = smooth(0.336, 0.507, t);
      const fold = smooth(0.469, 0.621, t);
      const fly = smooth(0.603, 0.813, t);
      const angle = Math.PI * fold;
      const drift = Math.sin(Math.PI * fly);
      const c = between(between(pocket, sealed, fold), inPaws, fly);
      for (let k = 0; k < 8; k += 2) {
        c[k] += drift * 39;
        c[k + 1] -= drift * (k === 0 || k === 6 ? 93 : 48);
      }
      const opacity = smooth(0.226, 0.331, t) * (1 - smooth(0.807, 0.945, t));
      const size = (1 - 0.616 * fly) * opacity;
      const page = between(inHands, unfolded, lift);
      const drop = between(page, [298, 266, 592, 234, 612, 411, 315, 441], tuck);
      // Back of the flap, page, opaque pocket, then the closing flap.
      function drawEnvelope(front) {
        for (const p of dots) {
          if (!front && p.layer !== 1) continue;
          if (front && p.layer === 1 && fold < 0.5) continue;
          if (front && p.layer === 2 && fold < 0.54) continue;
          const v = p.layer ? (p.y * Math.cos(angle)) / 224 : p.y / 224;
          onSurface(c, p.x / 358, v, pos);
          const seal = p.layer === 2;
          dot(
            pos.x,
            pos.y,
            p.r * size * (seal ? smooth(0.54, 0.8, fold) * (1 - smooth(0.35, 0.94, fly)) : 1),
            seal,
          );
        }
      }
      if (fold < 0.5) drawEnvelope(false);
      if (t < 0.51)
        sheet(
          drop,
          0.51 + 0.52 * lift,
          -0.6 * Math.sin(Math.PI * lift),
          8 * (1 - lift),
          smooth(0.046, 0.158, t) * (1 - smooth(0.74, 1, tuck)),
          lift > 0.65,
        );
      reserve(c, opacity);
      drawEnvelope(true);
    };
  }

  function insideKeys(x, y) {
    // The front edge has a little thickness below the keycaps.
    for (let a = 0; a < 8; a += 2) {
      const b = (a + 2) % 8;
      const ax = keysOnDesk[a],
        ay = keysOnDesk[a + 1] + (a >= 4 ? 12 : 0);
      const bx = keysOnDesk[b],
        by = keysOnDesk[b + 1] + (b >= 4 ? 12 : 0);
      if ((bx - ax) * (y - ay) < (by - ay) * (x - ax)) return false;
    }
    return true;
  }
  function insideCup(x, y) {
    const handle = ((x - 105) / 27) ** 2 + ((y - 541) / 32) ** 2;
    const rim = ((x - 154) / 44) ** 2 + ((y - 498) / 6) ** 2;
    return (
      rim < 1 ||
      (y > 497 && y < 588 && Math.abs(x - 154) < 44 - 0.049 * (y - 497)) ||
      (x < 115 && handle > 0.51 && handle < 1.05)
    );
  }
  // Pair grains on opposite sides of the two density maps so that the
  // ink travels with the change in the direction of the sitter's gaze.
  function makeCurrent(route, object) {
    const stride = 12;
    const field = new Float32Array(count * stride);
    const from = pictures[route].map,
      to = pictures[route + 1].map;
    for (let i = 0; i < count; i++) {
      const k = i * stride;
      const x = cell * ((i % columns) + 0.5),
        y = cell * (Math.floor(i / columns) + 0.5);
      const tx = W - x;
      const j = i + columns - 1 - 2 * (i % columns);
      const r = radii[from[4 * i + 3]];
      const endR = radii[to[4 * j + 3]];
      const lane = Math.floor(random() * 8);
      const phase = random();
      const fuzz = random() + random() - 1;
      const ripple = 0.029 * Math.sin(y * 0.03 + x * 0.017);
      let launch,
        land,
        anchor = 0;
      if (route === 1) {
        // First lift the chalk from the left. Rebuild around both wrists.
        launch = 0.045 + (0.153 * x) / W + (0.063 * y) / H;
        land = Math.min(Math.hypot(tx - 270, y - 161) * 0.9 + 62, Math.hypot((tx - 507) * 0.73, y - 495));
      } else if (route === 2) {
        launch = 0.044 + (0.158 * y) / H + 0.043 * (1 - x / W);
        if (y > 508 && insideKeys(x, y)) anchor = 1;
        if (y > 490 && x < 201 && insideCup(x, y)) anchor = 2;
        land = Math.min(Math.hypot(tx - 655, y - 170) * 0.96 + 49, Math.hypot(tx - 403, y - 454));
      } else {
        launch = 0.044 + (0.143 * x) / W + 0.041 * (1 - y / H);
        if (x > 288 && x < 416 && y > 348 && y < 460) launch += 0.05;
        land = Math.min(Math.hypot(tx - 270, y - 178), Math.hypot(tx - 695, y - 339) + 70);
      }
      field[k] = x + grain * 1.8 * (random() - 0.5);
      field[k + 1] = y + grain * 1.8 * (random() - 0.5);
      field[k + 2] = r;
      field[k + 3] = endR;
      field[k + 4] = launch + ripple + 0.087 * phase;
      field[k + 5] = 0.608 + 0.332 * clamp((land + 98 * random() + ripple * 570) / 417);
      field[k + 6] = lane / 7 - 0.5 + fuzz * (phase < 0.81 ? 0.095 : 0.64);
      field[k + 7] = (random() - 0.5) * 0.48;
      field[k + 8] = fuzz;
      field[k + 9] =
        grain * clamp((r / grain) * 1.12) * smooth(0.142, 0.034, random()) * (0.88 + 2.53 * random() ** 2);
      field[k + 10] = anchor;
      field[k + 11] = lane;
    }

    return function passage(t) {
      pixels.fill(0);
      const pan = smooth(0.045, 0.34, t);
      const cup = smooth(0.3, 0.71, t);
      const fringe = smooth(0.04, 0.25, t) * (1 - smooth(0.72, 0.94, t));
      for (let k = 0; k < field.length; k += stride) {
        const x = field[k],
          y = field[k + 1],
          tx = W - x;
        const age = t - field[k + 4],
          left = field[k + 5] - t;
        const anchor = field[k + 10];
        let a = x,
          b = y,
          r = field[k + 2];
        if (left <= 0) {
          dot(tx, y, field[k + 3], false);
          continue;
        }
        if (!anchor && !field[k + 9] && age >= 0.136 && left >= 0.218) continue;
        const gather = smooth(0.218, 0, left);
        const release = smooth(0, 0.136, age);
        if (route === 2) {
          // Pan the desk with the mug and keys until its grains lift off.
          const right = smooth(215, 515, x);
          a += 110 * pan * right;
          b -= pan * (194 + 77 * right);
        }
        if (anchor === 1) {
          r *= 1 - smooth(0.285, 0.42, t);
        } else if (anchor === 2) {
          // Carry the mug between the desks, matching both rim centres.
          a = mix(154, 215, cup) + (x - 154) * (1 - 0.26 * pan);
          b = mix(496, 302, pan) + 90 * cup + (y - 496) * (1 - 0.24 * pan);
          r *= (1 + 0.44 * pan) * (1 - smooth(0.58, 0.754, t));
        } else if (age > 0) {
          const strength = field[k + 9];
          if (!strength && release > 0.79 && gather < 0.1) continue;
          const phase = age / (field[k + 5] - field[k + 4]);
          const u = phase + field[k + 7] * 4 * phase * (1 - phase);
          const lane = field[k + 6];
          const curl = Math.sin(6 * u + field[k + 11] * 1.35 + t * 3);
          const arc = 4 * release * (1 - release);
          const spread = field[k + 8];
          let fx, fy;
          if (route === 1) {
            // Sweep along the graph, then over the keyboard in the
            // direction of its rows. Chalk settles into the hands first.
            fx = 56 + 648 * u + 106 * lane + 54 * curl;
            fy = 213 + 294 * u - 181 * Math.sin(u * Math.PI) + lane * 181 + curl * 62;
          } else if (route === 2) {
            // Ink unspools off the desk, behind the rising sheet, and
            // follows the outside edge up to the reader's profile.
            fx = 175 + 497 * u + 165 * Math.sin(u * Math.PI) + lane * 154 + curl * 74;
            fy = 489 - 276 * u + 68 * Math.sin(u * 6) + lane * 112 + curl * 44;
          } else {
            // Circle above the fold, following the outbound letter.
            fx = 719 - 548 * u + 218 * lane + curl * 54;
            fy = 356 - 233 * Math.sin(u * Math.PI) + lane * 168 + curl * 62;
          }
          a = mix(a, fx, release) + arc * (68 * spread - 28);
          b = mix(b, fy + spread * 13, release) + arc * (47 * spread - 58);
          r = mix(r, strength * (1.13 - 0.45 * u), smooth(0, 0.79, release));
        }
        if (gather > 0) {
          const bow = 4 * gather * (1 - gather);
          a = mix(a, tx, gather) + bow * (field[k + 8] * 91);
          b = mix(b, y, gather) - bow * (51 + field[k + 6] * 72);
          r = mix(r, field[k + 3], smooth(0.21, 0.98, gather));
        }
        const edge = clamp(Math.min(a, W - a, b, H - b) / 27);
        const red = anchor === 0 && field[k + 11] === 2 && release > 0.72 && gather < 0.35;
        dot(a, b, r * mix(1, edge, fringe), red);
      }
      object(t);
      resolvePrint(route, t);
    };
  }

  // Precompute small antialiased footprints, then stamp all points in one RGBA buffer.
  const stamps = [];
  for (let size = 1; size <= 32; size++) {
    const radius = size / 4;
    const r = Math.ceil(radius);
    const footprint = [];
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const alpha = Math.round(255 * clamp(radius + 0.48 - Math.hypot(x, y)));
        if (alpha) footprint.push(x, y, alpha);
      }
    }
    stamps[size] = new Int16Array(footprint);
  }
  // 32-bit writes on little-endian devices. Keep byte writes for
  // clipped stamps and browsers with a different native byte order.
  const offsetsBySize = [];
  const blackInk = 37 | (34 << 8) | (30 << 16);
  const redInk = 188 | (64 << 8) | (33 << 16);
  const littleEndian = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
  let pixels;
  let ratio = 1,
    frame,
    pixelWidth,
    pixelHeight;
  function dot(x, y, size, red) {
    const scale = size * ratio;
    if (scale < 0.15 || x < 0 || x > 900 || y < 0 || y > 600) return;
    const cx = Math.round(x * ratio),
      cy = Math.round(y * ratio);
    const indexSize = Math.min(32, Math.max(1, Math.round(scale * 4)));
    const stamp = stamps[indexSize];
    const data = frame.data;
    const center = cy * pixelWidth + cx;
    const offsets = offsetsBySize[indexSize];
    if (littleEndian && cx >= 8 && cy >= 8 && cx < pixelWidth - 8 && cy < pixelHeight - 8) {
      const rgb = red ? redInk : blackInk;
      for (let i = 0; i < offsets.length; i++) {
        const index = center + offsets[i];
        const alpha = stamp[i * 3 + 2];
        const prior = pixels[index] >>> 24;
        const opacity = Math.min(255, prior + alpha - ((prior * alpha) >> 8));
        pixels[index] = ((alpha > prior || red ? rgb : pixels[index]) & 0xffffff) | (opacity << 24);
      }
      return;
    }
    for (let i = 0; i < stamp.length; i += 3) {
      const px = cx + stamp[i],
        py = cy + stamp[i + 1];
      if (px < 0 || px >= pixelWidth || py < 0 || py >= pixelHeight) continue;
      const k = (py * pixelWidth + px) * 4;
      const a = stamp[i + 2];
      const alpha = data[k + 3];
      if (!alpha || a > alpha || red) {
        data[k] = red ? 188 : 37;
        data[k + 1] = red ? 64 : 34;
        data[k + 2] = red ? 33 : 30;
      }
      data[k + 3] = alpha + a - ((alpha * a) >> 8);
    }
  }
  let lastStill = -1;
  function resize(width) {
    if (width !== canvas.width || !frame) {
      canvas.width = width;
      canvas.height = Math.round((width * H) / W);
      pixelWidth = width;
      pixelHeight = canvas.height;
      if (!warming) {
        // Pay the resample cost on size changes, not as a new face arrives.
        const buffer = surface(width, pixelHeight).getContext('2d', { willReadFrequently: true });
        for (const picture of pictures) {
          buffer.clearRect(0, 0, width, pixelHeight);
          buffer.drawImage(picture.sheet, 0, 0, width, pixelHeight);
          picture.preview = buffer.getImageData(0, 0, width, pixelHeight);
        }
      }
      ratio = width / W;
      frame = ctx.createImageData(pixelWidth, pixelHeight);
      pixels = new Uint32Array(frame.data.buffer);
      for (let size = 1; size < stamps.length; size++) {
        const stamp = stamps[size];
        offsetsBySize[size] = Int32Array.from(
          { length: stamp.length / 3 },
          (_, i) => stamp[3 * i + 1] * width + stamp[3 * i],
        );
      }
      lastStill = -1;
    }
  }
  function draw({ width, segment: i, t }) {
    resize(width);
    const still = t === 0 ? i : t === 1 ? i + 1 : -1;
    if (still >= 0 && still === lastStill) return;
    lastStill = still;
    if (t <= 0 || t >= 1) {
      ctx.putImageData(pictures[still].preview, 0, 0);
      return;
    }
    transfers[i](t);
  }

  const yieldIfNeeded = () =>
    typeof document === 'undefined' ? undefined : new Promise((resolve) => requestAnimationFrame(resolve));
  for (const image of images) {
    pictures.push(prepare(image));
    image.close?.();
    await yieldIfNeeded();
  }
  featherMap = null;
  transfers[0] = makeApproach();
  await yieldIfNeeded();
  const sheet = makePaper();
  const objects = [makeKeyboard(), makeReading(sheet), makeDelivery(sheet)];
  for (const [i, object] of objects.entries()) {
    transfers[i + 1] = makeCurrent(i + 1, object);
    await yieldIfNeeded();
  }
  if (typeof document === 'undefined') {
    // Compile and exercise the hot paths offscreen before a gesture starts.
    warming = true;
    resize(270);
    for (const transfer of transfers) {
      transfer(0.32);
      transfer(0.74);
    }
    warming = false;
    frame = null;
  }
  return draw;
}

if (typeof document === 'undefined') {
  self.onmessage = async ({ data }) => {
    let draw;
    try {
      const images = await Promise.all(
        data.sources.map(async (url) => {
          const response = await fetch(url);
          if (!response.ok) throw new Error('Illustration unavailable');
          return createImageBitmap(await response.blob());
        }),
      );
      draw = await createRenderer(data.canvas, images, data.mobile);
    } catch (error) {
      self.postMessage({ error: error.message });
      return;
    }
    self.onmessage = ({ data }) => {
      draw(data);
      self.postMessage('drawn');
    };
    self.postMessage('ready');
  };
}

(() => {
  'use strict';
  const { PITCH, clamp } = window.Bayline;

  function drawPitchAndGoals(ctx, pitch, crowd, match, impact) {
    pitch.draw(ctx);
    crowd.drawSpectators(ctx, match);
    const scoringSide = match.celebration?.side;
    pitch.drawGoal(ctx, 0, scoringSide === 1 ? impact : null);
    pitch.drawGoal(ctx, PITCH.width, scoringSide === 0 ? impact : null);
  }

  class Pitch {
    constructor(canvas) {
      this.canvas = canvas;
      this.scenery = document.createElement('canvas');
      this.scenery.width = WIDTH;
      this.scenery.height = HEIGHT;
      const ctx = this.scenery.getContext('2d', { alpha: false });
      this.drawHarbor(ctx);
      this.drawTerraces(ctx);
      this.drawGrass(ctx);
      this.drawFascia(ctx);
    }

    draw(ctx) {
      ctx.drawImage(this.scenery, 0, 0);
    }

    toField(clientX, clientY) {
      const bounds = this.canvas.getBoundingClientRect();
      const sx = (clientX - bounds.left) * WIDTH / bounds.width;
      const sy = (clientY - bounds.top) * HEIGHT / bounds.height - HORIZON;
      const depth = sy * 1.66 / (PITCH_HEIGHT + 0.66 * sy);
      const scale = 1 / (1.66 - 0.66 * depth);
      return { x: clamp(52 + (sx - 600) / (9.95 * scale), -5, 109), y: clamp(depth * 64, 0, 64) };
    }

    drawHarbor(ctx) {
      const random = seeded(2133);
      const sky = ctx.createLinearGradient(0, 0, 0, 169);
      sky.addColorStop(0, '#172840');
      sky.addColorStop(.56, '#6f747a');
      sky.addColorStop(1, '#edaa72');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const halo = ctx.createRadialGradient(824, 119, 12, 824, 119, 237);
      halo.addColorStop(0, '#ffd799c9');
      halo.addColorStop(.25, '#ffad7290');
      halo.addColorStop(1, '#ef9d4b00');
      ctx.fillStyle = halo;
      ctx.fillRect(540, 0, 600, 207);
      ellipse(ctx, 824, 121, 25, 25, '#ffd6a1');

      for (let i = 0; i < 42; i++) {
        const x = random() * WIDTH;
        const y = 39 + random() * 102;
        const length = 26 + random() * 162;
        const mist = ctx.createLinearGradient(x, 0, x + length, 0);
        mist.addColorStop(0, '#f0d5ae00');
        mist.addColorStop(.53, '#f0d5ae3b');
        mist.addColorStop(1, '#f0d5ae00');
        ellipse(ctx, x + length / 2, y, length / 2, random() * 1.7 + .25, mist);
      }

      polygon(ctx, [
        { x: 0, y: 124 }, { x: 82, y: 120 }, { x: 165, y: 132 }, { x: 220, y: 119 }, { x: 310, y: 130 },
        { x: 394, y: 142 }, { x: 572, y: 144 }, { x: 656, y: 153 }, { x: 910, y: 150 }, { x: 981, y: 143 },
        { x: 1084, y: 125 }, { x: 1200, y: 128 }, { x: 1200, y: 174 }, { x: 0, y: 176 },
      ], '#3f5b67');
      const water = ctx.createLinearGradient(0, 147, 0, 568);
      water.addColorStop(0, '#6c8488');
      water.addColorStop(.24, '#2f5165');
      water.addColorStop(1, '#152e48');
      ctx.fillStyle = water;
      ctx.fillRect(0, 152, WIDTH, HEIGHT - 152);
      for (let i = 0; i < 3000; i++) {
        const y = 153 + 398 * Math.pow(random(), 2.5);
        const x = random() * WIDTH;
        const glint = Math.abs(x - 824) < 36 + (y - 148) * .34;
        ctx.fillStyle = glint ? ['#bf947e', '#eba67559', '#eec18896'][i % 3] : ['#bcc6ad34', '#a3c4cf43', '#101e34a0'][i % 3];
        ctx.fillRect(x, y, 1 + random() * (4 + (y - 150) * .285), .6 + (y - 150) * .004);
      }

      for (let i = 0; i < 57; i++) {
        const base = i < 38 ? i * 12.8 : 985 + (i - 38) * 12.5;
        const width = 5 + random() * 15;
        const height = 4 + random() * 22 + (i % 8 === 0 ? 8 : 0);
        const top = 157 - height;
        ctx.fillStyle = ['#324754', '#405965', '#253e4b'][i % 3];
        ctx.fillRect(base, top, width, height);
        ctx.fillStyle = '#edc48b9e';
        for (let floor = 4; floor < height - 2; floor += 4) {
          if (random() > .49) ctx.fillRect(base + 2, top + floor, 1.4, 1.3);
          if (width > 8 && random() > .42) ctx.fillRect(base + width - 3.6, top + floor, 1.3, 1.1);
        }
      }
      this.drawLighthouse(ctx, 1100, 168);
      this.drawSail(ctx, 938, 181, 0.57);
      this.drawSail(ctx, 348, 176, 0.39);
      this.drawSail(ctx, 749, 168, 0.28);
    }

    drawSail(ctx, x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      polygon(ctx, [{ x: -10, y: 0 }, { x: 13, y: 0 }, { x: 8, y: 4 }, { x: -7, y: 4 }], '#6f363b');
      polygon(ctx, [{ x: -1, y: -28 }, { x: -1, y: -3 }, { x: -12, y: -3 }], '#ffe1a9');
      polygon(ctx, [{ x: 1, y: -22 }, { x: 1, y: -3 }, { x: 9, y: -3 }], '#d69175');
      ctx.restore();
    }

    drawLighthouse(ctx, x, y) {
      const beam = ctx.createLinearGradient(x, y - 75, x - 194, y - 40);
      beam.addColorStop(0, '#f9d38580');
      beam.addColorStop(1, '#f9d38500');
      polygon(ctx, [{ x, y: y - 66 }, { x: x - 216, y: y - 60 }, { x: x - 216, y: y - 29 }], beam);
      polygon(ctx, [{ x: x - 16, y }, { x: x + 65, y }, { x: x + 48, y: y + 5 }, { x: x - 22, y: y + 5 }], '#333d4b');
      polygon(ctx, [{ x: x - 7, y }, { x: x - 4, y: y - 58 }, { x: x + 5, y: y - 58 }, { x: x + 10, y }], '#e0aaa0');
      polygon(ctx, [{ x: x + 1, y }, { x: x + 1, y: y - 58 }, { x: x + 5, y: y - 58 }, { x: x + 10, y }], '#b77a76');
      ctx.fillStyle = '#993f4d';
      ctx.fillRect(x - 5, y - 38, 12, 10);
      ctx.fillRect(x - 7, y - 16, 15, 9);
      ctx.fillStyle = '#ffdc95';
      ctx.fillRect(x - 5, y - 69, 11, 10);
      polygon(ctx, [{ x: x - 8, y: y - 69 }, { x: x + 1, y: y - 77 }, { x: x + 9, y: y - 69 }], '#522f42');
    }

    drawTerraces(ctx) {
      ground(ctx, [[-17, -9], [121, -9], [118, 70], [-14, 70]], '#162e3e');
      ground(ctx, [[-13, -7], [117, -7], [113, 67], [-9, 67]], '#557474');
      ground(ctx, [[-9, -4], [113, -4], [110, 66], [-6, 66]], '#273f46');
      ground(ctx, [[-4, -2.9], [108, -2.9], [108, 66], [-4, 66]], '#477055');
      ground(ctx, [[-18, -9], [122, -9], [114, -2], [-10, -2]], '#203247');
      for (let row = 0; row < 5; row++) {
        const y = -10 + row * 1.42;
        fieldLine(ctx, [[-18 + row, y, 1.2], [122 - row, y, 1.2]], row % 2 ? '#233749' : '#617477', 3);
      }
      ground(ctx, [[-11, 1], [-8, 0], [-8, 60], [-14, 68]], '#536364');
      ground(ctx, [[112, 0], [115, 1], [118, 68], [112, 60]], '#536364');
      this.drawSideRails(ctx);
      for (let x = -12; x < 120; x += 4) {
        fieldLine(ctx, [[x, -10, 0], [x, -10, 4]], '#24394e', 1.2);
      }
      fieldLine(ctx, [[-11, -10, 4], [115, -10, 4]], '#789497', 1.6);

      this.drawFloodlight(ctx, 220, 221, 152);
      this.drawFloodlight(ctx, 1013, 226, 141);
      this.drawFloodlight(ctx, 112, 348, 122);
      this.drawFloodlight(ctx, 1106, 348, 122);
      this.drawCornerFlag(ctx, 0, 0, '#ebf378');
      this.drawCornerFlag(ctx, 104, 0, '#ebf378');
    }

    drawSideRails(ctx) {
      for (const side of [0, 1]) {
        const x = side ? 115.2 : -11.2;
        const sign = side ? 1 : -1;
        for (let row = 0; row < 4; row++) {
          const rail = x + sign * row * 1.9;
          const height = 1.1 + row * .45;
          fieldLine(ctx, [[rail, 2, height], [rail, 62, height]], row % 2 ? '#172d43' : '#62838c', 1.35);
        }
        for (let y = 4; y <= 61; y += 6.3) {
          fieldLine(ctx, [[x, y], [x, y, 3.3]], '#a3b0a8', 1.1);
          fieldLine(ctx, [[x + sign * 2.6, y], [x + sign * 5.5, y, 1.2]], '#6d8b8b', 1.45);
        }
        fieldLine(ctx, [[x, 3, 3.3], [x, 61, 3.3]], '#a2bab3', 1.2);
      }
    }

    drawFloodlight(ctx, x, y, height) {
      const top = y - height;
      line(ctx, [{ x, y }, { x, y: top }], '#1b2b3d', 5);
      line(ctx, [{ x: x - 1, y }, { x: x - 1, y: top }], '#a2a69b83', 1.3);
      line(ctx, [{ x, y: top + 9 }, { x: x - 11, y: top + 1 }, { x: x + 11, y: top + 1 }, { x, y: top + 9 }], '#526272', 1.4);
      const light = ctx.createRadialGradient(x, top, 1, x, top, 43);
      light.addColorStop(0, '#fffad8ac');
      light.addColorStop(.3, '#fff5bc45');
      light.addColorStop(1, '#fffde200');
      ellipse(ctx, x, top, 43, 27, light);
      ctx.fillStyle = '#303a49';
      ctx.fillRect(x - 17, top - 5, 34, 10);
      for (let cell = 0; cell < 6; cell++) {
        ctx.fillStyle = cell % 2 ? '#fff8c7' : '#edfff1';
        ctx.fillRect(x - 14 + cell * 5, top - 2.6, 4.1, 5.4);
      }
    }

    drawCornerFlag(ctx, x, y, color) {
      const flat = project(x, y);
      const top = project(x, y, 3.6);
      line(ctx, [flat, top], '#f2eed3', 1.5);
      polygon(ctx, [top, { x: top.x + 11 * top.scale, y: top.y + 2 }, { x: top.x, y: top.y + 7 * top.scale }], color);
    }

    drawGrass(ctx) {
      const random = seeded(2860);
      ctx.save();
      ground(ctx, [[0, 0], [104, 0], [104, 64], [0, 64]]);
      ctx.clip();
      const turf = ctx.createLinearGradient(0, 169, 0, 510);
      turf.addColorStop(0, '#2d774b');
      turf.addColorStop(.38, '#358949');
      turf.addColorStop(1, '#245541');
      ctx.fillStyle = turf;
      ctx.fillRect(0, 169, WIDTH, 350);
      for (let i = 0; i < 12; i++) {
        const x = i * 104 / 12;
        ground(ctx, [[x, 0], [x + 104 / 12, 0], [x + 104 / 12, 64], [x, 64]], i % 2 ? '#173d3425' : '#a8dd6d33');
      }
      const light = ctx.createRadialGradient(684, 240, 12, 684, 240, 516);
      light.addColorStop(0, '#edf08b37');
      light.addColorStop(.6, '#ccdc552c');
      light.addColorStop(1, '#a2c96100');
      ctx.fillStyle = light;
      ctx.fillRect(0, 172, WIDTH, 348);
      ground(ctx, [[0, 0], [9, 0], [74, 49], [68, 49]], '#1c342c25');
      ground(ctx, [[104, 0], [96, 0], [77, 51], [81, 53]], '#1c342c26');
      for (let fleck = 0; fleck < 6500; fleck++) {
        const p = project(random() * 104, random() * 64);
        ctx.fillStyle = fleck % 3 ? '#eef8a03b' : '#162f2a55';
        ctx.fillRect(p.x, p.y, .3 + random() * 1.25 * p.scale, .55);
      }
      ctx.restore();

      const chalk = '#fff1cde8';
      const outline = [[0, 0], [104, 0], [104, 64], [0, 64], [0, 0]];
      fieldLine(ctx, outline, '#1d362db0', 6);
      fieldLine(ctx, outline, chalk, 3.2);
      fieldLine(ctx, [[52, 0], [52, 64]], chalk, 3.0);
      fieldLine(ctx, circle(52, 32, 9.3), chalk, 3.0);
      for (const side of [0, 1]) this.drawPenaltyArea(ctx, side, chalk);
      for (const [x, y, start] of [[0, 0, 0], [104, 0, Math.PI * .5], [104, 64, Math.PI], [0, 64, Math.PI * 1.5]]) {
        fieldLine(ctx, circle(x, y, 1.85, start, start + Math.PI / 2, 14), chalk, 2.4);
      }
      for (const x of [11, 52, 93]) {
        const spot = project(x, 32);
        ellipse(ctx, spot.x, spot.y, 1.9, 1.3, '#e8efbc');
      }
      this.drawCornerFlag(ctx, 0, 64, '#ebf378');
      this.drawCornerFlag(ctx, 104, 64, '#ebf378');
    }

    drawPenaltyArea(ctx, side, chalk) {
      const end = side ? 104 : 0;
      const sign = side ? -1 : 1;
      fieldLine(ctx, [[end, 12], [end + sign * 17, 12], [end + sign * 17, 52], [end, 52]], chalk, 2.8);
      fieldLine(ctx, [[end, 20], [end + sign * 6, 20], [end + sign * 6, 44], [end, 44]], chalk, 2.8);
      const start = side ? Math.PI - .92 : -.92;
      const finish = side ? Math.PI + .92 : .92;
      fieldLine(ctx, circle(end + sign * 11, 32, 9.8, start, finish, 20), chalk, 2.6);
    }

    drawGoal(ctx, x, impact) {
      const sign = x === 0 ? -1 : 1;
      const back = x + sign * 5.2;
      const { goalTop: a, goalBottom: b, bar: h } = PITCH;
      const sag = (y, z) => {
        if (!impact) return back;
        const ripple = Math.sin(impact.age * 17 - Math.abs(y - impact.y) * .36) * Math.exp(-impact.age * 3.1);
        return back + sign * (Math.sin((y - a) / (b - a) * Math.PI) * (0.25 + 0.75 * Math.sin(z / h * Math.PI))) * ripple * 5.3;
      };
      ground(ctx, [[x, a], [back, a], [back, b], [x, b]], '#132b39a8');
      ground(ctx, [[x, a, h], [back, a, h], [back, b, h], [x, b, h]], '#e0f5d633');
      ground(ctx, [[back, a], [back, a, h], [back, b, h], [back, b]], '#7ca6a53d');
      for (let d = a; d <= b + .01; d += 1.5) {
        fieldLine(ctx, [[x, d, h], [sag(d, h), d, h], [sag(d, h / 2), d, h / 2], [sag(d, 0), d, 0]], '#e1efdaaa', 1.05);
      }
      for (let j = 0; j <= 4; j++) {
        const t = j / 4;
        fieldLine(ctx, [[x + (back - x) * t, a, h], [x + (back - x) * t, b, h]], '#c8e0d88c', .75);
        const mesh = Array.from({ length: 10 }, (_, i) => {
          const y = a + (b - a) * i / 9;
          return [sag(y, h * t), y, h * t];
        });
        fieldLine(ctx, mesh, '#d6eaddbd', 1.0);
      }
      for (const y of [a, b]) {
        fieldLine(ctx, [[x, y], [back, y], [back, y, h], [x, y, h]], '#a9c3bb', 1.9);
        for (let j = 1; j <= 3; j++) {
          const t = j / 4;
          fieldLine(ctx, [[x, y, h * t], [back, y, h * t]], '#e7edce82', .75);
          fieldLine(ctx, [[x + (back - x) * t, y], [x + (back - x) * t, y, h]], '#deecd995', .75);
        }
      }
      fieldLine(ctx, [[x, a], [x, a, h], [x, b, h], [x, b]], '#263c46', 7);
      fieldLine(ctx, [[x, a], [x, a, h], [x, b, h], [x, b]], '#faf5de', 4.5);
    }

    drawFascia(ctx) {
      ground(ctx, [[-7, 66], [111, 66], [111, 67.1], [-7, 67.1]], '#304958');
      for (let i = 0; i < 15; i++) {
        const x = -6 + i * 7.85;
        const color = i % 4 === 0 ? '#d6e572' : i % 4 === 2 ? '#67bcc2' : '#5a737c';
        ground(ctx, [[x, 65.8, 1.6], [x + 7.3, 65.8, 1.6], [x + 7.3, 65.8, 0], [x, 65.8, 0]], color);
      }
      for (let row = 0; row < 3; row++) {
        ctx.fillStyle = row % 2 ? '#3b5664' : '#2a4659';
        ctx.fillRect(0, 529 + row * 13, WIDTH, 12);
        ctx.fillStyle = '#162839';
        ctx.fillRect(0, 539 + row * 13, WIDTH, 4);
      }
      ctx.fillStyle = '#172f43';
      ctx.fillRect(512, 510, 176, 16);
      ctx.font = '800 12px Bahnschrift, Arial';
      ctx.fillStyle = '#d3dbba';
      ctx.textAlign = 'center';
      ctx.fillText('B A Y L I N E   F I V E', 600, 522);
    }

  }

  const WIDTH = 1200;
  const HEIGHT = 568;
  const TAU = Math.PI * 2;
  const HORIZON = 175;
  const PITCH_HEIGHT = 334;

  function project(x, y, z = 0) {
    const depth = y / 64;
    const scale = 1 / (1.66 - 0.66 * depth);
    return { x: 600 + (x - 52) * 9.95 * scale, y: HORIZON + (PITCH_HEIGHT * depth - 6.9 * z) * scale, scale };
  }

  function polygon(ctx, points, fill) {
    ctx.beginPath();
    points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
  }

  function ground(ctx, points, fill) {
    polygon(ctx, points.map(([x, y, z]) => project(x, y, z)), fill);
  }

  function line(ctx, points, color, width = 1) {
    ctx.beginPath();
    points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function fieldLine(ctx, points, color, width) {
    line(ctx, points.map(([x, y, z]) => project(x, y, z)), color, width);
  }

  const circle = (x, y, r, from = 0, to = TAU, steps = 36) => Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + (to - from) * i / steps;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });

  function ellipse(ctx, x, y, w, h, fill, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, angle, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function seeded(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  Object.assign(window.Bayline, { Pitch, drawPitchAndGoals, pitchArt: { WIDTH, HEIGHT, TAU, project, polygon, ground, line, ellipse, seeded } });
})();

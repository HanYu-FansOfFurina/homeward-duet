(() => {
  const { palettes, perfectWindow } = window.Echoes;
  const WIDTH = 640;
  const HEIGHT = 360;
  const FLOOR = 277;
  const backgrounds = new Map();
  const reflection = document.createElement("canvas");
  reflection.width = WIDTH;
  reflection.height = 144;
  const MINT = "#b3fbd7";
  const LILAC = "#e7b7fa";
  const GOLD = "#ffe59d";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function rect(ctx, x, y, width, height, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(Math.round(x), Math.round(y), width, height);
  }

  function ridge(ctx, rand, color, y, sway, spacing) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, ctx.canvas.height);
    for (let x = -3; x <= ctx.canvas.width + spacing; x += spacing) {
      ctx.lineTo(x, Math.round(y + (rand() - 0.65) * sway));
    }
    ctx.lineTo(ctx.canvas.width, ctx.canvas.height);
    ctx.closePath();
    ctx.fill();
  }

  function tree(ctx, x, y, height, color, seed) {
    const rand = random(seed);
    const trunk = Math.max(1, Math.round(height / 14));
    rect(ctx, x - trunk / 2, y - height * 0.8, trunk, height * 0.8, color);
    for (let row = 0; row < height * 0.79; row += 1) {
      const stagger = (row % Math.max(3, Math.floor(height / 6))) * 0.66;
      const width = Math.max(1, Math.round(row * 0.22 + stagger + rand() * 2));
      rect(ctx, x - width, y - height + row, width * 2 + 1, 1, color);
    }
  }

  const horizon = {
    plain: "#f5c88b", lake: "#97b6f2", desert: "#ffb869", fire: "#ff884e",
    forest: "#77c5af", shadow: "#d18bb5", dawn: "#ffe296",
  };

  // Use overlapping scalloped cloud tops, with broken strips of backlight.
  function cloudBank(ctx, rand, x, y, size, shade, light) {
    ctx.save();
    const tops = new Uint8Array(Math.ceil(size * 5));
    for (let n = 0; n < 7; n++) {
      const cx = size + n * size * 0.5;
      const h = size * (0.18 + rand() * 0.46) * (1 - Math.abs(3 - n) * 0.16);
      const r = size * (0.35 + rand() * 0.4);
      for (let k = Math.ceil(cx - r); k < cx + r; k++) {
        tops[k] = Math.max(tops[k], Math.round(h * Math.sqrt(1 - ((k - cx) / r) ** 2)));
      }
    }
    for (let k = 0; k < tops.length; k++) {
      if (!tops[k]) continue;
      ctx.globalAlpha = 0.46;
      rect(ctx, x - size + k, y - tops[k], 1, tops[k], shade);
      ctx.globalAlpha = tops[k + 1] < tops[k] ? 0.48 : 0.16;
      rect(ctx, x - size + k, y - tops[k], 1, 1, light);
    }
    for (let i = 0; i < 12; i++) {
      ctx.globalAlpha = rand() * 0.4;
      rect(ctx, x + (rand() * 4 - 1) * size, y + rand() * 5, rand() * size + 4, 1, light);
    }
    ctx.restore();
  }

  function background(theme) {
    if (backgrounds.has(theme)) return backgrounds.get(theme);
    const art = document.createElement("canvas");
    art.width = 320;
    art.height = 180;
    let ctx = art.getContext("2d");
    const p = palettes[theme];
    const rand = random(theme.charCodeAt(0) * 41);
    const sky = ctx.createLinearGradient(0, 0, 0, 180);
    sky.addColorStop(0, p.sky);
    sky.addColorStop(0.38, p.air);
    sky.addColorStop(0.63, horizon[theme]);
    sky.addColorStop(1, p.near);
    rect(ctx, 0, 0, 320, 180, sky);

    for (let i = 0; i < 170; i += 1) {
      const x = rand() * 320;
      const y = 5 + rand() * 130;
      ctx.globalAlpha = 0.08 + rand() * 0.32;
      rect(ctx, x, y, rand() > 0.88 ? 2 : 1, 1, p.light);
    }
    ctx.globalAlpha = 1;
    const moonX = theme === "shadow" ? 87 : 232;
    const moonY = theme === "forest" || theme === "shadow" ? 44 : 55;
    const moonR = theme === "desert" ? 25 : 17;
    const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, moonR * 4);
    halo.addColorStop(0, p.light + "95");
    halo.addColorStop(1, p.light + "00");
    rect(ctx, 0, 0, 320, 180, halo);
    ctx.fillStyle = p.light;
    for (let y = -moonR; y <= moonR; y += 1) {
      const width = Math.floor(Math.sqrt(moonR ** 2 - y ** 2));
      rect(ctx, moonX - width, moonY + y, width * 2 + 1, 1, p.light);
    }
    const skyRand = random(114 + theme.length + theme.charCodeAt(0) * 37);
    for (let i = 0; i < 14; i++) {
      const x = skyRand() * 320, y = 8 + skyRand() * 59;
      if (Math.abs(x - moonX) < 30) continue;
      rect(ctx, x - 1, y, 3, 1, p.light + "91");
      rect(ctx, x, y - 1, 1, 3, p.light + "91");
    }
    for (let i = 0; i < 9; i++) {
      rect(ctx, moonX - moonR + skyRand() * 25, moonY + 3 + skyRand() * 15, 9 + skyRand() * 19, 1, p.air + "68");
    }
    // Paint each depth once. Extra width covers a full chapter's camera travel.
    const layers = [{ art, depth: 0 }];
    function layer(depth) {
      const tile = document.createElement("canvas");
      tile.width = 352 + Math.ceil(1024 * depth);
      tile.height = 190 + Math.ceil(165 * depth);
      layers.push({ art: tile, depth });
      return tile.getContext("2d");
    }
    ctx = layer(0.085);
    for (let i = 0; i < 6; i++) {
      cloudBank(ctx, skyRand, i * 77 - 20, 46 + skyRand() * 42, 15 + skyRand() * 19, p.far, p.light);
    }
    for (let n = 0; n < 17; n++) {
      const x = rand() * ctx.canvas.width;
      const y = 28 + rand() * 76;
      ctx.globalAlpha = 0.13;
      for (let i = 0; i < 5; i++) rect(ctx, x + rand() * 32, y - i, 10 + rand() * 24, 1, p.light);
    }
    ctx.globalAlpha = 1;
    ridge(ctx, rand, p.far, 104, 48, theme === "desert" ? 52 : 26);
    const haze = ctx.createLinearGradient(0, 76, 0, 132);
    haze.addColorStop(0, horizon[theme] + "00");
    haze.addColorStop(1, horizon[theme] + "ba");
    rect(ctx, 0, 76, ctx.canvas.width, ctx.canvas.height - 76, haze);
    if (theme === "plain" || theme === "dawn") {
      for (const [x, y] of [[94,86],[159,98],[324,74],[372,88]]) {
        for (let i = 0; i < 72; i++) rect(ctx, x - 3 - Math.floor(i / 10), y + i, 7 + 2 * Math.floor(i / 10), 1, p.far);
        rect(ctx, x + 1, y + 3, 2, 3, p.light);
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(0.46 + i * Math.PI / 2);
          rect(ctx, 0, 0, 18, 1, p.far);
          rect(ctx, 6, -3, 12, 3, p.far);
          ctx.restore();
        }
      }
    }
    ctx = layer(0.21);
    ridge(ctx, rand, p.mid, 130, 28, 18);
    if (theme === "lake") {
      for (let x = 16; x < ctx.canvas.width; x += 89) {
        for (let i = 0; i < 7; i++) tree(ctx, x + i * 5, 123, 12 + rand() * 17, p.mid, x + i);
      }
      rect(ctx, 0, 122, ctx.canvas.width, 100, p.mid);
      for (let i = 0; i < 360; i++) {
        ctx.globalAlpha = rand() * 0.28;
        rect(ctx, rand() * ctx.canvas.width, 123 + rand() * 84, 2 + rand() * 16, 1, p.light);
      }
    } else if (theme === "fire") {
      for (let x = 90; x < ctx.canvas.width; x += 213) {
        const summit = 69 + Math.round(rand() * 34);
        const rim = 10 + Math.floor(rand() * 19);
        for (let i = 0; i < 178 - summit; i++) {
          const slope = Math.round(i * (0.69 + i / 142) + Math.sin(i * 0.27) * 1.6);
          rect(ctx, x - slope, summit + i, rim + 2 * slope, 1, p.near);
          if (i < 49) {
            const vein = x + rim * 0.7 + i * 0.63 + Math.sin(i * 0.31 + x) * 4;
            rect(ctx, vein, summit + i, i < 12 ? 4 : 2, 1, p.rim);
            if (i > 16) rect(ctx, x + 12 - i * 0.77 + Math.sin(i * 0.44), summit + i, 2, 1, p.mid);
          }
        }
        rect(ctx, x, summit - 1, rim, 2, p.spark);
        for (let j = 0; j < 18; j++) {
          ctx.globalAlpha = 0.36 - j * 0.017;
          rect(ctx, x + j + rand() * 7, summit - 3 - j, rim + rand() * 8, 2, p.rim);
        }
        ctx.globalAlpha = 1;
      }
    } else if (theme === "desert") {
      for (let x = 42; x < ctx.canvas.width; x += 116) {
        for (let i = 0; i < 3; i++) {
          const y = 86 + Math.round(rand() * 26);
          const left = x + i * 16;
          rect(ctx, left, y, 9, 145 - y, p.mid);
          rect(ctx, left - 2, y, 13, 4, p.mid);
          rect(ctx, left + 1, y + 5, 2, 23, p.far);
        }
      }
    } else {
      for (let x = 0; x < ctx.canvas.width + 20; x += 7) {
        tree(ctx, x, 151, 23 + rand() * 47, p.mid, x + 6);
      }
    }
    ctx.globalAlpha = 1;
    const mist = ctx.createLinearGradient(0, 107, 0, 166);
    mist.addColorStop(0, p.air + "00");
    mist.addColorStop(1, p.air + (theme === "lake" ? "21" : "64"));
    rect(ctx, 0, 107, ctx.canvas.width, ctx.canvas.height - 107, mist);
    ctx = layer(0.42);
    if (theme === "lake" || theme === "desert" || theme === "fire") {
      ridge(ctx, rand, p.near, theme === "lake" ? 178 : 160, 29, 41);
    } else {
      const tall = theme === "forest" || theme === "shadow";
      for (let x = 2; x < ctx.canvas.width + 30; x += 14) {
        const height = 28 + rand() * 32 + (tall ? 31 : 0) + 45 * Math.max(0, Math.cos(x * 0.038));
        tree(ctx, x, 179, height, p.near, x + 46);
      }
      ridge(ctx, rand, p.near, 160, 16, 9);
    }
    for (let i = 0; i < 76; i++) {
      ctx.globalAlpha = 0.05 + rand() * 0.09;
      rect(ctx, rand() * ctx.canvas.width, 118 + rand() * 74, 8 + rand() * 40, 1, p.light);
    }
    ctx.globalAlpha = 1;
    const shafts = document.createElement("canvas");
    shafts.width = 320;
    shafts.height = 180;
    ctx = shafts.getContext("2d");
    const rays = ctx.createLinearGradient(0, moonY, 0, 169);
    rays.addColorStop(0, p.light + "04");
    rays.addColorStop(0.38, p.light + "20");
    rays.addColorStop(1, p.light + "00");
    for (const [offset,width] of [[-46,6],[-27,38],[18,3],[32,13],[70,20]]) {
      ctx.fillStyle = rays;
      const base = moonX + offset;
      const shift = theme === "shadow" ? 98 : -87;
      ctx.beginPath();
      ctx.moveTo(base, moonY);
      ctx.lineTo(base + width * 0.35, moonY);
      ctx.lineTo(base + shift + width, 170);
      ctx.lineTo(base + shift, 170);
      ctx.fill();
    }
    const shade = ctx.createRadialGradient(160, 78, 74, 160, 78, 195);
    shade.addColorStop(0, "#07142700");
    shade.addColorStop(1, "#06122b73");
    rect(ctx, 0, 0, 320, 180, shade);
    layers.push({art: shafts, depth: 0});
    backgrounds.set(theme, layers);
    return layers;
  }

  function scenery(ctx, theme, state, playing) {
    const palette = palettes[theme];
    const moving = playing && !reducedMotion.matches;
    const x = moving ? state.cameraX + state.view.drift : 0;
    const y = moving ? state.cameraY : 0;
    for (const { art, depth } of background(theme)) {
      const sx = depth ? Math.max(0, Math.min(art.width - 320, Math.round(12 + x * depth / 2))) : 0;
      const sy = Math.min(art.height - 180, Math.round(y * depth * 0.19));
      ctx.drawImage(art, sx, sy, 320, 180, 0, 0, WIDTH, HEIGHT);
      if (theme === "lake" && depth === 0.21) {
        const water = 244 - sy * 2;
        reflection.getContext("2d").drawImage(ctx.canvas, 0, 144 - water);
        ctx.save();
        const drift = reducedMotion.matches ? 0 : state.visualTime * 2.5;
        for (let row = 0; row < 72; row += 2) {
          const shift = Math.round(Math.sin(row * 1.2 + drift) * (2 + row / 10));
          ctx.globalAlpha = 0.54 * (1 - row / 72);
          ctx.drawImage(reflection, 0, 140 - row * 2, WIDTH, 4, shift, water + row, WIDTH, 2);
        }
        ctx.restore();
      }
    }
    const time = reducedMotion.matches ? 0 : state.visualTime;
    ctx.save();
    if (theme === "lake") {
      for (let i = 0; i < 26; i++) {
        const sway = Math.sin(time * 1.8 + i * 7) * (6 + i);
        ctx.globalAlpha = 0.34 - i * 0.011;
        rect(ctx, 450 + sway, 246 - y * 0.08 + i * 4, 9 + i * 0.7, 2, palette.light);
      }
    } else if (theme === "plain" || theme === "dawn") {
      ctx.globalAlpha = 0.84;
      for (let i = 0; i < 5; i++) {
        const px = (time * 8 + 912 - x * 0.08) % 760 - 45 + i * 16;
        const py = 81 + Math.abs(i - 3) * 6 - y * 0.03 + 3 * Math.sin(time + i);
        const flap = Math.round(Math.sin(time * 4 + i) * 2);
        rect(ctx, px, py, 3, 2, palette.near);
        for (const side of [-1, 1]) rect(ctx, px + side * 3, py + flap, 3, 1, palette.near);
      }
    } else {
      const ember = theme === "fire";
      const sand = theme === "desert";
      for (let i = 0; i < 28; i++) {
        const px = (i * 173 + 1280 + time * (sand ? 42 : 5) - x * 0.33) % WIDTH;
        const py = 326 - (time * (ember ? 34 : 4) + i * 71 + y * 0.18) % 226;
        ctx.globalAlpha = 0.28 + 0.23 * Math.sin(i * 3 + time * 2);
        rect(ctx, px, py, sand ? 12 : 2, ember ? 4 : 2, palette.spark);
        if (!sand) fillCircle(ctx, px + 1, py + 1, 5, palette.spark + "38");
      }
    }
    ctx.restore();
  }

  function dust(ctx, palette, time) {
    const rand = random(205);
    for (let i = 0; i < 42; i += 1) {
      const x = (rand() * WIDTH + time * (3 + rand() * 9)) % WIDTH;
      const y = 63 + rand() * 239 + Math.sin(time * 0.8 + i) * 8;
      const size = rand() > 0.93 ? 3 : 2;
      ctx.globalAlpha = 0.13 + 0.58 * (Math.sin(time * 1.8 + i * 14.4) * 0.5 + 0.5);
      rect(ctx, x, y, size, size, palette.spark);
    }
    ctx.globalAlpha = 1;
  }

  function ground(ctx, x, y, width, height, palette, seed) {
    rect(ctx, x, y, width, height, palette.ground);
    rect(ctx, x, y, width, 2, palette.rim);
    rect(ctx, x, y + 3, width, height > 20 ? 6 : 2, palette.near);
    const rand = random(seed);
    if (height >= 18) {
      // Irregular cut stones under a continuous, collision-aligned lip.
      const block = palette === palettes.desert ? 24 : palette === palettes.fire ? 11 : 17;
      for (let row = 7; row < height - 4; row += 10) {
        for (let col = 0; col < width - 3;) {
          const w = Math.min(width - col, 6 + Math.floor(rand() * block));
          const h = Math.min(height - row, 7 + Math.floor(rand() * 4));
          rect(ctx, x + col, y + row, w - 1, h - 1, rand() > 0.36 ? palette.near + "6c" : "#060e2260");
          rect(ctx, x + col + 1, y + row, w - 3, 1, palette.far + "69");
          col += w;
        }
      }
      rect(ctx, x, y + height - 3, width, 3, "#050c1c60");
    }
    for (let i = 0; i < width * 0.7; i += 1) {
      const sx = Math.floor(rand() * width);
      const sy = rand() * (height - 4);
      ctx.globalAlpha = sy > 15 ? 0.09 : 0.29;
      rect(ctx, x + sx, y + 4 + sy, Math.min(width - sx, 2 + rand() * 5), 2, i % 4 ? palette.far : palette.rim);
    }
    ctx.globalAlpha = 1;
    if (height >= 12) {
      for (let i = 3; i < width - 7; i += Math.floor(7 + rand() * 14)) {
        const w = Math.floor(3 + rand() * 5);
        rect(ctx, x + i, y + 2, w, 2, palette.rim + "90");
        rect(ctx, x + i + 1, y + 4, 2, 1 + Math.floor(rand() * 4), palette.rim + "59");
      }
    }
  }

  function grass(ctx, a, b, y, p, seed) {
    const rand = random(seed);
    if (p === palettes.desert || p === palettes.fire) {
      for (let x = a + 5; x < b - 6; x += 8 + rand() * 19) {
        const h = Math.ceil(rand() * 5);
        rect(ctx, x, y - h, 6, h, p.near);
        rect(ctx, x + 2, y - h - 1, 4, 2, p.rim);
        if (p === palettes.fire) {
          rect(ctx, x - 2, y + 4, 6, 2, "#f67452");
          rect(ctx, x + 3, y + 6, 2, 3, "#ac4542");
        } else rect(ctx, x - 4, y - 2, 6, 2, p.far);
      }
      return;
    }
    for (let x = a + 4; x < b - 4; x += 6 + rand() * 12) {
      const h = Math.floor(3 + rand() * 8);
      rect(ctx, x - 3, y - 3, 8, 3, p.far);
      rect(ctx, x - 4, y - 5, 3, 3, p.rim);
      rect(ctx, x, y - h, 2, h + 1, p.rim);
      rect(ctx, x + 2, y - h + 3, 2, h - 2, p.far);
      if (p === palettes.lake) {
        rect(ctx, x, y - h - 3, 2, 5, "#a0cde2");
        rect(ctx, x + 3, y - h, 1, h, p.rim);
      } else if (rand() > 0.57) {
        rect(ctx, x - 1, y - h, 5, 2, p.spark);
        rect(ctx, x, y - h - 2, 2, 3, rand() > 0.5 ? GOLD : "#ffb9ac");
      }
    }
  }

  function ring(ctx, x, y, radius, color, diamond = false, weight = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.beginPath();
    if (diamond) {
      ctx.moveTo(x, y - radius);
      ctx.lineTo(x + radius, y);
      ctx.lineTo(x, y + radius);
      ctx.lineTo(x - radius, y);
      ctx.closePath();
    } else {
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  const lightMaps = new Map();
  function glow(ctx, x, y, radius, hue, alpha, height = radius) {
    if (!lightMaps.has(hue)) {
      const tile = document.createElement("canvas");
      tile.width = tile.height = 96;
      const brush = tile.getContext("2d");
      const light = brush.createRadialGradient(48, 48, 0, 48, 48, 48);
      light.addColorStop(0, hue);
      light.addColorStop(0.32, hue + "70");
      light.addColorStop(1, hue + "00");
      rect(brush, 0, 0, 96, 96, light);
      lightMaps.set(hue, tile);
    }
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(lightMaps.get(hue), Math.round(x - radius), Math.round(y - height), radius * 2, height * 2);
    ctx.restore();
  }

  function portal(ctx, x, y, p, time, size = 1, lit = true) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(size, size);
    if (lit) {
      glow(ctx, 0, -27, 72, MINT, 0.45);
      glow(ctx, 0, -1, 51, LILAC, 0.6, 10);
      for (let i = 0; i < 12; i++) {
        const phase = (i * 0.38 + (reducedMotion.matches ? 0 : time * 0.42)) % 1;
        rect(ctx, Math.sin(i * 55) * 20, -phase * 49, 2, 2, i % 2 ? MINT : LILAC);
      }
    }
    for (let i = 3; i >= 0; i -= 1) {
      ctx.globalAlpha = lit ? 0.07 + (3 - i) * 0.075 : 0.06;
      ring(ctx, 0, -27, 24 + i * 6, p.spark, false, 2);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 13; i += 1) {
      const angle = Math.PI + i * Math.PI / 12;
      rect(ctx, Math.cos(angle) * 28 - 3, -27 + Math.sin(angle) * 28 - 3, 7, 7, p.near);
      rect(ctx, Math.cos(angle) * 28 - 1, -27 + Math.sin(angle) * 28 - 3, 4, 2, p.rim);
    }
    rect(ctx, -30, -27, 7, 26, p.mid);
    rect(ctx, 23, -27, 7, 26, p.mid);
    rect(ctx, -35, -3, 70, 3, p.rim);
    for (const side of [-1, 1]) {
      rect(ctx, side * 27 - 2, -28, 3, 23, lit ? MINT : p.rim);
      rect(ctx, side * 27 - 5, -28, 10, 5, p.near);
      rect(ctx, side * 27 - 4, -27, 8, 2, lit ? GOLD : p.rim);
    }
    ring(ctx, 0, -55, 6, lit ? GOLD : p.rim, true, 2);
    if (lit) {
      ctx.globalAlpha = 0.65 + Math.sin(time * 3) * 0.18;
      ring(ctx, -7, -27, 13, MINT, false, 1.5);
      ring(ctx, 7, -27, 13, LILAC, true, 1.5);
    }
    ctx.restore();
  }

  const idlePose = { stride: 0, pace: 0, tilt: 0, stretch: 0, air: 0, trail: 0, takeoff: 0 };

  // Rear foot, front foot, rear hand, front hand. All key poses pivot about the feet.
  const limbPoses = {
    idle:   [-5, 0, 4, 0, -6,-9, 7,-9],
    brake:  [-8, 0, 8, 0, -9,-13, 9,-8],
    land:   [-7, 0, 6, 0, -9,-8, 9,-8],
    rise:   [-7,-1, 6,-6, -9,-8, 8,-17],
    kick:   [-10,-4, 5,-7, -9,-11, 9,-16],
    double: [-9,-4, 8,-3, -13,-16, 13,-16],
    apex:   [-7,-2, 6,-3, -11,-12, 11,-13],
    fall:   [-5,-4, 5,-1, -9,-16, 10,-15],
    dash:   [-13,-5, -6,-3, -11,-10, 13,-11],
    glide:  [-7,-4, 4,-1, -12,-14, 12,-14],
    tether: [-4, 0, 4,-3, -7,-22, 7,-22],
  };

  function sprite(ctx, x, y, facing, time, pose = idlePose, shade = false) {
    const state = pose.state ?? "idle";
    const phase = pose.stride * Math.PI * 2;
    const swing = Math.sin(phase);
    const dash = state === "dash";
    const gliding = state === "glide";
    const running = state === "run";
    const breathing = Math.sin(time * 3.2);
    const bob = running ? Math.abs(swing) * 2 : state === "idle" ? breathing * 0.85 : 0;
    const crouch = state === "land" ? Math.round(3 * pose.impact * pose.landing / 0.19) : dash ? 2 : 0;
    let [bx, by, fx, fy, lx, ly, rx, ry] = limbPoses[state] ?? limbPoses.idle;
    if (running) {
      const lift = Math.cos(phase);
      bx -= swing * 5; fx += swing * 5;
      by -= Math.max(0, -lift) * 6; fy -= Math.max(0, lift) * 6;
      lx += swing * 4; rx -= swing * 5;
      ly -= Math.max(0, swing) * 4; ry -= Math.max(0, -swing) * 4;
    } else if (state === "climb") {
      bx = 1; fx = 4; by = -4 + swing * 4; fy = -4 - swing * 4;
      lx = 5; rx = 6; ly = -16 - swing * 6; ry = -16 + swing * 6;
    }
    const lit = shade ? "#fff1ff" : "#fffde5";
    const cloth = shade ? "#dfb1ff" : "#ffeaba";
    const coat = shade ? "#b58bdf" : "#82dec0";
    const hem = shade ? "#67428d" : "#287568";
    const ink = shade ? "#281c42" : "#142f39";
    const ribbon = pose.spent ? "#71929f" : shade ? "#c28df6" : "#45daba";
    const leaf = pose.usedJump ? "#928f88" : shade ? "#f7c1ff" : "#ffd16f";
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(facing, 1);
    if (pose.air < 0.85 && !dash) {
      ctx.save();
      ctx.globalAlpha *= 0.32 * (1 - pose.air);
      rect(ctx, -10, -1, 21, 3, "#081416");
      ctx.restore();
    }
    for (const [foot, height, color] of [[bx, by, cloth], [fx, fy, lit]]) {
      rect(ctx, foot * 0.65 - 2, height * 0.5 - 6, 4, 5, hem);
      rect(ctx, foot - 2, height - 4, 4, 3, ink);
      rect(ctx, foot - 2, height - 3, 5, 3, color);
    }
    ctx.translate(0, -6 - Math.round(bob) + crouch);
    const stretch = dash ? -0.15 : pose.stretch;
    const lean = dash ? 0.27 : state === "brake" ? -0.2 : pose.tilt * facing;
    ctx.transform(1 - stretch * 0.49, 0, -lean, 1 + stretch, 0, 0);
    // Segments follow velocity with progressively more lag toward the two loose ends.
    const length = dash ? 29 : gliding ? 25 : 13 + pose.pace * 9 + pose.air * 4;
    const wave = reducedMotion.matches ? 0 : Math.sin(time * 9 - phase * 0.4);
    for (let i = Math.ceil(length / 2); i >= 0; i--) {
      const t = i * 2 / length;
      const bend = (dash ? 0 : gliding ? -10 : 5 - pose.trail * 12 - pose.pace * 5) * t * t;
      const sy = -6 + bend + t * (wave * 2 + Math.sin(t * 6 - time * 9) * (dash ? 0.6 : 1.9));
      rect(ctx, -4 - i * 2, sy, 3, 4, ribbon);
      rect(ctx, -4 - i * 2, sy, 3, 1, pose.spent ? "#a5b9c7" : coat);
      if (t > 0.7) rect(ctx, -3 - i * 2, sy + 5 - t, 2, 2, hem);
    }
    rect(ctx, lx - 2, ly + 6, 4, 4, cloth);
    rect(ctx, -5, -8, 11, 8, coat);
    rect(ctx, -8, -4, 16, 5, ink);
    rect(ctx, -7, -4, 15, 4, hem);
    rect(ctx, -7, -4, 3, 3, coat);
    rect(ctx, -4, -2, 3, 2, leaf);
    rect(ctx, -5, -3, 9, 1, coat);
    rect(ctx, -6, -7, 14, 3, ribbon);
    rect(ctx, 3, -6, 3, 3, leaf);
    // Hood, inset visor and a hinged leaf that also communicates air-jump availability.
    rect(ctx, -9, -15, 19, 10, ink);
    rect(ctx, -7, -18, 15, 4, ink);
    rect(ctx, -4, -20, 9, 3, ink);
    rect(ctx, -8, -14, 17, 8, cloth);
    rect(ctx, -9, -11, 19, 5, cloth);
    rect(ctx, -6, -17, 13, 5, lit);
    rect(ctx, -3, -19, 7, 2, lit);
    rect(ctx, -6, -7, 14, 2, lit);
    rect(ctx, -8, -12, 3, 5, shade ? "#ab75ce" : "#deac79");
    rect(ctx, -6, -13, 2, 3, lit);
    rect(ctx, -6, -16, 12, 1, coat);
    rect(ctx, -1, -13, 10, 7, ink);
    rect(ctx, 1, -12, 10, 5, ink);
    const blink = state === "idle" && Math.sin(time * 1.36 + 2) > 0.995;
    const eyeY = state === "fall" ? -10 : state === "rise" ? -12 : -11;
    for (const eye of [2, 7]) rect(ctx, eye, eyeY, 2, blink || dash ? 1 : 3, shade ? "#ffd8fa" : "#96ffeb");
    if (!blink && !dash) {
      rect(ctx, 2, eyeY, 2, 1, lit);
      rect(ctx, 7, eyeY, 2, 1, lit);
    }
    const tip = dash ? 4 : Math.round(-pose.trail * 2 + wave + (state === "land" ? 3 : 0));
    rect(ctx, -3, -22, 3, 4, shade ? "#b485db" : "#e79852");
    rect(ctx, -8, -23 + tip / 2, 7, 3, leaf);
    rect(ctx, -11, -25 + tip, 5, 3, leaf);
    rect(ctx, -10, -22 + tip, 5, 1, pose.usedJump ? hem : "#c37e56");
    rect(ctx, 0, -23, 3, 2, ribbon);
    rect(ctx, 2, -25, 3, 3, coat);
    if (!pose.usedJump) rect(ctx, -10, -25 + tip, 3, 1, lit);
    if (pose.reach > 0 && !dash) {
      const reach = Math.sin(Math.PI * pose.reach / 0.21);
      rx = 8 + 7 * reach;
      ry = -10 - 5 * reach;
      rect(ctx, rx + 2, ry + 5, 2, 2, GOLD);
    }
    rect(ctx, (rx + 3) / 2 - 2, (ry + 2) / 2, 4, 4, hem);
    rect(ctx, rx - 2, ry + 5, 4, 4, lit);
    ctx.restore();
  }

  function rabbit(ctx, x, y, color, time) {
    const hop = Math.max(0, Math.sin(time * 4)) * 5;
    rect(ctx, x - 5, y - 5 - hop, 9, 5, color);
    rect(ctx, x, y - 8 - hop, 6, 6, color);
    rect(ctx, x, y - 13 - hop, 2, 6, color);
    rect(ctx, x + 4, y - 12 - hop, 2, 5, color);
    rect(ctx, x + 4, y - 6 - hop, 1, 1, "#203340");
  }

  function gateBadge(ctx, x, y, label, color = LILAC) {
    ctx.font = "bold 11px 'Microsoft YaHei', sans-serif";
    ctx.textAlign = "center";
    const width = Math.max(30, Math.ceil(ctx.measureText(label).width) + 12);
    rect(ctx, x - width / 2, y - 9, width, 18, "#162631");
    ctx.lineWidth = 1;
    ctx.strokeStyle = color;
    ctx.strokeRect(x - width / 2 + 0.5, y - 8.5, width - 1, 17);
    ctx.fillStyle = color;
    ctx.fillText(label, x, y + 4);
  }

  function rhythmCue(event, chartTime, chapter) {
    const innerRadius = 7;
    const maxRadius = 49;
    const remaining = event.time - chartTime;
    const lead = (chapter.visualLead ?? 1) * 60 / chapter.bpm;
    const outerRadius = Math.max(1.5, Math.min(maxRadius, innerRadius + remaining * (maxRadius - innerRadius) / lead));
    return { innerRadius, outerRadius, inPerfectWindow: Math.abs(remaining) <= perfectWindow(event.type, chapter.pursuit) };
  }

  function fillCircle(ctx, x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function halfCircle(ctx, x, y, radius, angle, color, width = 0) {
    ctx.beginPath();
    if (!width) ctx.moveTo(x, y);
    ctx.arc(x, y, radius, angle, angle + Math.PI);
    if (width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function drawCue(ctx, event, chartTime, chapter) {
    const { innerRadius, outerRadius, inPerfectWindow } = rhythmCue(event, chartTime, chapter);
    const x = event.x;
    const y = event.y - 56;
    const chord = event.type === "chord";
    const color = event.type === "travel" ? GOLD : event.type === "interact" ? LILAC : MINT;
    fillCircle(ctx, x, y, innerRadius + 4, "#111c2aee");
    ring(ctx, x, y, outerRadius, "#111c2ab8", false, 4.5);
    const weight = inPerfectWindow ? 3.2 : 2.3;
    if (chord) {
      for (const [side, action, hue] of [[Math.PI / 2, "jump", MINT], [-Math.PI / 2, "interact", LILAC]]) {
        halfCircle(ctx, x, y, innerRadius, side, hue, 1.5);
        halfCircle(ctx, x, y, outerRadius, side, hue, weight);
        halfCircle(ctx, x, y, event.pressed[action] ? 5.2 : 2.4, side, hue);
      }
    } else {
      ring(ctx, x, y, innerRadius, color, false, 1.5);
      ring(ctx, x, y, outerRadius, color, false, weight);
      fillCircle(ctx, x, y, 2.4, color);
    }
  }

  function perfectBurst(ctx, feedback, age) {
    const duration = 0.52;
    if (age >= duration) return;
    const { x, y, seed, action } = feedback;
    const fade = 1 - age / duration;
    ctx.save();
    ctx.globalAlpha = fade * 0.48;
    ring(ctx, x, y, 10 + 92 * age, GOLD, false, 1.7);
    if (age < 0.23) {
      ctx.globalAlpha = (1 - age / 0.23) * 0.62;
      ring(ctx, x, y, 6 + 68 * age, "#fff9da", false, 2.5);
    }
    const rand = random(seed + 199);
    const count = reducedMotion.matches ? 12 : 28;
    for (let index = 0; index < count; index += 1) {
      const angle = (index + rand()) / count * 2 * Math.PI;
      const speed = 45 + 91 * rand();
      const size = 1 + Math.floor(rand() * 3);
      const distance = 7 + speed * age * (1 - 0.65 * age);
      const px = x + Math.cos(angle) * distance;
      const py = y + Math.sin(angle) * distance + 43 * age * age;
      const accent = action === "interact" || (action === "chord" && index % 2 === 1) ? LILAC : MINT;
      ctx.globalAlpha = fade * (0.58 + rand() * 0.42);
      rect(ctx, px, py, size, size, index % 3 === 0 ? accent : GOLD);
      if (index % 5 === 0) rect(ctx, px - Math.cos(angle) * 3, py - Math.sin(angle) * 3, 1, 1, "#fff9da");
    }
    ctx.restore();
  }

  function shakeScene(ctx, feedback, age) {
    if (reducedMotion.matches || feedback.judgment !== "perfect" || age >= 0.14) return false;
    const strength = 2.8 * (1 - age / 0.14) ** 2;
    ctx.translate(
      Math.round(Math.cos(age * 152) * strength),
      Math.round(Math.sin(age * 187) * strength * 0.64),
    );
    return true;
  }

  function terrain(ctx, segments, props, p) {
    segments.forEach(([a, b], index) => {
      ground(ctx, a, FLOOR, b - a, HEIGHT - FLOOR, p, 24 + index * 191);
      grass(ctx, a, b, FLOOR, p, 124 + index * 171);
    });
    props.forEach(([x, y, w], index) => ground(ctx, x, y, w, 13, p, 81 + index));
  }

  function spikes(ctx, [x, y, w, h, face = "up"]) {
    const sideways = face === "left" || face === "right";
    const span = sideways ? h : w;
    const count = Math.max(1, Math.round(span / 10));
    const step = span / count;
    const depth = sideways ? w : h;
    ctx.save();
    if (sideways) {
      ctx.translate(face === "right" ? x : x + w, y);
      ctx.rotate(face === "right" ? Math.PI / 2 : -Math.PI / 2);
      if (face === "left") ctx.translate(-h, 0);
    } else {
      ctx.translate(x, face === "down" ? y : y + h);
      if (face === "down") ctx.scale(1, -1);
    }
    rect(ctx, 0, -3, span, 3, "#a05077");
    for (let i = 0; i < count; i += 1) {
      const a = i * step;
      const height = depth - (i % 3) * 1.5;
      ctx.fillStyle = "#873858";
      ctx.beginPath();
      ctx.moveTo(a, -2);
      ctx.lineTo(a + step * 0.56, -height);
      ctx.lineTo(a + step, -2);
      ctx.fill();
      ctx.strokeStyle = "#ffc6bc";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a + 1, -2);
      ctx.lineTo(a + step * 0.56, -height);
      ctx.lineTo(a + step * 0.79, -height * 0.49);
      ctx.stroke();
    }
    ctx.restore();
  }

  function fallingShards(ctx, x, y, w, age, stone = "#c6808d", edge = "#ffb6aa") {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 0.88 - age * 1.55);
    for (let offset = 0; offset + 4 < w; offset += 9) {
      const shardX = x + offset + (offset - w / 2) * age * 0.45;
      const shardY = y + 400 * age * age + (offset % 4) * age * 13;
      rect(ctx, shardX, shardY, 6, 8, stone);
      rect(ctx, shardX, shardY - 2, 5, 2, edge);
    }
    ctx.restore();
  }

  function roomLight(ctx, state, nextIndex) {
    const { player, devices, chapter, cameraX, cameraY, room } = state;
    const time = reducedMotion.matches ? 0 : state.visualTime;
    const beat = chapter.bpm ? state.chartTime * chapter.bpm / 60 : null;
    const pulse = beat !== null && !reducedMotion.matches
      ? 0.42 + 0.17 * Math.exp(-(beat % 1) * 5) : 0.46 + Math.sin(time * 3) * 0.09;
    for (const d of devices) {
      if (d.x < cameraX - 80 || d.x > cameraX + WIDTH + 80) continue;
      const active = d.kind === "relay" || d.kind === "vent" ? d.until > state.visualTime : d.done;
      const hue = active ? MINT : d.kind === "relay" || d.kind === "lever" ? LILAC : GOLD;
      glow(ctx, d.x, d.y - 18, active ? 58 : 42, hue, pulse);
      glow(ctx, d.x, d.y, 31, hue, 0.42, 8);
    }
    if (room.note && !state.noteTaken && !state.noteCarried) glow(ctx, ...room.note, 32, GOLD, pulse);
    if (room.magnet) glow(ctx, ...room.magnet, 40, GOLD, pulse);
    const event = state.events[nextIndex];
    if (event && !state.failure && event.type !== "travel") {
      const hue = event.type === "interact" ? LILAC : MINT;
      if (event.beat - beat < 1.6) glow(ctx, event.x, event.y, 42, hue, pulse, 17);
    }
    if (state.failure) return;
    const light = chapter.mirror ? LILAC : MINT;
    const radiance = player.dash ? 0.54 : player.dashes ? 0.23 : 0.11;
    if (state.streak >= 3 && !reducedMotion.matches) {
      const harmony = state.streak >= 6 ? LILAC : GOLD;
      glow(ctx, player.x - player.facing * 15, player.y - 12, 28, harmony, pulse * 0.68);
    }
    glow(ctx, player.x, player.y - 13, player.dash ? 57 : 35, light, radiance);
    // Project a pool of light only onto the closest solid top below the spirit.
    let nearest;
    for (const [i, block] of room.blocks.entries()) {
      const [x, y, w] = block;
      if (i <= state.pursuit?.swept || state.crumbles.some(c => c.index === i && c.phase === "fallen")) continue;
      if (player.x < x || player.x > x + w || y < player.y - 1 || y - player.y > 62) continue;
      if (!nearest || nearest[1] > y) nearest = block;
    }
    if (nearest) {
      const [x,y,w,h] = nearest;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y - 3, w, h + 3);
      ctx.clip();
      glow(ctx, player.x, y, 38, light, (1 - (y - player.y) / 62) * 0.56, 13);
      ctx.restore();
    }
    if (chapter.theme === "lake") {
      const water = cameraY + 246 - cameraY * 0.08;
      if (player.y < water && water - player.y < 92) {
        ctx.save();
        ctx.globalAlpha = 0.33;
        for (let i = 0; i < 8; i++) {
          const x = player.x + Math.sin(time * 4 + i * 4.2) * 4;
          rect(ctx, x - 7, water + (water - player.y) * 0.45 + i * 3, 15 - i, 1, i < 4 ? MINT : GOLD);
        }
        ctx.restore();
      }
    }
  }

  function roomTerrain(ctx, state, p, time) {
    const { room, failure, crumbles, pursuit, chapter } = state;
    const beat = pursuit ? state.chartTime * chapter.bpm / 60 : 0;
    room.blocks.forEach(([x, y, w, h], index) => {
      if (x > state.cameraX + WIDTH + 35 || x + w < state.cameraX - 35
          || y > state.cameraY + HEIGHT + 20 || y + h < state.cameraY - 180) return;
      if (pursuit && index <= pursuit.swept) {
        const age = (beat - room.stops[index + 1].beat) * 60 / chapter.bpm;
        if (pursuit.phase !== "safe" && age >= 0 && age < 0.6) fallingShards(ctx, x, y, w, age);
        return;
      }
      if (failure?.collapse && index === failure.block) {
        fallingShards(ctx, x, y, w, time - failure.since);
        return;
      }
      const crumble = crumbles.find(platform => platform.index === index);
      if (crumble) {
        fragileRock(ctx, x, y, w, h, p, time, crumble);
        return;
      }
      ground(ctx, x, y, w, h, p, 41 + index * 124);
      grass(ctx, x, x + w, y, p, 149 + index * 200);
      if (pursuit?.phase === "running" && room.stops[index + 1]) {
        const remaining = room.stops[index + 1].beat - beat;
        if (remaining <= 0.88) {
          ctx.save();
          ctx.globalAlpha = 0.37 + (1 - remaining / 0.88) * 0.58;
          for (let offset = 3; offset < w - 6; offset += 13) {
            rect(ctx, x + offset, y, 8, 2, "#ffc9a5");
            rect(ctx, x + offset + 3, y + 2, 2, 4, "#e98780");
          }
          ctx.restore();
        }
      }
      if (h > 30) {
        rect(ctx, x + 1, y + 5, 3, Math.min(h - 5, 64), p.mid);
        rect(ctx, x + w - 3, y + 6, 2, Math.min(h - 6, 52), p.near);
      }
    });
    window.Echoes.Platform.activeHazards(room, pursuit?.swept).forEach(hazard => spikes(ctx, hazard));
    for (const [x, y, direction, slope = 0] of room.flags ?? []) {
      const block = pursuit ? room.blocks.findIndex(([left, top, width]) => y === top && x >= left && x < left + width) : -1;
      if (!pursuit || block > pursuit.swept) windFlag(ctx, x, y, direction, slope, time);
    }
    if (room.wind?.flag) {
      const [x, y] = room.wind.flag;
      windFlag(ctx, x, y, Math.sign(state.wind.force[0]), state.wind.changed ? -1 : 0, time);
    }
    if (room.climbFace != null) {
      const [x,y] = room.blocks[room.climbFace];
      const progress = reducedMotion.matches ? 0 : time * 2;
      const onWall = state.player.wall === 1 && Math.abs(state.player.x - x) < 9;
      for (let i = 0; i < 4; i++) {
        const top = y + 11 + i * 18;
        const highlight = onWall || Math.cos(progress * 3 + i * 1.2) > .28;
        rect(ctx,x,top,3,11,highlight ? GOLD : "#dd855d");
        rect(ctx,x+3,top,11,11,"#422c40");
        for (let step = 0; step < 4; step++) {
          const color = highlight ? "#fff5be" : "#ecaa6c";
          rect(ctx,x+7-step,top+2+step,2,3,color);
          rect(ctx,x+7+step,top+2+step,2,3,color);
        }
      }
      rect(ctx,x,y,18,2,GOLD);
    }
    if (room.magnet && chapter.region === 2) {
      sandCrystal(ctx,state);
    } else if (room.magnet) {
      const [x, y] = room.magnet;
      const pulse = Math.sin(time * 3.4);
      ring(ctx, x, y, 14 + pulse * 2, MINT, true, 1.5);
      ring(ctx, x, y, 7, GOLD, true, 2);
      fillCircle(ctx, x, y, 2, "#fff6c9");
    }
  }

  function sandCrystal(ctx, state) {
    const [x,y] = state.room.magnet;
    const {player:p} = state;
    const {TETHER_READY, TETHER_RELEASE} = window.Echoes.Platform;
    const ready = state.target?.kind === "magnet";
    const clock = reducedMotion.matches ? 0 : state.visualTime;
    ctx.save();
    if (ready) {
      const dx = p.x-x, dy = p.y-13-y;
      const length = Math.hypot(dx,dy);
      for (let d = 21 + 8 * (1 - clock * 3 % 1); d < length-12; d += 8) {
        const u = d/length;
        fillCircle(ctx,x+u*dx,y+u*dy,2.1,"#4a2a35");
        fillCircle(ctx,x+u*dx,y+u*dy,1.35,GOLD);
      }
    }
    ctx.translate(x,y);
    const active = ready || p.tether;
    const ink = "#362938";
    glow(ctx,0,0,active ? 48 : 29,GOLD,active ? .84 : .43);
    for (let i=0; i<4; i++) {
      ctx.rotate(Math.PI/2);
      const d=15+Math.round(1.7*Math.sin(clock*4));
      rect(ctx,-1,-d-3,2,5,active ? "#ffffd4" : GOLD);
      rect(ctx,-2,-d,4,1,GOLD);
    }
    ctx.beginPath();
    ctx.moveTo(0,-13);ctx.lineTo(9,0);ctx.lineTo(0,13);ctx.lineTo(-9,0);ctx.closePath();
    ctx.strokeStyle=ink; ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle="#ec813c";ctx.fill();
    ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(0,-13);ctx.lineTo(9,0);
    ctx.fillStyle=active ? "#fffbd0" : "#ffdf95";ctx.fill();
    ring(ctx,0,0,6,active ? MINT : GOLD,true,2);
    if (p.tether) {
      const age=p.tether.age;
      const fraction = age < TETHER_READY ? age/TETHER_READY :
        (TETHER_RELEASE-age)/(TETHER_RELEASE-TETHER_READY);
      ring(ctx,0,0,21,ink,false,4);
      ctx.strokeStyle = age<TETHER_READY ? GOLD : fraction<.25 ? "#ff967c" : MINT;
      ctx.lineWidth=2.7;
      ctx.beginPath();
      ctx.arc(0,0,21,-Math.PI/2,Math.PI*(2*fraction-.5));
      ctx.stroke();
    }
    ctx.restore();
  }

  function forestStorm(ctx, state) {
    const front = state.pursuit.front;
    if (!front) return;
    const t = reducedMotion.matches ? 0 : state.chartTime;
    ctx.save();
    ctx.translate(Math.round(front.x), Math.round(front.y));
    ctx.scale(state.room.direction, 1);
    const mist = ctx.createLinearGradient(-210, 0, 14, 0);
    mist.addColorStop(0, "#160f27e6");
    mist.addColorStop(.68, "#5114389e");
    mist.addColorStop(1, "#73133700");
    rect(ctx, -425, -360, 439, 720, mist);
    // The petals flow backwards from the damaging rim. No teeth in front of it.
    for (let i = 0; i < 11; i++) {
      const sign = i % 2 ? -1 : 1;
      const wave = Math.sin(t * 4.5 + i * 7.2);
      const tail = sign * (22 + i * 9 + 16 * wave);
      ctx.beginPath();
      ctx.moveTo(-6, sign * 8);
      ctx.bezierCurveTo(-74, sign * 49, -102 + wave * 32, tail - sign * 68, -188, tail);
      ctx.quadraticCurveTo(-240, tail + wave * 62, -370, tail * 1.5);
      ctx.bezierCurveTo(-185, tail * .6, -147, tail + wave * 46, -99, tail * .51);
      ctx.quadraticCurveTo(-37, sign * 5, -14, -sign * 9);
      ctx.fillStyle = ["#30162cd9", "#6f2040ad", "#27122de6"][i % 3];
      ctx.fill();
      ctx.strokeStyle = i % 3 ? "#e64a675c" : "#ff8f8182";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    glow(ctx, 0, 0, 56, "#fa4167", .66);
    fillCircle(ctx, 0, 0, front.radius, "#321330");
    ring(ctx, 0, 0, front.radius, "#ff827b", false, 2);
    for (let i = 0; i < 3; i++) {
      ctx.rotate(2 * Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(19, 0);
      ctx.quadraticCurveTo(6, 20, -5, -2);
      ctx.quadraticCurveTo(8, 10, 19, 0);
      ctx.fillStyle = i === 1 ? "#ffcf99" : "#fc657f";
      ctx.fill();
    }
    fillCircle(ctx, 0, 0, 4 + Math.sin(t * 14), "#ffeac0");
    for (let i = 0; i < 28; i++) {
      const s = (i * .618 + t * .77) % 1;
      rect(ctx, -17 - s * 188, Math.sin(9 * i + s * 6) * (19 + s * 85), 2 + i % 5, 2, i % 4 ? "#ff667a" : GOLD);
    }
    ctx.restore();
  }

  function riverLamp(ctx, x, y, lit, hue) {
    if (lit) glow(ctx, x, y, 31, hue, .75);
    rect(ctx, x - 6, y - 8, 12, 16, "#30223e");
    rect(ctx, x - 5, y - 6, 10, 12, lit ? hue : "#574268");
    rect(ctx, x - 7, y - 8, 14, 2, "#d7a868");
    rect(ctx, x - 7, y + 6, 14, 2, "#be855e");
    rect(ctx, x - 1, y + 8, 2, 4, "#f6b775");
    ring(ctx, x, y, 3, lit ? "#fffef1" : LILAC, true, 1.4);
  }

  function lightBridges(ctx, state, p) {
    for (const event of state.events) {
      if (!event.crossing || event.block <= state.pursuit.swept) continue;
      const { bank, deck } = event.crossing;
      const [x, y, width] = deck;
      if (x + width < state.cameraX - 100 || x > state.cameraX + WIDTH + 100) continue;
      ground(ctx, ...bank, p, event.block * 33);
      grass(ctx, bank[0], bank[0] + bank[2], y, p, event.block * 104);
      const lit = event.status !== "pending";
      const hue = state.chapter.mirror ? GOLD : LILAC;
      rect(ctx, event.x - 2, y - 25, 4, 25, "#553e55");
      riverLamp(ctx, event.x, y - 22, lit, lit ? GOLD : hue);
      for (const end of [x, x + width]) {
        rect(ctx, end - 3, y, 6, 12, "#594674");
        rect(ctx, end - 3, y, 6, 3, lit ? "#fffce0" : LILAC);
      }
      if (!lit) {
        for (let i = 5; i < width; i += 8) rect(ctx, x + i, y + 4, 3, 1, "#e2b6ff95");
        continue;
      }
      const age = state.visualTime - event.litAt;
      const pulse = reducedMotion.matches ? 0 : Math.max(0, 1 - age * 2);
      glow(ctx, x + width / 2, y, width, hue, .5 + pulse * .35, 32);
      rect(ctx, x, y, width, 9, "#594082");
      rect(ctx, x, y, width, 3, "#fffee1");
      rect(ctx, x, y + 8, width, 1, hue);
      for (let i = 0; i < width - 3; i += 6) {
        const u = event.direction > 0 ? i : width - i;
        rect(ctx, x + i, y + 3, 4, 4, i % 12 ? MINT : hue);
        rect(ctx, x + i, y + 10, 2, 3 + i % 8, "#dfb6ff97");
        if (pulse) rect(ctx, x + i, y - (1 - pulse) * (12 + u % 25), 2, 2, GOLD);
      }
      const guide = state.forest.guide;
      if (guide && age < .45) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - age / .45);
        ctx.strokeStyle = hue;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(guide.x, guide.y - 14);
        ctx.quadraticCurveTo(event.x, y - 47, x + width / 2, y);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function forestPartner(ctx, state) {
    const { chapter, forest, visualTime, feedback } = state;
    if (state.failure || !forest.guide || feedback?.type === "harmony") return;
    const { x, y, grounded } = forest.guide;
    const hue = chapter.mirror ? GOLD : LILAC;
    const direction = state.room.direction;
    ctx.save();
    for (const [i, point] of forest.trail.entries()) {
      if (i < 2) continue;
      ctx.globalAlpha = i < 9 ? .8 : .42;
      rect(ctx, point.x, point.y - 2, point.grounded ? 5 : 2, 2, hue);
    }
    ctx.globalAlpha = chapter.mirror ? .76 : .88;
    glow(ctx, x, y - 15, 30, hue, .74);
    const pose = { ...idlePose, state: grounded ? "run" : "apex", pace: 1, air: grounded ? 0 : 1, stride: visualTime * 4 };
    sprite(ctx, x, y, direction, visualTime, pose, !chapter.mirror);
    ctx.restore();
  }

  function riverFinale(ctx, state) {
    const [exit, floor] = state.room.exit;
    const age = state.forest.finaleAt === null ? -1 : state.visualTime - state.forest.finaleAt;
    const water = floor + 68;
    const ox = exit - 426;
    const t = reducedMotion.matches ? 0 : state.visualTime;
    if (ox > state.cameraX + WIDTH) return;
    ctx.save();
    const river = ctx.createLinearGradient(ox - 120, water, ox + 40, water);
    river.addColorStop(0, "#12384200");
    river.addColorStop(1, "#102e39e3");
    rect(ctx, ox - 120, water, 880, 200, river);
    for (let i = 0; i < 60; i++) {
      const x = ox - 52 + (i * 121 + t * 9) % 730;
      rect(ctx, x, water + (i * 37) % 110, 4 + i % 23, 1, "#81d6c635");
    }
    // A lantern per note of the seven-note melody, from the river to the gate.
    for (let i = 0; i < 7; i++) {
      const progress = Math.max(0, Math.min(1, (age - i * .21) / .7));
      const lift = reducedMotion.matches ? 0 : (1 - (1 - progress) ** 3) * (42 + i * 13);
      const x = ox + i * 51 + Math.sin(t + i) * 4;
      const y = water - 12 - lift + 2 * Math.cos(t * 2 + i);
      riverLamp(ctx, x, y, progress > 0, GOLD);
      if (!progress) continue;
      glow(ctx, x, water + 23, 15, "#ffb757", .48, 46);
      for (let k = 0; k < 13; k++) {
        const drift = Math.sin(t * 3 + k * 1.9 + i) * (2 + k * .42);
        rect(ctx, x + drift - 6, water + k * 4, 3 + (k * 9) % 13, 2, k < 5 ? "#ffd382c4" : "#ffba6069");
      }
    }
    if (age >= 0) {
      for (let i = 0; i < 56; i++) {
        const s = (t * .14 + i * .618) % 1;
        const x = ox + i * 53 % 610 + Math.cos(t + i) * 8;
        ctx.globalAlpha = Math.min(1, age) * Math.sin(s * Math.PI);
        rect(ctx, x, water - s * 214, 2 + i % 2, 2, i % 3 ? GOLD : MINT);
      }
    }
    ctx.restore();
  }

  function firstTree(ctx, state) {
    const time = reducedMotion.matches ? 3 : state.bloom;
    const grow = (delay, span) => 1 - (1 - Math.min(1, Math.max(0, (time - delay) / span))) ** 3;
    const x = 552, y = 268;
    glow(ctx, x, y - 29, 98, "#ffc557", .55 * grow(0, .5));
    // The trunk and each fork extend from the last branch, followed by leaf clusters.
    const branch = (x0, y0, x1, y1, w, amount) => {
      const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
      for (let i = 0; i < steps * amount; i++) {
        const px = x0 + (x1 - x0) * i / steps, py = y0 + (y1 - y0) * i / steps;
        rect(ctx, px - w / 2, py, w, 2, "#553948");
        rect(ctx, px - w / 2, py, Math.ceil(w * .4), 2, "#db9963");
      }
    };
    branch(x, y, x - 7, y - 48, 10, grow(.08, .67));
    branch(x - 7, y - 48, x + 8, y - 94, 7, grow(.58, .65));
    const rand = random(381);
    const crowns = [[-49,-72], [35,-65], [-25,-99], [34,-100], [4,-125]];
    for (const [i,[dx,dy]] of crowns.entries()) {
      const delay = .66 + i * .15;
      const start = i < 2 ? 45 : 84;
      branch(x + (i < 2 ? -7 : 5), y - start, x + dx, y + dy, 5, grow(delay, .54));
      const size = grow(delay + .31, .71);
      for (let j = 0; j < 110; j++) {
        const angle = rand() * Math.PI * 2, r = Math.sqrt(rand());
        const px = x + dx + Math.cos(angle) * r * 32 * size;
        const py = y + dy + Math.sin(angle) * r * 21 * size;
        const shade = Math.floor(rand() * 2) + (py < y + dy - 6 ? 2 : 0);
        if (size > 0) rect(ctx, px - 4, py - 2, 10 * size, 6 * size, ["#275555","#43856a","#91bf76","#d0dc89"][shade]);
      }
      if (size > .86) {
        for (let k = 0; k < 6; k++) {
          const fx = x + dx + Math.sin(k * 7 + i) * 21, fy = y + dy + Math.cos(i + k * 5) * 13;
          rect(ctx, fx - 1, fy - 2, 3, 6, GOLD);
          rect(ctx, fx - 3, fy, 7, 2, "#fff6c7");
        }
      }
    }
    if (time > 1.8) {
      rect(ctx, x + 30, y - 65, 1, 22, "#754d40");
      riverLamp(ctx, x + 30, y - 42, true, GOLD);
    }
    for (let i = 0; i < 49; i++) {
      const u = (time * .34 + i * .618) % 1;
      ctx.save();
      ctx.globalAlpha = Math.sin(u * Math.PI) * grow(0, .34);
      rect(ctx, x + Math.sin(4 * u + i * 7) * (16 + u * 116), y - 182 * u, 3, 2, i % 3 ? GOLD : LILAC);
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = grow(.12, .9) * .91;
    sprite(ctx, state.player.x - 33, y, 1, time, idlePose, true);
    ctx.restore();
  }

  function pursuitWind(ctx, front, beat, time) {
    if (!front) return;
    const spin = Math.atan2(front.vy, front.vx);
    const pulse = Math.exp(-(beat % 1) * 5.3);
    ctx.save();
    ctx.translate(front.x, front.y);
    ctx.rotate(spin);
    const haze = ctx.createRadialGradient(-15, 1, 6, -17, 0, 43);
    haze.addColorStop(0, "#e7a69b6e");
    haze.addColorStop(1, "#a3577600");
    ctx.fillStyle = haze;
    ctx.fillRect(-61, -45, 91, 90);
    const seed = Math.floor(time * 16);
    for (let i = 0; i < 17; i += 1) {
      const travel = (time * 2.1 + i * 0.617) % 1;
      const px = 16 - travel * (70 + i % 4 * 5);
      const py = Math.sin(i * 7.19 + time * 16) * (4 + travel * 17);
      ctx.globalAlpha = (1 - travel) * (0.38 + pulse * 0.32);
      rect(ctx, px, py, 3 + (i + seed) % 7, i % 3 === 1 ? 2 : 1, i % 3 === 1 ? "#ffd6ac" : "#d17283");
    }
    ctx.globalAlpha = 0.8 + 0.18 * pulse;
    ctx.strokeStyle = "#ffd1a7";
    ctx.lineWidth = 2 + pulse;
    ctx.beginPath();
    ctx.moveTo(4, -19);
    ctx.quadraticCurveTo(31, -12, 20, 3);
    ctx.quadraticCurveTo(18, 15, 1, 19);
    ctx.stroke();
    ctx.restore();
  }

  // The bright edge follows the collision radius. Only the wake extends behind it.
  function magicWave(ctx, front, beat) {
    const { x, y, vx, vy, radius } = front;
    const phase = reducedMotion.matches ? 0.35 : beat % 1;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(Math.atan2(vy, vx));
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, radius + 15);
    glow.addColorStop(0, "#fff5da");
    glow.addColorStop(0.23, "#ff95b3");
    glow.addColorStop(0.55, "#b82d7cbd");
    glow.addColorStop(1, "#f24c9500");
    ctx.fillStyle = glow;
    ctx.fillRect(-40, -40, 80, 80);
    for (let i = 0; i < 16; i++) {
      const t = (phase + i * 0.381) % 1;
      ctx.globalAlpha = (1 - t) * 0.86;
      rect(ctx, -9 - 58 * t, Math.sin(i * 13.12) * (14 - 6 * t), 3 + i % 6, 2, i % 3 ? "#ff97bd" : "#ffeac6");
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 2; i++) {
      const t = (phase + i / 2) % 1;
      ring(ctx, 0, 0, 5 + t * (radius - 5), "#ffbed7aa", true, 1.5);
    }
    for (const [r, width, hue] of [[radius, 4, "#622652"], [radius, 2, "#ff91b1"], [radius - 3, 1.5, "#ffe0b2"]]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, -2.13, 2.13);
      ctx.strokeStyle = hue;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    rect(ctx, -12, -1, 24, 2, "#fff8d9");
    rect(ctx, -1, -9, 2, 18, "#fff8d9");
    rect(ctx, -3, -3, 6, 6, "#fffdf5");
    ctx.restore();
  }

  function launchWave(ctx, feedback, age) {
    if (age >= 0.45) return;
    const t = age / 0.45;
    ctx.save();
    ctx.translate(feedback.x, feedback.surfaceY);
    for (let i = 0; i < 2; i++) {
      const wave = t - i * 0.22;
      if (wave < 0) continue;
      ctx.globalAlpha = 1 - t;
      ctx.beginPath();
      ctx.ellipse(0, -3 - (reducedMotion.matches ? 0 : wave * 21), 14 + wave * 39, 4 + wave * 9, 0, 0, Math.PI * 2);
      ctx.strokeStyle = i ? "#fff7c4" : "#80ffdc";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (!reducedMotion.matches) {
      for (let i = -3; i <= 3; i++) {
        const rise = t * (i % 2 ? 32 : 50);
        rect(ctx, i * (6 + 6 * t), -rise, 2, 6, i % 2 ? GOLD : MINT);
      }
    }
    ctx.restore();
  }

  function routeArrow(ctx, x, y, angle, color) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    for (const [width, hue] of [[5, "#12333b"], [2.5, color]]) {
      ctx.strokeStyle = hue;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (const offset of [-5, 2]) {
        ctx.moveTo(offset - 3, -5);
        ctx.lineTo(offset + 2, 0);
        ctx.lineTo(offset - 3, 5);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function wavePad(ctx, event, active, charge = 0) {
    const { x, y, direction, support } = event;
    const hue = event.type === "interact" ? LILAC : MINT;
    const left = Math.max(support[0], x - 22);
    const right = Math.min(support[0] + support[2], x + 22);
    const width = right - left;
    ctx.save();
    if (!active) ctx.globalAlpha = 0.72;
    rect(ctx, left - 1, y - 2, width + 2, 12, "#102936");
    rect(ctx, left, y - 2, width, active ? 3 : 2, hue);
    for (const edge of [left, right - 3]) {
      rect(ctx, edge, y - 5, 3, 10, hue);
      rect(ctx, edge, y - 5, 3, 3, "#fffbe5");
    }
    if (event.type === "jump") {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          rect(ctx, x + side * 12 + i * direction, y + 2 + i, 2, 6 - i * 2, hue);
        }
      }
      ring(ctx, x, y + 5, 4, hue, true, 1.5);
      if (active) {
        const halo = ctx.createLinearGradient(0, y - 28, 0, y);
        halo.addColorStop(0, "#71ffd400");
        halo.addColorStop(1, "#71ffd461");
        rect(ctx, left, y - 28, width, 26, halo);
        if (charge > 0 && !reducedMotion.matches) {
          // Wind the wave into the stone during the last beat, then release it on a hit.
          ctx.globalAlpha = Math.min(1, charge * 3);
          ctx.beginPath();
          ctx.ellipse(x, y - 3, 8 + 21 * (1 - charge), 3 + 5 * (1 - charge), 0, 0, Math.PI * 2);
          ctx.strokeStyle = "#dbffdf";
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }
    } else {
      ring(ctx, x, y + 5, 4, hue, true, 2);
    }
    ctx.restore();
  }

  function waveRoute(ctx, state, index, interactLabel, cueTime) {
    const { room, pursuit, events, player, feedback, visualTime } = state;
    if (pursuit.phase === "safe" || state.failure) return;
    if (feedback?.action === "jump") launchWave(ctx, feedback, visualTime - feedback.since);
    const ready = pursuit.phase === "ready";
    if (ready) index = state.checkpoint || 0;
    if (index < 0) {
      const [x, y, w] = room.blocks.at(-1);
      rect(ctx, x, y - 2, w, 3, MINT);
      return;
    }
    const event = events[index];
    const next = events[index + 1];
    const { x, y, block, direction, type, target } = event;
    const turn = block === room.wind.turn;
    const beat = state.chartTime * state.chapter.bpm / 60;
    const pulse = reducedMotion.matches ? 0 : Math.sin(beat * Math.PI * 2) * 2;

    // A second, dimmer pad previews the landing. Never draw a solid pad on a closed bridge.
    if (next && next.type !== "travel" && next.target !== "bridge-deck") wavePad(ctx, next, false);
    const charge = Math.min(1, 1 - (event.time - cueTime) * state.chapter.bpm / 60);
    if (type !== "travel") wavePad(ctx, event, !ready, charge);
    if (ready && !state.checkpoint) {
      routeArrow(ctx, room.startX, y - 40, 0, GOLD);
      return;
    }

    if (type === "interact") {
      const bridge = target === "bridge" && state.devices.find(device => device.beatLocked);
      const [left, , width] = bridge ? bridge.door : state.movers.find(mover => mover.kind === "wall").rect;
      const end = left + width / 2;
      const side = Math.sign(end - x);
      for (let i = 13; i < Math.abs(end - x) - 6; i += 8) rect(ctx, x + i * side, y - 18, 4, 2, LILAC);
      ring(ctx, end, y - 17, 8, LILAC, true, 2);
      if (bridge) {
        const [bx, by, bw, bh] = bridge.bridge;
        ctx.save();
        ctx.strokeStyle = "#e8c5ffb0";
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(bx, by, bw, bh);
        ctx.restore();
      } else {
        routeArrow(ctx, end, y - 41 + pulse, -Math.PI / 2, LILAC);
      }
      gateBadge(ctx, x + side * 86, y - 67, interactLabel + (bridge ? " 放桥" : " 开闸"));
      return;
    }

    // Gold marks continuous movement. The well, spring and ferry never require an extra key press.
    if (target === "well") {
      routeArrow(ctx, x - 18, y - 23, Math.PI, GOLD);
      for (let i = 0; i < 3; i++) routeArrow(ctx, x - 20, y + 17 + i * 31 + pulse, Math.PI / 2, GOLD);
      return;
    }
    if (target === "spring") {
      routeArrow(ctx, x, y - 42 + pulse, -Math.PI / 2, GOLD);
      return;
    }
    const ferry = state.movers.find(mover => mover.kind === "ferry");
    if (target === "ferry" || (state.rider === ferry && ferry.fraction < 1)) {
      const [fx, fy, fw] = ferry.rect;
      rect(ctx, fx, fy - 2, fw, 3, GOLD);
      routeArrow(ctx, fx + fw / 2, fy - 40 + pulse, target === "ferry" ? Math.PI / 2 : 0, GOLD);
      return;
    }
    if (next?.target === "spring") {
      rect(ctx, next.x - 25, next.y - 20, 50, 3, GOLD);
      routeArrow(ctx, next.x, next.y - 40, Math.PI / 2, GOLD);
    }
    if (next?.target === "well") {
      routeArrow(ctx, next.x - 20, next.y + 17 + pulse, Math.PI / 2, GOLD);
    }
    if (player.y < y - 135 && events[index - 1]?.target === "well") {
      routeArrow(ctx, player.x + 42, player.y + 35, Math.PI / 5, GOLD);
      return;
    }
    if (events[index - 1]?.type === "interact" && player.y < y - 65) {
      routeArrow(ctx, x + 138, y - 99 + pulse, 2 * Math.PI / 3, GOLD);
      return;
    }
    if (turn) gateBadge(ctx, x + 83, y - 61, "落地向左", MINT);
    const bell = state.pendulum;
    if (block === bell.trigger || next?.block === bell.trigger) {
      const [ax, ay] = bell.anchor;
      ctx.save();
      ctx.strokeStyle = "#ffb197ca";
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ax, ay, bell.length, Math.PI / 2 - bell.swing, Math.PI / 2 + bell.swing);
      ctx.stroke();
      ctx.restore();
    }
    if (target === "bridge-deck") {
      const relay = state.devices.find(device => device.beatLocked);
      const [bx, by, bw, bh] = relay.bridge;
      const remaining = Math.max(0, Math.min(1, (relay.until - visualTime) / relay.seconds));
      rect(ctx, bx, by + bh - 2, Math.round(bw * remaining), 2, GOLD);
    }
    // Point toward the destination without drawing a second timing circle.
    const dx = event.goalX - x;
    const dy = event.goalY - y;
    const angle = Math.atan2(dy - 50, dx);
    routeArrow(ctx, x + direction * (turn ? 68 : 59), y + dy * 0.5 - 28 + pulse, angle, MINT);
  }

  function wellMasonry(ctx, palette, time) {
    ctx.save();
    ctx.globalAlpha = 0.43;
    ctx.strokeStyle = palette.mid;
    ctx.lineWidth = 19;
    for (const [center, crown, radius, foot] of [[123, 218, 104, 640], [478, 277, 149, 630], [834, 316, 96, 690]]) {
      ctx.beginPath();
      ctx.moveTo(center - radius, foot);
      ctx.lineTo(center - radius, crown);
      ctx.arc(center, crown, radius, Math.PI, 0);
      ctx.lineTo(center + radius, foot);
      ctx.stroke();
      for (let y = crown + 12; y < foot; y += 28) {
        rect(ctx, center - radius - 9, y, 19, 2, palette.near);
        rect(ctx, center + radius - 9, y, 19, 2, palette.near);
      }
    }
    ctx.globalAlpha = 0.38;
    ring(ctx, 876, 425, 34, palette.far, false, 3);
    ring(ctx, 876, 425, 5, palette.far, false, 3);
    ctx.translate(876, 425);
    ctx.rotate(time * 0.38);
    for (let spoke = 0; spoke < 4; spoke += 1) {
      rect(ctx, 5, -2, 27, 4, palette.far);
      ctx.rotate(Math.PI / 2);
    }
    ctx.restore();
  }

  function fragileRock(ctx, x, y, w, h, palette, time, platform) {
    if (platform.phase === "fallen") {
      const age = time - platform.fellAt;
      if (age < 0.63) fallingShards(ctx, x, y, w, age, "#a18c73", "#ead1a4");
      return;
    }
    const age = platform.phase === "cracking" ? time - platform.touchedAt : 0;
    const wobble = age > 0 ? Math.round(Math.sin(age * 71) * Math.min(1.9, age * 5)) : 0;
    ctx.save();
    ctx.translate(wobble, 0);
    ground(ctx, x, y, w, h, palette, 85 + platform.index);
    for (let i = 1; i < w - 4; i += 17) {
      const width = Math.min(14, w - i - 1);
      rect(ctx, x + i, y, width, 2, "#ded1a9");
      rect(ctx, x + i + 4, y + 2, 2, 4, "#b8a68d");
      rect(ctx, x + i + 6, y + 6, 2, age > 0 ? 8 : 3, "#b8a68d");
      if (age > 0) {
        const drift = (age * (1 + i % 3)) % 0.3;
        rect(ctx, x + i + drift * 14, y + h + drift * drift * 210, 2, 2, "#e0c5a3");
      }
    }
    ctx.restore();
  }

  function windCurrent(ctx, wind, time) {
    if (!wind) return;
    const [x, y, w, h] = wind.area;
    const active = wind.force[0] !== 0;
    const dir = Math.sign(wind.force[0] || -1);
    const rise = wind.force[1] ? -0.68 : active ? 0.02 : -0.68;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = wind.changed ? "#c2ffe5" : "#c3e5e1";
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 18; i += 1) {
      const phase = (time * (wind.changed ? 0.9 : 0.43) + i * 0.379) % 1;
      const sx = dir > 0 ? x + phase * (w + 24) - 12 : x + w - phase * (w + 24) + 12;
      const sy = y + h * ((i * 0.618) % 1) + phase * rise * (h + 12);
      const length = 7 + (i % 4) * 4;
      ctx.globalAlpha = Math.sin(phase * Math.PI) * (wind.changed ? 0.69 : active ? 0.42 : 0.17);
      ctx.beginPath();
      ctx.moveTo(sx - dir * length, sy - rise * length);
      ctx.lineTo(sx, sy);
      if (i % 3 === 0) {
        ctx.lineTo(sx - dir * 6, sy - rise * 4 - 3);
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - dir * 4, sy - rise * 4 + 4);
      }
      ctx.stroke();
    }
    ctx.restore();
    if (wind.shear) {
      const [sx, , sw, sh] = wind.shear.area;
      ctx.save();
      for (let i = 0; i < 16; i += 1) {
        const phase = (time * 1.27 + i * 0.37) % 1;
        const x = sx + phase * sw;
        const y = (i * 23.7) % sh;
        ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.56;
        rect(ctx, x - 9, y, 13, 1, "#ecaa8e");
        rect(ctx, x + 2, y - 1, 2, 3, "#ffddad");
      }
      ctx.globalAlpha = 0.8;
      rect(ctx, sx, wind.dashY, w + 19, 1, GOLD);
      for (let i = 0; i < 4; i += 1) {
        const x = sx + 22 + i * 22;
        rect(ctx, x, wind.dashY - 1, 2, 3, "#fff5cc");
      }
      const [tx, ty] = wind.takeoff;
      rect(ctx, tx - 11, ty - 3, 22, 2, GOLD);
      ring(ctx, tx, ty - 8, 3.2, "#fff5cc", true, 1.3);
      ctx.restore();
    }
  }

  function swingBell(ctx, bell, time) {
    if (!bell) return;
    const [ax, ay] = bell.anchor;
    ctx.save();
    ctx.strokeStyle = "#665c54";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bell.x, bell.y);
    ctx.stroke();
    ctx.strokeStyle = "#dbc995";
    ctx.lineWidth = 1;
    ctx.stroke();
    rect(ctx, ax - 6, ay - 2, 12, 5, "#bdad81");
    ctx.translate(Math.round(bell.x), Math.round(bell.y));
    ctx.rotate(Math.atan2(ax - bell.x, bell.y - ay) * 0.57);
    rect(ctx, -3, -12, 6, 4, GOLD);
    rect(ctx, -7, -8, 14, 13, "#d99559");
    rect(ctx, -9, -3, 18, 8, "#d99559");
    rect(ctx, -11, 4, 22, 4, "#ffe1a0");
    rect(ctx, -2, 7, 4, 4, "#eeb374");
    rect(ctx, -5, -6, 3, 9, "#ffe7b6");
    const glow = time % (bell.period / 2);
    if (glow < 0.16) {
      ctx.globalAlpha = Math.max(0, 0.6 - glow * 3.75);
      ring(ctx, 0, 0, 14 + glow * 42, GOLD, false, 1);
    }
    ctx.restore();
  }

  function windmill(ctx, x, y, size, time, p) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.globalAlpha = 0.64;
    ctx.fillStyle = p.mid;
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(-19, 142);
    ctx.lineTo(19, 142);
    ctx.lineTo(8, -6);
    ctx.fill();
    for (let j = 26; j < 110; j += 23) rect(ctx, -3, j, 6, 8, p.light);
    ctx.rotate(reducedMotion.matches ? 0.38 : time * 0.35 + size);
    for (let i = 0; i < 4; i++) {
      rect(ctx, -1, -68, 3, 69, p.near);
      for (let k = 0; k < 7; k++) rect(ctx, 2, -66 + k * 7, 13 - k, 6, p.air);
      rect(ctx, 2, -62, 13, 3, p.light);
      ctx.rotate(Math.PI / 2);
    }
    fillCircle(ctx, 0, 0, 6, p.near);
    fillCircle(ctx, 0, 0, 3, p.light);
    ctx.restore();
  }

  function plainDetails(ctx, state, p, time) {
    const { room, player, reply } = state;
    const wave = reducedMotion.matches ? 0 : Math.sin(time * 3);
    if (room.rabbit) rabbit(ctx, ...room.rabbit, p.spark, time);
    for (const [index, [block, x]] of (room.rest ?? []).entries()) {
      const y = room.blocks[block][1];
      const lit = index <= state.restIndex;
      rect(ctx, x - 2, y - 18, 4, 18, "#234244");
      rect(ctx, x - 6, y - 4, 12, 4, p.rim);
      ring(ctx, x, y - 17, 6, lit ? MINT : "#96aaa0", true, 1.5);
      if (lit) fillCircle(ctx, x, y - 17, 3, MINT);
    }
    if (room.note && !state.noteTaken) {
      const [x, y] = state.noteCarried ? [player.x - 19 * player.facing, player.y - 29] : room.note;
      ctx.save();
      ctx.translate(x, y + wave * 2);
      fillCircle(ctx, 0, 0, 12, "#302d28aa");
      ring(ctx, 0, 0, 12, "#ffda85", false, 1.2);
      rect(ctx, 0, -7, 2, 11, GOLD);
      rect(ctx, 2, -7, 4, 3, GOLD);
      rect(ctx, -5, 2, 7, 4, GOLD);
      rect(ctx, -4, 6, 4, 1, GOLD);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + (reducedMotion.matches ? 0 : time);
        rect(ctx, Math.cos(a) * 16, Math.sin(a) * 16, 2, 2, GOLD);
      }
      ctx.restore();
    }
    for (const { x, y, ready } of state.buds) {
      ring(ctx, x, y, 19 + wave * 2, ready ? MINT : "#688685", false, 1.5);
      if (!ready) continue;
      fillCircle(ctx, x, y, 14, "#16393e");
      for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) rect(ctx, x + side * i * 2 - 2, y - i * 2, 5, 4, MINT);
      }
      rect(ctx, x - 1, y + 2, 3, 7, GOLD);
      for (let i = -2; i <= 2; i++) rect(ctx, x + i * 5, y + 27 + wave * 3 - Math.abs(i), 2, 3, MINT);
    }
    if (reply) {
      const bell = state.devices.find(d => d.kind === "echo");
      const remaining = reply.next - time;
      const bright = remaining <= reply.tolerance || time - reply.last <= reply.tolerance;
      const cy = bell.y - 102;
      const hue = bright ? GOLD : LILAC;
      fillCircle(ctx, bell.x, cy, 10, "#102034");
      ring(ctx, bell.x, cy, 8, hue, false, 2);
      ring(ctx, bell.x, cy, 8 + 30 * Math.max(0, remaining - 0.04) / 0.82, hue, false, 1.8);
      fillCircle(ctx, bell.x, cy, bright ? 5 : 2, hue);
    }
    if (state.echoAt !== null) {
      const age = time - state.echoAt - 0.26;
      if (age < 0 || age >= 1.55) return;
      ctx.save();
      ctx.globalAlpha = Math.sin(age / 1.55 * Math.PI) * 0.7;
      const { x, y } = state.echoSource;
      sprite(ctx, x + (x > 500 ? -40 : 40), y - 5 - wave * 2, -player.facing, time, idlePose, true);
      ctx.restore();
    }
  }

  function machinery(ctx, state, p) {
    const checkpoint = state.room.checkpoint;
    if (checkpoint && state.pursuit.swept < checkpoint.block) {
      const [x, y] = checkpoint.spawn;
      const hue = state.checkpoint ? MINT : GOLD;
      rect(ctx, x - 12, y - 3, 24, 3, p.rim);
      rect(ctx, x - 2, y - 20, 4, 17, p.rim);
      ring(ctx, x, y - 21, 7 + Math.sin(state.visualTime * 4) * 1.1, hue, true, 1.3);
      fillCircle(ctx, x, y - 21, 2.5, hue);
    }
    for (const spring of state.room.springs ?? []) {
      const { x, y, radius } = spring;
      const hit = Math.max(0, 1 - (state.visualTime - state.springAt) / 0.22);
      const top = y - 16 + hit * 10;
      rect(ctx, x - radius, y - 4, radius * 2, 4, "#886e58");
      ctx.strokeStyle = "#f8d48a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 4);
      ctx.lineTo(x + 6, (y - 4 + top) / 2);
      ctx.lineTo(x - 6, top);
      ctx.stroke();
      rect(ctx, x - radius, top - 4, radius * 2, 5, "#a5edc6");
      rect(ctx, x - radius + 4, top - 4, radius * 2 - 8, 2, "#e8ffe0");
      if (hit > 0) ring(ctx, x, y - 14, 8 + (1 - hit) * 30, "#fff0a5", false, hit * 2);
    }
    for (const mover of state.movers) {
      const [x, y, width, height] = mover.rect;
      if (mover.kind === "ferry") {
        ctx.strokeStyle = "#719384";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(mover.from[0] + width / 2, mover.from[1] + 11);
        ctx.lineTo(mover.to[0] + width / 2, mover.to[1] + 11);
        ctx.stroke();
        ctx.setLineDash([]);
        ground(ctx, x, y, width, height, p, 51);
        rect(ctx, x, y, width, 3, state.used.has("ferry") ? "#aef7d6" : "#f8c278");
        for (let i = 9; i < width; i += 14) rect(ctx, x + i, y + 6, 4, 3, "#a8dbba");
        continue;
      }
      if (mover.coreBeat !== undefined) {
        if (mover.coreBlock <= state.pursuit.swept) continue;
        const sandstone = state.chapter.run === "sand";
        rect(ctx, x + 7, mover.to[1], 4, mover.from[1] + height - mover.to[1], sandstone ? "#c38c6477" : "#76569577");
        rect(ctx, x, y, width, height, sandstone ? "#513043" : "#2c2037");
        for (let offset = 4; offset + 10 < height; offset += 14) {
          rect(ctx, x + (offset % 3) * 2, y + offset, width - 5, 6, sandstone ? "#985b61" : "#68507f");
          rect(ctx, x + width - 4, y + offset + 4, 5, 2, sandstone ? "#dfa474" : "#a677ba");
        }
        rect(ctx, x, y + height - 4, width, 4, mover.fraction > 0.55 ? MINT : LILAC);
        continue;
      }
      rect(ctx, x - 5, mover.to[1], width + 10, mover.from[1] + height - mover.to[1], "#425f5559");
      rect(ctx, x, y, width, height, "#233934");
      for (let i = Math.floor(Math.max(y, -64) / 14) * 14; i < y + height - 5; i += 14) {
        rect(ctx, x + 5, i, width - 10, 4, "#58786b");
      }
      rect(ctx, x, y + height - 6, width, 6, mover.fraction > 0.55 ? "#a6eece" : "#f4a380");
      rect(ctx, x + width / 2 - 2, y + height - 16, 4, 7, "#fff3ab");
    }
    if (state.pendulum && state.swingStarted === null) {
      const [x, y, width] = state.room.blocks[state.pendulum.trigger];
      rect(ctx, x + 7, y - 3, width - 14, 3, "#e7b77b");
    }
    if (state.room.gateSwitch && state.pursuit.swept < state.room.gateSwitch[2]) {
      const [x, y] = state.room.gateSwitch;
      const activated = state.used.has("switch");
      const hue = activated ? MINT : LILAC;
      rect(ctx, x - 10, y - 4, 20, 4, "#675176");
      rect(ctx, x - 3, y - 23, 6, 20, "#675176");
      ring(ctx, x, y - 23, 8, hue, true, 1.6);
      fillCircle(ctx, x, y - 23, activated ? 4 : 2.3, hue);
    }
  }

  function windFlag(ctx, x, y, direction, slope, time) {
    const sway = Math.sin(time * 4 + x) * 1.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(direction, 1);
    rect(ctx, -1, -29, 2, 29, "#c1b884");
    rect(ctx, -3, -31, 6, 4, GOLD);
    ctx.fillStyle = "#a6e8ce";
    ctx.beginPath();
    ctx.moveTo(1, -27);
    ctx.lineTo(10, -25 + slope * 3 + sway);
    ctx.lineTo(17, -21 + slope * 5 + sway);
    ctx.lineTo(9, -18 + slope * 3 + sway);
    ctx.lineTo(1, -20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function ravineWalls(ctx, cameraY, p) {
    ctx.save();
    ctx.translate(0, -Math.round(cameraY * 0.42));
    ctx.globalAlpha = 0.45;
    for (let side = 0; side < 2; side += 1) {
      ctx.save();
      if (side) {
        ctx.translate(WIDTH, 0);
        ctx.scale(-1, 1);
      }
      ctx.fillStyle = p.mid;
      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.lineTo(53 - side * 18, 156);
      ctx.lineTo(26, 243);
      ctx.lineTo(79 - side * 16, 339);
      ctx.lineTo(38, 425);
      ctx.lineTo(111, 542);
      ctx.lineTo(0, 542);
      ctx.closePath();
      ctx.fill();
      for (let y = 166; y < 530; y += 29) rect(ctx, 3, y, 11 + y % 27, 2, p.near);
      ctx.restore();
    }
    ctx.restore();
  }

  function motionEffects(ctx, player, shade) {
    const hue = shade ? LILAC : MINT;
    ctx.save();
    for (const { x, y, age, kind, facing } of player.sparks) {
      const t = age / (kind === "activate" ? 0.38 : kind === "dash" ? 0.26 : 0.22);
      if (t >= 1) continue;
      ctx.globalAlpha = 1 - t;
      if (kind === "activate") {
        const r = 9 + 27 * (1 - (1 - t) ** 2);
        ring(ctx, x, y, r, GOLD, true, 2);
        ring(ctx, x, y, r * 0.72, hue, false, 1);
        for (let i = 0; i < 8; i++) {
          const angle = i * Math.PI / 4 + t * 0.45;
          rect(ctx, x + Math.cos(angle) * (r + 5), y + Math.sin(angle) * (r + 5), 2, 2, GOLD);
        }
      } else if (kind === "dash") {
        const span = Math.min(70, (player.x - x) * facing);
        if (span <= 0) continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(facing, 1);
        if (t < 0.7) {
          ctx.beginPath();
          ctx.ellipse(0, 0, 3 + 5 * t, 9 + 15 * t, 0, 0, Math.PI * 2);
          ctx.strokeStyle = hue;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        for (let i = -2; i <= 2; i++) {
          const start = span * (0.45 * t + 0.04 * i) - 6;
          rect(ctx, start, i * 5, Math.max(0, span - start - Math.abs(i) * 4), i ? 1.5 : 3, i ? hue : "#fcffe8");
        }
        ctx.restore();
      } else if (kind === "skid") {
        for (let i = 0; i < 5; i++) {
          rect(ctx, x - facing * (i * 2 + t * 14), y - 3 - Math.sin(t * Math.PI) * (i + 1), 5, 2, i % 2 ? hue : GOLD);
        }
      } else if (kind === "double") {
        for (const dir of [-1, 1]) for (let i = 0; i < 4; i++) {
          rect(ctx, x + dir * (4 + i * 4 + 12 * t), y + t * 12 - i * i, 4, 2, i > 1 ? GOLD : hue);
        }
      } else {
        const spread = kind === "land" ? 22 : 15;
        for (let i = -3; i <= 3; i++) {
          const lift = (2 + (i * i % 3) * 4) * Math.sin(t * Math.PI);
          rect(ctx, x + i * (2 + spread * t / 3), y - 2 - lift, 3, 2, i % 2 ? hue : "#f9efd1");
        }
      }
    }
    ctx.restore();
  }

  function soulFragments(ctx, x, y, t, forming, shade) {
    const progress = forming ? 1 - t : t;
    const radius = reducedMotion.matches ? 6 : (forming ? 52 : 44) * (1 - (1 - progress) ** 2);
    const primary = shade ? LILAC : MINT;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.globalAlpha = 1 - progress ** 2;
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 30);
    glow.addColorStop(0, forming ? "#beffeadb" : "#ffeabdce");
    glow.addColorStop(1, "#c9fff000");
    rect(ctx, -30, -30, 60, 60, glow);
    if (!reducedMotion.matches) {
      ring(ctx, 0, 0, 6 + radius, forming ? primary : "#ffe7b5", false, 2.4 - progress * 2);
      for (let i = 0; i < 14; i++) {
        const angle = i * Math.PI / 7 + 0.2 + progress * (forming ? 1.05 : 0.35);
        const r = (radius + 5) * (i % 2 ? 0.69 : 1.1);
        const dx = Math.cos(angle) * r;
        const dy = Math.sin(angle) * r + (forming ? 0 : 16 * t * t);
        const hue = i % 2 ? GOLD : primary;
        const size = i % 2 ? 2 : 3;
        rect(ctx, dx * 0.82, dy * 0.82, 2, 2, hue);
        rect(ctx, dx - size, dy - 1, size * 2 + 1, 3, hue);
        rect(ctx, dx - 1, dy - size, 3, size * 2 + 1, hue);
        rect(ctx, dx, dy, 2, 2, "#fffef1");
      }
    }
    ctx.restore();
  }

  function spirit(ctx, state, shade = false) {
    const { player, visualTime: time, failure } = state;
    const pose = player.pose;
    if (failure) {
      const t = (time - failure.scatterAt) / (failure.until - failure.scatterAt);
      if (t < 0) sprite(ctx, player.x, player.y, player.facing, time, pose, shade);
      else soulFragments(ctx, failure.x, failure.y, t, false, shade);
      return;
    }
    const forming = (time - player.reformedAt) / 0.24;
    if (forming < 1) soulFragments(ctx, player.x, player.y - 12, forming, true, shade);
    if (!reducedMotion.matches) motionEffects(ctx, player, shade);
    if (player.airBurst && !reducedMotion.matches) {
      const intensity = player.airBurst / 0.27;
      const expansion = 1 - intensity;
      ctx.globalAlpha = intensity * 0.78;
      ring(ctx, player.x, player.y + 7 + 25 * expansion, 5 + 13 * expansion, MINT, false, 1.5);
      for (let i = -2; i <= 2; i += 1) {
        rect(ctx, player.x + i * (5 + 11 * expansion), player.y + 13 + expansion * (14 + Math.abs(i) * 4), 2, 3, GOLD);
      }
      ctx.globalAlpha = 1;
    }
    if (!reducedMotion.matches && (player.dashStop || player.echoes.length)) {
      ctx.save();
      if (player.dashStop) {
        ring(ctx, player.x, player.y - 11, 19, MINT, true, 2);
        rect(ctx, player.x - 29, player.y - 12, 58, 2, "#fffede");
      }
      for (const echo of player.echoes) {
        if (echo.age < 0.018) continue;
        ctx.globalAlpha = 0.46 * (1 - echo.age / 0.145);
        sprite(ctx, echo.x, echo.y, echo.facing, time - echo.age, { ...idlePose, air: 1, state: "dash" }, shade);
      }
      ctx.restore();
    }
    if (player.tether) {
      const { x, y } = player.tether;
      ctx.beginPath();
      ctx.strokeStyle = MINT;
      ctx.lineWidth = 1.5;
      ctx.moveTo(x, y - 25);
      ctx.lineTo(player.x, player.y - 14);
      ctx.stroke();
    }
    ctx.save();
    if (forming < 0.78 && !reducedMotion.matches) ctx.globalAlpha = 0.35 + forming * 0.8;
    sprite(ctx, player.x, player.y, player.facing, time, pose, shade);
    ctx.restore();
  }

  function sprout(ctx, x, y) {
    rect(ctx, x - 1, y - 12, 3, 12, MINT);
    rect(ctx, x - 7, y - 10, 6, 3, MINT);
    rect(ctx, x + 1, y - 15, 7, 4, GOLD);
  }

  // The preview and countdown stay on the actual crossing, in world space.
  function timedCrossing(ctx, state, device, remaining) {
    const [left,top,w,h] = device.bridge;
    const [gate,,gw] = device.door;
    const lake = state.chapter.region === 1;
    const open = remaining > 0;
    const tint = lake ? "#a4f2ff" : open ? MINT : "#ffb260";
    const now = reducedMotion.matches ? 0 : state.visualTime;
    const mid = gate+gw/2;
    ctx.save();
    if (!open) {
      ctx.setLineDash([5,5]);
      ctx.lineDashOffset = -now * 12;
      ctx.strokeStyle = "#12223a99";
      ctx.lineWidth = 3;
      ctx.strokeRect(left+.5,top+.5,w-1,h-1);
      ctx.strokeStyle = tint;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left+.5,top+.5,w-1,h-1);
      ctx.setLineDash([]);
      for (let i=0;i<10;i++) {
        const u=(i*.37+now*.45)%1;
        const px=left+7+i*(w-14)/9;
        if (lake) ring(ctx,px,top+29-19*u,1.3+(i%2),tint,false,1);
        else rect(ctx,px,top+25-21*u,2,4,tint);
      }
      fillCircle(ctx,mid,top-18,12,"#211d39");
      ring(ctx,mid,top-18,11,tint,lake,1.5);
      if (lake) {
        for (let i=-5;i<=5;i++) rect(ctx,mid+i,top-19+2*Math.sin(i*.56+now*3),1,3,tint);
      } else {
        ctx.beginPath();
        ctx.moveTo(mid-1,top-25);
        ctx.quadraticCurveTo(mid+4,top-21,mid+3,top-18);
        ctx.lineTo(mid+5,top-21);
        ctx.bezierCurveTo(mid+10,top-8,mid-10,top-8,mid-5,top-21);
        ctx.lineTo(mid-3,top-18);
        ctx.closePath();
        ctx.fillStyle=tint;
        ctx.fill();
        fillCircle(ctx,mid,top-15,2,GOLD);
      }
    } else {
      const ratio = Math.min(1,remaining/device.seconds);
      const warning = remaining <= .6;
      const hue = warning ? "#ff9b83" : tint;
      rect(ctx,left,top,w,3,tint);
      rect(ctx,left,top+4,w,7,"#17283c");
      rect(ctx,left+1,top+5,Math.round((w-2)*ratio),4,hue);
      for(let i=1;i<5;i++) rect(ctx,left+i*w/5,top+4,2,6,"#17283c");
      for(let i=0;i<12;i++) {
        const px=left+(i+.5)*w/12;
        const age=(now*1.3+.39*i)%1;
        rect(ctx,px,top+11+age*10,2,lake ? 3 : 1,hue);
      }
      if (warning) {
        fillCircle(ctx,mid,top+23,9,"#301931");
        rect(ctx,mid-1,top+17,3,7,GOLD);
        rect(ctx,mid-1,top+26,3,3,GOLD);
      }
    }
    ctx.restore();
  }

  function roomDevices(ctx, state, palette) {
    const next = state.devices.find(device => !device.done);
    for (const device of state.devices) {
      const { x, y, kind } = device;
      if (kind === "seed" && state.bloom !== null) continue;
      if (kind === "vent") {
        const [left, top, width, height] = device.hazard;
        const cooling = device.until > state.visualTime;
        const hue = cooling ? MINT : "#ffab7a";
        rect(ctx, left - 3, y - 5, width + 6, 5, "#60464d");
        rect(ctx, left + 3, y - 7, width - 6, 3, hue);
        ctx.globalAlpha = cooling ? 0.27 : 0.43;
        const column = cooling ? 19 : height;
        for (let i = 0; i < 6; i += 1) {
          const age = (state.visualTime * 2.9 + i / 6) % 1;
          rect(ctx, left + (i * 7) % width, y - 8 - age * (column - 8), 4 + i % 3, 7, hue);
        }
        if (!cooling) rect(ctx, left + 5, top, width - 10, height, hue);
        ctx.globalAlpha = 1;
        ring(ctx, x, y - 16, 8, hue, true, 2);
        fillCircle(ctx, x, y - 16, cooling ? 4 : 2.5, hue);
        continue;
      }
      if (kind === "relay") {
        const remaining = device.until - state.visualTime;
        if (remaining > 0) {
          ground(ctx, ...device.bridge, palette, 69);
          rect(ctx, device.bridge[0], device.bridge[1], device.bridge[2], 2, device.mark?.startsWith("tide-") ? "#b2ecff" : MINT);
          ctx.strokeStyle = GOLD;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y - 17, 16, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * remaining / device.seconds);
          ctx.stroke();
        } else {
          const [ax, ay, width, height] = device.door;
          rect(ctx, ax, ay, width, height, "#302538");
          rect(ctx, ax, ay, 2, height, LILAC);
          rect(ctx, ax + width - 2, ay, 2, height, "#6f477a");
          for (let mark = ay + 9; mark < ay + height; mark += 15) rect(ctx, ax + 4, mark, width - 7, 4, "#7e547b");
        }
        if (state.chapter.type === "walk" && [1,3].includes(state.chapter.region)) {
          timedCrossing(ctx,state,device,remaining);
        }
      }
      if (kind === "seed" && device.done) {
        sprout(ctx, x, y);
        continue;
      }
      if (kind === "bell" || kind === "echo") {
        const sway = device.done ? 0 : Math.round(Math.sin(state.visualTime * 4.5) * 2);
        rect(ctx, x - 10, y - 29, 3, 29, palette.rim);
        rect(ctx, x - 10, y - 29, 20, 3, palette.rim);
        rect(ctx, x + sway, y - 26, 1, 4, GOLD);
        rect(ctx, x + sway - 4, y - 22, 8, 8, device.done ? "#c3ffee" : "#efcca0");
        rect(ctx, x + sway - 6, y - 14, 12, 3, device.done ? "#f5fff1" : "#ffebbc");
        if (device.done) ring(ctx, x, y - 17, 12 + Math.sin(state.visualTime * 3) * 2, MINT, true, 1);
        continue;
      }
      if (kind === "lever") {
        rect(ctx, x - 9, y - 4, 18, 4, "#ac986f");
        ctx.strokeStyle = device.done ? MINT : GOLD;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y - 4);
        ctx.lineTo(x + (device.done ? 7 : -7), y - 19);
        ctx.stroke();
        fillCircle(ctx, x + (device.done ? 7 : -7), y - 19, 3, device.done ? MINT : GOLD);
        continue;
      }
      const hue = kind === "relay" ? LILAC : [MINT, "#a5daff", "#ffcf98", "#ffa78c"][device.tone] ?? GOLD;
      ctx.globalAlpha = device === next ? 0.82 + Math.sin(state.visualTime * 5) * 0.16 : device.done ? 0.7 : 0.35;
      ring(ctx, x, y - 16, 8, hue, true, 2);
      fillCircle(ctx, x, y - 16, device.done ? 3.5 : 2.5, hue);
      rect(ctx, x - 8, y - 3, 16, 2, hue);
      ctx.globalAlpha = 1;
    }
  }

  function witness(ctx, x, time, color, pointed) {
    const bob = Math.round(Math.sin(time * 2.6) * 2);
    const y = FLOOR;
    rect(ctx, x - 10, y - 21 + bob, 21, 19, color);
    rect(ctx, x - 7, y - 33 + bob, 15, 16, "#e8e7cf");
    rect(ctx, x - 8, y - 28 + bob, 13, 8, "#253547");
    rect(ctx, x - 6, y - 25 + bob, 3, 2, GOLD);
    rect(ctx, x + 2, y - 25 + bob, 3, 2, GOLD);
    rect(ctx, x + 10, y - 14 + bob, 4, 13, color);
    if (pointed) {
      rect(ctx, x - 2, y - 39 + bob, 7, 8, color);
      rect(ctx, x + 1, y - 43 + bob, 6, 5, color);
    }
  }

  function storyScene(ctx, chapter, p, time, line) {
    const id = chapter?.id;
    if (id === "plain-warning" || id === "plain-bank") {
      const bank = id === "plain-bank";
      windmill(ctx, 132, 178, 0.73, time, p);
      if (bank) {
        for (let i = 0; i < 14; i++) {
          const x = 380 + (i * 137 + time * 10) % 235;
          rect(ctx, x, 244 + i * 2, 13 + i % 5 * 4, 1, "#a9e5f1aa");
        }
      }
      sprite(ctx, 266, FLOOR, 1, time);
      const speaking = chapter.lines[line][0] === "残响";
      const y = FLOOR - 45 + 4 * Math.sin(time * 2);
      ring(ctx, 358, y, 12 + (speaking ? 3 * Math.sin(time * 6) : 0), LILAC, true, 2);
      fillCircle(ctx, 358, y, speaking ? 5 : 3, GOLD);
      return;
    }
    const colors = { rabbit: MINT, fisher: "#91d1ef", fox: "#f2ab6d", embers: "#ea9e88", reflection: "#c3d68e" };
    const talksToWitness = Boolean(colors[id]);
    sprite(ctx, talksToWitness ? 224 : 269, FLOOR, 1, time);
    if (talksToWitness) {
      witness(ctx, 410, time, colors[id], id !== "fisher");
      if (id === "rabbit" || id === "fox") rabbit(ctx, 483, FLOOR, p.spark, time + line * 0.6);
      if (id === "fisher") {
        rect(ctx, 358, FLOOR - 10, 102, 5, p.rim);
        [365, 449].forEach(x => rect(ctx, x, FLOOR - 24, 4, 24, p.rim));
        ring(ctx, 477, FLOOR - 18, 11 + Math.sin(time * 3) * 3, p.spark, false, 1);
      }
    } else if (["rift", "truth", "epilogue"].includes(id)) {
      const shadowX = id === "epilogue" ? 315 : 392;
      sprite(ctx, shadowX, FLOOR, -1, time, idlePose, true);
      if (id === "truth" && [1, 2].includes(line)) {
        const y = 219 + Math.sin(time * 2) * 8;
        ring(ctx, 333, y, 13, LILAC, true, 1.4);
        fillCircle(ctx, 333, y, 3, GOLD);
      }
      if (id === "epilogue") sprout(ctx, 421, FLOOR);
    } else {
      portal(ctx, 455, FLOOR, p, time, 1.8);
    }
  }

  const groveArt = window.Echoes.makeGroveArt({rect,glow,ring,fillCircle,sprite,idlePose,reducedMotion});

  function render(ctx, state, cueTime, interactLabel) {
    const chapter = state.chapter;
    const mode = state.mode === "chapter-clear" ? chapter.type : state.mode;
    const theme = chapter?.id === "prologue" ? ["forest", "shadow", "shadow", "plain"][chapter.lines[state.line][2]] : chapter?.theme ?? "forest";
    const p = palettes[theme];
    const time = state.visualTime;
    const nextIndex = mode === "rhythm" && (!state.pursuit || state.pursuit.phase === "running")
      ? state.events.findIndex(event => event.status === "pending" || event.status === "route") : -1;
    const feedback = mode === "rhythm" ? state.feedback : null;
    ctx.imageSmoothingEnabled = false;
    const playing = mode === "walk" || mode === "rhythm";
    const eclipse = playing && (state.grove || chapter.duet || chapter.id==="forest-rehearsal");
    if (!eclipse || !groveArt.backdrop(ctx,state)) scenery(ctx, theme, state, playing);
    ctx.save();
    if (feedback) shakeScene(ctx, feedback, time - feedback.since);
    if (playing && !reducedMotion.matches) {
      const { player, failure } = state;
      if (failure) {
        const age = time - failure.since;
        const amount = 3 * Math.max(0, 1 - age / 0.13);
        ctx.translate(Math.round(amount * Math.cos(age * 130)), Math.round(amount * Math.sin(age * 97)));
      } else if (mode === "walk") {
        const kick = Math.max(0, (player.dash - 0.084) / 0.076);
        const weight = player.pose.impact * player.pose.landing / 0.19;
        ctx.translate(-Math.round(3 * kick * player.facing), Math.round(2 * weight));
      }
    }
    dust(ctx, p, reducedMotion.matches ? 0 : time);
    if (playing) {
      if (state.room.height) ravineWalls(ctx, reducedMotion.matches ? 0 : state.cameraY, p);
      ctx.translate(-Math.round(state.cameraX), -Math.round(state.cameraY));
      if (chapter.id === "plain-meadow") {
        windmill(ctx, 211, 161, 0.78, time, p);
        windmill(ctx, 96, 229, 0.42, time, p);
      }
      if (chapter.id === "plain-windworks") {
        windmill(ctx, 219, 194, 1.05, time, p);
        windmill(ctx, 913, 210, 0.86, time, p);
      }
      if (chapter.id === "plain-crosswind") wellMasonry(ctx, p, time);
      windCurrent(ctx, state.wind, time);
      if (state.bloom !== null) {
        ground(ctx, WIDTH, 268, 186, 92, p, 35);
        grass(ctx, WIDTH, WIDTH + 186, 268, p, 36);
      }
      if (chapter.duet) {
        riverFinale(ctx, state);
        const [,y] = state.room.exit;
        ground(ctx, state.room.width, y, 164, 58, p, 210);
        grass(ctx, state.room.width, state.room.width + 164, y, p, 309);
      }
      roomTerrain(ctx, state, p, time);
      if (state.grove) groveArt.grove(ctx,state);
      if (state.forest) groveArt.thorns(ctx,state);
      machinery(ctx, state, p);
      roomLight(ctx, state, nextIndex);
      roomDevices(ctx, state, p);
      if (mode === "walk" && chapter.level === 0) plainDetails(ctx, state, p, time);
      swingBell(ctx, state.pendulum, state.swingStarted === null ? 0.3 : time - state.swingStarted);
      if (state.room.waveChase) {
        waveRoute(ctx, state, nextIndex, interactLabel, cueTime);
        if (state.pursuit.front) magicWave(ctx, state.pursuit.front, state.chartTime * chapter.bpm / 60);
      } else if (state.forest) {
        lightBridges(ctx, state, p);
        forestStorm(ctx, state);
        forestPartner(ctx, state);
      } else if (state.pursuit) pursuitWind(ctx, state.pursuit.front, state.chartTime * chapter.bpm / 60, time);
      for (const ghost of state.ghosts) {
        ctx.save();
        ctx.globalAlpha = 0.36;
        ctx.translate(ghost.x, ghost.y);
        ctx.scale(ghost.facing, 1);
        ring(ctx, 0, -12, 8, LILAC, false, 1);
        rect(ctx, -5, -5, 10, 4, LILAC);
        ctx.restore();
      }
      const [exitX, exitY] = state.room.exit;
      const unlocked = (state.pursuit ? state.pursuit.phase === "safe" : nextIndex === -1)
        && state.devices.every(device => device.done) && (state.room.required ?? []).every(([key]) => state.used.has(key));
      if (state.bloom !== null) firstTree(ctx, state);
      else if (chapter.id === "home") {
        ctx.save();
        ctx.globalAlpha = 0.42;
        rect(ctx, 546, 202, 7, 65, p.near);
        rect(ctx, 532, 220, 18, 5, p.near);
        rect(ctx, 555, 209, 18, 6, p.near);
        rect(ctx, 504, 264, 17, 4, p.rim);
        ctx.restore();
      } else {
        portal(ctx, exitX, exitY, p, time, 0.78, unlocked);
        const required = state.room.required ?? [];
        required.forEach(([key], i) => {
          const x = exitX + (i - (required.length - 1) / 2) * 9;
          const y = exitY - 9;
          ring(ctx, x, y, 2.6, state.used.has(key) ? "#e4ffd5" : "#ba835e", true, 1);
          if (state.used.has(key)) fillCircle(ctx, x, y, 1.25, MINT);
        });
      }
      if (chapter.id === "plain") rabbit(ctx, 99, exitY, p.spark, time);
      if (chapter.id === "desert") rabbit(ctx, 548, exitY, p.spark, time);
      if (mode === "rhythm") rhythmScene(ctx, state, p, nextIndex);
      else if (state.bloom !== null) sprite(ctx, state.player.x, state.player.y, 1, time);
      else spirit(ctx, state);
      if (state.target && !state.target.needs?.some(key => !state.used.has(key))) {
        const { x, y, kind } = state.target;
        const center = y - (kind === "magnet" ? 0 : 16);
        const pulse = reducedMotion.matches ? 0 : 2 * Math.sin(time * 5);
        if (kind !== "exit" && kind !== "swap") ring(ctx, x, center, 19 + pulse, GOLD, true, 1);
        gateBadge(ctx, x, Math.max(state.cameraY + 14, center - (kind === "exit" ? 44 : 35) + pulse), interactLabel);
      }
    } else {
      terrain(ctx, [[0, WIDTH]], [], p);
      if (mode === "menu") {
        portal(ctx, 480, FLOOR, p, time, 3.12);
        ring(ctx, 444, 177, 46 + Math.sin(time) * 2, MINT, false, 2);
        ring(ctx, 513, 174, 50 + Math.sin(time + 2) * 2, LILAC, true, 2);
        sprite(ctx, 555, FLOOR, -1, time);
      } else if (chapter?.id === "home") {
        sprout(ctx, 471, FLOOR);
        sprite(ctx, 435, FLOOR, 1, time);
      } else {
        storyScene(ctx, chapter, p, time, state.line);
      }
    }
    ctx.restore();
    if (nextIndex !== -1 && !state.failure) {
      const next = state.events[nextIndex];
      if (state.room.waveChase && next.type === "travel") return;
      if (state.pursuit && (Math.abs(next.x - state.player.x) > 190 || Math.abs(next.y - state.player.y) > 125
        || next.time - cueTime > (chapter.visualLead ?? 1) * 60 / chapter.bpm)) return;
      const following = state.events[nextIndex + 1];
      ctx.save();
      ctx.translate(-Math.round(state.cameraX), -Math.round(state.cameraY));
      if (!state.pursuit && following && following.time - cueTime <= 97 / chapter.bpm) {
        ctx.globalAlpha = 0.38;
        ring(ctx, following.x, following.y - 56, 7, following.type === "interact" ? LILAC : MINT, false, 1);
        ctx.globalAlpha = 1;
      }
      drawCue(ctx, next, cueTime, chapter);
      ctx.restore();
    }
  }

  function rhythmScene(ctx, state, p, nextIndex) {
    const { events, player, visualTime, chapter, feedback } = state;
    for (const [index, event] of events.entries()) {
      if (!event.plate) {
        if (event.anchor && event.block > state.pursuit.swept) {
          const [x, y] = event.anchor;
          const lit = event.status !== "pending";
          ring(ctx, x, y, 13, lit ? MINT : GOLD, true, 1.5);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.PI / 4);
          rect(ctx, -4, -4, 8, 8, lit ? "#c7ffdb" : "#fff0b1");
          ctx.restore();
        } else if (chapter.run === "sand" && event.type === "interact" && event.block > state.pursuit.swept) {
          const lit = event.status !== "pending";
          const hue = lit ? MINT : LILAC;
          rect(ctx, event.x - 9, event.y - 4, 18, 4, "#695379");
          rect(ctx, event.x - 2, event.y - 23, 4, 22, "#695379");
          ring(ctx, event.x, event.y - 24, 7, hue, true, 1.6);
          fillCircle(ctx, event.x, event.y - 24, lit ? 4 : 2.4, hue);
        }
        if (!state.room.waveChase && state.pursuit.phase === "running" && index === nextIndex) {
          const remaining = (event.time - state.chartTime) * chapter.bpm / 60;
          const lead = chapter.visualLead ?? 1;
          if (remaining < lead) {
            ctx.save();
            ctx.globalAlpha = 0.35 + 0.65 * (1 - Math.max(0, remaining / lead));
            const color = event.type === "travel" ? GOLD : event.type === "interact" ? LILAC : MINT;
            const [x, , width] = event.support;
            const left = Math.max(x, event.x - 22);
            const right = Math.min(x + width, event.x + 22);
            rect(ctx, left, event.y - 2, right - left, 2, color);
            fillCircle(ctx, event.x, event.y - 5, 2, event.type === "interact" ? "#f5e5ff" : "#eaffcf");
            if (event.type === "jump" || event.type === "chord") {
              const tip = event.x + 12 * event.direction;
              ctx.strokeStyle = color;
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(tip - 4 * event.direction, event.y - 10);
              ctx.lineTo(tip, event.y - 6);
              ctx.lineTo(tip - 4 * event.direction, event.y - 2);
              ctx.stroke();
            }
            ctx.restore();
          }
        }
        continue;
      }
      const [x, y, w, h] = event.plate;
      const active = event.status !== "pending";
      const color = event.type === "interact" ? LILAC : MINT;
      if (index === nextIndex) {
        const marker = 0.64 + Math.sin(visualTime * 6) * 0.3;
        ctx.globalAlpha = marker;
        rect(ctx, event.x - 7, event.y - 2, 14, 3, color);
        ctx.globalAlpha = 1;
      }
      if (state.failure?.collapse && index === state.failure.plate) {
        fallingShards(ctx, x, y, w, visualTime - state.failure.since);
      } else if (active) {
        ground(ctx, x, y, w, h, p, index + 78);
        rect(ctx, x + 2, y, w - 4, 2, color);
      } else {
        ctx.globalAlpha = index === nextIndex ? 0.76 : 0.27;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.strokeRect(Math.round(x), y + 0.5, w, h);
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      if (event.type === "interact") ring(ctx, event.x, event.y - 25, 8, color, true, 2);
    }

    if (chapter.duet) {
      const final = feedback?.type === "harmony";
      const mark = events.at(-1);
      const beat = state.chartTime * chapter.bpm / 60;
      const remaining = mark.beat - beat;
      const pulse = 1 + Math.sin(visualTime * 2) * 3;
      const blend = final ? Math.min(1, (visualTime - feedback.since) * 1.8) : 0;
      const x = mark.x + (player.x - mark.x) * blend;
      const y = mark.y - 56 + (player.y - mark.y) * blend;
      const separation = Math.max(0, Math.min(92, remaining * 24));
      ctx.globalAlpha = final ? Math.max(0, 1 - (visualTime - feedback.since)) : remaining < 4 && remaining >= 0 ? 0.39 : 0;
      ring(ctx, x - separation, y, 34 + pulse, final ? "#fff1af" : MINT, false, 2);
      ring(ctx, x + separation, y, 34 + pulse, final ? "#fff1af" : LILAC, true, 2);
      ctx.globalAlpha = 1;
      if (final) {
        const fraction = Math.min(1, (visualTime - feedback.since) / 1.04);
        ctx.globalAlpha = (1 - fraction) * 0.82;
        ring(ctx, x, y, 38 + fraction * 75, "#fff2b7", false, 2);
        for (let i = 0; i < 20; i += 1) {
          const angle = (i / 20) * Math.PI * 2;
          const distance = (34 + i % 3 * 8) + fraction * 75;
          rect(ctx, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, 3, 3, "#ffe6ab");
        }
        ctx.globalAlpha = 1;
        if (fraction < 0.72) sprite(ctx, player.x + (1 - fraction / 0.72) * 43, player.y, -1, visualTime, idlePose, true);
      }
    }
    spirit(ctx, state, chapter.mirror);
    if (feedback) {
      const age = visualTime - feedback.since;
      const perfect = feedback.judgment === "perfect";
      if (perfect && !(state.room.waveChase && feedback.action === "jump")) perfectBurst(ctx, feedback, age);
      if (age >= 0.75 || (feedback.type === "harmony" && !perfect)) return;
      const opacity = 1 - age / 0.75;
      const y = state.failure ? Math.max(state.cameraY + 55, state.failure.y - 54)
        : perfect ? feedback.y - 22 : Math.max(90, player.y - 39);
      ctx.globalAlpha = opacity;
      ctx.font = perfect ? "bold 16px Consolas, monospace" : "bold 15px 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = feedback.color;
      ctx.textAlign = "center";
      ctx.strokeStyle = "#111c2a";
      ctx.lineWidth = 3;
      ctx.strokeText(feedback.label, feedback.x, y - age * 24);
      ctx.fillText(feedback.label, feedback.x, y - age * 24);
      ctx.globalAlpha = 1;
    }
  }

  Object.assign(window.Echoes, { render, rhythmCue, width: WIDTH, height: HEIGHT, floor: FLOOR });
})();

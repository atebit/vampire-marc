/* Web of Night — procedural texture generation (no image assets needed).
   All creature sprites are drawn facing UP; game code rotates them with +90° offset. */
(function () {
  'use strict';

  function g(scene) {
    return scene.make.graphics({ x: 0, y: 0, add: false });
  }

  // ---------- Player spider (48x48, two leg frames) ----------
  function spiderLegs(gr, cx, cy, spread, color, lw) {
    gr.lineStyle(lw, color, 1);
    // 4 legs per side, each with a knee joint
    var defs = [
      { a: -1.15, len: 15 }, { a: -0.55, len: 17 }, { a: 0.25, len: 17 }, { a: 0.95, len: 15 }
    ];
    for (var side = -1; side <= 1; side += 2) {
      for (var i = 0; i < defs.length; i++) {
        var d = defs[i];
        var ang = d.a + spread * (i % 2 === 0 ? 1 : -1);
        var kx = cx + side * Math.cos(ang * 0.7) * d.len * 0.6;
        var ky = cy + Math.sin(ang) * d.len * 0.62 - 3;
        var ex = cx + side * Math.cos(ang * 0.7) * d.len * 1.15;
        var ey = cy + Math.sin(ang) * d.len * 1.05 + 2;
        gr.beginPath();
        gr.moveTo(cx + side * 4, cy - 2 + i * 2.4);
        gr.lineTo(kx, ky - 4);
        gr.lineTo(ex, ey);
        gr.strokePath();
      }
    }
  }

  function drawSpider(scene, key, frame) {
    var gr = g(scene);
    var cx = 24, cy = 24;
    spiderLegs(gr, cx, cy, frame === 0 ? 0.10 : -0.10, 0x14141c, 3);
    // abdomen
    gr.fillStyle(0x241d31, 1);
    gr.fillEllipse(cx, cy + 7, 21, 25);
    gr.fillStyle(0x2f2742, 1);
    gr.fillEllipse(cx - 2, cy + 5, 14, 18);
    // violet chevron markings
    gr.fillStyle(0x8a5cff, 0.9);
    gr.fillTriangle(cx, cy + 1, cx - 5, cy + 7, cx + 5, cy + 7);
    gr.fillTriangle(cx, cy + 7, cx - 4, cy + 12, cx + 4, cy + 12);
    gr.fillStyle(0xff3355, 1);
    gr.fillCircle(cx, cy + 15, 2.2);
    // cephalothorax
    gr.fillStyle(0x3a3150, 1);
    gr.fillEllipse(cx, cy - 8, 14, 13);
    // eyes
    gr.fillStyle(0xff4466, 1);
    gr.fillCircle(cx - 3, cy - 13, 1.8);
    gr.fillCircle(cx + 3, cy - 13, 1.8);
    gr.fillStyle(0xffaabb, 1);
    gr.fillCircle(cx - 3.6, cy - 13.6, 0.7);
    gr.fillCircle(cx + 2.4, cy - 13.6, 0.7);
    gr.generateTexture(key, 48, 48);
    gr.destroy();
  }

  // ---------- Spiderling (20x20) ----------
  function drawSpiderling(scene, key, frame) {
    var gr = g(scene);
    var cx = 10, cy = 10;
    gr.lineStyle(1.5, 0x181420, 1);
    for (var side = -1; side <= 1; side += 2) {
      for (var i = 0; i < 3; i++) {
        var sp = (frame === 0 ? 1 : -1) * 1.5;
        gr.beginPath();
        gr.moveTo(cx, cy);
        gr.lineTo(cx + side * 8, cy - 5 + i * 5 + sp);
        gr.strokePath();
      }
    }
    gr.fillStyle(0x2f2742, 1);
    gr.fillEllipse(cx, cy + 2, 9, 11);
    gr.fillStyle(0x3a3150, 1);
    gr.fillCircle(cx, cy - 4, 3.5);
    gr.fillStyle(0x8a5cff, 1);
    gr.fillCircle(cx, cy + 2, 2);
    gr.fillStyle(0xff4466, 1);
    gr.fillCircle(cx - 1.4, cy - 5.4, 0.8);
    gr.fillCircle(cx + 1.4, cy - 5.4, 0.8);
    gr.generateTexture(key, 20, 20);
    gr.destroy();
  }

  // ---------- Fly (28x30) ----------
  function drawFly(scene, key, frame) {
    var gr = g(scene);
    var cx = 14, cy = 15;
    // wings
    var wl = frame === 0 ? 0.55 : 0.95;
    gr.fillStyle(0xbfd8e8, 0.45);
    gr.fillEllipse(cx - 7, cy + 4 * wl, 9, 13);
    gr.fillEllipse(cx + 7, cy + 4 * wl, 9, 13);
    // body
    gr.fillStyle(0x4a545c, 1);
    gr.fillEllipse(cx, cy + 3, 11, 15);
    gr.fillStyle(0x39424a, 1);
    gr.fillEllipse(cx, cy + 6, 8, 9);
    // stripes
    gr.lineStyle(1, 0x2a3138, 1);
    gr.beginPath(); gr.moveTo(cx - 4, cy + 3); gr.lineTo(cx + 4, cy + 3); gr.strokePath();
    gr.beginPath(); gr.moveTo(cx - 4, cy + 6); gr.lineTo(cx + 4, cy + 6); gr.strokePath();
    // head + red eyes
    gr.fillStyle(0x39424a, 1);
    gr.fillCircle(cx, cy - 6, 4.5);
    gr.fillStyle(0xd33e3e, 1);
    gr.fillCircle(cx - 2.6, cy - 7, 2.4);
    gr.fillCircle(cx + 2.6, cy - 7, 2.4);
    gr.fillStyle(0xff9a9a, 1);
    gr.fillCircle(cx - 3.2, cy - 7.8, 0.8);
    gr.fillCircle(cx + 2, cy - 7.8, 0.8);
    gr.generateTexture(key, 28, 30);
    gr.destroy();
  }

  // ---------- Beetle (36x40) ----------
  function drawBeetle(scene, key, frame) {
    var gr = g(scene);
    var cx = 18, cy = 20;
    // legs
    gr.lineStyle(2.5, 0x2b1a0c, 1);
    for (var side = -1; side <= 1; side += 2) {
      for (var i = 0; i < 3; i++) {
        var sp = (frame === 0 ? 1 : -1) * (i % 2 === 0 ? 2 : -2);
        gr.beginPath();
        gr.moveTo(cx + side * 6, cy - 6 + i * 7);
        gr.lineTo(cx + side * 15, cy - 9 + i * 8 + sp);
        gr.strokePath();
      }
    }
    // elytra
    gr.fillStyle(0x5b371c, 1);
    gr.fillEllipse(cx, cy + 3, 24, 29);
    gr.fillStyle(0x6f4526, 1);
    gr.fillEllipse(cx - 4, cy + 2, 12, 24);
    gr.lineStyle(1.5, 0x3a2210, 1);
    gr.beginPath(); gr.moveTo(cx, cy - 9); gr.lineTo(cx, cy + 17); gr.strokePath();
    // spots
    gr.fillStyle(0x3a2210, 1);
    gr.fillCircle(cx - 6, cy, 1.5); gr.fillCircle(cx + 6, cy + 2, 1.5);
    gr.fillCircle(cx - 5, cy + 9, 1.5); gr.fillCircle(cx + 5, cy + 10, 1.5);
    // pronotum + head
    gr.fillStyle(0x412813, 1);
    gr.fillEllipse(cx, cy - 10, 16, 10);
    gr.fillStyle(0x2b1a0c, 1);
    gr.fillCircle(cx, cy - 16, 4.5);
    // mandibles
    gr.lineStyle(2, 0x2b1a0c, 1);
    gr.beginPath(); gr.moveTo(cx - 3, cy - 19); gr.lineTo(cx - 6, cy - 23); gr.strokePath();
    gr.beginPath(); gr.moveTo(cx + 3, cy - 19); gr.lineTo(cx + 6, cy - 23); gr.strokePath();
    gr.fillStyle(0xffcc66, 1);
    gr.fillCircle(cx - 2, cy - 17, 1); gr.fillCircle(cx + 2, cy - 17, 1);
    gr.generateTexture(key, 36, 46);
    gr.destroy();
  }

  // ---------- Wasp (34x42) ----------
  function drawWasp(scene, key, frame, scale, crown) {
    scale = scale || 1;
    var W = Math.ceil(34 * scale), H = Math.ceil(46 * scale);
    var gr = g(scene);
    var cx = W / 2, cy = H / 2;
    var s = scale;
    // wings
    var wspread = frame === 0 ? 10 : 13;
    gr.fillStyle(0xcfe6f5, 0.5);
    gr.fillEllipse(cx - wspread * s, cy - 2 * s, 12 * s, 20 * s);
    gr.fillEllipse(cx + wspread * s, cy - 2 * s, 12 * s, 20 * s);
    // abdomen striped
    gr.fillStyle(0xe8b430, 1);
    gr.fillEllipse(cx, cy + 8 * s, 16 * s, 22 * s);
    gr.fillStyle(0x241d12, 1);
    gr.fillRect(cx - 8 * s, cy + 2 * s, 16 * s, 3.4 * s);
    gr.fillRect(cx - 7.6 * s, cy + 9 * s, 15.2 * s, 3.4 * s);
    gr.fillRect(cx - 5.5 * s, cy + 15 * s, 11 * s, 3 * s);
    // stinger
    gr.fillStyle(0x241d12, 1);
    gr.fillTriangle(cx - 2 * s, cy + 18 * s, cx + 2 * s, cy + 18 * s, cx, cy + 23 * s);
    // thorax
    gr.fillStyle(0x38290f, 1);
    gr.fillEllipse(cx, cy - 6 * s, 13 * s, 12 * s);
    // head
    gr.fillStyle(0x241d12, 1);
    gr.fillCircle(cx, cy - 14 * s, 5 * s);
    gr.fillStyle(0xe8b430, 1);
    gr.fillCircle(cx - 2.4 * s, cy - 15 * s, 1.7 * s);
    gr.fillCircle(cx + 2.4 * s, cy - 15 * s, 1.7 * s);
    // antennae
    gr.lineStyle(1.5 * s, 0x241d12, 1);
    gr.beginPath(); gr.moveTo(cx - 2 * s, cy - 18 * s); gr.lineTo(cx - 5 * s, cy - 22 * s); gr.strokePath();
    gr.beginPath(); gr.moveTo(cx + 2 * s, cy - 18 * s); gr.lineTo(cx + 5 * s, cy - 22 * s); gr.strokePath();
    if (crown) {
      gr.fillStyle(0xffd75e, 1);
      gr.fillTriangle(cx - 6 * s, cy - 18 * s, cx - 4 * s, cy - 25 * s, cx - 2 * s, cy - 18 * s);
      gr.fillTriangle(cx - 2 * s, cy - 19 * s, cx, cy - 27 * s, cx + 2 * s, cy - 19 * s);
      gr.fillTriangle(cx + 2 * s, cy - 18 * s, cx + 4 * s, cy - 25 * s, cx + 6 * s, cy - 18 * s);
    }
    gr.generateTexture(key, W, H);
    gr.destroy();
  }

  // ---------- Moth (40x34) ----------
  function drawMoth(scene, key, frame) {
    var gr = g(scene);
    var cx = 20, cy = 17;
    var lift = frame === 0 ? 0 : 3;
    // wings
    gr.fillStyle(0xcabd93, 1);
    gr.fillEllipse(cx - 10, cy - 3 + lift, 18, 15);
    gr.fillEllipse(cx + 10, cy - 3 + lift, 18, 15);
    gr.fillStyle(0xb0a077, 1);
    gr.fillEllipse(cx - 9, cy + 7 + lift * 0.6, 12, 10);
    gr.fillEllipse(cx + 9, cy + 7 + lift * 0.6, 12, 10);
    // wing eyespots
    gr.fillStyle(0x5e5138, 1);
    gr.fillCircle(cx - 11, cy - 3 + lift, 3.4);
    gr.fillCircle(cx + 11, cy - 3 + lift, 3.4);
    gr.fillStyle(0xe8dfc4, 1);
    gr.fillCircle(cx - 11, cy - 3 + lift, 1.4);
    gr.fillCircle(cx + 11, cy - 3 + lift, 1.4);
    // fuzzy body
    gr.fillStyle(0x8d7f5c, 1);
    gr.fillEllipse(cx, cy + 3, 8, 16);
    gr.fillStyle(0xa4956e, 1);
    gr.fillEllipse(cx, cy - 2, 8, 7);
    gr.fillStyle(0x5e5138, 1);
    gr.fillCircle(cx, cy - 7, 3);
    // feather antennae
    gr.lineStyle(1.5, 0x5e5138, 1);
    gr.beginPath(); gr.moveTo(cx - 1, cy - 9); gr.lineTo(cx - 6, cy - 14); gr.strokePath();
    gr.beginPath(); gr.moveTo(cx + 1, cy - 9); gr.lineTo(cx + 6, cy - 14); gr.strokePath();
    gr.generateTexture(key, 40, 34);
    gr.destroy();
  }

  // ---------- Firefly (26x32) ----------
  function drawFirefly(scene, key, frame) {
    var gr = g(scene);
    var cx = 13, cy = 16;
    // glow
    var glow = frame === 0 ? 0.35 : 0.6;
    gr.fillStyle(0xb8ff4d, glow * 0.35);
    gr.fillCircle(cx, cy + 8, 11);
    gr.fillStyle(0xb8ff4d, glow * 0.5);
    gr.fillCircle(cx, cy + 8, 7);
    // wings
    gr.fillStyle(0xcfe0d8, 0.4);
    gr.fillEllipse(cx - 6, cy - 1, 8, 12);
    gr.fillEllipse(cx + 6, cy - 1, 8, 12);
    // body
    gr.fillStyle(0x33281e, 1);
    gr.fillEllipse(cx, cy, 9, 14);
    // glowing abdomen
    gr.fillStyle(0xd6ff7a, 1);
    gr.fillEllipse(cx, cy + 7, 7, 8);
    // head shield
    gr.fillStyle(0xa3402e, 1);
    gr.fillEllipse(cx, cy - 7, 9, 6);
    gr.fillStyle(0x1c1410, 1);
    gr.fillCircle(cx, cy - 8, 2);
    gr.generateTexture(key, 26, 32);
    gr.destroy();
  }

  // ---------- Projectiles / pickups / fx ----------
  function drawBolt(scene) {
    var gr = g(scene);
    gr.fillStyle(0xffffff, 0.25); gr.fillCircle(9, 9, 8);
    gr.fillStyle(0xe8f4ff, 0.85); gr.fillCircle(9, 9, 5);
    gr.fillStyle(0xffffff, 1); gr.fillCircle(9, 9, 3);
    gr.generateTexture('bolt', 18, 18);
    gr.destroy();
  }

  function drawGem(scene, key, color, hi, size) {
    var gr = g(scene);
    var c = size / 2;
    gr.fillStyle(color, 1);
    gr.fillTriangle(c, 1, size - 1, c, c, size - 1);
    gr.fillTriangle(c, 1, 1, c, c, size - 1);
    gr.fillStyle(hi, 1);
    gr.fillTriangle(c, 3, c * 1.45, c, c, size - 3);
    gr.generateTexture(key, size, size);
    gr.destroy();
  }

  function drawAura(scene) {
    var size = 160, c = size / 2;
    var gr = g(scene);
    for (var i = 0; i < 20; i++) {
      gr.fillStyle(0x59d648, 0.012 + i * 0.003);
      gr.fillCircle(c, c, c - i * (c / 22));
    }
    gr.lineStyle(2, 0x7dff5e, 0.35);
    gr.strokeCircle(c, c, c - 2);
    gr.generateTexture('aura', size, size);
    gr.destroy();
  }

  function drawWebTrap(scene) {
    var size = 96, c = size / 2, R = c - 2;
    var gr = g(scene);
    gr.fillStyle(0xdfeaf2, 0.10);
    gr.fillCircle(c, c, R);
    gr.lineStyle(1.5, 0xdfeaf2, 0.55);
    var spokes = 8, i, a;
    for (i = 0; i < spokes; i++) {
      a = (i / spokes) * Math.PI * 2;
      gr.beginPath(); gr.moveTo(c, c);
      gr.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R);
      gr.strokePath();
    }
    for (var r = R * 0.25; r <= R; r += R * 0.25) {
      gr.beginPath();
      for (i = 0; i <= spokes; i++) {
        a = (i / spokes) * Math.PI * 2;
        var px = c + Math.cos(a) * r, py = c + Math.sin(a) * r;
        if (i === 0) gr.moveTo(px, py); else gr.lineTo(px, py);
      }
      gr.strokePath();
    }
    gr.generateTexture('webtrap', size, size);
    gr.destroy();
  }

  function drawParticle(scene) {
    var gr = g(scene);
    gr.fillStyle(0xffffff, 1);
    gr.fillCircle(4, 4, 4);
    gr.generateTexture('particle', 8, 8);
    gr.destroy();
  }

  function drawShadow(scene) {
    var gr = g(scene);
    gr.fillStyle(0x000000, 0.30);
    gr.fillEllipse(16, 8, 30, 14);
    gr.generateTexture('shadow', 32, 16);
    gr.destroy();
  }

  function drawJoystick(scene) {
    var gr = g(scene);
    gr.lineStyle(3, 0xffffff, 0.25);
    gr.strokeCircle(60, 60, 56);
    gr.fillStyle(0xffffff, 0.06);
    gr.fillCircle(60, 60, 56);
    gr.generateTexture('joy-base', 120, 120);
    gr.destroy();
    gr = g(scene);
    gr.fillStyle(0xffffff, 0.30);
    gr.fillCircle(26, 26, 24);
    gr.lineStyle(2, 0xffffff, 0.5);
    gr.strokeCircle(26, 26, 24);
    gr.generateTexture('joy-thumb', 52, 52);
    gr.destroy();
  }

  // ---------- Ground tile (256x256) ----------
  function drawGround(scene) {
    var size = 256;
    var gr = g(scene);
    gr.fillStyle(0x1c2719, 1);
    gr.fillRect(0, 0, size, size);
    var rnd = new Phaser.Math.RandomDataGenerator(['web-of-night']);
    var i;
    // mottled soil
    for (i = 0; i < 160; i++) {
      var shade = rnd.pick([0x16200f, 0x233118, 0x192b15, 0x2a3d20]);
      gr.fillStyle(shade, rnd.realInRange(0.25, 0.7));
      gr.fillCircle(rnd.between(0, size), rnd.between(0, size), rnd.between(3, 14));
    }
    // grass blades
    for (i = 0; i < 90; i++) {
      var gx = rnd.between(0, size), gy = rnd.between(0, size);
      gr.lineStyle(1, rnd.pick([0x35521f, 0x406127, 0x2c481c]), rnd.realInRange(0.5, 0.9));
      gr.beginPath();
      gr.moveTo(gx, gy);
      gr.lineTo(gx + rnd.between(-3, 3), gy - rnd.between(4, 9));
      gr.strokePath();
    }
    // pebbles
    for (i = 0; i < 14; i++) {
      var px = rnd.between(0, size), py = rnd.between(0, size);
      gr.fillStyle(0x3a3d42, 0.8);
      gr.fillEllipse(px, py, rnd.between(5, 9), rnd.between(4, 6));
      gr.fillStyle(0x54585e, 0.5);
      gr.fillEllipse(px - 1, py - 1, 3, 2);
    }
    // faint web strands
    gr.lineStyle(1, 0xcfe0ea, 0.08);
    for (i = 0; i < 6; i++) {
      var x1 = rnd.between(0, size), y1 = rnd.between(0, size);
      gr.beginPath();
      gr.moveTo(x1, y1);
      gr.lineTo(x1 + rnd.between(-90, 90), y1 + rnd.between(-90, 90));
      gr.strokePath();
    }
    gr.generateTexture('ground', size, size);
    gr.destroy();
  }

  // ---------- Vignette (canvas radial gradient) ----------
  function drawVignette(scene) {
    var size = 512;
    var tex = scene.textures.createCanvas('vignette', size, size);
    var ctx = tex.getContext();
    var grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.33, size / 2, size / 2, size * 0.52);
    grad.addColorStop(0, 'rgba(4,6,10,0)');
    grad.addColorStop(1, 'rgba(4,6,10,0.55)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }

  window.makeTextures = function (scene) {
    drawSpider(scene, 'spider0', 0);
    drawSpider(scene, 'spider1', 1);
    drawSpiderling(scene, 'spiderling0', 0);
    drawSpiderling(scene, 'spiderling1', 1);
    drawFly(scene, 'fly0', 0); drawFly(scene, 'fly1', 1);
    drawBeetle(scene, 'beetle0', 0); drawBeetle(scene, 'beetle1', 1);
    drawWasp(scene, 'wasp0', 0, 1, false); drawWasp(scene, 'wasp1', 1, 1, false);
    drawMoth(scene, 'moth0', 0); drawMoth(scene, 'moth1', 1);
    drawFirefly(scene, 'firefly0', 0); drawFirefly(scene, 'firefly1', 1);
    drawWasp(scene, 'queen0', 0, 3.1, true); drawWasp(scene, 'queen1', 1, 3.1, true);
    drawBolt(scene);
    drawGem(scene, 'gem', 0x35d24a, 0x9dffab, 16);
    drawGem(scene, 'gemgold', 0xf2b632, 0xffe9a3, 22);
    drawAura(scene);
    drawWebTrap(scene);
    drawParticle(scene);
    drawShadow(scene);
    drawJoystick(scene);
    drawGround(scene);
    drawVignette(scene);
  };
})();

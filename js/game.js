/* ============================================================
   WEB OF NIGHT — a spider-vs-bugs survivors game (Phaser 3 / WebGL)
   You are the spider. They are the swarm. Survive until the
   Hornet Queen falls.
   ============================================================ */
(function () {
'use strict';

var IS_TOUCH = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
               ('ontouchstart' in window && navigator.maxTouchPoints > 0);

var BOSS_AT = 240;          // seconds until the Hornet Queen
var MAX_ENEMIES = 220;
var MAX_GEMS = 300;

// ---------------- enemy archetypes ----------------
var ETYPES = {
  fly:     { tex: 'fly',     speed: 100, hp: 10,  dmg: 7,  xp: 1, r: 10, anim: 14 },
  beetle:  { tex: 'beetle',  speed: 44,  hp: 48,  dmg: 14, xp: 3, r: 14, anim: 6  },
  wasp:    { tex: 'wasp',    speed: 118, hp: 18,  dmg: 10, xp: 2, r: 11, anim: 18, dasher: true },
  moth:    { tex: 'moth',    speed: 74,  hp: 26,  dmg: 10, xp: 2, r: 13, anim: 8,  drifter: true },
  firefly: { tex: 'firefly', speed: 84,  hp: 34,  dmg: 12, xp: 5, r: 11, anim: 12, gold: true },
  queen:   { tex: 'queen',   speed: 66,  hp: 3200, dmg: 26, r: 44, anim: 14, boss: true, dasher: true }
};

// ---------------- weapon level tables ----------------
var BOLT = {
  count:  [1, 2, 2, 3, 3, 4, 4, 5],
  pierce: [0, 0, 1, 1, 2, 2, 3, 3],
  dmg:    [8, 8, 11, 11, 14, 15, 18, 22],
  cd:     [900, 900, 850, 850, 800, 750, 700, 590]
};
var AURA = {
  radius: [70, 85, 98, 112, 126, 142],
  dps:    [7, 9, 12, 15, 19, 25]
};
var LINGS = {
  count: [1, 2, 3, 4, 5, 6],
  dmg:   [9, 11, 13, 15, 18, 22],
  spin:  [2.2, 2.3, 2.4, 2.5, 2.7, 3.0]
};
var TRAP = {
  interval: [3800, 3500, 3200, 3000, 2800, 2500],
  radius:   [44, 50, 56, 62, 68, 76],
  slow:     [0.42, 0.46, 0.50, 0.54, 0.58, 0.64],
  dps:      [4, 6, 8, 10, 13, 16],
  dur:      [3000, 3300, 3600, 3900, 4300, 4800]
};

// ---------------- upgrade catalog ----------------
var UPGRADES = [
  { id: 'bolt',   kind: 'weapon', max: 8, name: 'Web Bolt',
    desc: function (l) { return 'Spit sticky silk at the nearest bug.\n' + BOLT.count[l - 1] + ' bolt' + (BOLT.count[l - 1] > 1 ? 's' : '') + ' · ' + BOLT.dmg[l - 1] + ' dmg · pierce ' + BOLT.pierce[l - 1]; } },
  { id: 'aura',   kind: 'weapon', max: 6, name: 'Venom Haze',
    desc: function (l) { return 'A toxic cloud clings to you,\nmelting anything that crawls close.\n' + AURA.dps[l - 1] + ' dmg/s · radius ' + AURA.radius[l - 1]; } },
  { id: 'lings',  kind: 'weapon', max: 6, name: 'Spiderlings',
    desc: function (l) { return 'Loyal hatchlings orbit you\nand bite whatever they touch.\n' + LINGS.count[l - 1] + ' spiderling' + (LINGS.count[l - 1] > 1 ? 's' : '') + ' · ' + LINGS.dmg[l - 1] + ' dmg'; } },
  { id: 'trap',   kind: 'weapon', max: 6, name: 'Silk Snare',
    desc: function (l) { return 'Leave webs behind you that\nslow and shred the swarm.\n' + Math.round(TRAP.slow[l - 1] * 100) + '% slow · ' + TRAP.dps[l - 1] + ' dmg/s'; } },
  { id: 'speed',  kind: 'passive', max: 5, name: 'Swift Legs',   desc: function () { return 'All eight of them, faster.\n+9% move speed'; } },
  { id: 'hp',     kind: 'passive', max: 5, name: 'Thick Chitin', desc: function () { return 'Harden your carapace.\n+25 max HP and heal 25'; } },
  { id: 'dmg',    kind: 'passive', max: 5, name: 'Sharp Fangs',  desc: function () { return 'Grind them to a point.\n+10% damage'; } },
  { id: 'pickup', kind: 'passive', max: 5, name: 'Silk Sense',   desc: function () { return 'Feel every tremor in the web.\n+30% pickup range'; } },
  { id: 'rate',   kind: 'passive', max: 5, name: 'Quick Spinneret', desc: function () { return 'Silk flows like water.\n+8% attack speed'; } }
];

// ============================================================
// BOOT
// ============================================================
var BootScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function BootScene() { Phaser.Scene.call(this, { key: 'Boot' }); },
  create: function () {
    window.makeTextures(this);
    var mk = function (scene, key, rate) {
      scene.anims.create({
        key: key + '-walk',
        frames: [{ key: key + '0' }, { key: key + '1' }],
        frameRate: rate, repeat: -1
      });
    };
    mk(this, 'spider', 12);
    mk(this, 'spiderling', 12);
    var t;
    for (t in ETYPES) mk(this, ETYPES[t].tex, ETYPES[t].anim);
    this.scene.start('Menu');
  }
});

// ============================================================
// MENU
// ============================================================
var MenuScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function MenuScene() { Phaser.Scene.call(this, { key: 'Menu' }); },

  create: function (data) {
    var self = this;
    this._started = false;
    this.cameras.main.setBackgroundColor('#0a0d12');
    this.bg = this.add.tileSprite(0, 0, 10, 10, 'ground').setOrigin(0).setAlpha(0.5);
    this.vig = this.add.image(0, 0, 'vignette');

    this.spider = this.add.sprite(0, 0, 'spider0').setScale(3.4);
    this.spider.play('spider-walk');

    this.title = this.add.text(0, 0, 'WEB  OF  NIGHT', {
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontSize: '54px', color: '#e8ddff', fontStyle: 'bold'
    }).setOrigin(0.5).setShadow(0, 4, '#7a3cff', 18, false, true);

    this.sub = this.add.text(0, 0, 'You are the spider.  They are the swarm.', {
      fontFamily: 'Georgia, serif', fontSize: '19px', color: '#9aa7b8', fontStyle: 'italic'
    }).setOrigin(0.5);

    var controls = IS_TOUCH
      ? 'DRAG anywhere to move — your fangs do the rest'
      : 'WASD / ARROW KEYS to move — your fangs do the rest';
    var extra = IS_TOUCH ? '' : '\nP pause · M mute';
    this.ctrl = this.add.text(0, 0,
      controls + '\n\nSurvive the night. Slay the HORNET QUEEN.' + extra, {
        fontFamily: 'Verdana, sans-serif', fontSize: '15px', color: '#c9d4e0',
        align: 'center', lineSpacing: 7
      }).setOrigin(0.5);

    this.prompt = this.add.text(0, 0, IS_TOUCH ? '— TAP TO BEGIN —' : '— PRESS SPACE OR CLICK TO BEGIN —', {
      fontFamily: 'Verdana, sans-serif', fontSize: '17px', color: '#ffd75e', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.tweens.add({ targets: this.prompt, alpha: 0.25, duration: 700, yoyo: true, repeat: -1 });

    if (data && data.stats) {
      this.last = this.add.text(0, 0, data.stats, {
        fontFamily: 'Verdana, sans-serif', fontSize: '13px', color: '#7d8a99', align: 'center'
      }).setOrigin(0.5);
    }

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', function () { self.scale.off('resize', self.layout, self); });

    var start = function () {
      if (self._started) return;
      self._started = true;
      window.SFX.ensure();
      window.SFX.pickup();
      window.SFX.startMusic();
      self.cameras.main.fadeOut(350, 4, 6, 10);
      self.cameras.main.once('camerafadeoutcomplete', function () {
        self.scene.start('Game');
      });
    };
    this.input.on('pointerdown', start);
    this.input.keyboard.on('keydown-SPACE', start);
    this.input.keyboard.on('keydown-ENTER', start);
  },

  layout: function () {
    var w = this.scale.width, h = this.scale.height;
    this.bg.setSize(w, h);
    this.vig.setPosition(w / 2, h / 2).setDisplaySize(w * 1.25, h * 1.25);
    var narrow = w < 620;
    this.title.setFontSize(narrow ? Math.max(30, w * 0.075) : 54).setPosition(w / 2, h * 0.20);
    this.sub.setPosition(w / 2, h * 0.20 + (narrow ? 38 : 52)).setFontSize(narrow ? 15 : 19);
    this.spider.setPosition(w / 2, h * 0.46).setScale(narrow ? 2.6 : 3.4);
    this.ctrl.setPosition(w / 2, h * 0.66).setFontSize(narrow ? 13 : 15);
    this.prompt.setPosition(w / 2, h * 0.82);
    if (this.last) this.last.setPosition(w / 2, h * 0.91);
  },

  update: function (t) {
    this.bg.tilePositionX += 0.15;
    this.bg.tilePositionY += 0.08;
    this.spider.rotation = Math.sin(t / 900) * 0.18;
  }
});

// ============================================================
// UI SCENE — runs in parallel with Game, own (unzoomed) camera
// ============================================================
var UIScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function UIScene() { Phaser.Scene.call(this, { key: 'UI' }); },

  create: function () {
    var self = this;
    this.gs = this.scene.get('Game');
    this.ready = false;
    this.overlayItems = null;
    this.cards = null;
    this.bannerBg = null;

    this.hpBg = this.add.rectangle(0, 0, 204, 16, 0x000000, 0.55).setOrigin(0, 0.5);
    this.hp = this.add.rectangle(0, 0, 200, 12, 0xd8334f).setOrigin(0, 0.5);
    this.hpText = this.add.text(0, 0, '', { fontFamily: 'Verdana', fontSize: '11px', color: '#ffd7de' }).setOrigin(0, 0.5);
    this.xpBg = this.add.rectangle(0, 0, 10, 8, 0x000000, 0.55).setOrigin(0, 0);
    this.xp = this.add.rectangle(0, 1, 10, 6, 0x35d24a).setOrigin(0, 0);
    this.level = this.add.text(0, 0, 'LV 1', { fontFamily: 'Verdana', fontSize: '13px', color: '#b8ffc2', fontStyle: 'bold' }).setOrigin(1, 0.5);
    this.timer = this.add.text(0, 0, '0:00', { fontFamily: 'Georgia, serif', fontSize: '30px', color: '#e8ddff', fontStyle: 'bold' })
      .setOrigin(0.5, 0).setShadow(0, 2, '#000', 6);
    this.kills = this.add.text(0, 0, '☠ 0', { fontFamily: 'Verdana', fontSize: '13px', color: '#c9d4e0' }).setOrigin(0.5, 0);

    this.muteBtn = this.add.text(0, 0, window.SFX.muted ? '🔇' : '🔊', { fontSize: '22px' })
      .setOrigin(1, 0).setInteractive({ useHandCursor: true }).setPadding(8);
    this.muteBtn.on('pointerup', function () { self.gs.toggleMute(); });
    this.pauseBtn = this.add.text(0, 0, '⏸', { fontSize: '22px' })
      .setOrigin(1, 0).setInteractive({ useHandCursor: true }).setPadding(8);
    this.pauseBtn.on('pointerup', function () { self.gs.togglePause(); });

    this.bossName = this.add.text(0, 0, 'THE HORNET QUEEN', {
      fontFamily: 'Georgia, serif', fontSize: '15px', color: '#ffd75e', fontStyle: 'bold'
    }).setOrigin(0.5, 1).setVisible(false).setShadow(0, 2, '#000', 4);
    this.bossBg = this.add.rectangle(0, 0, 10, 14, 0x000000, 0.6).setVisible(false);
    this.bossHP = this.add.rectangle(0, 0, 10, 10, 0xf2b632).setOrigin(0, 0.5).setVisible(false);
    this.bossW = 10;

    // virtual joystick visuals (shown while dragging)
    this.joyBase = this.add.image(0, 0, 'joy-base').setDepth(80).setVisible(false);
    this.joyThumb = this.add.image(0, 0, 'joy-thumb').setDepth(81).setVisible(false);

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', function () {
      self.scale.off('resize', self.layout, self);
    });
    this.ready = true;
  },

  layout: function () {
    var w = this.scale.width, h = this.scale.height;
    var pad = 12, top = pad + 8;
    var narrow = w < 620;
    this.hpW = narrow ? Math.max(110, Math.floor(w * 0.30)) : 200;
    this.hpBg.setPosition(pad, top + 18).setSize(this.hpW + 4, 16);
    this.hp.setPosition(pad + 2, top + 18);
    this.hpText.setPosition(pad + 8, top + 18);
    this.xpBg.setPosition(0, 0).setSize(w, 8);
    this.level.setPosition(w - pad - (narrow ? 66 : 84), top + 18);
    this.timer.setPosition(w / 2, top).setFontSize(narrow ? 24 : 30);
    this.kills.setPosition(w / 2, top + (narrow ? 30 : 36));
    this.muteBtn.setPosition(w - pad, top - 6);
    this.pauseBtn.setPosition(w - pad - 44, top - 6);
    var bw = Math.min(460, w - 60);
    this.bossName.setPosition(w / 2, h - 34);
    this.bossBg.setPosition(w / 2, h - 22).setSize(bw, 14);
    this.bossHP.setPosition(w / 2 - bw / 2 + 2, h - 22);
    this.bossW = bw - 4;
    if (this.overlayItems) this.layoutOverlay();
    if (this.endItems) this.layoutEnd();
    if (this.bannerBg) this.layoutBanner();
  },

  // pointer over one of the corner buttons? (used by Game's joystick logic)
  isOverButton: function (x, y) {
    var b1 = this.muteBtn.getBounds(), b2 = this.pauseBtn.getBounds();
    return (x >= b1.x - 6 && x <= b1.right + 6 && y >= b1.y - 6 && y <= b1.bottom + 6) ||
           (x >= b2.x - 6 && x <= b2.right + 6 && y >= b2.y - 6 && y <= b2.bottom + 6);
  },

  refresh: function (gs) {
    if (!this.ready) return;
    var s = gs.stats;
    this.hp.width = this.hpW * Phaser.Math.Clamp(s.hp / s.maxHP, 0, 1);
    this.hpText.setText(Math.ceil(s.hp) + ' / ' + s.maxHP);
    this.xp.width = Math.max(0, (this.scale.width - 2) * Phaser.Math.Clamp(s.xp / gs.xpNeed(), 0, 1));
    this.level.setText('LV ' + s.level);
    this.kills.setText('☠ ' + gs.kills);
    var m = Math.floor(gs.elapsed / 60), sec = Math.floor(gs.elapsed % 60);
    this.timer.setText(m + ':' + (sec < 10 ? '0' : '') + sec);
    if (gs.boss && gs.boss.active) {
      this.bossHP.width = this.bossW * Phaser.Math.Clamp(gs.boss.hp / gs.boss.maxHP, 0, 1);
    }
  },

  setMuteIcon: function () {
    this.muteBtn.setText(window.SFX.muted ? '🔇' : '🔊');
  },

  showBossBar: function () {
    this.bossName.setVisible(true); this.bossBg.setVisible(true); this.bossHP.setVisible(true);
  },
  hideBossBar: function () {
    this.bossName.setVisible(false); this.bossBg.setVisible(false); this.bossHP.setVisible(false);
  },

  bossWarning: function () {
    var w = this.scale.width, h = this.scale.height;
    var warn = this.add.text(w / 2, h * 0.30, 'THE HORNET QUEEN APPROACHES', {
      fontFamily: 'Georgia, serif', fontSize: '26px', color: '#ffd75e', fontStyle: 'bold', align: 'center',
      wordWrap: { width: w - 40 }
    }).setOrigin(0.5).setDepth(105).setShadow(0, 3, '#000', 8);
    this.tweens.add({ targets: warn, alpha: 0, delay: 2200, duration: 800, onComplete: function () { warn.destroy(); } });
  },

  // ---- pause banner ----
  showBanner: function (big, small) {
    this.bannerText = [big, small];
    this.bannerBg = this.add.rectangle(0, 0, 10, 10, 0x04060a, 0.6).setDepth(100);
    this.bannerBig = this.add.text(0, 0, big, {
      fontFamily: 'Georgia, serif', fontSize: '40px', color: '#e8ddff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(101);
    this.bannerSmall = this.add.text(0, 0, small, {
      fontFamily: 'Verdana', fontSize: '15px', color: '#9aa7b8'
    }).setOrigin(0.5).setDepth(101);
    this.layoutBanner();
  },
  layoutBanner: function () {
    var w = this.scale.width, h = this.scale.height;
    this.bannerBg.setPosition(w / 2, h / 2).setSize(w * 2, h * 2);
    this.bannerBig.setPosition(w / 2, h / 2 - 16);
    this.bannerSmall.setPosition(w / 2, h / 2 + 26);
  },
  hideBanner: function () {
    if (this.bannerBg) {
      this.bannerBg.destroy(); this.bannerBig.destroy(); this.bannerSmall.destroy();
      this.bannerBg = null;
    }
  },

  // ---- level-up overlay ----
  showLevelUp: function (choices, level, cb) {
    var self = this;
    this.choices = choices;
    this.pickCb = cb;
    this.overlayItems = [];
    var dim = this.add.rectangle(0, 0, 10, 10, 0x04060a, 0.72).setDepth(100);
    this.overlayItems.push(dim);
    this.overlayTitle = this.add.text(0, 0, 'LEVEL  ' + level, {
      fontFamily: 'Georgia, serif', fontSize: '34px', color: '#ffd75e', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(101).setShadow(0, 3, '#000', 8);
    this.overlaySub = this.add.text(0, 0, 'the web grows stronger — choose', {
      fontFamily: 'Georgia, serif', fontSize: '15px', color: '#9aa7b8', fontStyle: 'italic'
    }).setOrigin(0.5).setDepth(101);
    this.overlayItems.push(this.overlayTitle, this.overlaySub);
    this.overlayDim = dim;

    this.cards = [];
    for (var i = 0; i < choices.length; i++) this.cards.push(this.makeCard(i));
    this.layoutOverlay();
  },

  makeCard: function (idx) {
    var self = this;
    var c = this.choices[idx];
    var isNew = c.cur === 0;
    var body = this.add.rectangle(0, 0, 232, 168, 0x181425, 0.97)
      .setDepth(101).setStrokeStyle(2, isNew ? 0xffd75e : 0x8a5cff, 0.9)
      .setInteractive({ useHandCursor: true });
    var tag = this.add.text(0, 0, isNew ? 'NEW !' : 'LV ' + c.cur + ' → ' + (c.cur + 1), {
      fontFamily: 'Verdana', fontSize: '11px', color: isNew ? '#ffd75e' : '#b39dff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(102);
    var name = this.add.text(0, 0, c.u.name, {
      fontFamily: 'Georgia, serif', fontSize: '21px', color: '#f0eaff', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(102);
    var desc = this.add.text(0, 0, c.u.desc(c.cur + 1), {
      fontFamily: 'Verdana', fontSize: '12px', color: '#aab6c4', align: 'center', lineSpacing: 4
    }).setOrigin(0.5).setDepth(102);
    var hint = this.add.text(0, 0, IS_TOUCH ? 'tap' : '[ ' + (idx + 1) + ' ]', {
      fontFamily: 'Verdana', fontSize: '11px', color: '#5d6a7a'
    }).setOrigin(0.5).setDepth(102);

    body.on('pointerover', function () { body.setFillStyle(0x241d3a, 0.97); });
    body.on('pointerout', function () { body.setFillStyle(0x181425, 0.97); });
    body.on('pointerup', function () { if (self.pickCb) self.pickCb(idx); });

    var card = { body: body, tag: tag, name: name, desc: desc, hint: hint };
    this.overlayItems.push(body, tag, name, desc, hint);
    return card;
  },

  layoutOverlay: function () {
    if (!this.cards) return;
    var w = this.scale.width, h = this.scale.height;
    var n = this.cards.length;
    var vertical = w < 720;
    this.overlayDim.setPosition(w / 2, h / 2).setSize(w * 2, h * 2);
    this.overlayTitle.setPosition(w / 2, vertical ? h * 0.10 : h * 0.22);
    this.overlaySub.setPosition(w / 2, (vertical ? h * 0.10 : h * 0.22) + 30);
    for (var i = 0; i < n; i++) {
      var cx, cy, cw, ch;
      if (vertical) {
        cw = Math.min(330, w - 36); ch = Math.min(140, (h * 0.66) / n - 14);
        cx = w / 2; cy = h * 0.22 + i * (ch + 16) + ch / 2;
      } else {
        cw = 232; ch = 178;
        cx = w / 2 + (i - (n - 1) / 2) * (cw + 26); cy = h * 0.55;
      }
      var c = this.cards[i];
      c.body.setPosition(cx, cy).setSize(cw, ch);
      c.body.input.hitArea.setSize(cw, ch);
      c.tag.setPosition(cx, cy - ch / 2 + 17);
      c.name.setPosition(cx, cy - ch / 2 + 42);
      c.desc.setPosition(cx, cy + 8).setFontSize(vertical ? 11 : 12);
      c.hint.setPosition(cx, cy + ch / 2 - 14);
    }
  },

  closeLevelUp: function () {
    if (this.overlayItems) {
      this.overlayItems.forEach(function (o) { o.destroy(); });
      this.overlayItems = null; this.cards = null; this.choices = null; this.pickCb = null;
    }
  },

  // ---- end screen ----
  showEnd: function (title, color, detail, cb) {
    var self = this;
    this.endItems = [];
    this.endData = { title: title, color: color, detail: detail };
    var dim = this.add.rectangle(0, 0, 10, 10, 0x04060a, 0.75).setDepth(100).setInteractive();
    this.endDim = dim;
    this.endTitle = this.add.text(0, 0, title, {
      fontFamily: 'Georgia, serif', fontSize: '44px', color: color, fontStyle: 'bold',
      align: 'center'
    }).setOrigin(0.5).setDepth(101).setShadow(0, 3, '#000', 10);
    this.endDetail = this.add.text(0, 0, detail, {
      fontFamily: 'Verdana', fontSize: '15px', color: '#c9d4e0', align: 'center', lineSpacing: 6
    }).setOrigin(0.5).setDepth(101);
    this.endAgain = this.add.text(0, 0, IS_TOUCH ? '— TAP TO CONTINUE —' : '— PRESS R OR CLICK TO CONTINUE —', {
      fontFamily: 'Verdana', fontSize: '16px', color: '#ffd75e', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(101);
    this.endItems.push(dim, this.endTitle, this.endDetail, this.endAgain);
    this.tweens.add({ targets: this.endAgain, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });
    this.layoutEnd();
    this.time.delayedCall(900, function () {
      dim.once('pointerup', function () { if (cb) cb(); });
    });
  },
  layoutEnd: function () {
    if (!this.endItems) return;
    var w = this.scale.width, h = this.scale.height;
    this.endDim.setPosition(w / 2, h / 2).setSize(w * 2, h * 2);
    this.endTitle.setPosition(w / 2, h * 0.36)
      .setFontSize(Math.min(44, Math.max(24, w * 0.055)))
      .setWordWrapWidth(w - 40);
    this.endDetail.setPosition(w / 2, h * 0.52).setWordWrapWidth(w - 60);
    this.endAgain.setPosition(w / 2, h * 0.68);
  },

  // ---- joystick visuals ----
  joyShow: function (x, y) {
    this.joyBase.setPosition(x, y).setVisible(true);
    this.joyThumb.setPosition(x, y).setVisible(true);
  },
  joyMove: function (bx, by, dx, dy) {
    this.joyThumb.setPosition(bx + dx, by + dy);
  },
  joyHide: function () {
    this.joyBase.setVisible(false);
    this.joyThumb.setVisible(false);
  }
});

// ============================================================
// GAME
// ============================================================
var GameScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function GameScene() { Phaser.Scene.call(this, { key: 'Game' }); },

  // ---------------------------------------------------------- create
  create: function () {
    var self = this;
    this.state = 'play';
    this.now = 0;                 // game clock (ms), frozen outside 'play'
    this.elapsed = 0;             // seconds survived
    this.kills = 0;
    this.enemySeq = 0;
    this.pendingLevels = 0;
    this.bossSpawned = false;
    this.boss = null;
    this.ringsDone = {};

    this.cameras.main.setBackgroundColor('#0d120d');
    this.cameras.main.fadeIn(400, 4, 6, 10);

    // ---- world dressing ----
    this.bg = this.add.tileSprite(0, 0, 10, 10, 'ground').setOrigin(0).setScrollFactor(0).setDepth(-10);
    this.vig = this.add.image(0, 0, 'vignette').setScrollFactor(0).setDepth(60);

    // ---- player ----
    this.stats = { speed: 175, maxHP: 100, hp: 100, dmgMul: 1, rateMul: 1, pickup: 70, level: 1, xp: 0 };
    this.weapons = { bolt: 1, aura: 0, lings: 0, trap: 0 };
    this.passives = { speed: 0, hp: 0, dmg: 0, pickup: 0, rate: 0 };

    this.playerShadow = this.add.image(0, 0, 'shadow').setDepth(1).setAlpha(0.5);
    this.player = this.physics.add.sprite(0, 0, 'spider0').setDepth(10);
    this.player.setCircle(12, 12, 12);
    this.player.iframesUntil = 0;
    this.auraImg = this.add.image(0, 0, 'aura').setDepth(2).setVisible(false);

    this.cameras.main.startFollow(this.player, false, 0.12, 0.12);
    this.applyZoom();

    // ---- pools ----
    this.enemies = this.physics.add.group({ maxSize: MAX_ENEMIES + 10 });
    this.bolts = this.physics.add.group({ defaultKey: 'bolt', maxSize: 80 });
    this.gems = this.add.group({ maxSize: MAX_GEMS + 10 });
    this.lingSprites = [];
    this.traps = [];
    this.trapTimer = 0;
    this.auraTick = 0;
    this.boltTimer = 400;
    this.sfxGate = 0;
    this.spawnAcc = {};

    // damage numbers
    this.dmgPool = [];
    for (var i = 0; i < 42; i++) {
      var tx = this.add.text(0, 0, '', {
        fontFamily: 'Verdana, sans-serif', fontSize: '13px', color: '#ffffff', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(40).setActive(false).setVisible(false);
      tx.setShadow(0, 1, '#000000', 3);
      this.dmgPool.push(tx);
    }

    // particles
    this.guts = this.add.particles(0, 0, 'particle', {
      speed: { min: 40, max: 150 }, scale: { start: 0.9, end: 0 },
      lifespan: { min: 200, max: 450 }, quantity: 8, emitting: false,
      tint: [0x9acd32, 0xc6d94e, 0x7ba428]
    }).setDepth(20);
    this.sparks = this.add.particles(0, 0, 'particle', {
      speed: { min: 30, max: 110 }, scale: { start: 0.5, end: 0 },
      lifespan: { min: 100, max: 250 }, quantity: 4, emitting: false,
      tint: [0xffffff, 0xcfe8ff]
    }).setDepth(20);
    this.sparkle = this.add.particles(0, 0, 'particle', {
      speed: { min: 10, max: 60 }, scale: { start: 0.6, end: 0 },
      lifespan: 350, quantity: 6, emitting: false, tint: [0x7dff8e, 0xd9ffde]
    }).setDepth(20);

    // ---- physics overlaps ----
    this.physics.add.overlap(this.bolts, this.enemies, function (bolt, enemy) {
      self.onBoltHit(bolt, enemy);
    });
    this.physics.add.overlap(this.player, this.enemies, function (player, enemy) {
      self.onTouchPlayer(enemy);
    });

    // ---- input ----
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys('W,A,S,D');
    this.input.keyboard.on('keydown-P', function () { self.togglePause(); });
    this.input.keyboard.on('keydown-ESC', function () { self.togglePause(); });
    this.input.keyboard.on('keydown-M', function () { self.toggleMute(); });
    this.input.keyboard.on('keydown-ONE', function () { self.pickCard(0); });
    this.input.keyboard.on('keydown-TWO', function () { self.pickCard(1); });
    this.input.keyboard.on('keydown-THREE', function () { self.pickCard(2); });
    this.input.keyboard.on('keydown-R', function () {
      if (self.state === 'over' || self.state === 'won') self.exitToMenu();
    });

    // virtual joystick (any pointer drag)
    this.joy = { active: false, id: -1, vx: 0, vy: 0, baseX: 0, baseY: 0 };
    this.input.addPointer(2);
    this.input.on('pointerdown', function (p) {
      if (self.state !== 'play' || self.joy.active) return;
      if (self.ui && self.ui.ready && self.ui.isOverButton(p.x, p.y)) return;
      self.joy.active = true; self.joy.id = p.id;
      self.joy.baseX = p.x; self.joy.baseY = p.y;
      if (self.ui) self.ui.joyShow(p.x, p.y);
    });
    this.input.on('pointermove', function (p) {
      if (!self.joy.active || p.id !== self.joy.id) return;
      var dx = p.x - self.joy.baseX, dy = p.y - self.joy.baseY;
      var len = Math.sqrt(dx * dx + dy * dy);
      var max = 56;
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      self.joy.vx = dx / max; self.joy.vy = dy / max;
      if (self.ui) self.ui.joyMove(self.joy.baseX, self.joy.baseY, dx, dy);
    });
    var joyEnd = function (p) {
      if (!self.joy.active || p.id !== self.joy.id) return;
      self.joy.active = false; self.joy.vx = 0; self.joy.vy = 0;
      if (self.ui) self.ui.joyHide();
    };
    this.input.on('pointerup', joyEnd);
    this.input.on('pointerupoutside', joyEnd);

    // ---- UI scene ----
    this.scene.launch('UI');
    this.ui = this.scene.get('UI');

    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', function () {
      self.scale.off('resize', self.onResize, self);
      self.scene.stop('UI');
    });
    this.onResize();

    window.__game = this; // for debugging / testing
  },

  applyZoom: function () {
    var w = this.scale.width, h = this.scale.height;
    var z = Phaser.Math.Clamp(Math.min(w, h) / 720, 0.72, 1.05);
    this.cameras.main.setZoom(z);
  },

  onResize: function () {
    var w = this.scale.width, h = this.scale.height;
    this.applyZoom();
    var z = this.cameras.main.zoom;
    // scrollFactor-0 objects are still zoom-scaled around the camera centre,
    // so oversize the backdrop and anchor its top-left to the visible corner
    var vw = w / z + 8, vh = h / z + 8;
    this.bg.setSize(vw, vh).setPosition(w / 2 - (w / 2) / z - 4, h / 2 - (h / 2) / z - 4);
    this.vig.setPosition(w / 2, h / 2).setDisplaySize(vw * 1.35, vh * 1.35);
  },

  toggleMute: function () {
    window.SFX.ensure();
    window.SFX.setMuted(!window.SFX.muted);
    if (this.ui && this.ui.ready) this.ui.setMuteIcon();
  },

  togglePause: function () {
    if (this.state === 'play') {
      this.state = 'paused';
      this.ui.showBanner('PAUSED', IS_TOUCH ? 'tap ⏸ to resume' : 'press P to resume');
    } else if (this.state === 'paused') {
      this.ui.hideBanner();
      this.state = 'play';
    }
  },

  // ---------------------------------------------------------- XP / level ups
  xpNeed: function () {
    var l = this.stats.level;
    return Math.floor(5 + (l - 1) * 4 + Math.pow(l - 1, 1.7) * 1.2);
  },

  gainXP: function (v) {
    this.stats.xp += v;
    while (this.stats.xp >= this.xpNeed()) {
      this.stats.xp -= this.xpNeed();
      this.stats.level++;
      this.pendingLevels++;
    }
    if (this.pendingLevels > 0 && this.state === 'play') this.openLevelUp();
  },

  rollChoices: function () {
    var self = this, pool = [];
    UPGRADES.forEach(function (u) {
      var cur = u.kind === 'weapon' ? self.weapons[u.id] : self.passives[u.id];
      if (cur < u.max) pool.push({ u: u, cur: cur });
    });
    if (pool.length === 0) {
      return [{ u: { id: 'snack', name: 'Midnight Snack', kind: 'heal', desc: function () { return 'Everything is maxed.\nHeal 40 HP.'; }, max: 1 }, cur: 0 }];
    }
    Phaser.Utils.Array.Shuffle(pool);
    return pool.slice(0, Math.min(3, pool.length));
  },

  openLevelUp: function () {
    if (this.state !== 'play') return;
    var self = this;
    this.state = 'levelup';
    this.pendingLevels--;
    window.SFX.levelup();
    this.choices = this.rollChoices();
    this.ui.refresh(this);
    this.ui.showLevelUp(this.choices, this.stats.level, function (idx) { self.pickCard(idx); });
  },

  pickCard: function (idx) {
    if (this.state !== 'levelup' || !this.choices || idx >= this.choices.length) return;
    var c = this.choices[idx];
    this.applyUpgrade(c.u);
    window.SFX.pickup();
    this.ui.closeLevelUp();
    this.choices = null;
    this.state = 'play';
    this.ui.refresh(this);
    if (this.pendingLevels > 0) this.openLevelUp();
  },

  applyUpgrade: function (u) {
    var s = this.stats;
    switch (u.id) {
      case 'bolt': this.weapons.bolt++; break;
      case 'aura': this.weapons.aura++; break;
      case 'lings': this.weapons.lings++; this.syncSpiderlings(); break;
      case 'trap': this.weapons.trap++; break;
      case 'speed': this.passives.speed++; s.speed = 175 * (1 + 0.09 * this.passives.speed); break;
      case 'hp': this.passives.hp++; s.maxHP = 100 + 25 * this.passives.hp; s.hp = Math.min(s.maxHP, s.hp + 25); break;
      case 'dmg': this.passives.dmg++; s.dmgMul = 1 + 0.10 * this.passives.dmg; break;
      case 'pickup': this.passives.pickup++; s.pickup = 70 * (1 + 0.30 * this.passives.pickup); break;
      case 'rate': this.passives.rate++; s.rateMul = 1 - 0.08 * this.passives.rate; break;
      case 'snack': s.hp = Math.min(s.maxHP, s.hp + 40); break;
    }
  },

  syncSpiderlings: function () {
    var want = LINGS.count[this.weapons.lings - 1] || 0;
    while (this.lingSprites.length < want) {
      var sp = this.add.sprite(this.player.x, this.player.y, 'spiderling0').setDepth(9);
      sp.play('spiderling-walk');
      this.lingSprites.push(sp);
      this.sparkle.explode(8, this.player.x, this.player.y);
    }
  },

  // ---------------------------------------------------------- spawning
  director: function (dtMs) {
    var t = this.elapsed;
    var self = this;
    var trickle = this.bossSpawned ? 2.2 : 1;

    var want = function (type, startAt, interval) {
      if (t < startAt) return;
      var acc = self.spawnAcc[type] || 0;
      acc += dtMs;
      var iv = interval * trickle;
      while (acc >= iv) {
        acc -= iv;
        self.spawnEnemy(type);
      }
      self.spawnAcc[type] = acc;
    };

    want('fly', 0, Math.max(260, 950 - t * 2.4));
    want('beetle', 35, Math.max(1700, 4200 - t * 9));
    want('wasp', 70, Math.max(1100, 3400 - t * 8));
    want('moth', 110, Math.max(1400, 3800 - t * 8));
    want('firefly', 150, 5200);
    if (t >= 120) want('elite', 120, 20000);

    // scripted rings
    var rings = [
      { at: 60, type: 'fly', n: 14 },
      { at: 105, type: 'wasp', n: 10 },
      { at: 150, type: 'moth', n: 12 },
      { at: 200, type: 'wasp', n: 16 }
    ];
    rings.forEach(function (r) {
      if (t >= r.at && !self.ringsDone[r.at]) {
        self.ringsDone[r.at] = true;
        for (var i = 0; i < r.n; i++) {
          var a = (i / r.n) * Math.PI * 2;
          self.spawnEnemy(r.type, a);
        }
      }
    });

    if (t >= BOSS_AT && !this.bossSpawned) this.spawnBoss();
  },

  spawnPoint: function (forcedAngle) {
    var cam = this.cameras.main;
    var a = forcedAngle !== undefined ? forcedAngle : Math.random() * Math.PI * 2;
    var d = (Math.max(this.scale.width, this.scale.height) / 2) / cam.zoom + 90;
    return { x: this.player.x + Math.cos(a) * d, y: this.player.y + Math.sin(a) * d };
  },

  spawnEnemy: function (type, forcedAngle) {
    var elite = false;
    if (type === 'elite') {
      elite = true;
      type = Phaser.Utils.Array.GetRandom(['beetle', 'wasp', 'moth', 'firefly']);
    }
    var count = this.enemies.countActive(true);
    if (count >= MAX_ENEMIES) return null;

    var cfg = ETYPES[type];
    var p = this.spawnPoint(forcedAngle);
    var e = this.enemies.get(p.x, p.y, cfg.tex + '0');
    if (!e) return null;
    e.enableBody(true, p.x, p.y, true, true);
    e.setDepth(5);
    e.play(cfg.tex + '-walk');
    e._id = ++this.enemySeq;
    e.etype = type;
    e.cfg = cfg;
    var hpMul = 1 + (this.elapsed / 45) * 0.28;
    e.maxHP = cfg.hp * hpMul * (elite ? 6 : 1);
    e.hp = e.maxHP;
    e.dmg = cfg.dmg * (elite ? 1.5 : 1);
    e.speed = cfg.speed * Phaser.Math.FloatBetween(0.9, 1.1) * (elite ? 0.85 : 1);
    e.xp = elite ? 10 : cfg.xp;
    e.elite = elite;
    e.nextHit = 0;
    e.lingNext = 0;
    e.slowUntil = 0;
    e.slowMul = 1;
    e.kbx = 0; e.kby = 0;
    e.flashUntil = 0;
    e.offX = Phaser.Math.Between(-30, 30);
    e.offY = Phaser.Math.Between(-30, 30);
    e.dashUntil = 0;
    e.nextDash = this.now + Phaser.Math.Between(1500, 3200);
    e.driftPhase = Math.random() * Math.PI * 2;
    e.setScale(elite ? 1.5 : 1);
    e.clearTint();
    if (elite) e.setTint(0xff9d7a);
    var r = cfg.r * (elite ? 1.5 : 1);
    e.body.setCircle(r, e.width / 2 - r, e.height / 2 - r);
    return e;
  },

  spawnBoss: function () {
    this.bossSpawned = true;
    var e = this.spawnEnemy('queen');
    if (!e) { // pool full — clear room and retry
      var self = this;
      this.enemies.children.iterate(function (en) {
        if (en && en.active && !en.cfg.boss && Math.random() < 0.4) en.disableBody(true, true);
      });
      e = this.spawnEnemy('queen');
    }
    if (!e) return;
    this.boss = e;
    e.setDepth(8);
    window.SFX.roar();
    this.cameras.main.shake(500, 0.008);
    this.ui.showBossBar();
    this.ui.bossWarning();
  },

  // ---------------------------------------------------------- combat
  onBoltHit: function (bolt, enemy) {
    if (!bolt.active || !enemy.active) return;
    if (bolt.hits[enemy._id]) return;
    bolt.hits[enemy._id] = true;
    this.damageEnemy(enemy, bolt.dmg, true);
    if (bolt.pierce > 0) bolt.pierce--;
    else { bolt.disableBody(true, true); }
  },

  damageEnemy: function (enemy, rawDmg, knockback) {
    if (!enemy.active) return;
    var dmg = rawDmg * this.stats.dmgMul;
    enemy.hp -= dmg;
    enemy.setTintFill(0xffffff);
    enemy.flashUntil = this.now + 70;
    this.spawnDmgText(enemy.x, enemy.y - 14, Math.round(dmg), '#ffffff');
    if (knockback && !enemy.cfg.boss) {
      var a = Phaser.Math.Angle.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      enemy.kbx += Math.cos(a) * 120;
      enemy.kby += Math.sin(a) * 120;
      this.sparks.explode(3, enemy.x, enemy.y);
    }
    if (this.now > this.sfxGate) { window.SFX.hit(); this.sfxGate = this.now + 70; }
    if (enemy.hp <= 0) this.killEnemy(enemy);
  },

  killEnemy: function (enemy) {
    if (!enemy.active) return;
    this.kills++;
    this.guts.explode(enemy.elite || enemy.cfg.boss ? 22 : 9, enemy.x, enemy.y);
    window.SFX.squish();
    if (enemy.cfg.boss) {
      enemy.disableBody(true, true);
      this.onVictory();
      return;
    }
    this.spawnGem(enemy.x, enemy.y, enemy.xp, enemy.elite || enemy.cfg.gold);
    enemy.disableBody(true, true);
  },

  spawnGem: function (x, y, value, gold) {
    if (this.gems.countActive(true) >= MAX_GEMS) {
      var live = this.gems.getFirstAlive();
      if (live) { live.value += value; live.setTexture('gemgold'); }
      return;
    }
    var gem = this.gems.get(x + Phaser.Math.Between(-6, 6), y + Phaser.Math.Between(-6, 6), gold ? 'gemgold' : 'gem');
    if (!gem) return;
    gem.setActive(true).setVisible(true).setDepth(3);
    gem.setTexture(gold ? 'gemgold' : 'gem');
    gem.value = value;
    gem.born = this.now;
  },

  onTouchPlayer: function (enemy) {
    if (!enemy.active || this.state !== 'play') return;
    if (this.now < enemy.nextHit) return;
    enemy.nextHit = this.now + 650;
    if (this.now < this.player.iframesUntil) return;
    this.player.iframesUntil = this.now + 450;
    this.stats.hp -= enemy.dmg;
    window.SFX.hurt();
    this.cameras.main.shake(120, 0.006);
    this.player.setTintFill(0xff5566);
    var self = this;
    this.time.delayedCall(120, function () { if (self.player) self.player.clearTint(); });
    this.spawnDmgText(this.player.x, this.player.y - 20, Math.round(enemy.dmg), '#ff6677');
    if (this.stats.hp <= 0) this.onDeath();
  },

  spawnDmgText: function (x, y, val, color) {
    for (var i = 0; i < this.dmgPool.length; i++) {
      var t = this.dmgPool[i];
      if (!t.active) {
        t.setActive(true).setVisible(true);
        t.setText('' + val).setColor(color).setPosition(x, y).setAlpha(1);
        t.vy = -40;
        t.life = 600;
        return;
      }
    }
  },

  timerText: function () {
    var m = Math.floor(this.elapsed / 60), sec = Math.floor(this.elapsed % 60);
    return m + ':' + (sec < 10 ? '0' : '') + sec;
  },

  onDeath: function () {
    var self = this;
    this.state = 'over';
    window.SFX.gameover();
    window.SFX.stopMusic();
    this.player.setTint(0x333333);
    this.cameras.main.shake(300, 0.01);
    this.guts.explode(30, this.player.x, this.player.y);
    this.ui.showEnd('THE WEB FALLS SILENT', '#d8334f',
      'You survived ' + this.timerText() + ' and slew ' + this.kills + ' bugs (level ' + this.stats.level + ').',
      function () { self.exitToMenu(); });
  },

  onVictory: function () {
    var self = this;
    this.state = 'won';
    window.SFX.victory();
    window.SFX.stopMusic();
    this.ui.hideBossBar();
    this.cameras.main.flash(600, 255, 230, 150);
    this.ui.showEnd('THE NIGHT IS YOURS', '#ffd75e',
      'The Hornet Queen is silk-wrapped and still.\nYou slew ' + this.kills + ' bugs in ' + this.timerText() + ' (level ' + this.stats.level + ').',
      function () { self.exitToMenu(); });
  },

  exitToMenu: function () {
    var stats = 'last run — ' + this.timerText() + ' survived · ' + this.kills + ' bugs slain · level ' + this.stats.level;
    window.__game = null;
    window.SFX.startMusic();
    this.scene.start('Menu', { stats: stats });
  },

  // ---------------------------------------------------------- weapons
  fireBolts: function () {
    var lvl = this.weapons.bolt;
    if (lvl <= 0) return;
    var i = lvl - 1;
    var count = BOLT.count[i], pierce = BOLT.pierce[i], dmg = BOLT.dmg[i];

    var targets = [];
    var px = this.player.x, py = this.player.y;
    this.enemies.children.iterate(function (e) {
      if (e && e.active) targets.push(e);
    });
    targets.sort(function (a, b) {
      return Phaser.Math.Distance.Squared(px, py, a.x, a.y) - Phaser.Math.Distance.Squared(px, py, b.x, b.y);
    });

    var fired = 0;
    for (var k = 0; k < count; k++) {
      var ang;
      if (targets.length > 0) {
        var tgt = targets[k % Math.min(targets.length, count)];
        ang = Phaser.Math.Angle.Between(px, py, tgt.x, tgt.y) + (k >= targets.length ? Phaser.Math.FloatBetween(-0.25, 0.25) : 0);
      } else {
        ang = this.player.rotation - Math.PI / 2 + (k - (count - 1) / 2) * 0.3;
      }
      var b = this.bolts.get(px, py);
      if (!b) break;
      b.enableBody(true, px, py, true, true);
      b.setDepth(12);
      b.body.setCircle(5, 4, 4);
      b.dmg = dmg;
      b.pierce = pierce;
      b.hits = {};
      b.dieAt = this.now + 1300;
      this.physics.velocityFromRotation(ang, 460, b.body.velocity);
      fired++;
    }
    if (fired > 0) window.SFX.shoot();
  },

  dropTrap: function () {
    var i = this.weapons.trap - 1;
    var img = this.add.image(this.player.x, this.player.y, 'webtrap').setDepth(1);
    var r = TRAP.radius[i];
    img.setScale(r / 48).setAlpha(0.9);
    this.traps.push({ img: img, x: this.player.x, y: this.player.y, r: r, dps: TRAP.dps[i], slow: TRAP.slow[i], until: this.now + TRAP.dur[i] });
    window.SFX.trap();
    if (this.traps.length > 7) {
      var old = this.traps.shift();
      old.img.destroy();
    }
  },

  // ---------------------------------------------------------- update
  update: function (time, delta) {
    if (this.state !== 'play') {
      if (this.player && this.player.body) this.player.body.setVelocity(0, 0);
      this.freezeEnemies();
      return;
    }
    var dt = Math.min(delta, 50);
    this.now += dt;
    this.elapsed += dt / 1000;

    this.updatePlayer(dt);
    this.director(dt);
    this.updateEnemies(dt);
    this.updateWeapons(dt);
    this.updateGems(dt);
    this.updateBolts();
    this.updateFX(dt);
    if (this.ui && this.ui.ready) this.ui.refresh(this);

    var cam = this.cameras.main;
    this.bg.tilePositionX = cam.scrollX;
    this.bg.tilePositionY = cam.scrollY;
  },

  freezeEnemies: function () {
    this.enemies.children.iterate(function (e) {
      if (e && e.active && e.body) e.body.setVelocity(0, 0);
    });
    this.bolts.children.iterate(function (b) {
      if (b && b.active && b.body) b.body.setVelocity(0, 0);
    });
  },

  updatePlayer: function (dt) {
    var vx = 0, vy = 0;
    if (this.cursors.left.isDown || this.wasd.A.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.wasd.D.isDown) vx += 1;
    if (this.cursors.up.isDown || this.wasd.W.isDown) vy -= 1;
    if (this.cursors.down.isDown || this.wasd.S.isDown) vy += 1;
    if (this.joy.active) { vx = this.joy.vx; vy = this.joy.vy; }

    var len = Math.sqrt(vx * vx + vy * vy);
    if (len > 1) { vx /= len; vy /= len; }
    var sp = this.stats.speed;
    this.player.body.setVelocity(vx * sp, vy * sp);

    if (len > 0.1) {
      var target = Math.atan2(vy, vx) + Math.PI / 2;
      this.player.rotation = Phaser.Math.Angle.RotateTo(this.player.rotation, target, 0.22);
      if (!this.player.anims.isPlaying) this.player.play('spider-walk');
    } else {
      this.player.anims.stop();
    }

    if (this.now < this.player.iframesUntil) {
      this.player.setAlpha(Math.sin(this.now / 30) > 0 ? 1 : 0.35);
    } else {
      this.player.setAlpha(1);
    }
    this.playerShadow.setPosition(this.player.x, this.player.y + 16);

    if (this.passives.hp > 0 && this.stats.hp < this.stats.maxHP) {
      this.stats.hp = Math.min(this.stats.maxHP, this.stats.hp + this.passives.hp * 0.4 * dt / 1000);
    }
  },

  updateEnemies: function (dt) {
    var self = this;
    var px = this.player.x, py = this.player.y;
    var despawn = (Math.max(this.scale.width, this.scale.height) / this.cameras.main.zoom) * 1.1 + 200;

    this.enemies.children.iterate(function (e) {
      if (!e || !e.active) return;

      if (e.flashUntil && self.now > e.flashUntil) {
        e.clearTint();
        if (e.elite) e.setTint(0xff9d7a);
        e.flashUntil = 0;
      }

      var dx = px - (e.x + e.offX * 0.4), dy = py - (e.y + e.offY * 0.4);
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;

      // teleport far strays back to the rim (keeps pressure up)
      if (dist > despawn && !e.cfg.boss) {
        var p = self.spawnPoint();
        e.setPosition(p.x, p.y);
        return;
      }

      var slow = self.now < e.slowUntil ? e.slowMul : 1;
      var speed = e.speed * slow;

      if (e.cfg.dasher) {
        if (self.now > e.nextDash && dist < 420) {
          e.dashUntil = self.now + 380;
          e.nextDash = self.now + Phaser.Math.Between(2100, 3400);
          if (e.cfg.boss) window.SFX.roar();
        }
        if (self.now < e.dashUntil) speed *= e.cfg.boss ? 2.6 : 2.9;
      }

      var nx = dx / dist, ny = dy / dist;
      if (e.cfg.drifter) {
        var wob = Math.sin(self.now / 400 + e.driftPhase) * 0.85;
        nx += -ny * wob; ny += nx * wob * 0.9;
        var nl = Math.sqrt(nx * nx + ny * ny) || 1;
        nx /= nl; ny /= nl;
      }

      var vx = nx * speed + e.kbx;
      var vy = ny * speed + e.kby;
      e.kbx *= Math.pow(0.86, dt / 16.6);
      e.kby *= Math.pow(0.86, dt / 16.6);
      e.body.setVelocity(vx, vy);
      var tr = Math.atan2(vy, vx) + Math.PI / 2;
      e.rotation = Phaser.Math.Angle.RotateTo(e.rotation, tr, 0.15);
    });
  },

  updateWeapons: function (dt) {
    var s = this.stats;
    this.boltTimer -= dt;
    if (this.boltTimer <= 0) {
      this.fireBolts();
      this.boltTimer = BOLT.cd[this.weapons.bolt - 1] * s.rateMul;
    }

    if (this.weapons.aura > 0) {
      var i = this.weapons.aura - 1;
      var radius = AURA.radius[i];
      this.auraImg.setVisible(true)
        .setPosition(this.player.x, this.player.y)
        .setScale(radius / 80)
        .setAlpha(0.75 + Math.sin(this.now / 300) * 0.15);
      this.auraImg.rotation += 0.003 * dt;
      this.auraTick -= dt;
      if (this.auraTick <= 0) {
        this.auraTick = 400;
        var dps = AURA.dps[i];
        var self = this;
        var r2 = (radius + 8) * (radius + 8);
        this.enemies.children.iterate(function (e) {
          if (!e || !e.active) return;
          if (Phaser.Math.Distance.Squared(self.player.x, self.player.y, e.x, e.y) <= r2) {
            self.damageEnemy(e, dps * 0.4, false);
          }
        });
      }
    }

    if (this.weapons.lings > 0) {
      var li = this.weapons.lings - 1;
      var n = this.lingSprites.length;
      var spin = LINGS.spin[li];
      var orbitR = 52;
      var ldmg = LINGS.dmg[li];
      var self2 = this;
      for (var k = 0; k < n; k++) {
        var sp = this.lingSprites[k];
        var a = (this.now / 1000) * spin + (k / n) * Math.PI * 2;
        sp.x = this.player.x + Math.cos(a) * orbitR;
        sp.y = this.player.y + Math.sin(a) * orbitR;
        sp.rotation = a + Math.PI;
      }
      if (n > 0) {
        this.enemies.children.iterate(function (e) {
          if (!e || !e.active) return;
          if (self2.now < e.lingNext) return;
          var rr = 14 + e.cfg.r;
          for (var k2 = 0; k2 < n; k2++) {
            var sp2 = self2.lingSprites[k2];
            if (Phaser.Math.Distance.Squared(sp2.x, sp2.y, e.x, e.y) < rr * rr) {
              e.lingNext = self2.now + 420;
              self2.damageEnemy(e, ldmg, true);
              break;
            }
          }
        });
      }
    }

    if (this.weapons.trap > 0) {
      this.trapTimer -= dt;
      if (this.trapTimer <= 0) {
        this.dropTrap();
        this.trapTimer = TRAP.interval[this.weapons.trap - 1] * s.rateMul;
      }
      var self3 = this;
      for (var ti = this.traps.length - 1; ti >= 0; ti--) {
        var trap = this.traps[ti];
        if (this.now > trap.until) {
          var im = trap.img;
          this.traps.splice(ti, 1);
          this.tweens.add({ targets: im, alpha: 0, duration: 400, onComplete: function () { this.targets[0].destroy(); } });
          continue;
        }
        trap.tick = (trap.tick || 0) - dt;
        if (trap.tick <= 0) {
          trap.tick = 300;
          this.enemies.children.iterate(function (e) {
            if (!e || !e.active || e.cfg.boss) return;
            if (Phaser.Math.Distance.Squared(trap.x, trap.y, e.x, e.y) < trap.r * trap.r) {
              e.slowUntil = self3.now + 350;
              e.slowMul = 1 - trap.slow;
              self3.damageEnemy(e, trap.dps * 0.3, false);
            }
          });
        }
      }
    }
  },

  updateGems: function (dt) {
    var self = this;
    var px = this.player.x, py = this.player.y;
    var pr = this.stats.pickup;
    this.gems.children.iterate(function (gem) {
      if (!gem || !gem.active) return;
      var d2 = Phaser.Math.Distance.Squared(px, py, gem.x, gem.y);
      if (d2 < pr * pr) {
        var d = Math.sqrt(d2) || 1;
        var pull = 320 + (pr - d) * 4;
        gem.x += ((px - gem.x) / d) * pull * dt / 1000;
        gem.y += ((py - gem.y) / d) * pull * dt / 1000;
      }
      if (d2 < 20 * 20) {
        self.sparkle.explode(5, gem.x, gem.y);
        window.SFX.gem();
        var v = gem.value;
        gem.setActive(false).setVisible(false);
        self.gainXP(v);
      }
    });
  },

  updateBolts: function () {
    var self = this;
    this.bolts.children.iterate(function (b) {
      if (b && b.active && self.now > b.dieAt) b.disableBody(true, true);
    });
  },

  updateFX: function (dt) {
    for (var i = 0; i < this.dmgPool.length; i++) {
      var t = this.dmgPool[i];
      if (!t.active) continue;
      t.life -= dt;
      t.y += t.vy * dt / 1000;
      t.setAlpha(Math.max(0, Math.min(1, t.life / 300)));
      if (t.life <= 0) t.setActive(false).setVisible(false);
    }
  }
});

// ============================================================
// bootstrap
// ============================================================
var config = {
  type: Phaser.WEBGL,
  parent: 'game',
  backgroundColor: '#07090c',
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: '100%',
    height: '100%'
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: false }
  },
  render: { antialias: true, roundPixels: false },
  scene: [BootScene, MenuScene, GameScene, UIScene]
};

try {
  window.game = new Phaser.Game(config);
  // Watchdog: in some embedded/hidden-tab environments the TextureManager
  // 'ready' event can fire before the Game subscribes, stalling boot forever.
  var bootTries = 0;
  var bootWatch = setInterval(function () {
    bootTries++;
    var g = window.game;
    if (!g || g.isRunning || bootTries > 40) { clearInterval(bootWatch); return; }
    if (g.isBooted && g.textures && g.textures._pending === 0) {
      g.textures.emit('ready');
    }
  }, 250);
} catch (e) {
  document.body.innerHTML = '<div style="color:#c9d4e0;font-family:Verdana;padding:40px;text-align:center">' +
    '<h2>Web of Night needs WebGL</h2><p>Your browser could not create a WebGL context.</p></div>';
}
})();

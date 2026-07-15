# 🕷 Web of Night

*You are the spider. They are the swarm.*

A **Vampire Survivors**-style arena survival game built with **Phaser 3 (WebGL)**.
Play a spider defending its hunting ground against endless waves of bugs —
flies, beetles, wasps, moths and fireflies — and slay **The Hornet Queen** to
claim the night.

**▶ Play it: https://atebit.github.io/vampire-marc/**

## How to play

| | Desktop | Mobile |
|---|---|---|
| Move | WASD / arrow keys | drag anywhere (virtual joystick) |
| Attack | automatic | automatic |
| Pause | `P` / `Esc` | ⏸ button |
| Mute | `M` | 🔊 button |

Survive the night. The **Hornet Queen** arrives at **4:00** — kill her to win.

- Bugs drop **XP gems**; level up and choose 1 of 3 upgrades.
- **Weapons:** Web Bolt (homing silk), Venom Haze (poison aura), Spiderlings
  (orbiting hatchlings), Silk Snare (slowing web traps).
- **Passives:** Swift Legs, Thick Chitin, Sharp Fangs, Silk Sense, Quick Spinneret.
- Elites (red-tinted, at 2:00+) drop golden gems worth 10 XP.

## Tech

- Phaser 3.87, WebGL renderer, arcade physics — no build step, no bundler.
- **Zero binary assets**: every sprite (spider, all bugs, the Queen, gems,
  webs, ground) is generated procedurally at boot with Phaser Graphics, and
  all sound + music is synthesized live with WebAudio.
- Responsive: desktop keyboard controls and mobile touch controls, with a
  parallel UI scene so the HUD stays crisp at any zoom/screen size.

## Run locally

Any static file server works:

```sh
python3 -m http.server 8000
# → http://localhost:8000
```

## Files

```
index.html       page shell
phaser.min.js    Phaser 3.87 (vendored)
js/textures.js   procedural sprite/texture generation
js/audio.js      WebAudio synth engine (sfx + music)
js/game.js       scenes, weapons, enemies, wave director, UI
```

---
Built with Claude Code (Claude Fable 5), July 15, 2026.

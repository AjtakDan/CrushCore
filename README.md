# CRUSH CORE · 3.0

Start with one hammer and a block of aluminum. Earn cash with every hit, automate the workshop, and watch copper buckle under a hydraulic press.

[![Download Crush Core for offline play](https://img.shields.io/badge/DOWNLOAD_CRUSH_CORE-ZIP-ff9922?style=for-the-badge&logo=github)](https://github.com/AjtakDan/CrushCore/raw/refs/heads/main/CrushCore.zip)

**[Download the game](https://github.com/AjtakDan/CrushCore/raw/refs/heads/main/CrushCore.zip)** · [Controls](#controls) · [For developers](#for-developers)

![The workshop and machine shop at the start of a run](docs/After-start.jpg)

## Play offline

1. Download **CrushCore.zip** above and extract it to a folder you want to keep.
2. Double-click **index.html** to open it in a desktop browser with WebGL 2. Everything runs locally.
3. Hold **Space** to strike. Spend your first $18 on the **Impact Hammer**. At level 10 it starts striking on its own.

Already downloaded the whole repository? Open **dist/index.html** directly. No installer, server or Node.js required to play.

## Build your workshop

- **Machines** earn money together, even when only one tool is on camera. Use **MAX** to buy every level you can afford.
- **Materials** change what you crush. Finish the current piece before switching to collect its break bonus.
- **Contracts and research** give you goals beyond raw income. Unlock new chambers and trigger **Overdrive** when charged.
- **Watch mode** keeps a small progress display. Press **C** again for a clear view of every impact.

| Copper in the workshop | Overdrive |
| --- | --- |
| ![Copper](docs/After-copper.jpg) | ![Overdrive](docs/Overdrive.jpg) |

## Controls

| Input | Action |
| --- | --- |
| Click in the workshop or press Space | Strike once, or hold to repeat |
| Drag / scroll | Rotate / zoom |
| R / I / O | Reset view / close-up / orbit |
| C / V / Esc | Cycle interface modes / next shot / exit |
| F / 1–5 | Activate Overdrive / switch unlocked chambers |
| S / M | Save / toggle sound |

**Keep your progress.** Use one tab and the same browser profile. Before moving the file or updating, choose **Settings → Export**. Restore with **Import**. If your progress looks missing, check **Backups** before resetting.

**Blank screen?** Extract the ZIP first, enable hardware acceleration in your browser and restart it. For gentler camera movement, turn on **Reduced motion** in Settings.

## For developers

Use Node.js 24 and npm to reproduce the build.

```sh
git clone https://github.com/AjtakDan/CrushCore.git
cd CrushCore
npm ci
npm test
npm run build
```

Open `dist/index.html` to play the production build. Run `npm run dev` for an unminified `dev.html` and rerun after edits. Use `npm run balance` to simulate progression.

| Area | Start here |
| --- | --- |
| Three.js scene and impact effects | [Rendering](src/render.js), [fracture](src/fracture.js), [debris](src/debris.js) |
| Production and progression | [Economy](src/economy.js), [production](src/production.js), [rebuilds](src/rebuild.js) |
| Save integrity and backups | [Saves](src/save.js), [recovery](src/recovery.js) |
| Packaging | [build.js](build.js) bundles JavaScript, texture, fonts and CSS into one HTML file |

After building, refresh the player download with `zip -j CrushCore.zip dist/index.html THIRD_PARTY.txt` from the project root.

[Third-party notices](THIRD_PARTY.txt) · [Texture credits](assets/credits.md)

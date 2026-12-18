// Shape, albedo, response family, surface roughness, relative hardness and thermal response.
export const materials = [
  ['Aluminum', 'Block', 0xc2c9d1, 'metal', 0.34, 1, 0.28],
  ['Limestone', 'Hex', 0xe8cda4, 'stone', 0.88, 0.89, 0.06],
  ['Concrete', 'Block', 0x96948e, 'stone', 0.91, 1.2, 0.09],
  ['Copper', 'Block', 0xff8147, 'metal', 0.31, 1.03, 0.86],
  ['Iron', 'Cylinder', 0x968078, 'metal', 0.43, 1.24, 0.62],
  ['Glass', 'Sphere', 0x8feaff, 'glass', 0.11, 0.75, 0.19],
  ['Bronze', 'Gear', 0xe99736, 'metal', 0.35, 1.09, 0.57],
  ['Stainless Steel', 'Hex', 0xd1dde5, 'metal', 0.19, 1.32, 0.37],
  ['Silver', 'Cylinder', 0xf3eeff, 'metal', 0.14, 0.91, 0.35],
  ['Gold', 'Block', 0xffbd20, 'metal', 0.23, 0.84, 0.69],
  ['Titanium', 'Case', 0x9aadd1, 'metal', 0.29, 1.35, 0.61],
  ['Tungsten', 'Gear', 0x69667c, 'metal', 0.23, 1.5, 0.87],
  ['Obsidian', 'Octahedron', 0x48365c, 'crystal', 0.18, 1.12, 0.34],
  ['Quartz', 'Crystal', 0xf2cec4, 'crystal', 0.27, 0.91, 0.42],
  ['Sapphire', 'Hex', 0x116fff, 'crystal', 0.14, 1.25, 0.4],
  ['Diamond', 'Gem', 0xc0faff, 'glass', 0.08, 1.52, 0.47],
  ['Carbon Composite', 'Layers', 0x454954, 'stone', 0.54, 1.34, 0.08],
  ['Meteorite', 'Rock', 0x99432e, 'hot', 0.54, 1.42, 0.97],
  ['Industrial Ceramic', 'Cylinder', 0xfff0da, 'stone', 0.3, 1.23, 0.2],
  ['Synthetic Crystal', 'Crystal', 0xee449a, 'crystal', 0.16, 1.35, 0.61],
  ['Plasma Glass', 'Sphere', 0x2bf7dc, 'hot', 0.15, 1.15, 1],
  ['Neutron Alloy', 'Case', 0x4c81be, 'metal', 0.22, 1.65, 0.88],
  ['Dark Crystal', 'Gem', 0x963cfa, 'crystal', 0.24, 1.45, 0.75],
  ['Antimatter Containment', 'Core', 0xff4841, 'hot', 0.23, 1.7, 1],
  ['Singularity', 'Core', 0x23dbff, 'field', 0.11, 1.94, 0.97],
  ['Granite', 'Rock', 0x997d77, 'stone', 0.83, 1.31, 0.08],
  ['Tempered Glass', 'Hex', 0x85e0d3, 'glass', 0.13, 1.19, 0.16],
  ['Reinforced Concrete', 'Layers', 0xb5ab9e, 'stone', 0.92, 1.51, 0.09, 0x758697],
  ['Chromium', 'Cylinder', 0xc3e1f4, 'metal', 0.09, 1.43, 0.73],
  ['Platinum', 'Gear', 0xe9e3ce, 'metal', 0.22, 1.28, 0.51],
  ['Ruby', 'Gem', 0xde103d, 'crystal', 0.13, 1.54, 0.64],
  ['Emerald', 'Crystal', 0x14cf76, 'crystal', 0.19, 1.38, 0.22],
  ['Volcanic Basalt', 'Rock', 0x463d3a, 'hot', 0.79, 1.68, 0.98, 0xff6a14],
  ['Cryogenic Ice', 'Block', 0xadebff, 'glass', 0.36, 0.82, 0.02, 0x458def],
  ['Titanium Alloy', 'Case', 0x6f929e, 'metal', 0.25, 1.63, 0.45, 0xb3deff],
  ['Black Diamond', 'Gem', 0x353b57, 'crystal', 0.08, 1.86, 0.31],
  ['Molten', 'Core', 0xf55c14, 'hot', 0.39, 1.49, 1, 0xffe237],
  ['Quantum Alloy', 'Layers', 0x9a8bd2, 'metal', 0.17, 1.91, 0.74, 0x68ecf6],
  ['Neutronium', 'Sphere', 0xf7cd89, 'field', 0.16, 2.05, 0.78],
  ['Dark Matter', 'Core', 0x513476, 'field', 0.07, 2.23, 0.96, 0xe18eff],
  // Timed production contracts. These IDs never participate in sequential unlocking.
  ['Reinforced Vault', 'Case', 0x72849b, 'metal', 0.35, 1.8, 0.54, 0xffb324],
  ['Giant Geode', 'Rock', 0x706264, 'stone', 0.84, 1.46, 0.11, 0xc46bff],
  ['Titanium Reactor', 'Core', 0xd7e3f2, 'field', 0.17, 2.1, 0.94, 0xff4930],
].map(([name, shape, color, kind, rough, hard, heat, inner], i) => {
  const special = i >= 40
  const gate = special
    ? [2e8, 3e13, 2.26e18][i - 40]
    : i >= 25
      ? 2.26e18 * 4.0 ** (i - 24)
      : ([0, 21, 220, 5800][i] ?? 5800 * 14 ** Math.min(1, i - 3) * 4.8 ** Math.max(0, i - 4))
  return {
    name,
    special,
    inner,
    shape,
    color,
    kind,
    rough,
    hard,
    heat,
    gate: i === 24 ? 2.26e18 : gate,
    i,
    // Endgame containment is expensive and slow to break. Price the recoverable
    // core above high-grade alloys, even with specialist metal upgrades.
    hp: Math.round((gate || 2) * 4 * hard * (i === 39 ? 8 : i === 38 ? 6 : 1)),
    value:
      1.29 ** Math.min(i, 24) * 1.16 ** Math.max(0, i - 24) * hard * (i === 39 ? 10 : i === 38 ? 6 : 1),
    metal: kind === 'metal',
    brittle: ['glass', 'stone', 'crystal'].includes(kind),
    size: special ? 1.67 : i === 0 ? 0.89 : shape === 'Sphere' ? 1.68 : shape === 'Crystal' ? 1.77 : 1.45,
    title: (special && i !== 42) || name.endsWith(' ' + shape) ? name : name + ' ' + shape,
  }
})

/**
 * RoofPitchMatrix — Generates 236 unique roofing engineering pages across 4 datasets:
 *  - roof_sizes.json  (84 house footprint × pitch × gable/hip shingle square pages)
 *  - pitches.json     (52 roof pitch slope multiplier, angle & IRC R905 code pages)
 *  - metal_roofs.json (60 standing seam & 36" corrugated metal panel roof pages)
 *  - structures.json  (40 garage, pole barn, shed & barndominium roof kits)
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function pitchMult(rise) {
  return +Math.sqrt(1 + Math.pow(rise / 12, 2)).toFixed(4);
}
function pitchDeg(rise) {
  return +(Math.atan(rise / 12) * (180 / Math.PI)).toFixed(1);
}

// 1. 84 House Footprint × Pitch × Roof Complexity Shingle Pages (14 footprints × 3 pitches × 2 styles)
const footprints = [1000, 1200, 1400, 1500, 1600, 1800, 2000, 2200, 2400, 2500, 2800, 3000, 3500, 4000];
const commonPitches = [4, 6, 8];
const roofStyles = [
  { key: 'gable', label: 'Simple Gable Roof', wastePct: 10 },
  { key: 'hip-valley', label: 'Hip & Valley Roof', wastePct: 17 }
];

const roofSizes = [];
for (const fp of footprints) {
  for (const rise of commonPitches) {
    const mult = pitchMult(rise);
    const deg = pitchDeg(rise);
    for (const style of roofStyles) {
      const overhangArea = Math.round(fp * 1.08); // ~8% eaves/rake overhang
      const netSlopeSqFt = Math.round(overhangArea * mult);
      const grossSqFt = Math.round(netSlopeSqFt * (1 + style.wastePct / 100));
      const squares = +(grossSqFt / 100).toFixed(1);
      const bundles = Math.ceil(squares * 3); // 3 bundles per architectural square
      const underlaymentRolls = Math.ceil(grossSqFt / 950); // 10-sq synthetic rolls w/ overlap
      const starterBundles = Math.max(2, Math.ceil((Math.sqrt(fp) * 4.4) / 100));
      const ridgeBundles = Math.max(2, Math.ceil((Math.sqrt(fp) * (style.key === 'gable' ? 1.3 : 2.8)) / 25));
      const iceShieldRolls = Math.max(2, Math.ceil((Math.sqrt(fp) * 2.2) / 65));
      const diyMaterialCost = Math.round(bundles * 41 + underlaymentRolls * 115 + starterBundles * 48 + ridgeBundles * 62 + iceShieldRolls * 85 + 220);
      const proInstalledLow = Math.round(squares * 425);
      const proInstalledHigh = Math.round(squares * 640);
      const slug = `${fp}-sq-ft-${rise}-12-pitch-${style.key}-roof-shingles`;

      roofSizes.push({
        slug,
        footprintSqFt: fp,
        rise,
        pitchLabel: `${rise}/12`,
        mult,
        deg,
        styleKey: style.key,
        styleLabel: style.label,
        wastePct: style.wastePct,
        netSlopeSqFt,
        grossSqFt,
        squares,
        bundles,
        underlaymentRolls,
        starterBundles,
        ridgeBundles,
        iceShieldRolls,
        diyMaterialCost,
        proInstalledLow,
        proInstalledHigh,
        shortLabel: `${fp.toLocaleString()} Sq Ft ${rise}/12 ${style.key === 'gable' ? 'Gable' : 'Hip/Valley'} Roof`,
        title: `How Many Shingles for a ${fp.toLocaleString()} Sq Ft ${rise}/12 ${style.label}? (${squares} Squares)`
      });
    }
  }
}

// 2. 52 Roof Pitch Slope Multiplier, Angle & Code Guides
const pitches = [];
// 18 single pitches (1/12 through 18/12) + 34 specific pitch × house/application guides
for (let rise = 1; rise <= 18; rise++) {
  const mult = pitchMult(rise);
  const deg = pitchDeg(rise);
  const walkable = rise <= 6 ? 'Walkable (Standard Grip)' : rise <= 8 ? 'Steep — Roof Jacks / Harness Recommended' : 'Unwalkable — Mandatory Roof Jacks & Fall Arrest';
  const ircRule =
    rise < 2
      ? 'Low-Slope Membrane Only (TPO / EPDM / Modified Bitumen — No Asphalt Shingles per IRC R905.2.2)'
      : rise < 4
      ? 'Low-Slope Shingle Zone (IRC R905.2.2 requires Double-Layer Underlayment or Full Ice & Water Shield)'
      : 'Standard Architectural Shingle & Standing-Seam Metal Eligible (Single Synthetic Underlayment)';
  pitches.push({
    slug: `${rise}-12-roof-pitch-multiplier-and-angle`,
    rise,
    pitchLabel: `${rise}/12`,
    mult,
    deg,
    pctGrade: +((rise / 12) * 100).toFixed(1),
    walkable,
    ircRule,
    example2000Net: Math.round(2000 * mult),
    example2000Gross: Math.round(2000 * mult * 1.12),
    shortLabel: `${rise}/12 Roof Pitch (${deg}° • ${mult}×)`,
    title: `${rise}/12 Roof Pitch Multiplier (${mult}×), Angle (${deg}°) & IRC Underlayment Rules`
  });
}

const extraPitchGuides = [
  [3, 'Low-Slope Shingle Double Underlayment Guide'],
  [4, 'Ranch Home Standard Gable Roof Pitch Guide'],
  [5, 'Suburban Hip Roof Pitch & Shingle Guide'],
  [6, 'Standard Two-Story Home Roof Pitch & Solar Tilt Guide'],
  [7, 'Steep Ranch & Snow-Shedding Pitch Guide'],
  [8, 'Steep Colonial Roof Pitch (+20% Area Multiplier)'],
  [9, 'Craftsman Steep-Slope Pitch & Labor Surcharge Guide'],
  [10, 'Tudor Steep Roof Pitch (+30% Area Multiplier)'],
  [12, '45-Degree Steep A-Frame & Cape Cod Pitch Guide'],
  [4, 'Garage & Workshop 4/12 Truss Pitch Guide'],
  [6, 'Pole Barn 6/12 Metal Roof Snow-Load Pitch Guide'],
  [2, 'Porch & Patio Cover Low-Slope 2/12 Pitch Guide'],
  [3, 'Shed Lean-To Monopitch 3/12 Roof Guide'],
  [5, 'Mobile & Manufactured Home 5/12 Roof Pitch Guide'],
  [4, '4/12 vs 6/12 Roof Pitch Cost & Shingle Difference'],
  [6, '6/12 vs 8/12 Roof Pitch Shingle & Steep Charge Comparison'],
  [8, '8/12 vs 10/12 Steep Roof Pitch Area Multiplier Comparison'],
  [10, '10/12 vs 12/12 Roof Pitch Shingle & Framing Comparison'],
  [4, '4/12 vs 8/12 Roof Pitch Total Material Cost Comparison'],
  [5, '5/12 vs 7/12 Roof Pitch Solar Panel Tilt Efficiency'],
  [3, '3/12 vs 4/12 Roof Pitch Minimum Shingle Code Comparison'],
  [6, '6/12 vs 12/12 Roof Pitch Snow Load & Shingle Count'],
  [2, '2/12 vs 3/12 Low-Slope Metal Roof Seam Requirements'],
  [7, '7/12 Roof Pitch Walkability & Roof-Jack Safety Guide'],
  [8, '8/12 Roof Pitch Solar Panel Optimal Winter Production'],
  [9, '9/12 vs 12/12 Victorian Steep Roof Pitch Cost Guide'],
  [4, 'Best Roof Pitch for Standing Seam Metal Roofs (4/12+)'],
  [3, 'Minimum Roof Pitch for Corrugated Ag Metal Panels (3/12)'],
  [4, 'Minimum Roof Pitch for Architectural Asphalt Shingles (4/12 Standard)'],
  [6, 'Best Roof Pitch for Maximum Heavy Snow Shedding (6/12–10/12)'],
  [5, 'Best Roof Pitch for Hurricane High-Wind Uplift Resistance (5/12–6/12)'],
  [8, 'Steep Roof Pitch Steep-Charge Roofing Labor Pricing (8/12+)'],
  [12, '12/12 Roof Pitch Rafter Length & Shingle Square Formula'],
  [6, 'How to Measure Roof Pitch From the Ground or Attic Safely']
];

for (const [rise, label] of extraPitchGuides) {
  const mult = pitchMult(rise);
  const deg = pitchDeg(rise);
  pitches.push({
    slug: slugify(label),
    rise,
    pitchLabel: `${rise}/12`,
    mult,
    deg,
    pctGrade: +((rise / 12) * 100).toFixed(1),
    walkable: rise <= 6 ? 'Walkable' : 'Steep — Fall Protection Required',
    ircRule: rise < 4 ? 'IRC R905 Low-Slope Double Underlayment / Sealant Tape Required' : 'Standard IRC R905 Shingle & Metal Installation',
    example2000Net: Math.round(2000 * mult),
    example2000Gross: Math.round(2000 * mult * 1.12),
    shortLabel: label,
    title: `${label} (${rise}/12 = ${mult}× Slope Multiplier)`
  });
}

// 3. 60 Metal Roof Pages (10 footprints × 3 pitches × 2 panel types)
const metalFootprints = [1000, 1200, 1500, 1800, 2000, 2200, 2500, 3000, 3500, 4000];
const metalPitches = [4, 6, 8];
const metalTypes = [
  { key: 'standing-seam', label: '24-Gauge Standing Seam (16" Concealed Fastener)', panelCovFt: 1.333, costPerSqFt: 6.2, proPerSqFt: 11.5 },
  { key: 'corrugated-ag', label: '29-Gauge Ag / R-Panel (36" Exposed Fastener)', panelCovFt: 3.0, costPerSqFt: 2.85, proPerSqFt: 6.75 }
];

const metalRoofs = [];
for (const fp of metalFootprints) {
  for (const rise of metalPitches) {
    const mult = pitchMult(rise);
    for (const mt of metalTypes) {
      const slopeSqFt = Math.round(fp * 1.08 * mult * 1.10);
      const squares = +(slopeSqFt / 100).toFixed(1);
      const linearFtPanels = Math.ceil(slopeSqFt / mt.panelCovFt);
      const screws = mt.key === 'standing-seam' ? Math.ceil(slopeSqFt * 0.65) : Math.ceil(slopeSqFt * 0.95);
      const diyCost = Math.round(slopeSqFt * mt.costPerSqFt + 450);
      const proCost = Math.round(slopeSqFt * mt.proPerSqFt);
      const slug = `${fp}-sq-ft-${rise}-12-${mt.key}-metal-roof-calculator`;
      metalRoofs.push({
        slug,
        footprintSqFt: fp,
        rise,
        pitchLabel: `${rise}/12`,
        mult,
        deg: pitchDeg(rise),
        metalKey: mt.key,
        metalLabel: mt.label,
        slopeSqFt,
        squares,
        linearFtPanels,
        screws,
        diyCost,
        proCost,
        shortLabel: `${fp.toLocaleString()} Sq Ft ${rise}/12 ${mt.key === 'standing-seam' ? 'Standing Seam' : '36" R-Panel'} Metal`,
        title: `${fp.toLocaleString()} Sq Ft ${rise}/12 ${mt.key === 'standing-seam' ? 'Standing Seam' : 'Corrugated Metal'} Roof Cost & Panel Count`
      });
    }
  }
}

// 4. 40 Garage, Pole Barn, Shed & Barndominium Roof Kits
const structDefs = [
  ['8x10 Backyard Storage Shed Gable Roof', 'Shed', 8, 10, 4, 'gable'],
  ['8x12 Storage Shed Gable Roof', 'Shed', 8, 12, 5, 'gable'],
  ['10x10 Garden Shed Gable Roof', 'Shed', 10, 10, 4, 'gable'],
  ['10x12 Tool Shed Gable Roof', 'Shed', 10, 12, 5, 'gable'],
  ['10x16 Backyard Workshop Shed Roof', 'Shed', 10, 16, 6, 'gable'],
  ['10x20 Lean-To Monopitch Shed Roof', 'Shed', 10, 20, 3, 'gable'],
  ['12x12 Gazebo / Pavilion Hip Roof', 'Shed', 12, 12, 6, 'hip-valley'],
  ['12x16 She-Shed / Office Gable Roof', 'Shed', 12, 16, 6, 'gable'],
  ['12x20 Single-Car Shed Garage Roof', 'Shed', 12, 20, 5, 'gable'],
  ['12x24 Long Workshop Shed Roof', 'Shed', 12, 24, 5, 'gable'],
  ['14x24 One-Car Detached Garage Roof', 'Garage', 14, 24, 5, 'gable'],
  ['16x24 Oversized 1-Car Garage Roof', 'Garage', 16, 24, 6, 'gable'],
  ['18x20 Carport Metal Roof', 'Garage', 18, 20, 3, 'gable'],
  ['20x20 Standard 2-Car Garage Roof', 'Garage', 20, 20, 5, 'gable'],
  ['20x24 Deep 2-Car Garage Gable Roof', 'Garage', 20, 24, 6, 'gable'],
  ['20x24 2-Car Garage Hip Roof', 'Garage', 20, 24, 6, 'hip-valley'],
  ['22x22 Attached 2-Car Garage Roof', 'Garage', 22, 22, 6, 'gable'],
  ['24x24 Large 2-Car Garage Gable Roof', 'Garage', 24, 24, 5, 'gable'],
  ['24x24 Large 2-Car Garage Steep 8/12 Roof', 'Garage', 24, 24, 8, 'gable'],
  ['24x28 2-Car Garage + Workshop Roof', 'Garage', 24, 28, 6, 'gable'],
  ['24x30 2-Car Tandem Garage Roof', 'Garage', 24, 30, 5, 'gable'],
  ['24x32 3-Car Garage Gable Roof', 'Garage', 24, 32, 6, 'gable'],
  ['24x36 3-Car Garage Roof', 'Garage', 24, 36, 6, 'gable'],
  ['26x36 Oversized 3-Car Garage Roof', 'Garage', 26, 36, 7, 'hip-valley'],
  ['28x32 Detached Garage w/ Attic Truss Roof', 'Garage', 28, 32, 8, 'gable'],
  ['30x30 Square Shop Building Roof', 'Pole Barn', 30, 30, 4, 'gable'],
  ['30x40 Pole Barn Gable Metal Roof', 'Pole Barn', 30, 40, 4, 'gable'],
  ['30x40 Pole Barn Shingle Roof (6/12)', 'Pole Barn', 30, 40, 6, 'gable'],
  ['30x50 Agricultural Pole Barn Roof', 'Pole Barn', 30, 50, 4, 'gable'],
  ['32x48 Horse Barn & Loft Roof', 'Pole Barn', 32, 48, 6, 'gable'],
  ['36x48 Equipment Storage Barn Roof', 'Pole Barn', 36, 48, 4, 'gable'],
  ['40x40 Metal Shop Building Roof', 'Pole Barn', 40, 40, 4, 'gable'],
  ['40x60 Barndominium Metal Roof (4/12)', 'Barndominium', 40, 60, 4, 'gable'],
  ['40x60 Barndominium Shingle Roof (6/12)', 'Barndominium', 40, 60, 6, 'gable'],
  ['40x80 Commercial Pole Barn Roof', 'Pole Barn', 40, 80, 4, 'gable'],
  ['50x60 Large Barndominium Roof', 'Barndominium', 50, 60, 5, 'gable'],
  ['12x40 RV Covered Carport Canopy Roof', 'Carport', 12, 40, 3, 'gable'],
  ['14x45 Motorhome RV Cover Metal Roof', 'Carport', 14, 45, 3, 'gable'],
  ['10x30 Covered Back Porch Shed Roof', 'Porch', 10, 30, 3, 'gable'],
  ['12x24 Screened Patio Addition Roof', 'Porch', 12, 24, 4, 'gable']
];

const structures = structDefs.map(([name, category, w, l, rise, style]) => {
  const fp = w * l;
  const mult = pitchMult(rise);
  const waste = style === 'hip-valley' ? 17 : 10;
  const grossSqFt = Math.round(fp * 1.10 * mult * (1 + waste / 100));
  const squares = +(grossSqFt / 100).toFixed(1);
  const bundles = Math.ceil(squares * 3);
  const metalPanels36 = Math.ceil(grossSqFt / 3.0); // LF of 36" panels
  const estShingleMat = Math.round(bundles * 41 + Math.ceil(grossSqFt / 950) * 115 + 240);
  const estMetalMat = Math.round(grossSqFt * 2.95 + 320);
  const slug = slugify(`${name}-calculator`);
  return {
    slug,
    name,
    category,
    widthFt: w,
    lengthFt: l,
    footprintSqFt: fp,
    rise,
    pitchLabel: `${rise}/12`,
    mult,
    deg: pitchDeg(rise),
    style,
    wastePct: waste,
    grossSqFt,
    squares,
    bundles,
    metalPanels36,
    estShingleMat,
    estMetalMat,
    shortLabel: `${name} (${squares} Sq)`,
    title: `${name}: Shingle Bundles (${bundles}), Squares & Metal Panel Count`
  };
});

fs.writeFileSync(path.join(DATA_DIR, 'roof_sizes.json'), JSON.stringify(roofSizes, null, 2));
fs.writeFileSync(path.join(DATA_DIR, 'pitches.json'), JSON.stringify(pitches, null, 2));
fs.writeFileSync(path.join(DATA_DIR, 'metal_roofs.json'), JSON.stringify(metalRoofs, null, 2));
fs.writeFileSync(path.join(DATA_DIR, 'structures.json'), JSON.stringify(structures, null, 2));

console.log(`[RoofPitchMatrix Data] Generated ${roofSizes.length} roof sizes + ${pitches.length} pitch guides + ${metalRoofs.length} metal roofs + ${structures.length} structures = ${roofSizes.length + pitches.length + metalRoofs.length + structures.length} core pages.`);

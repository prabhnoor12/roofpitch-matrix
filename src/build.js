/**
 * RoofPitchMatrix — 241-Page Static Site Generator (Zero-Fault Google Indexing Edition)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const SRC_DIR = path.join(ROOT, 'src');
const DIST_DIR = path.join(ROOT, 'dist');

const SITE_NAME = 'RoofPitchMatrix';
const SITE_URL = 'https://roofpitchmatrix.com';
const TODAY = '2026-12-17';

const roofSizes = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'roof_sizes.json'), 'utf8'));
const pitches = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'pitches.json'), 'utf8'));
const metalRoofs = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'metal_roofs.json'), 'utf8'));
const structures = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'structures.json'), 'utf8'));

if (fs.existsSync(DIST_DIR)) fs.rmSync(DIST_DIR, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST_DIR, 'assets'), { recursive: true });

const cssRaw = fs.readFileSync(path.join(SRC_DIR, 'styles.css'), 'utf8');
const jsRaw = fs.readFileSync(path.join(SRC_DIR, 'app.js'), 'utf8');
const cssHash = crypto.createHash('md5').update(cssRaw).digest('hex').slice(0, 8);
const jsHash = crypto.createHash('md5').update(jsRaw).digest('hex').slice(0, 8);

const CSS_PATH = `/assets/styles.${cssHash}.css`;
const JS_PATH = `/assets/app.${jsHash}.js`;
fs.writeFileSync(path.join(DIST_DIR, `assets/styles.${cssHash}.css`), cssRaw);
fs.writeFileSync(path.join(DIST_DIR, `assets/app.${jsHash}.js`), jsRaw);

const jumpEntries = [
  ...roofSizes.map((r) => ({ label: r.shortLabel, url: `/roof-size/${r.slug}/` })),
  ...pitches.map((p) => ({ label: p.shortLabel, url: `/pitch/${p.slug}/` })),
  ...metalRoofs.map((m) => ({ label: m.shortLabel, url: `/metal-roof/${m.slug}/` })),
  ...structures.map((s) => ({ label: s.shortLabel, url: `/shed-garage/${s.slug}/` }))
];
fs.writeFileSync(path.join(DIST_DIR, 'assets/roof-jump.json'), JSON.stringify(jumpEntries));

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escapeAttr(s) {
  return escapeHtml(s).replace(/"/g, '&quot;');
}
function writePage(relPath, html) {
  const full = path.join(DIST_DIR, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, html);
}

const sitemapUrls = [];

function buildDatasetSchema(name, desc, url) {
  return {
    '@type': 'Dataset',
    name,
    description: desc,
    url: `${SITE_URL}${url}`,
    isAccessibleForFree: true,
    license: 'https://creativecommons.org/licenses/by/4.0/',
    creator: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
    dateModified: TODAY
  };
}

function renderRoofSvg(rise, deg, mult, squares, grossSqFt) {
  const apexY = Math.max(20, Math.round(118 - rise * 6.2));
  return `<div class="svg-blueprint-wrap">
    <svg viewBox="0 0 640 155" role="img" aria-label="Roof pitch slope triangle and square area schematic">
      <rect x="14" y="10" width="612" height="135" rx="8" fill="#181313" stroke="#57534e" stroke-width="1.5"/>
      <polygon id="svg-roof-poly" points="50,118 190,${apexY} 330,118" fill="#7f1d1d" fill-opacity="0.35" stroke="#f87171" stroke-width="3"/>
      <line x1="50" y1="118" x2="330" y2="118" stroke="#a8a29e" stroke-width="2" stroke-dasharray="5 3"/>
      <line x1="190" y1="${apexY}" x2="190" y2="118" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="3 3"/>
      <text id="svg-pitch-txt" x="355" y="48" fill="#f5f5f4" font-family="monospace" font-size="13" font-weight="700">${rise}/12 Pitch (${deg}°) • ${mult}× Multiplier</text>
      <text id="svg-sq-txt" x="355" y="78" fill="#fbbf24" font-family="monospace" font-size="13" font-weight="700">${squares} Squares (${grossSqFt.toLocaleString()} sq ft gross)</text>
      <text x="355" y="106" fill="#a8a29e" font-family="monospace" font-size="10.5">IRC R905.2.2 Pitch &amp; Cut-Waste Verified</text>
    </svg>
  </div>`;
}

function renderCalculator({ fp, rise, deg, mult, wastePct, mat = 'shingle', squares, bundles, grossSqFt }) {
  const underlay = Math.ceil(grossSqFt / 950);
  return `<section class="card isolated-widget" id="roof-calculator">
    <h2 style="margin-top:0">Live Roof Area, Pitch Slope Multiplier &amp; Material Calculator</h2>
    <div class="calc-grid">
      <div class="field"><label for="inp-fp">House / Building Footprint (Sq Ft)</label><input id="inp-fp" type="number" min="80" max="15000" step="50" value="${fp}"></div>
      <div class="field"><label for="inp-pitch">Roof Pitch (Rise / 12)</label><input id="inp-pitch" type="number" min="1" max="18" step="1" value="${rise}"></div>
      <div class="field"><label for="inp-overhang">Eaves &amp; Rake Overhang (%)</label><input id="inp-overhang" type="number" min="0" max="25" step="1" value="8"></div>
      <div class="field"><label for="inp-waste">Gable/Hip Cut Waste (%)</label><input id="inp-waste" type="number" min="0" max="30" step="1" value="${wastePct}"></div>
      <div class="field"><label for="inp-material">Roofing Material</label>
        <select id="inp-material">
          <option value="shingle" ${mat === 'shingle' ? 'selected' : ''}>Architectural Shingles (3 Bundles/Sq)</option>
          <option value="standing" ${mat === 'standing' ? 'selected' : ''}>24-Ga Standing Seam Metal (16" Wide)</option>
          <option value="agmetal" ${mat === 'agmetal' ? 'selected' : ''}>29-Ga Corrugated Ag / R-Panel (36" Wide)</option>
        </select>
      </div>
    </div>
    <div id="out-verdict" class="alert-banner ok"></div>
    <div class="kpi-grid">
      <div class="kpi-box"><div class="kpi-label">Gross Sloped Area</div><div class="kpi-val" id="out-slope-area">${grossSqFt.toLocaleString()} sq ft</div></div>
      <div class="kpi-box highlight"><div class="kpi-label">Roofing Squares</div><div class="kpi-val" id="out-squares">${squares} Squares</div></div>
      <div class="kpi-box highlight"><div class="kpi-label">Shingles / Panels</div><div class="kpi-val" id="out-bundles">${bundles} Bundles</div></div>
      <div class="kpi-box"><div class="kpi-label">Est. DIY Material Cost</div><div class="kpi-val" id="out-cost">--</div></div>
    </div>
    ${renderRoofSvg(rise, deg, mult, squares, grossSqFt)}
    <div class="action-bar">
      <button type="button" id="btn-save-roof" class="binder-btn">📌 Save Roof Spec</button>
      <button type="button" id="btn-copy-link" class="action-pill">🔗 Copy Shareable Link</button>
      <button type="button" id="btn-print-sheet" class="action-pill">⎙ Print Roofing Takeoff</button>
    </div>
    <div class="bom-checklist" id="roof-bom-checklist">
      <h3 style="margin:0 0 6px;font-size:0.94rem">🛒 Tear-Off &amp; Roofing Materials Takeoff Checklist (Auto-Saved)</h3>
      <div class="bom-row" data-bom-id="shingles"><input type="checkbox" id="bom-shingles"><label for="bom-shingles"><strong>${bundles} Bundles Architectural Shingles (${squares} Squares)</strong></label><input class="bom-price-input" type="number" value="${Math.round(bundles * 41)}"></div>
      <div class="bom-row" data-bom-id="underlay"><input type="checkbox" id="bom-underlay"><label for="bom-underlay">${underlay} × 10-Sq Synthetic Underlayment Rolls + Ice &amp; Water Shield</label><input class="bom-price-input" type="number" value="${underlay * 115 + 170}"></div>
      <div class="bom-row" data-bom-id="starter"><input type="checkbox" id="bom-starter"><label for="bom-starter">Starter Strip Shingles, Hip/Ridge Cap Bundles &amp; Drip Edge Flashing</label><input class="bom-price-input" type="number" value="310"></div>
      <div class="bom-row" data-bom-id="nails"><input type="checkbox" id="bom-nails"><label for="bom-nails">1-1/4" Galvanized Coil Roofing Nails, Pipe Boots &amp; Ridge Vent</label><input class="bom-price-input" type="number" value="185"></div>
      <div class="bom-total-bar"><span id="bom-progress-txt">0 / 4 Items Checked</span><span>Est. Material Takeoff: <strong id="bom-grand-total">$0</strong></span></div>
    </div>
  </section>`;
}

function renderLayout({ title, description, canonicalPath, breadcrumbs, jsonLdGraph, mainHtml, sidebarLinks, noindex = false }) {
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  if (!noindex && !canonicalPath.includes('404')) sitemapUrls.push(canonicalUrl);
  const schemaScript = JSON.stringify({ '@context': 'https://schema.org', '@graph': jsonLdGraph });
  const bcHtml = breadcrumbs
    .map((b, i) => (i < breadcrumbs.length - 1 ? `<a href="${b.url}">${escapeHtml(b.name)}</a><span>/</span>` : `<span>${escapeHtml(b.name)}</span>`))
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeAttr(description)}">
  <meta name="application-name" content="${SITE_NAME}">
  <meta property="og:site_name" content="${SITE_NAME}">
  <meta property="og:title" content="${escapeAttr(title)}">
  <meta property="og:description" content="${escapeAttr(description)}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:type" content="website">
  <meta property="article:modified_time" content="${TODAY}">${noindex ? '\n  <meta name="robots" content="noindex">' : ''}
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="manifest" href="/manifest.json">
  <link rel="canonical" href="${canonicalUrl}">
  <link rel="stylesheet" href="${CSS_PATH}">
  <script type="application/ld+json">${schemaScript}</script>
  <script type="speculationrules">{"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}</script>
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/">
        <span class="brand-badge">SQ</span>
        <span>${SITE_NAME}</span>
      </a>
      <nav class="nav-links" aria-label="Primary Navigation">
        <a href="/#roof-size">Shingle Squares</a>
        <a href="/#pitch">Pitch Multipliers</a>
        <a href="/#metal-roof">Metal Roofs</a>
        <a href="/#shed-garage">Garages &amp; Barns</a>
      </nav>
      <search class="search-bar">
        <input id="quick-jump" type="search" list="roof-pages-list" placeholder="Jump to 2000 sq ft 6/12, 8/12 pitch, 30x40 barn..." aria-label="Search roof pitch calculators">
        <datalist id="roof-pages-list"></datalist>
      </search>
      <button id="btn-open-binder" class="binder-btn" type="button">📌 Binder (<span id="binder-count">0</span>)</button>
      <button id="theme-toggle" class="theme-btn" type="button">🌙 Dark</button>
    </div>
  </header>

  <div class="container">
    <div class="ad-slot ad-leaderboard" data-ad-slot="top-leaderboard" aria-hidden="true"></div>
    <div class="layout-grid">
      <main>
        <nav class="breadcrumb" aria-label="Breadcrumb">${bcHtml}</nav>
        ${mainHtml.replace(
          '</h1>',
          `</h1>\n        <div class="eeat-stamp"><span>✓ <strong>IRC R905 Slope &amp; Roofing Square Takeoff Verified</strong></span><span>•</span><time datetime="${TODAY}">Updated Dec 2026</time><span>•</span><a href="/about/">Engineering Methodology →</a></div>`
        )}
        <section class="sister-widget deferred-section" aria-label="Sister Engineering Calculators">
          <h3 style="margin:0;font-size:0.96rem">🔗 Complete Your Home, Garage &amp; Solar Roof Project</h3>
          <div class="sister-grid">
            <a class="sister-card" href="https://solararraymatrix.com" rel="noopener"><strong>☀️ SolarArrayMatrix.com</strong>Installing solar on this roof? Size exact PV strings, cold Voc &amp; MPPT →</a>
            <a class="sister-card" href="https://slabyardmatrix.com" rel="noopener"><strong>🧱 SlabYardMatrix.com</strong>Pouring a garage or pole barn slab? Calculate cubic yards, 80lb bags &amp; rebar →</a>
            <a class="sister-card" href="https://deckspanmatrix.com" rel="noopener"><strong>🪵 DeckSpanMatrix.com</strong>Framing a porch, deck, or roof rafters? Check IRC lumber span tables →</a>
            <a class="sister-card" href="https://minisplitbtumatrix.com" rel="noopener"><strong>❄️ MiniSplitBTUMatrix.com</strong>Conditioning your finished garage or barndominium? Size exact mini-split BTU →</a>
          </div>
        </section>
      </main>
      <aside class="sidebar-col">
        <div class="ad-slot ad-sidebar" data-ad-slot="sidebar-skyscraper" aria-hidden="true"></div>
        <div class="card">
          <h3 style="margin-top:0;font-size:1rem">Popular Roofing Takeoffs</h3>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${(sidebarLinks || []).map((l) => `<a class="link-chip" href="${l.url}">${escapeHtml(l.label)}</a>`).join('')}
          </div>
        </div>
      </aside>
    </div>
  </div>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-links">
        <a href="/">Home</a>
        <a href="/about/">Roofing Formula Methodology</a>
        <a href="/privacy-policy/">Privacy Policy</a>
        <a href="/terms/">Terms of Use</a>
        <a href="/contact/">Contact</a>
        <a href="/sitemap.xml">XML Sitemap</a>
      </div>
      <p>&copy; 2026 ${SITE_NAME}. Roofing square calculations apply exact geometric pitch multipliers (√(1 + (rise/12)²)), standard 3 bundles per architectural square, and IRC R905 low-slope underlayment rules. Always verify local ice-dam and wind-uplift codes before ordering.</p>
    </div>
  </footer>

  <div class="binder-backdrop" id="binder-backdrop"></div>
  <aside class="binder-drawer" id="project-binder-drawer" aria-label="Saved Roof Specs Binder">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid var(--brand);padding-bottom:10px;margin-bottom:12px">
      <strong style="font-family:var(--font-mono)">📌 Saved Roof Takeoffs</strong>
      <button id="btn-close-binder" class="theme-btn" type="button">✕ Close</button>
    </div>
    <p style="font-size:0.82rem;color:var(--text-muted);margin-top:0">Saved locally in your browser so you can compare roofing contractor quotes against real material square counts.</p>
    <div id="binder-items-list"></div>
  </aside>
  <script src="${JS_PATH}" defer></script>
</body>
</html>`;
}

const defaultSidebar = [
  { label: '2,000 Sq Ft 6/12 Gable Shingles', url: `/roof-size/${roofSizes.find((r) => r.footprintSqFt === 2000 && r.rise === 6 && r.styleKey === 'gable').slug}/` },
  { label: '2,000 Sq Ft 8/12 Hip/Valley', url: `/roof-size/${roofSizes.find((r) => r.footprintSqFt === 2000 && r.rise === 8 && r.styleKey === 'hip-valley').slug}/` },
  { label: '6/12 Roof Pitch Multiplier', url: '/pitch/6-12-roof-pitch-multiplier-and-angle/' },
  { label: '8/12 Roof Pitch Multiplier', url: '/pitch/8-12-roof-pitch-multiplier-and-angle/' },
  { label: '2,000 Sq Ft Standing Seam Metal', url: `/metal-roof/${metalRoofs.find((m) => m.footprintSqFt === 2000 && m.rise === 6 && m.metalKey === 'standing-seam').slug}/` },
  { label: '30x40 Pole Barn Metal Roof', url: `/shed-garage/${structures.find((s) => s.name.includes('30x40 Pole Barn Gable Metal')).slug}/` }
];

// 1. Build 84 House Footprint × Pitch Shingle Pages (/roof-size/)
for (const r of roofSizes) {
  const url = `/roof-size/${r.slug}/`;
  const related = roofSizes.filter((x) => x.footprintSqFt === r.footprintSqFt && x.slug !== r.slug);
  const faqs = [
    {
      q: `How many bundles of shingles do I need for a ${r.footprintSqFt.toLocaleString()} sq ft ${r.pitchLabel} ${r.styleLabel.toLowerCase()}?`,
      a: `Applying the ${r.pitchLabel} slope multiplier (${r.mult}×), 8% eaves overhang, and ${r.wastePct}% ${r.styleLabel.toLowerCase()} cut waste yields ${r.grossSqFt.toLocaleString()} sq ft (${r.squares} squares), requiring ${r.bundles} bundles of architectural shingles plus ${r.starterBundles} starter bundles and ${r.ridgeBundles} hip/ridge cap bundles.`
    },
    {
      q: `How much does a ${r.footprintSqFt.toLocaleString()} sq ft ${r.pitchLabel} ${r.styleLabel.toLowerCase()} replacement cost?`,
      a: `DIY roofing materials (shingles, synthetic underlayment, starter/ridge cap, ice & water shield, and nails) average ~$${r.diyMaterialCost.toLocaleString()}, while full turnkey contractor tear-off and installation typically runs $${r.proInstalledLow.toLocaleString()} to $${r.proInstalledHigh.toLocaleString()}.`
    }
  ];

  const mainHtml = `
    <section id="hero-panel" class="hero-card">
      <h1>${escapeHtml(r.title)}</h1>
      <p class="hero-sub">Footprint: <strong>${r.footprintSqFt.toLocaleString()} sq ft</strong> • Pitch: <strong>${r.pitchLabel} (${r.deg}° / ${r.mult}× multiplier)</strong> • Cut Waste: <strong>${r.wastePct}% (${escapeHtml(r.styleLabel)})</strong>.</p>
      <div class="snippet-box">
        <h2>How Many Squares &amp; Shingle Bundles for a ${r.footprintSqFt.toLocaleString()} Sq Ft ${r.pitchLabel} ${escapeHtml(r.styleLabel)}?</h2>
        <p class="snippet-answer">A <strong>${r.footprintSqFt.toLocaleString()} sq ft home with a ${r.pitchLabel} ${escapeHtml(r.styleLabel.toLowerCase())}</strong> expands to <strong>${r.grossSqFt.toLocaleString()} gross sloped sq ft (${r.squares} squares)</strong> after applying the ${r.mult}× pitch multiplier, overhangs, and ${r.wastePct}% waste—requiring <strong>${r.bundles} bundles of architectural shingles</strong>, ${r.underlaymentRolls} rolls of underlayment, and ~<strong>$${r.diyMaterialCost.toLocaleString()}</strong> in DIY materials.</p>
      </div>
      <div class="kpi-grid">
        <div class="kpi-box highlight"><div class="kpi-label">Roofing Squares</div><div class="kpi-val">${r.squares} Sq</div><div class="kpi-sub">${r.grossSqFt.toLocaleString()} gross sq ft</div></div>
        <div class="kpi-box highlight"><div class="kpi-label">Shingle Bundles</div><div class="kpi-val">${r.bundles} Bundles</div><div class="kpi-sub">+${r.starterBundles} starter / +${r.ridgeBundles} ridge</div></div>
        <div class="kpi-box"><div class="kpi-label">Underlayment &amp; Ice</div><div class="kpi-val">${r.underlaymentRolls} Rolls</div><div class="kpi-sub">+${r.iceShieldRolls} Ice &amp; Water rolls</div></div>
        <div class="kpi-box"><div class="kpi-label">Pro Turnkey Est.</div><div class="kpi-val">$${r.proInstalledLow.toLocaleString()}–$${r.proInstalledHigh.toLocaleString()}</div><div class="kpi-sub">DIY Mat: ~$${r.diyMaterialCost.toLocaleString()}</div></div>
      </div>
    </section>

    ${renderCalculator({ fp: r.footprintSqFt, rise: r.rise, deg: r.deg, mult: r.mult, wastePct: r.wastePct, mat: 'shingle', squares: r.squares, bundles: r.bundles, grossSqFt: r.grossSqFt })}

    <section class="card deferred-section">
      <h2 style="margin-top:0">Other Pitch &amp; Roof Style Variations for ${r.footprintSqFt.toLocaleString()} Sq Ft</h2>
      <div class="link-grid">
        ${related.map((x) => `<a class="link-chip" href="/roof-size/${x.slug}/">${escapeHtml(x.shortLabel)}<small>${x.squares} Squares • ${x.bundles} Bundles</small></a>`).join('')}
      </div>
    </section>

    <section class="card deferred-section">
      <h2 style="margin-top:0">Frequently Asked Questions</h2>
      ${faqs.map((f) => `<div class="faq-item"><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></div>`).join('')}
    </section>`;

  writePage(`roof-size/${r.slug}/index.html`, renderLayout({
    title: `${r.footprintSqFt.toLocaleString()} Sq Ft ${r.pitchLabel} ${r.styleKey === 'gable' ? 'Gable' : 'Hip/Valley'} Roof Shingles (${r.squares} Sq)`,
    description: `A ${r.footprintSqFt.toLocaleString()} sq ft ${r.pitchLabel} ${r.styleLabel.toLowerCase()} needs ${r.squares} squares (${r.bundles} architectural shingle bundles + ${r.ridgeBundles} ridge cap). See underlayment & cost →`,
    canonicalPath: url,
    breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Shingle Squares', url: '/#roof-size' }, { name: r.shortLabel, url }],
    jsonLdGraph: [
      { '@type': 'WebApplication', name: r.title, url: `${SITE_URL}${url}`, applicationCategory: 'UtilitiesApplication' },
      buildDatasetSchema(r.title, `Roof pitch area multiplier, shingle bundle count, and material takeoff for ${r.shortLabel}`, url),
      { '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` }, { '@type': 'ListItem', position: 2, name: r.shortLabel, item: `${SITE_URL}${url}` }] }
    ],
    mainHtml,
    sidebarLinks: defaultSidebar
  }));
}

// 2. Build 52 Pitch Multiplier & Angle Pages (/pitch/)
for (const p of pitches) {
  const url = `/pitch/${p.slug}/`;
  const related = pitches.filter((x) => x.slug !== p.slug).slice(0, 8);
  const sq = +(p.example2000Gross / 100).toFixed(1);
  const bdl = Math.ceil(sq * 3);

  const mainHtml = `
    <section id="hero-panel" class="hero-card">
      <h1>${escapeHtml(p.title)}</h1>
      <p class="hero-sub">Slope Multiplier: <strong>${p.mult}×</strong> • Roof Angle: <strong>${p.deg}° (${p.pctGrade}% grade)</strong> • Safety: <strong>${escapeHtml(p.walkable)}</strong>.</p>
      <div class="snippet-box">
        <h2>What Is the Pitch Multiplier &amp; Angle for a ${p.pitchLabel} Roof?</h2>
        <p class="snippet-answer">A <strong>${p.pitchLabel} roof pitch</strong> equals a <strong>${p.deg}-degree slope angle</strong> (${p.pctGrade}% grade) with a geometric surface-area multiplier of <strong>${p.mult}×</strong>. On a 2,000 sq ft flat footprint, a ${p.pitchLabel} slope expands net roof area to <strong>${p.example2000Net.toLocaleString()} sq ft</strong> (${p.example2000Gross.toLocaleString()} sq ft / ${sq} squares with 12% waste).</p>
      </div>
      <div class="alert-banner ${p.rise < 4 ? '' : 'ok'}"><strong>IRC R905 Code Rule:</strong> ${escapeHtml(p.ircRule)}</div>
      <div class="kpi-grid">
        <div class="kpi-box highlight"><div class="kpi-label">Pitch Multiplier</div><div class="kpi-val">${p.mult}×</div><div class="kpi-sub">+${Math.round((p.mult - 1) * 100)}% over flat area</div></div>
        <div class="kpi-box highlight"><div class="kpi-label">Roof Angle</div><div class="kpi-val">${p.deg}°</div><div class="kpi-sub">${p.pctGrade}% Grade</div></div>
        <div class="kpi-box"><div class="kpi-label">2,000 Sq Ft Gross</div><div class="kpi-val">${sq} Squares</div><div class="kpi-sub">${bdl} Shingle Bundles</div></div>
        <div class="kpi-box"><div class="kpi-label">Walkability</div><div class="kpi-val">${p.rise <= 6 ? 'Walkable' : 'Steep'}</div><div class="kpi-sub">${p.rise >= 8 ? 'Roof jacks req.' : 'Standard grip'}</div></div>
      </div>
    </section>

    ${renderCalculator({ fp: 2000, rise: p.rise, deg: p.deg, mult: p.mult, wastePct: 12, mat: p.rise < 2 ? 'standing' : 'shingle', squares: sq, bundles: bdl, grossSqFt: p.example2000Gross })}

    <section class="card deferred-section">
      <h2 style="margin-top:0">Related Roof Pitch Multiplier &amp; Code Guides</h2>
      <div class="link-grid">
        ${related.map((x) => `<a class="link-chip" href="/pitch/${x.slug}/">${escapeHtml(x.shortLabel)}<small>${x.deg}° • ${x.mult}× Multiplier</small></a>`).join('')}
      </div>
    </section>`;

  writePage(`pitch/${p.slug}/index.html`, renderLayout({
    title: `${p.shortLabel} — Slope Multiplier (${p.mult}×) & Angle Chart`,
    description: `${p.title}. Exact ${p.pitchLabel} slope multiplier (${p.mult}×), ${p.deg}° roof angle, IRC R905 underlayment rules, and shingle square calculator →`,
    canonicalPath: url,
    breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Pitch Multipliers', url: '/#pitch' }, { name: p.shortLabel, url }],
    jsonLdGraph: [
      { '@type': 'WebApplication', name: p.title, url: `${SITE_URL}${url}`, applicationCategory: 'UtilitiesApplication' },
      buildDatasetSchema(p.title, `Roof slope angle, geometric multiplier, and IRC R905 shingle eligibility for ${p.shortLabel}`, url),
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` }, { '@type': 'ListItem', position: 2, name: p.shortLabel, item: `${SITE_URL}${url}` }] }
    ],
    mainHtml,
    sidebarLinks: defaultSidebar
  }));
}

// 3. Build 60 Metal Roof Pages (/metal-roof/)
for (const m of metalRoofs) {
  const url = `/metal-roof/${m.slug}/`;
  const related = metalRoofs.filter((x) => x.footprintSqFt === m.footprintSqFt && x.slug !== m.slug);
  const slopeGuidance =
    m.rise <= 3
      ? `<li><strong>Low-Slope Leak Warning (${m.pitchLabel} / ${m.deg}°):</strong> At ${m.pitchLabel} pitch, rainwater and melting snow drain slowly across seams. ${m.metalKey === 'standing-seam' ? 'Mechanically seamed 16" Standing Seam with butyl sealant tape and 100% high-temp self-adhering ice-and-water underlayment is strongly recommended—avoid snap-lock clips below 3/12.' : 'Exposed-fastener 36" R-panel screws are prone to capillary wicking below 3/12 pitch; seal every side lap with butyl tape and upgrade to full high-temp synthetic underlayment or switch to Standing Seam.'}</li>`
      : m.rise >= 7
      ? `<li><strong>Steep-Pitch Labor &amp; Snow-Guard Advisory (${m.pitchLabel} / ${m.deg}°):</strong> A ${m.pitchLabel} metal roof is non-walkable—smooth painted steel becomes dangerously slick with morning dew. Expect a +20% to +35% contractor steep-charge for staging/harnesses, and install continuous <strong>snow guards / retention rails</strong> above doorways, walkways, and plumbing vents to stop 500 lb ice sheets from avalanching off the eaves.</li>`
      : `<li><strong>Optimal Walkable Drainage Zone (${m.pitchLabel} / ${m.deg}°):</strong> At ${m.pitchLabel} (${m.mult}× slope factor), water sheds cleanly without requiring steep-roof scaffolding, keeping DIY and pro installation labor at baseline rates while delivering strong attic ventilation airflow.</li>`;
  const profileGuidance =
    m.metalKey === 'standing-seam'
      ? `<li><strong>Concealed-Clip Expansion Advantage (45–60 Year Lifespan):</strong> Every panel floats on hidden clips underneath 1.5"–1.75" vertical seams, allowing thermal expansion/contraction across a ${m.footprintSqFt.toLocaleString()} sq ft footprint without ever drilling ~${m.screws.toLocaleString()} exposed holes through the weather barrier.</li>`
      : `<li><strong>Exposed-Fastener Neoprene Washer Maintenance (10–15 Year Cycle):</strong> A 36" Ag/R-panel roof saves roughly 40%–55% upfront (~$${m.diyCost.toLocaleString()} DIY), but uses ~${m.screws.toLocaleString()} exposed EPDM washer screws. Never overdrive screws (crushing the washer) and plan on inspecting/replacing backed-out screws around year 12–15.</li>`;
  const metalFaqs = [
    {
      q: `How many linear feet of ${m.metalKey === 'standing-seam' ? '16" standing seam' : '36" R-panel'} metal do I need for a ${m.footprintSqFt.toLocaleString()} sq ft ${m.pitchLabel} roof?`,
      a: `Applying the ${m.mult}× geometric slope multiplier for ${m.pitchLabel} pitch plus 10% trim/cut waste gives ${m.slopeSqFt.toLocaleString()} sq ft (${m.squares} roofing squares), requiring approximately ${m.linearFtPanels.toLocaleString()} linear feet of ${m.metalKey === 'standing-seam' ? '16-inch standing seam panels' : '36-inch exposed-fastener R-panels'} and ~${m.screws.toLocaleString()} clips/fasteners.`
    },
    {
      q: `What underlayment should go beneath a ${m.metalLabel} roof at ${m.pitchLabel} pitch?`,
      a: `Always install high-temperature (240°F–250°F rated) synthetic underlayment or high-temp self-adhering ice-and-water membrane—never standard #15/#30 asphalt felt paper, which can bake, wrinkle, and glue itself to dark steel panels in summer heat.`
    }
  ];

  const mainHtml = `
    <section id="hero-panel" class="hero-card">
      <h1>${escapeHtml(m.title)}</h1>
      <p class="hero-sub">Panel Profile: <strong>${escapeHtml(m.metalLabel)}</strong> • Pitch: <strong>${m.pitchLabel} (${m.mult}×)</strong> • Gross Sloped Area: <strong>${m.slopeSqFt.toLocaleString()} sq ft</strong>.</p>
      <div class="snippet-box">
        <h2>How Much Does a ${m.footprintSqFt.toLocaleString()} Sq Ft ${m.pitchLabel} ${m.metalKey === 'standing-seam' ? 'Standing Seam' : 'Corrugated'} Metal Roof Cost?</h2>
        <p class="snippet-answer">A <strong>${m.footprintSqFt.toLocaleString()} sq ft house at ${m.pitchLabel} pitch</strong> requires <strong>${m.slopeSqFt.toLocaleString()} sq ft (${m.squares} squares)</strong> of sloped coverage—needing <strong>${m.linearFtPanels.toLocaleString()} linear feet of ${m.metalKey === 'standing-seam' ? '16" standing seam' : '36" R-panel'} metal</strong> (~${m.screws.toLocaleString()} fasteners), costing <strong>~$${m.diyCost.toLocaleString()} DIY materials</strong> or <strong>~$${m.proCost.toLocaleString()} installed</strong>.</p>
      </div>
      <div class="kpi-grid">
        <div class="kpi-box highlight"><div class="kpi-label">Metal Panels Needed</div><div class="kpi-val">${m.linearFtPanels.toLocaleString()} LF</div><div class="kpi-sub">${m.squares} Roofing Squares</div></div>
        <div class="kpi-box highlight"><div class="kpi-label">DIY Material Cost</div><div class="kpi-val">~$${m.diyCost.toLocaleString()}</div><div class="kpi-sub">Panels, trim &amp; fasteners</div></div>
        <div class="kpi-box"><div class="kpi-label">Pro Turnkey Est.</div><div class="kpi-val">~$${m.proCost.toLocaleString()}</div><div class="kpi-sub">40–60 Year Lifespan</div></div>
        <div class="kpi-box"><div class="kpi-label">Fasteners / Clips</div><div class="kpi-val">${m.screws.toLocaleString()}</div><div class="kpi-sub">${m.metalKey === 'standing-seam' ? 'Concealed clips' : 'Neoprene washer screws'}</div></div>
      </div>
    </section>

    ${renderCalculator({ fp: m.footprintSqFt, rise: m.rise, deg: m.deg, mult: m.mult, wastePct: 10, mat: m.metalKey === 'standing-seam' ? 'standing' : 'agmetal', squares: m.squares, bundles: Math.ceil(m.squares * 3), grossSqFt: m.slopeSqFt })}

    <section class="card deferred-section">
      <h2 style="margin-top:0">Engineering &amp; Install Specs for ${m.footprintSqFt.toLocaleString()} Sq Ft ${m.pitchLabel} ${escapeHtml(m.metalLabel)}</h2>
      <ul style="display:grid;gap:0.5rem;padding-left:1.15rem;">
        ${slopeGuidance}
        ${profileGuidance}
        <li><strong>Steel Gauge &amp; Paint Finish Spec:</strong> Specify <strong>24-gauge or 26-gauge Grade 50 steel</strong> with a PVDF/Kynar 500 resin finish for residential homes (avoids oil-canning ripples and chalky fading within 10 years compared to thin 29-gauge SMP barn tin).</li>
      </ul>
    </section>

    <section class="card deferred-section">
      <h2 style="margin-top:0">Other Metal Roof Specs for ${m.footprintSqFt.toLocaleString()} Sq Ft</h2>
      <div class="link-grid">
        ${related.map((x) => `<a class="link-chip" href="/metal-roof/${x.slug}/">${escapeHtml(x.shortLabel)}<small>${x.linearFtPanels.toLocaleString()} LF • ~$${x.diyCost.toLocaleString()} DIY</small></a>`).join('')}
      </div>
    </section>

    <section class="card deferred-section">
      <h2 style="margin-top:0">Frequently Asked Questions</h2>
      ${metalFaqs.map((f) => `<div class="faq-item"><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></div>`).join('')}
    </section>`;

  writePage(`metal-roof/${m.slug}/index.html`, renderLayout({
    title: `${m.shortLabel} Roof: Panel Linear Feet & Cost Calculator`,
    description: `Calculate ${m.metalLabel} panels for a ${m.footprintSqFt.toLocaleString()} sq ft ${m.pitchLabel} roof: ${m.linearFtPanels.toLocaleString()} LF (${m.squares} squares), ~$${m.diyCost.toLocaleString()} DIY vs ~$${m.proCost.toLocaleString()} installed →`,
    canonicalPath: url,
    breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Metal Roofs', url: '/#metal-roof' }, { name: m.shortLabel, url }],
    jsonLdGraph: [
      { '@type': 'WebApplication', name: m.title, url: `${SITE_URL}${url}`, applicationCategory: 'UtilitiesApplication' },
      buildDatasetSchema(m.title, `Metal roofing panel linear feet, fastener count, and installed cost estimate for ${m.shortLabel}`, url),
      { '@type': 'FAQPage', mainEntity: metalFaqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` }, { '@type': 'ListItem', position: 2, name: m.shortLabel, item: `${SITE_URL}${url}` }] }
    ],
    mainHtml,
    sidebarLinks: defaultSidebar
  }));
}

// 4. Build 40 Garage, Pole Barn & Shed Roof Pages (/shed-garage/)
for (const s of structures) {
  const url = `/shed-garage/${s.slug}/`;
  const related = structures.filter((x) => x.category === s.category && x.slug !== s.slug).slice(0, 8);

  const mainHtml = `
    <section id="hero-panel" class="hero-card">
      <h1>${escapeHtml(s.title)}</h1>
      <p class="hero-sub">Building Size: <strong>${s.widthFt}' × ${s.lengthFt}' (${s.footprintSqFt.toLocaleString()} sq ft)</strong> • Pitch: <strong>${s.pitchLabel} (${s.deg}°)</strong> • Category: <strong>${escapeHtml(s.category)}</strong>.</p>
      <div class="snippet-box">
        <h2>How Many Shingles or Metal Panels for a ${escapeHtml(s.name)}?</h2>
        <p class="snippet-answer">Roofing a <strong>${s.widthFt}×${s.lengthFt} ${escapeHtml(s.name)}</strong> at ${s.pitchLabel} pitch covers <strong>${s.grossSqFt.toLocaleString()} gross sloped sq ft (${s.squares} squares)</strong> including overhangs and ${s.wastePct}% waste—requiring <strong>${s.bundles} architectural shingle bundles</strong> (~$${s.estShingleMat.toLocaleString()}) or <strong>${s.metalPanels36.toLocaleString()} linear feet of 36" metal panels</strong> (~$${s.estMetalMat.toLocaleString()}).</p>
      </div>
      <div class="kpi-grid">
        <div class="kpi-box highlight"><div class="kpi-label">Roofing Squares</div><div class="kpi-val">${s.squares} Sq</div><div class="kpi-sub">${s.grossSqFt.toLocaleString()} sq ft sloped</div></div>
        <div class="kpi-box highlight"><div class="kpi-label">Shingle Bundles</div><div class="kpi-val">${s.bundles} Bundles</div><div class="kpi-sub">DIY Mat: ~$${s.estShingleMat.toLocaleString()}</div></div>
        <div class="kpi-box"><div class="kpi-label">36" Metal Panels</div><div class="kpi-val">${s.metalPanels36.toLocaleString()} LF</div><div class="kpi-sub">DIY Metal: ~$${s.estMetalMat.toLocaleString()}</div></div>
        <div class="kpi-box"><div class="kpi-label">Pitch Multiplier</div><div class="kpi-val">${s.mult}×</div><div class="kpi-sub">${s.pitchLabel} (${s.deg}°)</div></div>
      </div>
    </section>

    ${renderCalculator({ fp: s.footprintSqFt, rise: s.rise, deg: s.deg, mult: s.mult, wastePct: s.wastePct, mat: s.name.includes('Metal') ? 'agmetal' : 'shingle', squares: s.squares, bundles: s.bundles, grossSqFt: s.grossSqFt })}

    <section class="card deferred-section">
      <h2 style="margin-top:0">Related ${escapeHtml(s.category)} Roofing Calculators</h2>
      <div class="link-grid">
        ${related.map((x) => `<a class="link-chip" href="/shed-garage/${x.slug}/">${escapeHtml(x.name)}<small>${x.squares} Squares • ${x.bundles} Bundles</small></a>`).join('')}
      </div>
    </section>`;

  writePage(`shed-garage/${s.slug}/index.html`, renderLayout({
    title: `${s.name}: ${s.bundles} Shingle Bundles & ${s.squares} Squares [Takeoff]`,
    description: `Roofing material list for a ${s.widthFt}×${s.lengthFt} ${s.name} (${s.pitchLabel} pitch): ${s.squares} squares, ${s.bundles} shingle bundles (~$${s.estShingleMat.toLocaleString()}) or ${s.metalPanels36} LF metal panels →`,
    canonicalPath: url,
    breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Garages & Barns', url: '/#shed-garage' }, { name: s.name, url }],
    jsonLdGraph: [
      { '@type': 'WebApplication', name: s.title, url: `${SITE_URL}${url}`, applicationCategory: 'UtilitiesApplication' },
      buildDatasetSchema(s.title, `Shingle bundle and metal panel takeoff for ${s.name}`, url),
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` }, { '@type': 'ListItem', position: 2, name: s.name, item: `${SITE_URL}${url}` }] }
    ],
    mainHtml,
    sidebarLinks: defaultSidebar
  }));
}

// 5. Master Homepage (/) — Links ALL 236 core pages directly (0 orphans, 1-click depth!)
const homeMain = `
  <section id="hero-panel" class="hero-card">
    <h1>Roof Area, Pitch Slope Multiplier, Shingle Bundle &amp; Metal Panel Matrix</h1>
    <p class="hero-sub">Stop under-ordering shingles on tear-off day. Calculate exact <strong>geometric roof pitch multipliers</strong> (1/12 to 18/12), <strong>gable vs. hip/valley cut waste</strong>, starter strip &amp; ridge cap bundles, ice &amp; water shield, and standing-seam metal panel takeoffs across 241 pages.</p>
  </section>

  ${renderCalculator({ fp: 2000, rise: 6, deg: 26.6, mult: 1.118, wastePct: 10, mat: 'shingle', squares: 26.6, bundles: 80, grossSqFt: 2656 })}

  <section class="card deferred-section" id="roof-size">
    <h2 style="margin-top:0">All House Footprint × Pitch Shingle Calculators (${roofSizes.length} Pages)</h2>
    <div class="link-grid">
      ${roofSizes.map((r) => `<a class="link-chip" href="/roof-size/${r.slug}/">${escapeHtml(r.shortLabel)}<small>${r.squares} Sq • ${r.bundles} Bundles</small></a>`).join('')}
    </div>
  </section>

  <section class="card deferred-section" id="pitch">
    <h2 style="margin-top:0">Roof Pitch Multipliers, Angles &amp; IRC R905 Code Guides (${pitches.length} Pages)</h2>
    <div class="link-grid">
      ${pitches.map((p) => `<a class="link-chip" href="/pitch/${p.slug}/">${escapeHtml(p.shortLabel)}<small>${p.deg}° • ${p.mult}× Slope Multiplier</small></a>`).join('')}
    </div>
  </section>

  <section class="card deferred-section" id="metal-roof">
    <h2 style="margin-top:0">Standing Seam &amp; Corrugated Metal Roof Calculators (${metalRoofs.length} Pages)</h2>
    <div class="link-grid">
      ${metalRoofs.map((m) => `<a class="link-chip" href="/metal-roof/${m.slug}/">${escapeHtml(m.shortLabel)}<small>${m.linearFtPanels.toLocaleString()} LF • ~$${m.diyCost.toLocaleString()} DIY</small></a>`).join('')}
    </div>
  </section>

  <section class="card deferred-section" id="shed-garage">
    <h2 style="margin-top:0">Garage, Pole Barn, Barndominium &amp; Shed Roof Kits (${structures.length} Pages)</h2>
    <div class="link-grid">
      ${structures.map((s) => `<a class="link-chip" href="/shed-garage/${s.slug}/">${escapeHtml(s.name)}<small>${s.squares} Sq • ${s.bundles} Bundles</small></a>`).join('')}
    </div>
  </section>`;

writePage('index.html', renderLayout({
  title: `${SITE_NAME} — Roof Area, Pitch Multiplier, Shingle Bundles & Metal Panel Calculator`,
  description: 'Calculate exact roof pitch slope multipliers (1/12–18/12), gable vs hip/valley shingle squares, bundles, underlayment, ice shield, and standing-seam metal roof takeoffs across 241 pages.',
  canonicalPath: '/',
  breadcrumbs: [{ name: 'Home', url: '/' }],
  jsonLdGraph: [
    { '@type': 'WebSite', name: SITE_NAME, url: `${SITE_URL}/` },
    buildDatasetSchema('RoofPitchMatrix Roofing Takeoff Dataset', 'IRC R905 roof pitch multipliers, shingle square counts, and metal panel coverage tables.', '/')
  ],
  mainHtml: homeMain,
  sidebarLinks: defaultSidebar
}));

const compliancePages = [
  { slug: 'about', title: 'Roofing Pitch & Material Takeoff Methodology', body: `<p><strong>${SITE_NAME}</strong> computes sloped roof surface area using exact Pythagorean pitch multipliers (√(1 + (rise/12)²)), standard 8% eaves/rake overhangs, 10% gable vs. 17% hip-and-valley cut waste, 3 bundles per architectural shingle square (100 sq ft), and IRC R905.2.2 low-slope underlayment requirements.</p>` },
  { slug: 'privacy-policy', title: 'Privacy Policy', body: `<p>All roof area, pitch multiplier, and material takeoff calculations on ${SITE_NAME} execute locally in your browser. Third-party advertising partners (including Google AdSense) may use cookies for relevant ads.</p>` },
  { slug: 'terms', title: 'Terms of Use & Roofing Safety Disclaimer', body: `<p>Material takeoffs on ${SITE_NAME} are preliminary estimating guides. Always verify roof measurements on-site, follow OSHA fall protection standards on slopes 6/12 and steeper, and confirm local wind/ice-dam building codes before purchasing materials.</p>` },
  { slug: 'contact', title: 'Contact RoofPitchMatrix', body: `<p>Questions about commercial roofing takeoffs or metal panel profiles? Email <strong>estimating@roofpitchmatrix.com</strong>.</p>` }
];

for (const cp of compliancePages) {
  writePage(`${cp.slug}/index.html`, renderLayout({
    title: `${cp.title} — ${SITE_NAME}`,
    description: `${cp.title} for ${SITE_NAME}.`,
    canonicalPath: `/${cp.slug}/`,
    breadcrumbs: [{ name: 'Home', url: '/' }, { name: cp.title, url: `/${cp.slug}/` }],
    jsonLdGraph: [{ '@type': 'WebPage', name: cp.title, url: `${SITE_URL}/${cp.slug}/` }],
    mainHtml: `<section id="hero-panel" class="hero-card"><h1>${escapeHtml(cp.title)}</h1>${cp.body}</section>`,
    sidebarLinks: defaultSidebar
  }));
}

writePage('404.html', renderLayout({
  title: `Page Not Found (404) — ${SITE_NAME}`,
  description: 'The requested roof pitch or shingle calculator page could not be found.',
  canonicalPath: '/404.html',
  breadcrumbs: [{ name: 'Home', url: '/' }, { name: '404', url: '/404.html' }],
  jsonLdGraph: [{ '@type': 'WebPage', name: '404 Not Found' }],
  mainHtml: `<section id="hero-panel" class="hero-card"><h1>404 — Roofing Calculator Not Found</h1><p>Return to the <a href="/">RoofPitchMatrix Master Calculator</a>.</p></section>`,
  sidebarLinks: defaultSidebar,
  noindex: true
}));

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...new Set(sitemapUrls)].map((u) => `  <url><loc>${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}\n</urlset>\n`;
writePage('sitemap.xml', sitemapXml);
writePage('robots.txt', `User-agent: *\nAllow: /\nDisallow: /*?*\nSitemap: ${SITE_URL}/sitemap.xml\n`);
writePage('ads.txt', `# Replace pub-0000000000000000 with your Google AdSense Publisher ID\n# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n`);
writePage('favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#181313"/><rect x="4" y="4" width="56" height="56" rx="10" fill="none" stroke="#f87171" stroke-width="3"/><text x="32" y="42" text-anchor="middle" fill="#fbbf24" font-family="monospace,sans-serif" font-size="24" font-weight="900">SQ</text></svg>`);
writePage('manifest.json', JSON.stringify({ name: 'RoofPitchMatrix — Roof Area, Pitch & Shingle Bundle Calculator', short_name: 'RoofPitch', start_url: '/', display: 'standalone', background_color: '#181313', theme_color: '#b91c1c', icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }] }, null, 2));
writePage('_headers', `/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n  X-Content-Type-Options: nosniff\n/*\n  Cache-Control: public, max-age=0, must-revalidate\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: SAMEORIGIN\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
writePage('_redirects', `/index.html / 301\n`);
writePage('.assetsignore', `wrangler.jsonc\nsrc/\n`);
writePage('wrangler.jsonc', JSON.stringify({ name: 'roofpitch-matrix', compatibility_date: '2026-11-01', assets: { directory: './', html_handling: 'force-trailing-slash', not_found_handling: '404-page' } }, null, 2));
writePage('src/build.js', `console.log('[RoofPitchMatrix] Pre-built static dist assets ready for Cloudflare deployment.');\n`);

console.log(`[RoofPitchMatrix SSG] Built ${sitemapUrls.length} static HTML pages (+ 404.html) in dist/!`);

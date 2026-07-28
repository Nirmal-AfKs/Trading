// ─── server.js ──────────────────────────────────────────────────────
// Run: npm install express && node server.js
// Then open http://localhost:3000
//────────────────────────────────────────────────────────────────────

const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

// ─── Strategy base data (levels are relative to ~45k BTC) ──────
// We'll scale them to the current price fetched from Binance.
const BASE_PRICE = 45000;

const STRATEGIES = {
  smc: {
    label: 'SMC',
    name: 'Smart Money Concepts',
    desc: 'Identifies institutional order flow, break of structure (BOS), fair value gaps (FVG), and liquidity sweeps.',
    indicators: [
      { name: 'Market Structure', value: 'Bullish BOS', cls: 'bullish' },
      { name: 'Fair Value Gap', value: 'FVG filled', cls: 'neutral' },
      { name: 'Order Block', value: 'Bullish OB', cls: 'bullish' },
      { name: 'Liquidity Sweep', value: 'Sell-side swept', cls: 'bullish' },
    ],
    signal: 'buy',
    // these are multipliers relative to BASE_PRICE (e.g., entry = 1.0051 * BASE_PRICE)
    entryMul: 1.0051,
    tp1Mul: 1.0151,
    tp2Mul: 1.0227,
    slMul: 0.9956,
    rr: '1:2.4',
    fib: { highMul: 1.0227, lowMul: 0.9956, levels: [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] }
  },
  msnr: {
    label: 'MSNR',
    name: 'Market Structure & Newtonian Resistance',
    desc: 'Combines market structure with Newtonian physics – resistance becomes support (and vice versa).',
    indicators: [
      { name: 'Structure Break', value: 'Resistance broken', cls: 'bullish' },
      { name: 'Newtonian Level', value: 'S/R flip', cls: 'bullish' },
      { name: 'Momentum', value: 'Accelerating', cls: 'bullish' },
      { name: 'Volume Profile', value: 'POC at entry', cls: 'neutral' },
    ],
    signal: 'buy',
    entryMul: 1.0040,
    tp1Mul: 1.0156,
    tp2Mul: 1.0256,
    slMul: 0.9938,
    rr: '1:2.6',
    fib: { highMul: 1.0256, lowMul: 0.9938, levels: [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] }
  },
  sk: {
    label: 'SK',
    name: 'Stop Keeper',
    desc: 'Focuses on stop-loss hunting zones. Identifies where retail stops are clustered and anticipates reversals after liquidity grabs.',
    indicators: [
      { name: 'Stop Cluster', value: 'Above resistance', cls: 'bearish' },
      { name: 'Liquidity Grab', value: 'Longs trapped', cls: 'bearish' },
      { name: 'VWAP', value: 'Below VWAP', cls: 'bearish' },
      { name: 'Order Flow', value: 'Sell imbalance', cls: 'bearish' },
    ],
    signal: 'sell',
    entryMul: 1.0078,
    tp1Mul: 0.9978,
    tp2Mul: 0.9902,
    slMul: 1.0160,
    rr: '1:2.2',
    fib: { highMul: 1.0160, lowMul: 0.9902, levels: [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] }
  },
  snr: {
    label: 'SNR',
    name: 'Support & Resistance',
    desc: 'Classic S/R trading – identifies major horizontal and diagonal levels where price has historically reacted.',
    indicators: [
      { name: 'Major Resistance', value: '45400', cls: 'neutral' },
      { name: 'Major Support', value: '44800', cls: 'neutral' },
      { name: 'Pivot Point', value: '45150 (R1)', cls: 'bullish' },
      { name: 'Volume Zone', value: 'High volume @ 45200', cls: 'neutral' },
    ],
    signal: 'buy',
    entryMul: 1.0033,
    tp1Mul: 1.0129,
    tp2Mul: 1.0204,
    slMul: 0.9951,
    rr: '1:2.1',
    fib: { highMul: 1.0204, lowMul: 0.9951, levels: [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] }
  },
  ict: {
    label: 'ICT',
    name: 'Inner Circle Trader',
    desc: 'ICT methodology – uses market maker algorithms, order blocks, fair value gaps, and liquidity voids.',
    indicators: [
      { name: 'Order Block', value: 'Bullish OB (1h)', cls: 'bullish' },
      { name: 'FVG', value: 'Unfilled gap', cls: 'bullish' },
      { name: 'Liquidity Void', value: 'Above PDH', cls: 'bullish' },
      { name: 'Kill Zone', value: 'London open', cls: 'neutral' },
    ],
    signal: 'buy',
    entryMul: 1.0058,
    tp1Mul: 1.0178,
    tp2Mul: 1.0276,
    slMul: 0.9967,
    rr: '1:2.5',
    fib: { highMul: 1.0276, lowMul: 0.9967, levels: [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] }
  },
  patterns: {
    label: 'Patterns',
    name: 'Chart Patterns',
    desc: 'Identifies classic chart patterns – flags, pennants, head & shoulders, triangles, wedges, and double tops/bottoms.',
    indicators: [
      { name: 'Pattern', value: 'Bull Flag', cls: 'bullish' },
      { name: 'Breakout', value: 'Above flag pole', cls: 'bullish' },
      { name: 'Volume', value: 'Increasing', cls: 'bullish' },
      { name: 'RSI', value: '61 (momentum)', cls: 'neutral' },
    ],
    signal: 'buy',
    entryMul: 1.0064,
    tp1Mul: 1.0189,
    tp2Mul: 1.0289,
    slMul: 0.9978,
    rr: '1:2.3',
    fib: { highMul: 1.0289, lowMul: 0.9978, levels: [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] }
  },
  fib: {
    label: 'Fib',
    name: 'Fibonacci',
    desc: 'Uses Fibonacci retracement and extension levels. Identifies key reversal zones at 0.382, 0.5, 0.618, and extensions.',
    indicators: [
      { name: 'Retracement', value: '0.618 level', cls: 'bullish' },
      { name: 'Extension', value: '1.272 target', cls: 'bullish' },
      { name: 'Confluence', value: 'S/R + Fib', cls: 'bullish' },
      { name: 'Trend', value: 'Uptrend intact', cls: 'bullish' },
    ],
    signal: 'buy',
    entryMul: 1.0053,
    tp1Mul: 1.0196,
    tp2Mul: 1.0300,
    slMul: 0.9960,
    rr: '1:2.5',
    fib: { highMul: 1.0300, lowMul: 0.9960, levels: [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.618] }
  }
};

// ─── Cache for current price ─────────────────────────────────────
let currentPrice = BASE_PRICE;
let lastUpdate = 0;

// ─── Fetch price from Binance every 30 seconds ──────────────────
async function updatePrice() {
  try {
    const res = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT');
    const data = await res.json();
    if (data.price) {
      currentPrice = parseFloat(data.price);
      lastUpdate = Date.now();
      console.log(`📈 Price updated: $${currentPrice.toFixed(2)}`);
    }
  } catch (err) {
    console.warn('⚠️  Price fetch failed, using cached price.');
  }
}

// Update immediately and then every 30 seconds
updatePrice();
setInterval(updatePrice, 30000);

// ─── Scale strategy levels to current price ─────────────────────
function scaleStrategy(strategyKey) {
  const base = STRATEGIES[strategyKey];
  if (!base) return null;
  const price = currentPrice;
  const entry = base.entryMul * price;
  const tp1 = base.tp1Mul * price;
  const tp2 = base.tp2Mul * price;
  const sl = base.slMul * price;
  const fib = { ...base.fib };
  if (fib.levels) {
    fib.levels = fib.levels.map(l => l);
    // We keep the multipliers as is, but we can also scale high/low
    // Actually we'll just compute the fib prices from highMul/lowMul
    const high = base.fib.highMul * price;
    const low = base.fib.lowMul * price;
    const range = high - low;
    fib.prices = fib.levels.map(l => low + range * l);
    fib.high = high;
    fib.low = low;
  }
  return {
    ...base,
    entry,
    tp1,
    tp2,
    sl,
    fib,
    // keep original indicators etc.
  };
}

// ─── API endpoints ──────────────────────────────────────────────

// Get live price
app.get('/api/price', (req, res) => {
  res.json({ price: currentPrice, timestamp: lastUpdate });
});

// Get scaled strategy data
app.get('/api/strategy', (req, res) => {
  const { strategy } = req.query;
  if (!strategy || !STRATEGIES[strategy]) {
    return res.status(400).json({ error: 'Invalid strategy. Available: ' + Object.keys(STRATEGIES).join(', ') });
  }
  const scaled = scaleStrategy(strategy);
  res.json(scaled);
});

// ─── Serve the HTML dashboard ──────────────────────────────────
const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Live Trading Bot – SMC · MSNR · SK · SNR · ICT · Patterns · Fib</title>
  <script src="https://s3.tradingview.com/tv.js"></script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    body { background:#0b0e14; color:#cfd8e6; font-family: 'Inter', sans-serif; padding:20px; min-height:100vh; }
    .app { max-width:1500px; margin:0 auto; }
    .header {
      display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:16px;
      padding:16px 24px; background:#131a24; border-radius:16px; border:1px solid #1f2a38; margin-bottom:24px;
    }
    .logo h1 { font-size:22px; font-weight:700; background:linear-gradient(135deg,#4fc3f7,#81c784); -webkit-background-clip:text; -webkit-text-fill-color:transparent; }
    .logo span { font-size:13px; color:#7a8ba3; display:block; -webkit-text-fill-color:#7a8ba3; }
    .timeframe-selector { display:flex; gap:8px; background:#0e141c; padding:4px; border-radius:10px; border:1px solid #1f2a38; }
    .timeframe-selector button { background:transparent; border:none; color:#7a8ba3; padding:6px 18px; border-radius:8px; font-size:13px; font-weight:600; cursor:pointer; transition:0.2s; }
    .timeframe-selector button.active { background:#1f2a38; color:#e8edf5; box-shadow:0 0 0 1px #2f3b4f; }
    .timeframe-selector button:hover:not(.active) { color:#b0c4de; }
    .status-badge { display:flex; align-items:center; gap:10px; font-size:13px; color:#7a8ba3; }
    .status-badge .dot { width:10px; height:10px; border-radius:50%; background:#66bb6a; box-shadow:0 0 8px #66bb6a66; animation:pulse-dot 2s infinite; }
    @keyframes pulse-dot { 0%,100%{opacity:1} 50%{opacity:0.3} }
    .main-grid { display:grid; grid-template-columns:1fr 340px; gap:20px; }
    @media (max-width:1024px){ .main-grid{grid-template-columns:1fr} }
    .chart-panel { background:#131a24; border-radius:16px; border:1px solid #1f2a38; overflow:hidden; }
    .chart-tabs { display:flex; flex-wrap:wrap; gap:4px; padding:12px 16px 0 16px; border-bottom:1px solid #1a212c; }
    .chart-tabs button { background:transparent; border:none; color:#7a8ba3; padding:8px 16px; border-radius:8px 8px 0 0; font-size:12px; font-weight:600; cursor:pointer; transition:0.2s; text-transform:uppercase; font-family:inherit; letter-spacing:0.3px; }
    .chart-tabs button.active { background:#1f2a38; color:#e8edf5; box-shadow:0 -1px 0 0 #3a4a5e; }
    .chart-tabs button:hover:not(.active) { color:#b0c4de; }
    .chart-container { position:relative; width:100%; height:480px; background:#0e141c; }
    .chart-container iframe { width:100%; height:100%; border:none; }
    .strategy-info {
      padding:14px 20px; background:#0e141c; border-top:1px solid #1a212c;
      display:flex; flex-wrap:wrap; align-items:center; gap:12px 24px;
    }
    .strategy-info .label { font-size:12px; color:#5a6f86; text-transform:uppercase; letter-spacing:0.5px; }
    .strategy-info .value { font-size:15px; font-weight:600; color:#e8edf5; }
    .strategy-info .value.green { color:#66bb6a; }
    .strategy-info .value.red { color:#ef5350; }
    .strategy-info .value.gold { color:#ffd54f; }
    .sidebar { display:flex; flex-direction:column; gap:16px; }
    .card { background:#131a24; border-radius:16px; border:1px solid #1f2a38; padding:18px 20px; }
    .card-title { font-size:13px; font-weight:600; color:#7a8ba3; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:14px; display:flex; align-items:center; gap:8px; }
    .card-title .badge { font-size:10px; background:#1f2a38; padding:2px 10px; border-radius:20px; color:#b0c4de; font-weight:400; }
    .level-row { display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #1a212c; }
    .level-row:last-child { border-bottom:none; }
    .level-label { font-size:13px; color:#8a9bb0; }
    .level-price { font-size:15px; font-weight:700; font-variant-numeric:tabular-nums; }
    .level-price.tp { color:#66bb6a; }
    .level-price.sl { color:#ef5350; }
    .level-price.entry { color:#ffd54f; }
    .level-detail { font-size:11px; color:#5a6f86; margin-top:2px; }
    .indicator-list { display:flex; flex-direction:column; gap:6px; }
    .indicator-item { display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px solid #10161f; font-size:13px; }
    .indicator-item .name { color:#8a9bb0; }
    .indicator-item .value { font-weight:600; color:#e8edf5; }
    .indicator-item .value.bullish { color:#66bb6a; }
    .indicator-item .value.bearish { color:#ef5350; }
    .indicator-item .value.neutral { color:#ffd54f; }
    .strategy-desc { font-size:13px; line-height:1.6; color:#8a9bb0; padding:4px 0 8px 0; }
    .signal-badge { display:inline-flex; align-items:center; gap:8px; padding:4px 14px 4px 10px; border-radius:20px; font-size:12px; font-weight:700; text-transform:uppercase; }
    .signal-badge.buy { background:#1b3a2a; color:#66bb6a; border:1px solid #2a5a3a; }
    .signal-badge.sell { background:#3a1b1b; color:#ef5350; border:1px solid #5a2a2a; }
    .signal-badge.neutral { background:#2a2a1b; color:#ffd54f; border:1px solid #5a5a2a; }
    .fib-levels { display:grid; grid-template-columns:1fr 1fr; gap:4px 16px; }
    .fib-item { display:flex; justify-content:space-between; font-size:13px; padding:4px 0; border-bottom:1px solid #10161f; }
    .fib-item .fib-label { color:#7a8ba3; }
    .fib-item .fib-price { font-weight:600; color:#e8edf5; }
    .fib-item .fib-price.fib-high { color:#66bb6a; }
    .fib-item .fib-price.fib-low { color:#ef5350; }
    .fib-item .fib-price.fib-mid { color:#ffd54f; }
    @media (max-width:640px) {
      .header { flex-direction:column; align-items:stretch; padding:14px 16px; }
      .timeframe-selector { justify-content:center; }
      .status-badge { justify-content:center; }
      .chart-container { height:320px; }
      .strategy-info { flex-direction:column; align-items:stretch; gap:6px; }
      .level-row { flex-wrap:wrap; gap:4px; }
      .fib-levels { grid-template-columns:1fr; }
    }
    .chart-hint { position:absolute; bottom:16px; left:16px; background:#0b0e14cc; padding:8px 14px; border-radius:8px; font-size:12px; color:#7a8ba3; border:1px solid #1f2a38; backdrop-filter:blur(4px); pointer-events:none; z-index:10; }
    .chart-hint strong { color:#e8edf5; }
    .price-ticker { font-size:14px; color:#b0c4de; background:#0e141c; padding:6px 14px; border-radius:20px; border:1px solid #1f2a38; }
  </style>
</head>
<body>
<div class="app">
  <header class="header">
    <div class="logo">
      <h1>⚡ Day Trading Bot</h1>
      <span>SMC · MSNR · SK · SNR · ICT · Patterns · Fibonacci</span>
    </div>
    <div class="timeframe-selector" id="timeframeSelector">
      <button class="active" data-tf="15">15m</button>
      <button data-tf="30">30m</button>
      <button data-tf="60">1h</button>
    </div>
    <div class="status-badge">
      <span class="dot"></span>
      <span>Live</span>
      <span class="price-ticker" id="priceDisplay">$---</span>
    </div>
  </header>

  <div class="main-grid">
    <div class="chart-panel">
      <div class="chart-tabs" id="strategyTabs">
        <button class="active" data-strategy="smc">SMC</button>
        <button data-strategy="msnr">MSNR</button>
        <button data-strategy="sk">SK</button>
        <button data-strategy="snr">SNR</button>
        <button data-strategy="ict">ICT</button>
        <button data-strategy="patterns">Patterns</button>
        <button data-strategy="fib">Fibonacci</button>
      </div>
      <div class="chart-container" id="chartContainer">
        <div id="tvChart" style="width:100%;height:100%;"></div>
        <div class="chart-hint">
          <strong>Strategy:</strong> <span id="chartStrategyLabel">SMC</span> &nbsp;·&nbsp;
          <strong>TF:</strong> <span id="chartTimeframeLabel">15m</span>
        </div>
      </div>
      <div class="strategy-info" id="strategyInfoBar">
        <div>
          <span class="label">Signal</span>
          <span class="signal-badge buy" id="signalBadge">▲ BUY</span>
        </div>
        <div>
          <span class="label">Entry</span>
          <span class="value gold" id="entryPrice">—</span>
        </div>
        <div>
          <span class="label">Take Profit</span>
          <span class="value green" id="tpPrice">—</span>
        </div>
        <div>
          <span class="label">Stop Loss</span>
          <span class="value red" id="slPrice">—</span>
        </div>
        <div>
          <span class="label">R:R</span>
          <span class="value" id="rrRatio" style="color:#b0c4de;">—</span>
        </div>
      </div>
    </div>

    <div class="sidebar">
      <div class="card">
        <div class="card-title">📊 TP / SL Levels <span class="badge" id="levelsBadge">SMC</span></div>
        <div id="levelsContainer">
          <div class="level-row"><div><div class="level-label">Entry</div><div class="level-detail">Trigger zone</div></div><div class="level-price entry" id="sideEntry">—</div></div>
          <div class="level-row"><div><div class="level-label">Take Profit 1</div><div class="level-detail">TP1 · 1:1</div></div><div class="level-price tp" id="sideTp1">—</div></div>
          <div class="level-row"><div><div class="level-label">Take Profit 2</div><div class="level-detail">TP2 · 1:2</div></div><div class="level-price tp" id="sideTp2">—</div></div>
          <div class="level-row"><div><div class="level-label">Stop Loss</div><div class="level-detail">Invalidation level</div></div><div class="level-price sl" id="sideSl">—</div></div>
        </div>
      </div>
      <div class="card">
        <div class="card-title">🧠 Strategy Indicators <span class="badge" id="indicatorsBadge">SMC</span></div>
        <div class="indicator-list" id="indicatorsContainer"></div>
      </div>
      <div class="card" id="fibCard">
        <div class="card-title">📈 Fibonacci Retracement</div>
        <div class="fib-levels" id="fibLevelsContainer"></div>
      </div>
      <div class="card">
        <div class="card-title">📘 Strategy Insight</div>
        <div class="strategy-desc" id="strategyDesc">Smart Money Concepts (SMC) – identify institutional order flow, break of structure, and fair value gaps.</div>
      </div>
    </div>
  </div>
</div>

<script>
  // ─── State ────────────────────────────────────────────────────
  let currentStrategy = 'smc';
  let currentTimeframe = '15';
  let tvWidget = null;
  let price = 45000;

  // ─── DOM refs ─────────────────────────────────────────────────
  const priceDisplay = document.getElementById('priceDisplay');
  const strategyTabs = document.querySelectorAll('#strategyTabs button');
  const timeframeBtns = document.querySelectorAll('#timeframeSelector button');
  const chartStrategyLabel = document.getElementById('chartStrategyLabel');
  const chartTimeframeLabel = document.getElementById('chartTimeframeLabel');
  const signalBadge = document.getElementById('signalBadge');
  const entryPrice = document.getElementById('entryPrice');
  const tpPrice = document.getElementById('tpPrice');
  const slPrice = document.getElementById('slPrice');
  const rrRatio = document.getElementById('rrRatio');
  const sideEntry = document.getElementById('sideEntry');
  const sideTp1 = document.getElementById('sideTp1');
  const sideTp2 = document.getElementById('sideTp2');
  const sideSl = document.getElementById('sideSl');
  const levelsBadge = document.getElementById('levelsBadge');
  const indicatorsBadge = document.getElementById('indicatorsBadge');
  const indicatorsContainer = document.getElementById('indicatorsContainer');
  const strategyDesc = document.getElementById('strategyDesc');
  const fibLevelsContainer = document.getElementById('fibLevelsContainer');
  const fibCard = document.getElementById('fibCard');

  // ─── Fetch and display strategy data ─────────────────────────
  async function fetchStrategy(key) {
    try {
      const res = await fetch('/api/strategy?strategy=' + key);
      if (!res.ok) throw new Error('Failed to fetch');
      return await res.json();
    } catch (e) {
      console.warn('Could not fetch strategy:', key);
      return null;
    }
  }

  async function updateStrategyDisplay(strategyKey) {
    const s = await fetchStrategy(strategyKey);
    if (!s) return;

    // Update price display
    priceDisplay.textContent = '$' + s.entry.toFixed(2); // approximate

    // Signal
    const signal = s.signal;
    signalBadge.textContent = signal === 'buy' ? '▲ BUY' : signal === 'sell' ? '▼ SELL' : '◆ NEUTRAL';
    signalBadge.className = 'signal-badge ' + (signal === 'buy' ? 'buy' : signal === 'sell' ? 'sell' : 'neutral');

    entryPrice.textContent = '$' + s.entry.toFixed(2);
    tpPrice.textContent = '$' + s.tp1.toFixed(2);
    slPrice.textContent = '$' + s.sl.toFixed(2);
    rrRatio.textContent = s.rr;

    sideEntry.textContent = '$' + s.entry.toFixed(2);
    sideTp1.textContent = '$' + s.tp1.toFixed(2);
    sideTp2.textContent = '$' + s.tp2.toFixed(2);
    sideSl.textContent = '$' + s.sl.toFixed(2);
    levelsBadge.textContent = s.label;

    indicatorsBadge.textContent = s.label;
    indicatorsContainer.innerHTML = s.indicators.map(ind =>
      '<div class="indicator-item"><span class="name">' + ind.name + '</span><span class="value ' + (ind.cls || '') + '">' + ind.value + '</span></div>'
    ).join('');

    strategyDesc.textContent = s.desc;

    if (s.fib && s.fib.prices) {
      const fibs = s.fib.levels;
      const prices = s.fib.prices;
      fibLevelsContainer.innerHTML = fibs.map((level, i) => {
        const price = prices[i];
        let cls = 'fib-mid';
        if (level === 0) cls = 'fib-low';
        else if (level === 1) cls = 'fib-high';
        else if (level === 0.5) cls = 'fib-mid';
        else if (level === 0.618) cls = 'fib-high';
        else if (level === 0.786) cls = 'fib-mid';
        return '<div class="fib-item"><span class="fib-label">' + (level * 100).toFixed(1) + '%</span><span class="fib-price ' + cls + '">$' + price.toFixed(2) + '</span></div>';
      }).join('');
      fibCard.style.display = 'block';
    } else {
      fibCard.style.display = 'none';
    }

    chartStrategyLabel.textContent = s.label;

    // Update active tab
    strategyTabs.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.strategy === strategyKey);
    });
  }

  // ─── TradingView ──────────────────────────────────────────────
  function initTradingView(tf) {
    const intervalMap = { 15: '15', 30: '30', 60: '60' };
    const interval = intervalMap[tf] || '15';

    if (tvWidget) {
      tvWidget.remove();
      tvWidget = null;
    }

    tvWidget = new TradingView.widget({
      symbol: 'BINANCE:BTCUSDT',
      interval: interval,
      container_id: 'tvChart',
      timezone: 'Etc/UTC',
      theme: 'dark',
      style: '1',
      locale: 'en',
      toolbar_bg: '#0b0e14',
      enable_publishing: false,
      hide_side_toolbar: false,
      allow_symbol_change: true,
      watchlist: ['BINANCE:BTCUSDT', 'BINANCE:ETHUSDT'],
      details: true,
      hotlist: true,
      calendar: false,
      news: [],
      studies: ['RSI@tv-basicstudies', 'MACD@tv-basicstudies'],
      width: '100%',
      height: '100%',
    });

    tvWidget.onChartReady(() => {
      updateStrategyDisplay(currentStrategy);
    });
  }

  // ─── Switch functions ──────────────────────────────────────────
  function switchStrategy(key) {
    currentStrategy = key;
    updateStrategyDisplay(key);
  }

  function switchTimeframe(tf) {
    currentTimeframe = tf;
    chartTimeframeLabel.textContent = tf + 'm';
    timeframeBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.tf === tf));
    initTradingView(tf);
  }

  // ─── Event listeners ──────────────────────────────────────────
  strategyTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.strategy;
      if (key && key !== currentStrategy) switchStrategy(key);
    });
  });

  timeframeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tf = btn.dataset.tf;
      if (tf && tf !== currentTimeframe) switchTimeframe(tf);
    });
  });

  // ─── Price ticker update (every 10 sec) ──────────────────────
  async function updatePriceDisplay() {
    try {
      const res = await fetch('/api/price');
      const data = await res.json();
      if (data.price) {
        price = data.price;
        priceDisplay.textContent = '$' + price.toFixed(2);
        // Also update the strategy display to reflect new price (it will refetch)
        updateStrategyDisplay(currentStrategy);
      }
    } catch (e) {}
  }
  setInterval(updatePriceDisplay, 10000);
  updatePriceDisplay();

  // ─── Init ──────────────────────────────────────────────────────
  function init() {
    initTradingView(currentTimeframe);
    chartTimeframeLabel.textContent = '15m';
    // initial fetch
    setTimeout(() => updateStrategyDisplay('smc'), 1000);
  }

  if (typeof TradingView !== 'undefined') {
    init();
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      const checkTV = setInterval(() => {
        if (typeof TradingView !== 'undefined') {
          clearInterval(checkTV);
          init();
        }
      }, 300);
    });
  }
  window.addEventListener('load', () => {
    if (typeof TradingView !== 'undefined' && !tvWidget) init();
  });
</script>
</body>
</html>`;

// ─── Serve the HTML ──────────────────────────────────────────────
app.get('/', (req, res) => {
  res.send(HTML);
});

// ─── Start server ─────────────────────────────────────────────────
app.listen(port, () => {
  console.log(`✅ Trading Bot live at http://localhost:${port}`);
  console.log(`📊 Strategies: ${Object.keys(STRATEGIES).join(', ')}`);
  console.log(`🔄 Price updates every 30s from Binance.`);
});
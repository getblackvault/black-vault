// Unit tests for Black Vault's calculations. Run: node --test
// No dependencies: only node:test and node:assert, built into Node 18+.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./core.js');

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), `${a} ≈ ${b}`);
const NOW = new Date('2026-12-24T12:00:00').getTime();
const ts = d => new Date(d + 'T12:00:00').getTime();
const P = {
  bitcoin: { price: 45000, ch: 0, spark: [] },
  monero: { price: 350, ch: 10, spark: [300, 350] },
  'pax-gold': { price: 3700 },
  'kinesis-silver': { price: 31 },
};
const ctx = { P, eurRate: 1.08, now: NOW };

test('fvm: zero rate is plain saving', () => {
  assert.equal(C.fvm(100, 0, 12), 1200);
});
test('fvm: 12 monthly payments at 10%/yr match the closed formula', () => {
  const i = 1.1 ** (1 / 12) - 1;
  close(C.fvm(100, 10, 12), 100 * ((1 + i) ** 12 - 1) / i);
  assert.ok(C.fvm(100, 10, 12) > 1200);
});
test('fvm: negative monthly amount draws down', () => {
  assert.ok(C.fvm(-500, 0, 24) === -12000);
});

test('yearsSince: one year, and never negative for future dates', () => {
  close(C.yearsSince('2025-12-24', NOW), 365 / 365.25, 1e-3);
  assert.equal(C.yearsSince('2030-01-01', NOW), 0);
});

test('dayK: local calendar day as a number', () => {
  assert.equal(C.dayK(ts('2026-03-07')), 20260307);
  assert.ok(C.dayK(ts('2026-03-07')) < C.dayK(ts('2026-03-08')));
});

test('cashUsd and incMonthly convert EUR at the given rate', () => {
  assert.equal(C.cashUsd({ amt: 1000, cur: 'EUR' }, 1.1), 1100);
  assert.equal(C.cashUsd({ amt: 1000, cur: 'USD' }, 1.1), 1000);
  close(C.incMonthly([{ amt: 3000, cur: 'EUR' }, { amt: 500, cur: 'USD' }], 1.08), 3740);
  assert.equal(C.incMonthly(undefined, 1.08), 0);
});

test('assetValue: home grows from its start date, debt is subtracted', () => {
  const a = { kind: 'home', m2: 100, ppm: 2000, gr: 3, since: '2025-12-24', debt: 50000 };
  const v = C.assetValue(a, ctx);
  close(v.base, 200000);
  close(v.gross, 200000 * 1.03 ** (365 / 365.25), 1e-6);
  close(v.eq, v.gross - 50000);
  close(v.usd, v.eq * 1.08);
});
test('assetValue: vehicle depreciates', () => {
  const v = C.assetValue({ kind: 'vehicle', price: 20000, dep: 12, since: '2024-12-24' }, ctx);
  close(v.gross, 20000 * 0.88 ** C.yearsSince('2024-12-24', NOW));
  assert.ok(v.ch < 0);
});
test('assetValue: gold by grams uses the live PAXG price, in EUR', () => {
  const v = C.assetValue({ kind: 'metal', mt: 'gold', mu: 'g', mw: 31.1035, mp: 0, mb: 2000, since: '2026-01-01' }, ctx);
  close(v.gross, 3700 / 1.08);
  assert.equal(v.base, 2000);
});
test('assetValue: gold without a price falls back to purchase cost', () => {
  const v = C.assetValue({ kind: 'metal', mt: 'gold', mu: 'oz', mw: 1, mb: 2000 }, { ...ctx, P: {} });
  assert.equal(v.gross, 2000);
});
test('assetValue: stock, bond and unknown kinds', () => {
  assert.equal(C.assetValue({ kind: 'stock', sq: 10, sp: 50, sb: 40 }, ctx).ch, 25);
  assert.equal(C.assetValue({ kind: 'bond', bf: 5000 }, ctx).gross, 5000);
  assert.equal(C.assetValue({ kind: 'spaceship', val: 100, gr: 0, since: '2026-12-24' }, ctx).gross, 100);
});

test('holdings: buys, sells, P&L and totals', () => {
  const p = {
    tx: [
      { coin: 'bitcoin', sym: 'btc', type: 'buy', qty: 1, price: 30000 },
      { coin: 'bitcoin', sym: 'btc', type: 'buy', qty: 1, price: 40000 },
      { coin: 'bitcoin', sym: 'btc', type: 'sell', qty: 0.5, price: 50000 },
    ],
    cash: [{ amt: 1000, cur: 'EUR' }],
    assets: [{ kind: 'bond', bf: 1000 }],
  };
  const H = C.holdings(p, ctx), btc = H.L[0];
  assert.equal(btc.q, 1.5);
  assert.equal(btc.avg, 35000);
  assert.equal(btc.val, 1.5 * 45000);
  close(btc.pnl, 0.5 * (50000 - 35000) + 1.5 * (45000 - 35000));
  close(H.cash, 1080);
  close(H.real, 1080);
  close(H.tot, 67500 + 1080 + 1080);
});
test('holdings: manual price used when no live price', () => {
  const p = { tx: [{ coin: 'custom:abc', sym: 'abc', type: 'buy', qty: 10, price: 1 }], manual: { 'custom:abc': 3 } };
  assert.equal(C.holdings(p, ctx).bal, 30);
});
test('holdings: 24h change uses the price change', () => {
  const p = { tx: [{ coin: 'monero', sym: 'xmr', type: 'buy', qty: 10, price: 100 }] };
  close(C.holdings(p, ctx).d24, 3500 * 0.1 / 1.1);
});
test('holdings: stablecoins counted separately', () => {
  const p = { tx: [{ coin: 'tether', sym: 'USDT', type: 'buy', qty: 100, price: 1 }] };
  assert.equal(C.holdings(p, { ...ctx, P: { tether: { price: 1 } } }).stab, 100);
});

test('txCheck: valid history passes', () => {
  assert.equal(C.txCheck([
    { id: 'a', coin: 'bitcoin', type: 'buy', qty: 1, ts: ts('2026-01-01') },
    { id: 'b', coin: 'bitcoin', type: 'sell', qty: 1, ts: ts('2026-02-01') },
  ]), null);
});
test('txCheck: selling before buying is caught', () => {
  const bad = C.txCheck([
    { id: 'a', coin: 'bitcoin', type: 'buy', qty: 1, ts: ts('2026-02-01') },
    { id: 'b', coin: 'bitcoin', type: 'sell', qty: 1, ts: ts('2026-01-01') },
  ]);
  assert.equal(bad.id, 'b');
});
test('txCheck: same day buy then sell is fine regardless of entry order or time', () => {
  assert.equal(C.txCheck([
    { id: 's', coin: 'bitcoin', type: 'sell', qty: 1, ts: new Date('2026-01-01T09:00').getTime() },
    { id: 'b', coin: 'bitcoin', type: 'buy', qty: 1, ts: new Date('2026-01-01T17:00').getTime() },
  ]), null);
});
test('txCheck: overselling is caught per coin', () => {
  const bad = C.txCheck([
    { id: 'a', coin: 'monero', type: 'buy', qty: 5, ts: ts('2026-01-01') },
    { id: 'b', coin: 'bitcoin', type: 'buy', qty: 1, ts: ts('2026-01-01') },
    { id: 'c', coin: 'monero', type: 'sell', qty: 6, ts: ts('2026-01-02') },
  ]);
  assert.equal(bad.id, 'c');
});
test('availAt: counts that day\'s buys, excludes the edited tx', () => {
  const tx = [
    { id: 'a', coin: 'bitcoin', type: 'buy', qty: 2, ts: ts('2026-01-01') },
    { id: 'b', coin: 'bitcoin', type: 'sell', qty: 0.5, ts: ts('2026-01-05') },
    { id: 'c', coin: 'bitcoin', type: 'buy', qty: 1, ts: ts('2026-01-10') },
  ];
  assert.equal(C.availAt(tx, 'bitcoin', ts('2026-01-10'), 'x'), 2.5);
  assert.equal(C.availAt(tx, 'bitcoin', ts('2026-01-06'), 'b'), 2);
});

test('countsFree: home and vehicle excluded by default, override wins', () => {
  assert.equal(C.countsFree({ kind: 'home' }), false);
  assert.equal(C.countsFree({ kind: 'vehicle' }), false);
  assert.equal(C.countsFree({ kind: 'metal' }), true);
  assert.equal(C.countsFree({ kind: 'home', fr: true }), true);
  assert.equal(C.countsFree({ kind: 'stock', fr: false }), false);
});
test('freeWealth subtracts excluded assets only', () => {
  const H = { tot: 500, al: [{ kind: 'home', usd: 300 }, { kind: 'metal', usd: 100 }] };
  assert.equal(C.freeWealth(H), 200);
});
test('freedomYears and splitYears', () => {
  assert.equal(C.freedomYears(120000, 24000), 5);
  assert.equal(C.freedomYears(100, 0), 0);
  assert.deepEqual(C.splitYears(6.1), { y: 6, m: 1 });
  assert.deepEqual(C.splitYears(-1), { y: 0, m: 0 });
  assert.deepEqual(C.splitYears(Infinity), { y: 0, m: 0 });
});

test('realRate: inflation removed only when asked', () => {
  close(C.realRate(3, 3, true), 0);
  close(C.realRate(10, 3, true), (1.1 / 1.03 - 1) * 100);
  assert.equal(C.realRate(10, 3, false), 10);
});
test('scenarioAt: 0% real return is wealth plus savings', () => {
  const r = C.scenarioAt(100000, 40000, 1000, 3, 3, true, 10);
  close(r.wealth, 100000 + 120000);
  close(r.free, 40000 + 120000);
});
test('scenarioAt: growth without savings compounds yearly', () => {
  close(C.scenarioAt(100000, 100000, 0, 10, 0, false, 5).wealth, 100000 * 1.1 ** 5);
});
test('scenarioAt: drawdown never goes below zero', () => {
  const r = C.scenarioAt(10000, 10000, -2000, 0, 0, false, 10);
  assert.equal(r.wealth, 0);
  assert.equal(r.free, 0);
});
test('scenarioAt: bad < base < good', () => {
  const f = k => C.scenarioAt(1e5, 1e5, 500, k, 3, true, 10).wealth;
  assert.ok(f(-2) < f(3) && f(3) < f(10));
});

test('pwStrength: common and short passphrases are weak', () => {
  assert.equal(C.pwStrength('password1').score, 0);
  assert.equal(C.pwStrength('password1').common, true);
  assert.equal(C.pwStrength('Monero123').common, true);
  assert.equal(C.pwStrength('').score, 0);
  assert.ok(C.pwStrength('aaaaaaaaaaaa').score <= 1);
});
test('pwStrength: four random words are strong', () => {
  assert.equal(C.pwStrength('olive moon bicycle 27').score, 4);
  assert.ok(C.pwStrength('ελιά φεγγάρι ποδήλατο θάλασσα').score >= 3);
});
test('pwStrength: score rises with length', () => {
  assert.ok(C.pwStrength('Tr0ub4dor&3xtra-l0ng!').bits > C.pwStrength('Tr0ub4dor').bits);
});

test('passive income lowers the yearly burn', () => {
  const inc = [{ amt: 1000, cur: 'USD', pas: true }, { amt: 3000, cur: 'USD' }, { amt: 500, cur: 'EUR', pas: true }];
  assert.strictEqual(C.passiveMonthly(inc, 1.1), 1550);
  assert.strictEqual(C.netAnnual(24000, 1000), 12000);
  assert.strictEqual(C.netAnnual(12000, 2000), 0);
});
test('freedom with passive income', () => {
  assert.strictEqual(C.freedomNet(120000, 24000, 0), 5);
  assert.strictEqual(C.freedomNet(120000, 24000, 1000), 10);
  assert.strictEqual(C.freedomNet(120000, 24000, 2000), Infinity);
  assert.strictEqual(C.freedomNet(120000, 0, 2000), 0);
  assert.strictEqual(C.freedomNet(0, 24000, 1000), 0);
});

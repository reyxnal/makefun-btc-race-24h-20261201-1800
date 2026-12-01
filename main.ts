// Breakout trend rider for the cbBTC 1-minute replay.
//
// The bot reads one bar per minute (hello, then a batch per bar) and answers
// with orders that fill at the next bar's open. It buys only on a confirmed
// breakout: the latest close above the highest close of the previous 15 bars
// with at least +0.05% momentum over 10 bars. While holding, it sells half
// once the close is 3.0% above the entry close, then exits the rest on a
// 3.5% stop under the entry close or a 5.0% trailing stop under the highest
// close seen since entry. After a losing exit it cools down for 240 bars,
// and a kill switch stops new buys once equity falls 8% from its peak. If no
// trade has happened by bar 1250 it makes one small trade so the race
// guardrail (at least one filled order) is met. Deterministic: no clock, no
// randomness, no files, no network.

import { runBars } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const LOOKBACK = 15;
const MOM_BARS = 10;
const MOM_MIN = 0.0005;
const STOP = 0.035;
const TRAIL = 0.05;
const TP = 0.03;
const COOLDOWN = 240;
const KILL_DD = 0.08;
const FALLBACK_BAR = 1250;

const closes: number[] = [];
let entry = 0;
let peak = 0;
let holding = false;
let trades = 0;
let coolUntil = 0;
let equityPeak = 0;
let fallbackStage = 0;
let tpDone = false;

function exitWanted(close: number): boolean {
  return close <= entry * (1 - STOP) || close <= peak * (1 - TRAIL);
}

await runBars({
  onBatch(state, batch) {
    const bar = batch.bars.find((b) => b.symbol === SYMBOL);
    if (bar === undefined) return [];
    const close = Number(BigInt(bar.c)) / 100000;
    const idx = closes.length;
    closes.push(close);

    const equity = Number(state.equity) / 1000000;
    if (equity > equityPeak) equityPeak = equity;
    const position = state.positions.get(SYMBOL);
    const qty = position === undefined ? 0n : position.qty;
    holding = qty > 0n;

    if (state.warmingUp) return [];

    if (holding) {
      if (entry === 0) {
        entry = close;
        peak = close;
      }
      if (close > peak) peak = close;
      if (fallbackStage === 1) {
        fallbackStage = 2;
        entry = 0;
        peak = 0;
        return [{ side: 'sell', symbol: SYMBOL, qty, max_slippage_bps: 10000 }];
      }
      if (!tpDone && close >= entry * (1 + TP)) {
        tpDone = true;
        return [{ side: 'sell', symbol: SYMBOL, qty: qty / 2n, max_slippage_bps: 10000 }];
      }
      if (exitWanted(close)) {
        if (close < entry) coolUntil = idx + COOLDOWN;
        entry = 0;
        peak = 0;
        tpDone = false;
        return [{ side: 'sell', symbol: SYMBOL, qty, max_slippage_bps: 10000 }];
      }
      return [];
    }

    entry = 0;
    peak = 0;

    if (trades === 0 && idx >= FALLBACK_BAR && fallbackStage === 0) {
      fallbackStage = 1;
      trades += 1;
      return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash / 20n, max_slippage_bps: 500 }];
    }
    if (fallbackStage > 0) return [];
    if (equityPeak > 0 && equity <= equityPeak * (1 - KILL_DD)) return [];
    if (idx < coolUntil) return [];
    if (idx < LOOKBACK || idx < MOM_BARS) return [];

    let hi = 0;
    for (let j = idx - LOOKBACK; j < idx; j++) {
      if (closes[j] > hi) hi = closes[j];
    }
    if (close > hi && close / closes[idx - MOM_BARS] - 1 >= MOM_MIN) {
      const impact = state.impactBps(SYMBOL, state.cash);
      if (impact !== null && impact > 80n) return [];
      trades += 1;
      entry = close;
      peak = close;
      tpDone = false;
      return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash, max_slippage_bps: 500 }];
    }
    return [];
  },
});

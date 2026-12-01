# Breakout trend rider — cbBTC 24h race bot

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/reyxnal/makefun-btc-race-24h-20261201-1800/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/reyxnal/makefun-btc-race-24h-20261201-1800/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

A deterministic long-only bot for the make.fun btc-race-24h-20261201-1800 contest:
it trades Coinbase Wrapped BTC (cbBTC) against USDC on 1-minute on-chain bars
with 1,000 USDC of paper money. Simulation only; nothing is traded for real.

Strategy: buy full size when a close breaks the prior 20-bar high with at
least +0.10% momentum over 10 bars and the estimated price impact is at most
80 bps; exit on a -1.50% stop or a 2.00% trailing stop from the highest close
since entry. After a losing exit the bot cools down for 240 bars, and a kill
switch stops new buys once equity falls 8% from its peak. One order per
batch, no clock, no randomness.

Contest: https://make.fun/bounty/btc-race-24h-20261201-1800

Run: `node main.ts` (Node 22), speaking agent-fun/bars-replay/v1 on stdin/stdout.

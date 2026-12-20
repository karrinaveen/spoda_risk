# Spoda Risk Kelly Lab

An interactive, static teaching tool for binary-event Kelly sizing and repeated-bet growth. It is designed for internal discussion and illustration, not for generating production betting recommendations.

## Open locally

Open `index.html` in a modern browser. The app has no build step or third-party runtime dependencies. Calculator inputs and simulation settings are saved in browser local storage; use **Reset workspace** to restore the starter examples.

## Optimization tests

The pytest suite exercises `engine.js`, the same JavaScript module loaded by the browser. It requires Python with pytest and Node.js:

```bash
python -m pip install pytest
python -m pytest kelly/tests
```

## Calculator

- Add as many independent examples as you want, with single-event, two-event, and three-event cards.
- Duplicate, remove, or recalculate a card without affecting the others.
- For one event, the binary Kelly stake fraction is `max(0, (p d - 1) / (d - 1))`, where `p` is the bettor's win probability and `d` is decimal odds.
- For two or three parallel bets, a grid-seeded numerical refinement maximizes expected log final wealth across all independent joint states, subject to nonnegative stakes and total stakes no greater than the starting bankroll.
- For staggered entry, event one remains open at its entered stake while the optimizer sizes the remaining event portfolio against each possible outcome of that open bet.
- For sequential entry after settlement, the first result updates bankroll; Kelly then sizes the remaining event portfolio from updated cash.

All probabilities are user estimates constrained to 0–100%. Odds are decimal and do not include commission, taxes, limits, or execution slippage. Multi-event results assume independent binary outcomes. Each event remains open until settlement in the binary model.

## Simulation

The Monte Carlo panel runs 500 paths using a fixed probability and price, then compares full Kelly, half Kelly, quarter Kelly, 1.5× Kelly (capped at 98%), and no bet. All strategies see the same simulated outcomes. The table reports expected log growth from the model and the simulated average; the path chart shows sample bankroll paths on a log scale.

The full Kelly fraction maximizes expected log growth under the stated repeated-bet assumptions. Individual paths can differ sharply, and smaller stakes can have lower drawdowns at the cost of lower expected log growth.

## GitHub Pages

The workflow at `.github/workflows/deploy-kelly-lab.yml` publishes this folder as a public static site from `main`. There is no password or access control. The page and its source are public.

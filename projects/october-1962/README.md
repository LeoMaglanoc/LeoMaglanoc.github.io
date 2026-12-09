# October 1962 — The private bargain

A browser lab for backward induction, with a historical reveal about the Cuba–Turkey bargain.
The [AI Coding Agent Case Study](https://leonardo-maglanoc.com/blog/AI-coding-agent-case-study/) lists the demo.
The deployed files live in [assets/interactive/october-1962](../../assets/interactive/october-1962).
This directory contains development tools and stays outside the Jekyll site.

## Model checkpoint

Washington selects one of three offers or explicitly makes no offer. Moscow observes the offer and
accepts or rejects. All rejections end the modeled round at the standoff payoff `(0, r)`
(Washington, Moscow). The same outcome applies when Washington makes no offer.

| Accepted offer | Washington | Moscow |
| --- | ---: | ---: |
| Non-invasion pledge | 6 | 1 |
| Pledge plus publicly committing to remove missiles from Turkey | 4 − c | 5 |
| Pledge plus privately committing to remove missiles from Turkey | 4 | 1 + 4q |

`c` is Washington’s cost of going public, `q` is Moscow’s valuation of the private assurance
relative to an equivalent public commitment, and `r` is Moscow’s continuation payoff.
All payoffs are illustrative. In this v1 model they are common knowledge and `q` is a valuation
multiplier. The tree ends after one bargaining round. The model represents alliance politics through
Washington’s payoff and omits separate moves for Turkey and Cuba.

`solve()` works backward from the leaves. Moscow accepts iff its offer payoff is at least
`r` (ties accept by convention). Washington maximizes its payoff across Moscow’s predicted
responses. It returns every tied best offer under Moscow’s tie convention and retains
each off-path response. The private offer is accepted iff `q ≥ (r − 1)/4`, which may put
the threshold outside the feasible interval.

Defaults are `c=5, q=0.75, r=3`. The unique best offer is private, with outcome `(4,4)`.
With `q=0.25`, the default public cost leaves only equilibrium outcomes with no agreement.
With `c=2` and `q=0.25`, the public deal wins. With default settings except `r=0.5`,
the non-invasion pledge alone wins. These fixtures are covered by the solver tests.

The [October 26 letter](https://history.state.gov/historicaldocuments/frus1961-63v06/d65)
and the [October 27 briefing](https://history.state.gov/historicaldocuments/frus1961-63v10-12mSupp/d435)
anchor the setup. [Dobrynin’s telegram](https://nsarchive.gwu.edu/document/29362-document-1-soviet-embassy-telegram-soviet-foreign-ministry-ambassador-dobrynin)
and [Khrushchev’s October 28 letter](https://nsarchive.gwu.edu/document/29364-document-3-kremlin-letter-nikita-khrushchev-john-f-kennedy-confirming-missile-crisis)
anchor the reveal. [Yale’s bargaining lecture](https://oyc.yale.edu/economics/econ-159/lecture-17)
covers the solution method. [Zagare’s survey](https://doi.org/10.3390/economies2010020)
is a starting point for richer models with incomplete information.

## Reproduce the checks

Run from the repository root.

```sh
node --test projects/october-1962/model.test.mjs
docker build -f projects/october-1962/Dockerfile -t october-1962 .
docker run --rm -p 127.0.0.1:8080:8080 october-1962
```

Open <http://localhost:8080/>. The Docker build runs the solver suite before assembling
the preview. Keep the container running while you exercise it in installed Google Chrome.

```sh
npm install --prefix /tmp/october-browser --no-audit --no-fund playwright-core@1.56.1
PLAYWRIGHT_MODULE=/tmp/october-browser/node_modules/playwright-core \
  SCREENSHOT_DIR=/tmp/october-screenshots \
  node projects/october-1962/chrome-check.mjs
```

The check uses desktop 1440 × 900, emulated phone portrait 390 × 844, and emulated
phone landscape 844 × 390. It exercises offer selection, the forecast, responses,
slider-driven equilibrium changes, reset, no offer, archival links, and horizontal overflow.
The Pages workflow runs the same checks against a Docker container and captures all three
layouts. Set `DEMO_ORIGIN=https://leonardo-maglanoc.com` to rerun against the deployed demo.

## Resume work

Git history records the pure model and fixtures, the interactive page, and the site integration.
Keep the view dependent on branch results from `solve()`; avoid duplicating payoffs in UI logic.
A natural next experiment is to give Moscow two possible continuation payoffs. Specify
Washington’s prior, the information each side has, and the response for each type before
implementing a Bayesian solution. Retain the current fixtures as the perfect-information baseline.

# How the code fits together

```mermaid
flowchart LR
  data[data/prices] --> catalog[src/catalog]
  catalog --> engine[src/engine]
  library[src/library] --> engine
  engine --> app[src/app]
  library --> app
  engine --> cli[scripts]
```

| Folder | What it holds | Rule |
| --- | --- | --- |
| `data/prices` | Prices and limits, with their source and date | No code |
| `src/catalog` | 171 products: what each one is, how fast, how it is priced, where it stops | Data and small formulas |
| `src/library` | Scenarios, patterns, drills, ideas and learning routes | Data only. It knows nothing about the page |
| `src/engine` | The estimate, the simulation, tests, safeguards, money, searches and exports | Plain functions. No page, no network, no clock or luck of its own |
| `src/app` | The pages | The only place that touches the browser |
| `scripts` | Validate, simulate, refresh prices, fold into one file | Run with Node, no build needed |

The engine runs in the browser, in tests and on the command line without changes. React is the only library the page uses. The charts, the map, the address handling and the saved state are small files in `src/app`.

## The engine, file by file

| File | Job |
| --- | --- |
| `types.ts` | The shapes everything else shares. Start here. |
| `model.ts` | Turns a scenario, a pattern and a design into parts, demand, limits, times and a bill |
| `simulate.ts` | Follows single requests, and tells the story of a run |
| `formula.ts` | Reads the small formulas in the catalogue, and can show its working. There is no `eval` |
| `queueing.ts`, `stats.ts` | Erlang C, seeded luck, percentiles |
| `evals.ts` | Quality, intervals, sample sizes and the release gate |
| `governance.ts` | The EU AI Act reading, controls, attacks and the bill of materials |
| `board.ts` | Nine reviewers, their disagreements, and the score |
| `fixes.ts` | Every possible change, and the searches that try them |
| `finance.ts` | Business case, ranges, forecast, chargeback, rent or own |
| `challenges.ts` | Tasks, checked against a design and its run |
| `infra.ts`, `exports.ts`, `zip.ts` | Terraform, Kubernetes, documents and data files, and the zip that holds them |
| `describe.ts`, `codeimport.ts`, `canvas.ts` | The three ways to bring your own |
| `ideas.ts` | The maths behind the idea labs |

## One change, from the slider to the screen

1. `setDesign` in `store.ts` saves the new design, and remembers the old one for *Undo*.
2. `useLab` in `lab/use.ts` works out the estimate, tests, controls, attacks, case, board and score at once.
3. The simulation follows 220 milliseconds later, so that a drag stays smooth. The last 40 runs are kept, so switching tabs never waits.
4. Long searches are generators. `useSearch` runs them a few milliseconds at a time, so the page never freezes and you can leave.

## The map

`mapgeo.ts` places each station from the pattern's grid, joins a line to its nearest neighbour, bends it at 45°, and puts each name where no line runs under it. Requests on the map follow the real routes of the last run.

## Safety

- The page loads nothing from elsewhere and sends nothing.
- A shared design is checked field by field. Anything unknown is dropped and numbers are kept in range.
- Code that you paste is read as text. Keys found in it are hidden before they are shown.
- No text is ever inserted as HTML.
- On a hosted page that offers it, *A second opinion from Claude* sends the design and its results to Claude after you press the button, with your own account. It may argue with the numbers. It cannot change them. Elsewhere the button does not appear.

## Tests

`npm test` runs 345 tests. `tests/goals-*.test.ts` share the library between workers, which keeps the run near half a minute.

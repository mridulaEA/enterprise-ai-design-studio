# Add a scenario, a pattern or a product

Run `npm run validate` after every change. It takes a second and names what is wrong.

## A scenario

Add a line to one of the `src/library/industries-*.ts` files. The helper at the top of the file fills in the group, and `src/library/build.ts` explains each place.

```ts
bank('bank-example', 'agent', 'Title', 'What it does, in one sentence.', 'Who uses it', 'customers',
  { perDay: 18000, users: 260_000 },          // demand. Anything you leave out comes from the pattern
  ['Card system'], ['payment', 'personal'],   // systems it touches, kinds of data
  [3, 'none'],                                // how much it may do (0 to 4), and the EU AI Act area
  [18, 99.5],                                 // 95 in 100 within 18 seconds, 99.5% must work
  mins(14, 38, 0.7),                          // saves 14 minutes at $38 an hour, in 70% of cases
  'The card system', 'The worst that could happen, in one sentence.',
  [['Right decision under the scheme rules', 97, 94.7]],   // a test: target, and where it starts
  ['Reg E'], ['refunds'])                     // rules to check, words to search by
```

Write the worst case first. It is the sentence people remember, and it tells you which tests you need.

To make it open with a problem, add an entry to `OPENINGS` in `src/library/scenarios.ts`.

Then check that the goal can be met on an ordinary day:

```sh
npm run simulate -- bank-example
```

## A pattern

A pattern in `src/library/patterns.ts` or `patterns-2.ts` has:

- **parts**, each with a kind, a name, a place on the grid, a line, why it is there and what goes wrong without it
- **plan**, the calls one request makes, in order. `n` is how many, `p` is how often, `repeat` is a loop, `later` is work nobody waits for, `effect` is an action that must not happen twice
- **defaults** for demand, and a **story** in steps

`src/library/parts.ts` has short helpers for parts that most systems share. The pattern's story gives the order of events. `src/library/story.ts` then adds what belongs to each scenario: its own numbers, worst case, rules, tests and money.

`core: true` marks a part that cannot be taken out.

## A product

Add it to `src/catalog/products.ts` with a kind, the platforms it runs on, a time formula and its price lines. Use `aw`, `az` or `gc` for a price from the data files, and `guess` for one of your own, which the page then marks as an assumption. The first product that fits a platform is its default.

## Your own prices

If you have a discount, change the figure in `data/prices` and set `source` to your agreement. Keep that copy private.

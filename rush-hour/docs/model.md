# How the numbers are made

There are two models, and they check each other. The **estimate** is arithmetic and updates as you drag. The **simulation** follows single requests and decides whether a goal is met.

## The estimate

`src/engine/model.ts`

| Number | How |
| --- | --- |
| Busiest moment | requests a day × load ÷ hours of use ÷ 3,600 × the busiest hour against the average |
| Use of a part | how often the plan of the pattern calls it for one request, including loops, chance and cache hits |
| Servers needed | calls a second × seconds each one is held ÷ how many fit on one server |
| Waiting | Erlang C for that many slots |
| Tokens a minute | calls a minute × tokens that count against the allowance |
| Breaks at | the smallest load at which any limit is full |
| Bill | each product's own formula × its price, listed line by line |

A server is held while the work inside it runs, so a slow model fills the application too. Agents re-read their history at each step, so their input grows by 22% a step unless it is trimmed.

**Limits start where a real account would.** If today's load would not fit under a vendor's starting limit, the limit is assumed to have been raised to the next step that leaves 25% of room. The station card says when that has happened.

## The simulation

`src/engine/simulate.ts`

A clock, a list of things due to happen, and one path for each request. On the way a request can:

- wait for a free slot, or be turned away when the line is too long
- be turned away by an allowance that refills at a steady pace
- take a random time, drawn with the spread of that product
- fail by chance, by a fault you set, or by taking too long
- be tried again after a growing pause, go to a second route, or stop at a circuit breaker
- lose an answer after the work was done, which is how things happen twice
- go round a loop, up to the limit on steps
- be given up on by the person who sent it, while the work carries on and costs money

New servers start after the delay of their platform. The seed fixes the luck, so the same settings give the same run. A run covers 900 requests, or at least a minute. In a system with thousands of requests a second, each one followed stands for several, and every part keeps the same share of its room.

**A goal is met** when 95 in 100 finish in time and the failures are no more than the goal allows plus ordinary luck. A short run cannot prove 99.95%, so one failure in a thousand does not sink a design.

### What was checked

- The queue matches Erlang C within 12% at three sizes, over 60,000 arrivals.
- The simulation's average time is within 25% of the estimate when nothing is wrong.
- Every request ends one way: worked, failed, turned away or given up on.
- All 815 pairs of scenario and platform meet their goal on an ordinary day.

## Test scores

`src/engine/evals.ts`

A scenario states where each score starts. Each choice then multiplies the share of mistakes: a stronger model, less context, a cache, a part taken out, or a round of fixing causes, which removes a quarter. Those factors are our rules of thumb, and the page shows each one that applied. The score you see is then drawn with real luck for the number of cases, with a 95% Wilson interval around it.

## Money

`src/engine/finance.ts`

Starting guesses are careful on purpose: half the work moves over, it takes twelve months, and a quarter of saved time becomes money. Building costs $38,000 a week. When the people who save the time also review, their reading is taken off. Payback, net present value and yearly return follow from monthly flows. The 1,500 futures draw every guess from a range that is wider on the bad side.

## Searches

`src/engine/fixes.ts`

*Find a plan* tries each change alone, keeps the one that helps most for its price, repeats up to five times, and then removes any step the result does not need. *Look for savings* goes from the largest saving down and turns one away when a goal is missed, a passing test fails, or a safeguard is lost. Both are greedy. They find a good answer, not always the best one.

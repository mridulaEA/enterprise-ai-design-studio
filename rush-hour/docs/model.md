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
| Tokens a minute | calls a minute × tokens that count, added up over every part that uses the same model, because they share one allowance |
| Breaks at | the smallest load at which any limit is full |
| Bill | each product's own formula × its price, listed line by line |

A server is held while the work inside it runs, so a slow model fills the application too. Agents re-read their history at each step, so their input grows by 22% a step unless it is trimmed.

**Limits start where a real account would.** If today's load would not fit under a vendor's starting limit, the limit is assumed to have been raised to the next step that leaves 25% of room. The station card says when that has happened.

### Capacity of your own

Some vendors sell room at a model in advance: PTU on Azure, GSU on Google Cloud, and blocks of tokens a minute on AWS. The order is today's busiest minute in tokens that count, rounded up to the vendor's own steps. Output counts several times and repeated text very little, as each vendor's page says.

How much of the month it carries comes from a smooth day that has the right average and the right peak. A test compares that formula with adding up a day minute by minute. *Breaks even* is how busy the room has to be before it costs no more than paying by the token. For a one-month order that is close to all day, every day, so it buys certainty more than savings.

The room belongs to the part it was bought for. Anything else that uses the same model still draws on the shared allowance. With overflow off, what does not fit goes to a second vendor or a second route, and is turned away when there is neither. Room is sold by the minute. Work never comes evenly, so a small system can be turned away in a busy minute although its average fits.

AWS lists reserved prices for earlier models only. For the newest ones we assume the same pattern, and the bill marks it as an assumption.

### Private links

Each cloud service a design calls needs one private address in each zone. Services behind the same door share one. The bill has a line for the hours, and one for the traffic where the vendor charges for it.

## The simulation

`src/engine/simulate.ts`

A clock, a list of things due to happen, and one path for each request. On the way a request can:

- wait for a free slot, or be turned away when the line is too long
- be turned away by an allowance that refills at a steady pace
- take a random time, drawn with the spread of that product
- fail by chance, by a fault you set, or by taking too long
- be tried again after a growing pause, go to a second route, or stop at a circuit breaker
- lose an answer after the work was done, which is how things happen twice
- ask first whether the action happened, before trying it again. While even that gets no answer, it changes nothing
- use reserved room at the model first, and then overflow to the shared lane or be turned away
- go round a loop, up to the limit on steps
- be given up on by the person who sent it, while the work carries on and costs money

New servers start after the delay of their platform. The seed fixes the luck, so the same settings give the same run. A run aims for 900 requests, or 6,000 with *Run for longer*, and covers at least a minute. In a system with thousands of requests a second, each one followed stands for several, and every part keeps the same share of its room.

**A goal is met** when 95 in 100 finish in time and the failures are no more than the goal allows plus ordinary luck. A short run cannot prove 99.95%, so one failure in a thousand does not sink a design. A run in which nothing arrived is called untested, and meets no goal.

### What was checked

- The queue matches Erlang C within 12% at three sizes, over 60,000 arrivals.
- The simulation's average time is within 25% of the estimate when nothing is wrong.
- Every request ends one way: worked, failed, turned away or given up on.
- All 990 pairs of scenario and platform meet their goal on an ordinary day.
- In each of the sixteen incidents on call, doing nothing does not help, the best change does, and at least two of the others do not.

## Test scores

`src/engine/evals.ts`

A scenario states where each score starts. Each choice then multiplies the share of mistakes: a stronger model, less context, a cache, a part taken out, or a round of fixing causes, which removes a quarter. Where work is split between models, each factor counts for the share that goes there. Those factors are our rules of thumb, and the page shows each one that applied. The score you see is then drawn with real luck for the number of cases, with a 95% Wilson interval around it.

## Briefs and repositories

`src/engine/reader.ts`, `src/engine/intake.ts`

Files are opened with code written for this studio, in the page, and sent nowhere. The reader was compared with a well-known PDF library on three long public documents and agreed on 98% to 100% of the words.

A line is a requirement when it has a number of its own, or words such as must, shall, should and would like. Short lines without a full stop are taken for headings. Each requirement is matched to a part of the design by the words in it. That makes a first draft of a traceability list, to be checked by a person. It is not proof.

Code is compared line by line with a list of known libraries and risky habits. Packages that were installed and files that were built are left out. What a file is missing, such as a time limit, is judged over the whole repository.

## Money

`src/engine/finance.ts`

Starting guesses are careful on purpose: half the work moves over, it takes twelve months, and a quarter of saved time becomes money. Building costs $38,000 a week. When the people who save the time also review, their reading is taken off. Payback, net present value and yearly return follow from monthly flows. The 1,500 futures draw every guess from a range that is wider on the bad side.

## Searches

`src/engine/fixes.ts`

*Find a plan* tries each change alone, keeps the one that helps most for its price, repeats up to five times, and then removes any step the result does not need. *Look for savings* goes from the largest saving down and turns one away when a goal is missed, a passing test fails, or a safeguard is lost. Both are greedy. They find a good answer, not always the best one.

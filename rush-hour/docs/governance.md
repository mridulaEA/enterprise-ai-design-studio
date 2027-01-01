# Safeguards and frameworks

`src/engine/governance.ts`

## The EU AI Act

Each scenario names the listed area it touches, if any, and how much it may do. From that the studio gives a first reading.

| Reading | When | Date |
| --- | --- | --- |
| Likely high risk | It works in a listed area and does more than look things up | 2 December 2027, or 2 August 2028 inside a regulated product |
| Close to high risk | It works next to a listed area and only informs | 2 December 2027 |
| Duty to be open | The public talks to it, or it writes what the public reads | 2 August 2026 |
| Few legal duties | Neither | 2 August 2026 |

It is a first reading to take to your lawyers. It is not legal advice, and dates can move. Check the Official Journal.

## Controls

There are 43. Each has a reason, a weight and its place in NIST AI RMF, ISO/IEC 42001 Annex A, the OWASP lists for language models (2025) and agents (2026), and the Act or GDPR where one applies.

A control is one of two kinds:

- **Read from the design.** Taking out the guardrails fails the control at once. So does raising retries without numbering actions.
- **Only you can confirm.** A named owner, a practised bad day, a contract. You tick it, and the register records that it was declared and not measured.

Only the controls that fit the scenario are shown, so a camera on a factory line is not asked about chat. An agent that may change things is asked how each change is taken back, whether anyone can approve their own request, and what happens when the words in front of it came from a stranger.

## Practice attacks

Eighteen attacks meet the layers of the design one after another. Each layer that is present stops a share, and what is left decides between *Stopped*, *Slowed* and *Gets through*. The shares are our judgement. They are printed beside each layer so that you can argue with them.

## The review board

Nine roles look at the same evidence, and each has its own rules. A point says what was measured, whether it blocks, and what would change it. One blocking point makes that member say no, and one no sends the design back. When nobody says no but more than two say “yes, if”, it is approved with conditions.

## Documents for an audit

The *Safeguards register* lists each control with its evidence and clauses. The *Agent bill of materials* lists models, tools, data and rights, with findings also in SARIF for code-scanning tools. The *Design pack* puts everything in one document with the votes. For a system that began as a brief, *Requirements, answered* lists each demand with its page and the part that answers it. The data-flow diagram marks every line that crosses from one owner to another.

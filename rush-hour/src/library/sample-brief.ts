import type { Doc } from '../engine/reader.ts'

/** A made-up request for proposals, short enough to read, with the kinds of demand real ones hold. */
export const SAMPLE_BRIEF: { name: string; doc: Doc } = { name: 'A sample brief', doc: { kind: 'Text', pages: [
  { n: 1, text: `Request for proposal: claims assistant
We are an insurer in Germany with 2.1 million policyholders. We want an assistant that answers questions about open claims, collects missing documents and updates the claims system.
Today 340 people in our claims centre handle about 18,000 questions a day. Most arrive between 8 in the morning and 6 in the evening, and a storm can triple the number within an hour.
The claims system was built in 2009 and has an API. We run on Azure.` },
  { n: 2, text: `What we require
R1. The assistant must answer within 8 seconds for 95 percent of questions.
R2. The service must be available 99.9% of the time, including during storms.
R3. Any payment above 500 euros must be approved by a claims handler.
R4. Personal data must stay in the European Union and must be encrypted at rest and in transit.
R5. Customers may only see their own claims. Staff sign in with our existing single sign-on.
R6. Every answer must name the policy clause or document it is based on.
R7. The assistant must update the claim in the claims system, and must never do so twice.
R8. All conversations shall be logged and kept for ten years.` },
  { n: 3, text: `What we would like
R9. Customers must be told that they are talking to a machine.
R10. The assistant should work in German, English and Turkish.
R11. Running costs should stay below 40,000 euros a month.
R12. We would like to keep working if our model supplier has an outage.
R13. Anyone who mentions an injury must be passed to a person at once.
Offers are due on the last day of March.` },
] } }

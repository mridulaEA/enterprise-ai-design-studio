import type { Call, Kind, Line, PartSpec, StoryStep } from '../engine/types.ts'

/* Words every pattern can lean on. A pattern overrides them where its own reason is sharper. */
export const SAY: Record<Kind, [string, string]> = {
  channel: ['This is where the work comes from.', 'Nobody could reach the system.'],
  edge: ['It stops attacks and floods before they cost you anything.', 'One script could run up a model bill overnight.'],
  identity: ['It tells the system who is asking, and which groups they belong to.', 'The system would treat every person the same, so it could show anyone anything.'],
  app: ['It runs your own code and keeps the whole request together.', 'There would be nothing to run.'],
  model: ['It reads, reasons and writes.', 'There would be no AI in the system.'],
  modelgw: ['It is the one door to every model. Keys, budgets, retries and fallbacks live here, not in each app.', 'A busy model would break the app, and nobody could say which team spent the money.'],
  embed: ['It turns text into numbers so search can match meaning, not only words.', 'Search would only find exact words.'],
  rerank: ['It reads the top results again and puts the best ones first, so the model gets less noise.', 'The model would read more pages, cost more and be wrong more often.'],
  vector: ['It finds the passages that matter in a few hundredths of a second.', 'The model would answer from memory and make things up.'],
  guard: ['It checks what goes in and what comes out.', 'A clever message could talk the system into breaking its own rules.'],
  cache: ['It answers a repeated question at once, for almost nothing.', 'The same question would cost the same again every time.'],
  db: ['It keeps the records and the history.', 'The system would forget everything between messages.'],
  files: ['It keeps the original files, unchanged.', 'There would be no original to go back to.'],
  queue: ['It holds the work when it arrives faster than it can be done.', 'A busy hour would lose work.'],
  worker: ['It takes jobs from the queue and sees each one through.', 'Nobody would pick up the jobs.'],
  workflow: ['It remembers how far each job has got.', 'A crash halfway would start the job again, or lose it.'],
  ocr: ['It turns scanned pages into text and fields.', 'The model would be guessing at pictures.'],
  stt: ['It turns speech into text while the person is still talking.', 'The system could not hear.'],
  tts: ['It reads the answer aloud.', 'The system could not speak.'],
  tools: ['It is the only way the agent can touch other systems. Every tool has an owner, a limit and a log.', 'The agent would hold passwords and could call anything.'],
  policy: ['It decides whether this action is allowed, using rules kept outside the prompt.', 'The only thing between a trick message and a real action would be the model’s good manners.'],
  approval: ['A person decides the cases that matter.', 'The system would be the last one to check its own work.'],
  sandbox: ['It runs code in a throwaway machine with no way out.', 'Code written by a model would run next to your real systems.'],
  monitor: ['It wakes someone when the numbers look wrong.', 'You would hear about a problem from the people it hurt.'],
  trace: ['It keeps the prompt, the sources, the tool calls and the answer together.', 'When someone asks why it said that, nobody could tell them.'],
  evals: ['It runs saved cases before every release, so a small change cannot quietly make things worse.', 'A better-sounding prompt could be wrong more often, and no one would notice for weeks.'],
  secrets: ['It keeps keys out of the code.', 'One leaked file would open everything.'],
  stream: ['It carries events in order, as they happen.', 'The system would always be looking at yesterday.'],
  warehouse: ['It holds the numbers the business already trusts.', 'There would be nothing to ask.'],
  features: ['It has the latest facts ready in milliseconds.', 'The model would decide without knowing what happened a minute ago.'],
  scorer: ['It is a small model trained for one job. It answers in milliseconds for a fraction of a cent.', 'A large model would be far too slow and too dear for this.'],
  trainer: ['It retrains the model on what has happened since.', 'The model would grow stale and nobody would know.'],
  edgebox: ['It decides on the spot, so a lost connection does not stop the line.', 'Every decision would wait for the network.'],
  graph: ['It keeps who is linked to what, and follows the links.', 'Questions that need three facts joined together would get half an answer.'],
  external: ['It holds the official record.', 'The system could talk, but not do anything.'],
  browser: ['It opens websites the way a person would, in a sealed window that is thrown away afterwards.', 'The agent would browse from inside your own network, with your own logins.'],
  image: ['It draws pictures from a description, or changes a photo you already have.', 'There would be words and no pictures.'],
  video: ['It makes short clips from a description or a picture.', 'Anything that moves would need a film crew.'],
}
export const p = (kind: Kind, name: string, at: [number, number], line: Line, more: Partial<PartSpec> = {}): PartSpec => ({ kind, name, at, line, why: SAY[kind][0], without: SAY[kind][1], ...(kind === 'tools' ? { speaks: 'MCP' as const } : {}), ...more })
export const s = (kind: StoryStep['kind'], title: string, body: string, show: string, focus = '', hurt = ''): StoryStep => ({ kind, title, body, show: show.split(' ').filter(Boolean), ...(focus ? { focus: focus.split(' ') } : {}), ...(hurt ? { hurt: hurt.split(' ') } : {}) })
export const ask = (to: string, label: string, more: Partial<Call> = {}): Call => ({ to, label, ...more })
export const model = (label: string, to = 'llm', more: Partial<Call> = {}): Call => ({ to: 'gateway', label: 'asks for a model', inside: [{ to, label }], ...more })
export const loop = (label: string, repeat: string | number, inside: Call[]): Call => ({ to: '~', label, repeat, inside })

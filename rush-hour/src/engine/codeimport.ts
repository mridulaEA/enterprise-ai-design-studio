import type { Kind } from './types.ts'

/** Looks through code or a notebook for the parts of an AI system, and for things that will hurt later. Nothing is run and nothing is sent. */
export interface Piece { kind: Kind; name: string; line: number; text: string }
export interface Smell { title: string; why: string; fix: string; severity: 'high' | 'medium' | 'low'; line: number; text: string }
export interface CodeReading { language: string; lines: number; cells: number; pieces: Piece[]; smells: Smell[]; pattern: string; missing: { kind: Kind; name: string; why: string }[]; error?: string }

const PIECES: [Kind, string, RegExp][] = [
  ['model', 'A hosted language model', /\b(openai|anthropic|bedrock-runtime|converse\(|invoke_model|generativeai|genai\.|vertexai|mistralai|cohere|ChatCompletion|chat\.completions|messages\.create|AzureOpenAI|litellm)\b/i], ['model', 'A model you run yourself', /\b(vllm|AutoModelForCausalLM|llama_cpp|ollama|TGI|text-generation-inference)\b/i],
  ['embed', 'Embeddings', /\b(embeddings?\.create|SentenceTransformer|embed_(query|documents)|text-embedding|titan-embed)\b/i], ['vector', 'A search index', /\b(faiss|chromadb|pinecone|weaviate|qdrant|milvus|pgvector|opensearch|azure\.search|VectorStore|similarity_search|vector_search)\b/i], ['rerank', 'A reranker', /\b(rerank|CrossEncoder)\b/i],
  ['guard', 'Guardrails', /\b(guardrails?|moderations?\.create|content_?safety|presidio|nemoguardrails)\b/i], ['cache', 'A cache', /\b(redis|memcache|lru_cache|semantic_?cache)\b/i], ['db', 'A database', /\b(psycopg|sqlalchemy|dynamodb|cosmos|mongodb|pymongo|firestore|sqlite3)\b/i], ['files', 'File storage', /\b(s3_client|boto3\.client\(['"]s3|BlobServiceClient|storage\.Client|upload_file)\b/i],
  ['queue', 'A queue', /\b(sqs|servicebus|pubsub|rabbitmq|pika|celery|kafka)\b/i], ['workflow', 'A workflow engine', /\b(temporalio|stepfunctions|airflow|prefect|durable_?functions|langgraph|StateGraph)\b/i], ['ocr', 'A document reader', /\b(textract|documentintelligence|formrecognizer|documentai|pytesseract|pdfplumber|PyPDF2?|unstructured)\b/i],
  ['browser', 'A browser the code drives', /\b(playwright|puppeteer|selenium|browser[_-]use|computer_use|webdriver)\b/i], ['image', 'Pictures made by a model', /\b(images\.(generate|edit)|StableDiffusion\w*|diffusers|imagen|nova-canvas|gpt-image)\b/i], ['video', 'Film made by a model', /\b(nova-reel|sora-2|veo-\d)/i], ['trainer', 'A model you train further', /\b(LoraConfig|peft|SFTTrainer|fine_tuning\.jobs|create_model_customization_job|unsloth)\b/],
  ['tools', 'Tools shared over MCP', /\b(FastMCP|McpServer|mcp\.(server|client|types)|modelcontextprotocol|StdioServerParameters)\b/], ['tools', 'Other agents, reached over A2A', /\b(A2AClient|AgentCard|a2a\.(client|server|types)|A2AStarletteApplication)\b/], ['stt', 'Speech to text', /\b(whisper|transcribe|speech_to_text|SpeechRecognizer|deepgram)\b/i], ['tts', 'Text to speech', /\b(polly|text_to_speech|SpeechSynthesizer|elevenlabs)\b/i], ['tools', 'Tools the model can call', /\b(tools\s*=|function_call|tool_choice|@tool\b|bind_tools|mcp\.|FastMCP|tool_use)\b/], ['warehouse', 'A data warehouse', /\b(snowflake|bigquery|redshift|databricks|athena)\b/i],
  ['scorer', 'A trained prediction model', /\b(xgboost|lightgbm|sklearn|catboost|predict_proba|RandomForest|LogisticRegression)\b/i], ['trace', 'Traces', /\b(langfuse|opentelemetry|langsmith|phoenix\.|mlflow|traceloop)\b/i], ['evals', 'Tests for answers', /\b(ragas|deepeval|promptfoo|evaluate\(|eval_set|pytest)\b/i], ['app', 'A web service', /\b(FastAPI|Flask|express\(|streamlit|gradio|uvicorn|Django)\b/], ['sandbox', 'A code runner', /\b(e2b|code_interpreter|docker\.from_env)\b/], ['graph', 'A graph', /\b(neo4j|networkx|neptune|gremlin|cypher)\b/i],
]
const KEY = /(sk-[A-Za-z0-9_-]{16,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|ghp_[A-Za-z0-9]{30,}|xox[bp]-[A-Za-z0-9-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY)/
const hide = (s: string) => s.replace(new RegExp(KEY.source, 'g'), (m) => `${m.slice(0, 4)}…hidden`).replace(/((?:api_?key|secret|password|token)\s*=\s*['"])[^'"]{6,}(['"])/gi, '$1…hidden$2').trim().slice(0, 110)
const SMELLS: { title: string; why: string; fix: string; severity: Smell['severity']; r: RegExp; not?: RegExp }[] = [
  { title: 'A key is written in the code', why: 'Anyone who sees this file can use it, and it stays in the history for ever.', fix: 'Cancel this key today. Keep the new one in a vault.', severity: 'high', r: new RegExp(`${KEY.source}|(?:api_?key|secret|password|token)\\s*=\\s*['"][^'"\\s]{12,}['"]`, 'i'), not: /environ|getenv|process\.env|vault|secret_?manager|your[-_ ]|example|xxx|<.*>/i },
  { title: 'Text from a model is run as code', why: 'A clever message could run anything on this machine.', fix: 'Run it in a sealed sandbox with no network, or do not run it.', severity: 'high', r: /\b(eval|exec)\s*\(\s*(?!['"\s])/i },
  { title: 'A loop with no end', why: 'An agent that never finishes never stops spending.', fix: 'Give it a maximum number of steps, and a budget.', severity: 'high', r: /\bwhile\s*\(?\s*(True|true|1)\b/ },
  { title: 'A query is built by joining text', why: 'Whoever controls the text controls the query.', fix: 'Use parameters, and check what the query is allowed to touch.', severity: 'high', r: /\b(execute|query|read_sql)\w*\s*\(\s*(f['"]|['"].{0,300}['"]\s*(\+|%))/i },
  { title: 'Certificates are not checked', why: 'Someone in the middle could read everything.', fix: 'Turn the check back on.', severity: 'high', r: /verify\s*=\s*False|rejectUnauthorized\s*:\s*false/ },
  { title: 'Errors are thrown away', why: 'It will fail, and nobody will know why.', fix: 'Record the error, then decide what the person sees.', severity: 'medium', r: /except\s*(Exception)?\s*:\s*(pass|continue)?\s*$|catch\s*\([^)]{0,200}\)\s*\{\s*\}/ },
  { title: 'Prompts or answers are printed', why: 'Logs are copied to many places. Private text should not be in them.', fix: 'Send them to a trace store that hides personal details.', severity: 'low', r: /\b(print|console\.log|logger\.(info|debug))\s*\(.{0,300}(prompt|messages|response|completion|answer)/i },
  { title: 'A model name with no version', why: 'The vendor can change what it does overnight.', fix: 'Use the exact version you tested.', severity: 'low', r: /model\s*[=:]\s*['"][^'"]{0,120}latest['"]/i },
]
/** From the parts that were found: what kind of system it is, and what such a system usually has and this one does not. */
export function conclude(has: (k: Kind) => boolean, text: string): { pattern: string; missing: CodeReading['missing'] } {
  const pattern = has('browser') && has('model') ? 'browser' : has('image') || has('video') ? 'creative' : has('trainer') ? 'tuned' : has('stt') && !has('tts') ? 'notes' : has('stt') || has('tts') ? 'voice' : has('ocr') ? 'docs' : has('scorer') && !has('model') ? 'score' : has('warehouse') && has('model') ? 'sql' : has('graph') ? 'graph' : has('workflow') && has('tools') ? 'crew' : has('sandbox') && has('tools') ? 'code' : has('tools') ? 'agent' : has('scorer') ? 'score' : 'rag'
  const want: [Kind, string, string, boolean][] = [
    ['guard', 'Guardrails', 'Nothing checks what goes in or what comes out.', has('model')], ['trace', 'Traces', 'Nobody could tell why it gave an answer.', true], ['evals', 'Saved tests', 'A change could make it worse without anyone noticing.', true], ['modelgw', 'An AI gateway', 'Limits, budgets and fallbacks have no home.', has('model')], ['policy', 'A policy check', 'Only the prompt decides which actions are allowed.', has('tools')],
    ['identity', 'Sign-in', 'Everyone is treated as the same person.', !/\b(oauth|jwt|cognito|entra|msal|auth0|Depends\(.{0,200}user)/i.test(text)], ['approval', 'A person who approves', 'Actions go straight through.', has('tools')], ['secrets', 'A vault for keys', 'Keys live in the code or the settings.', !/secret_?manager|key_?vault|hashicorp|vault/i.test(text)],
  ]
  return { pattern, missing: want.filter(([k, , , need]) => need && !has(k)).map(([kind, name, why]) => ({ kind, name, why })) }
}
export function readCode(source: string): CodeReading {
  let text = source.slice(0, 2_000_000), cells = 0, language = 'Code'
  if (/^\s*\{/.test(text) && text.includes('"cells"')) {
    try {
      const nb = JSON.parse(source) as { cells?: { cell_type?: string; source?: string | string[] }[]; metadata?: { kernelspec?: { language?: string } } }
      const code = (nb.cells ?? []).filter((c) => c.cell_type === 'code'); cells = code.length
      text = code.map((c) => (Array.isArray(c.source) ? c.source.join('') : c.source ?? '')).join('\n\n'); language = 'Notebook'
    } catch { return { language: 'Notebook', lines: 0, cells: 0, pieces: [], smells: [], pattern: 'rag', missing: [], error: 'This looks like a notebook, but it could not be opened. Save it again and retry.' } }
  } else language = /\b(def |import \w+$|from \w+ import)/m.test(text) ? 'Python' : /\b(const |let |=>|require\()/.test(text) ? 'JavaScript or TypeScript' : /^[ \t]*(resource|module|provider)[ \t]+"/m.test(text) ? 'Terraform' : 'Code'
  const lines = text.split('\n'), pieces: Piece[] = [], smells: Smell[] = []
  lines.forEach((whole, i) => {
    // A line longer than this was made by a machine.
    const l = whole.slice(0, 2000)
    if (/^\s*(#|\/\/)/.test(l) && !KEY.test(l)) return
    for (const [kind, name, r] of PIECES) if (r.test(l) && !pieces.some((p) => p.name === name)) pieces.push({ kind, name, line: i + 1, text: hide(l) })
    for (const s of SMELLS) if (s.r.test(l) && !s.not?.test(l) && smells.filter((x) => x.title === s.title).length < 3) smells.push({ title: s.title, why: s.why, fix: s.fix, severity: s.severity, line: i + 1, text: hide(l) })
  })
  const has = (k: Kind) => pieces.some((p) => p.kind === k)
  const callAt = lines.findIndex((l) => PIECES[0]![2].test(l) && /\(/.test(l)) + 1
  if (has('model')) {
    if (!/timeout/i.test(text)) smells.push({ title: 'No time limit on model calls', why: 'One slow call can hold a server for minutes.', fix: 'Set a time limit, and decide what the person sees when it passes.', severity: 'medium', line: callAt, text: '' })
    if (!/max_(output_|completion_)?tokens|maxTokens|max_new_tokens/i.test(text)) smells.push({ title: 'No limit on the length of answers', why: 'Writing is the slow and expensive part.', fix: 'Set a maximum.', severity: 'medium', line: callAt, text: '' })
    if (!/retry|backoff|tenacity|max_retries/i.test(text)) smells.push({ title: 'Nothing happens when a call fails', why: 'Busy models turn calls away every day.', fix: 'Try again twice, with a growing pause.', severity: 'low', line: callAt, text: '' })
  }
  const { pattern, missing } = conclude(has, text)
  const rank = { high: 0, medium: 1, low: 2 }
  return { language, lines: lines.length, cells, pieces, smells: smells.sort((x, y) => rank[x.severity] - rank[y.severity] || x.line - y.line), pattern, missing: pieces.length ? missing : [] }
}

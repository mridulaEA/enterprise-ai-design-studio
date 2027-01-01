import type { Cap, Kind, Price, PriceLine, Product, Reserve, Scale, Target, Tier } from '../engine/types.ts'
import { aw, az, free, gc, guess, modelRows, modelSource, modelsReadOn } from './prices.ts'

/*
 * Words used in the formulas:
 *   calls    calls a month                 peak     calls a second at the busiest moment
 *   units    average units running         hours    hours in a month (730)
 *   in, cached, out   tokens in one model call      text   tokens in one checked message
 *   users    people a month                gb       data kept        kb      size of one call
 *   pages, minutes, chars, clip            per call
 *   gpuHours, trainM                       GPU hours, or millions of tokens, used for training in a month
 */
const all: Target[] = ['aws', 'azure', 'gcp', 'hybrid', 'neutral']
const q = {
  ecs: 'https://docs.aws.amazon.com/general/latest/gr/ecs-service.html',
  run: 'https://docs.cloud.google.com/run/quotas',
  textract: 'https://docs.aws.amazon.com/general/latest/gr/textract.html',
  transcribe: 'https://docs.aws.amazon.com/general/latest/gr/transcribe.html',
  bedrock: 'https://docs.aws.amazon.com/general/latest/gr/bedrock.html',
  ddb: 'https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ServiceQuotas.html',
  di: 'https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/service-limits',
  speech: 'https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-services-quotas-and-limits',
  cognito: 'https://docs.aws.amazon.com/cognito/latest/developerguide/quotas.html',
  docai: 'https://docs.cloud.google.com/document-ai/quotas',
}
const line = (what: string, qty: string, price: Price, freeQty?: number): PriceLine => ({ what, qty, price, ...(freeQty ? { free: freeQty } : {}) })
const product = (id: string, name: string, vendor: string, kind: Kind, targets: Target[], blurb: string, ms: string, price: PriceLine[], rest: Partial<Product> = {}): Product =>
  ({ id, name, vendor, kind, targets, blurb, ms, price, ...rest })

/* ----------------------------- Containers ------------------------------- */
const pools: Record<string, { name: string; vendor: string; targets: Target[]; blurb: string; price: PriceLine[]; scale: Omit<Scale, 'slots' | 'min'>; open?: boolean; onPrem?: boolean }> = {
  fargate: {
    name: 'ECS on Fargate', vendor: 'AWS', targets: ['aws'], blurb: 'Containers without servers to look after.',
    price: [line('vCPU', 'units*hours', aw('fargate_vcpu_h')), line('Memory', 'units*2*hours', aw('fargate_gb_h'))],
    scale: { unit: 'vCPU', max: 6, raise: [32, 64, 128, 256, 1024], delayS: 60, basis: 'vendor', source: q.ecs },
  },
  aca: {
    name: 'Container Apps', vendor: 'Azure', targets: ['azure'], blurb: 'Containers that grow with traffic.',
    price: [line('vCPU', 'units*hours*3600', az('aca_vcpu_s')), line('Memory', 'units*2*hours*3600', az('aca_gb_s'))],
    scale: { unit: 'vCPU', max: 100, raise: [500, 1000], delayS: 45, basis: 'assumption' },
  },
  run: {
    name: 'Cloud Run', vendor: 'Google Cloud', targets: ['gcp'], blurb: 'Containers that start in seconds and scale to zero.',
    price: [line('vCPU', 'units*hours*3600', gc('run_vcpu_s')), line('Memory', 'units*2*hours*3600', gc('run_gb_s'))],
    scale: { unit: 'instance', max: 100, raise: [1000], delayS: 20, basis: 'vendor', source: q.run },
  },
  k8s: {
    name: 'Kubernetes', vendor: 'Open source', targets: ['neutral'], blurb: 'The same containers on any cloud or your own servers.', open: true,
    price: [line('Server share', 'units*hours', az('d4_h', 1 / 4, 'vCPU-hour with 4 GB'))],
    scale: { unit: 'vCPU', max: 48, raise: [200, 800], delayS: 90, basis: 'assumption' },
  },
  dc: {
    name: 'Your own servers', vendor: 'Your data centre', targets: ['hybrid'], blurb: 'Servers you already run. Growing means buying more.', onPrem: true,
    price: [line('Server share', 'units*hours', guess(0.023, 'vCPU-hour, owned over four years'))],
    scale: { unit: 'vCPU', max: 64, raise: [128], delayS: 120, basis: 'assumption' },
  },
}
const contained = (kind: Kind, label: string, slots: number, min: number, ms: string, blurb: string): Product[] =>
  Object.entries(pools).map(([pool, p]) => ({
    id: `${kind}-${pool}`, name: `${label} on ${p.name}`, vendor: p.vendor, kind, targets: p.targets, blurb: `${blurb} ${p.blurb}`, ms, price: p.price,
    scale: { ...p.scale, slots, min }, cv: 0.5, ...(p.open ? { open: true } : {}), ...(p.onPrem ? { onPrem: true } : {}),
  }))

/* ------------------------------- Models --------------------------------- */
/** One month of one unit, and the best price for a longer promise. AWS lists reserved prices for earlier Claude models only: the same as paying by the token at full use, and a tenth less for three months. We assume the newest ones follow. */
const reserveOf = (id: string): Reserve | undefined => {
  const m = modelRows[id]!, r = m.reserve
  if (!r) return undefined
  const source = modelSource(r.source)!
  const block = (share: number): Price => ({ us: +((m.in * r.tpm * 60 * 730) / 1e6 * share).toPrecision(6), per: 'block-month', basis: 'assumption', source })
  const [month, long, longer] = m.vendor === 'Azure' ? [az('ptu_month'), az('ptu_year'), 'a year'] as const : m.vendor === 'Google Cloud' ? [gc('gsu_month'), gc('gsu_year'), 'a year'] as const : [block(1), block(0.9), 'three months'] as const
  return { unit: r.unit, tpm: r.tpm, out: r.out, cached: r.cached, min: r.min, step: r.step, month, long, longer, basis: m.vendor === 'AWS' ? 'assumption' : 'vendor', source }
}
const speed: Record<Tier, { ttft: number; tps: number }> = { small: { ttft: 380, tps: 170 }, medium: { ttft: 700, tps: 85 }, large: { ttft: 1100, tps: 60 } }
const row = (id: string, targets: Target[], extra: PriceLine[] = []): Product => {
  const m = modelRows[id]!, reserve = reserveOf(id)
  const price = (k: 'in' | 'cached' | 'out', what: string): PriceLine => line(what, `calls*${k}/1000000`, { us: m[k], per: 'million tokens', basis: 'vendor', source: modelSource(m.source)!, readOn: modelsReadOn })
  return {
    id, name: m.name, vendor: m.vendor, kind: 'model', targets, blurb: m.tuned ? 'A small model trained further on your own examples. It does one job very well, and is paid by the token.' : `${m.tier === 'small' ? 'Fast and cheap' : m.tier === 'medium' ? 'A balance of skill and cost' : 'The most capable and the slowest'}. Paid by the token.`,
    ms: 'ttft+out/tps*1000', cv: 0.45, price: [price('in', 'New input tokens'), price('cached', 'Repeated input tokens'), price('out', 'Output tokens'), ...extra],
    model: { tier: m.tier, ...(m.tuned ? { tuned: true } : {}), ...(reserve ? { reserve } : {}), tpm: m.tpm, ...(m.tpmSteps ? { tpmSteps: m.tpmSteps } : {}), ttftMs: speed[m.tier].ttft, tps: speed[m.tier].tps, global: true, limitBasis: m.limitBasis, ...(modelSource(m.limitSource) ? { limitSource: modelSource(m.limitSource)! } : {}) },
  }
}
const own = (id: string, name: string, tier: Tier, targets: Target[], vendor: string, hourly: Price, slots: number, tps: number, blurb: string, max: number, extra: Partial<Product> = {}): Product => ({
  id, name, vendor, kind: 'model', targets, blurb, ms: 'ttft+out/tps*1000', cv: 0.35, open: true,
  price: [line('GPU servers', 'units*hours', hourly)],
  scale: { unit: 'GPU server', slots, min: 2, max, raise: [max * 2, max * 4], delayS: 420, basis: 'assumption' },
  model: { tier, tpm: Infinity, ttftMs: tier === 'small' ? 220 : 480, tps, selfHosted: true, limitBasis: 'assumption' }, ...extra,
})

/* ------------------------------ Everything ------------------------------ */
const secs = (what: string, limit: number, basis: Cap['basis'], more: Partial<Cap> = {}): Cap => ({ what, unit: 'a second', use: 'peak', limit, basis, rejects: true, ...more })

export const products: Product[] = [
  product('channel-any', 'Your app or website', 'You', 'channel', all, 'Where people ask.', '0', []),

  product('edge-aws', 'AWS WAF and load balancer', 'AWS', 'edge', ['aws'], 'Blocks attacks and spreads requests.', '6', [line('Firewall', '1', aw('waf_acl')), line('Firewall rules', '8', aw('waf_rule')), line('Firewall requests', 'calls', aw('waf_req')), line('Load balancer', 'hours', aw('alb_h')), line('Load balancer use', 'max(1,peak/25)*hours', aw('alb_lcu_h'))]),
  product('edge-azure', 'Azure Front Door with firewall', 'Azure', 'edge', ['azure'], 'Blocks attacks at the edge and sends people to the nearest region.', '8', [line('Base fee', '1', guess(35, 'month')), line('Requests', 'calls/10000', guess(0.009, '10,000 requests'))]),
  product('edge-gcp', 'Cloud Armor and load balancing', 'Google Cloud', 'edge', ['gcp'], 'Blocks attacks and balances traffic across the world.', '6', [line('Policy', '1', gc('waf_policy')), line('Requests', 'calls', gc('waf_req')), line('Load balancer', 'hours', guess(0.025, 'hour'))]),
  product('edge-open', 'Ingress with a web firewall', 'Open source', 'edge', ['neutral', 'hybrid'], 'An open-source gateway and rule set you run yourself.', '7', [line('Server share', '2*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true }),

  product('id-staff', 'Company sign-in', 'Already in place', 'identity', all, 'The sign-in your staff already use. Brings their groups with it.', '12', [line('Licences', '0', free)]),
  product('id-customer', 'Customer sign-in', 'Already in place', 'identity', all, 'The sign-in your website or app already has. The assistant takes each person’s identity from it, so it adds nothing to the bill.', '14', [line('Licences', '0', free)]),
  product('id-cognito', 'Amazon Cognito', 'AWS', 'identity', ['aws', 'hybrid'], 'A new sign-in for customers. Paid by the person, so count only people who really sign in.', '18', [line('People signing in', 'users', aw('cognito_mau'), 10000)], { caps: [secs('Sign-ins', 120, 'vendor', { use: 'peak*0.2', source: q.cognito, raise: [400, 1000] })] }),
  product('id-entra', 'Entra External ID', 'Azure', 'identity', ['azure'], 'A new sign-in for customers and partners. Paid by the person.', '18', [line('People signing in', 'users', guess(0.01625, 'monthly user'), 50000)]),
  product('id-gcp', 'Identity Platform', 'Google Cloud', 'identity', ['gcp'], 'A new sign-in for customers. Paid by the person.', '18', [line('People signing in', 'users', gc('mau'), 50000)]),
  product('id-open', 'Open-source sign-in server', 'Open source', 'identity', ['neutral', 'hybrid'], 'Runs on your own cluster, with no fee per person.', '16', [line('Server share', '4*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true }),

  ...contained('app', 'Application', 40, 2, '18', 'Runs your own code.'),
  ...contained('modelgw', 'AI gateway', 120, 2, '9', 'One door to every model: keys, budgets, retries and routing.'),
  product('modelgw-apim', 'API Management as AI gateway', 'Azure', 'modelgw', ['azure'], 'Managed gateway with token limits for each team.', '14', [line('Gateway units', '2*hours', az('apim_std_h'))]),
  ...contained('worker', 'Workers', 8, 1, '120', 'Takes jobs from the queue.'),
  ...contained('tools', 'MCP tool server', 60, 2, '35', 'The only way an agent can reach your systems. It speaks MCP, so any agent can find and use its tools. Each tool has an owner, a limit and a log.'),
  product('tools-agentcore', 'AgentCore Gateway', 'AWS', 'tools', ['aws'], 'A managed MCP server. It turns your existing APIs into tools, and you pay by the call.', '30', [line('Tool calls', 'calls', aw('tool_call'))], { caps: [secs('Tool calls', 200, 'assumption', { raise: [1000, 5000] })] }),
  product('tools-apim', 'API Management as MCP server', 'Azure', 'tools', ['azure'], 'Publishes the APIs you already manage as MCP tools, with the same limits and keys.', '20', [line('Gateway units', '2*hours', az('apim_std_h'))]),

  row('bedrock-haiku-5-5', ['aws', 'hybrid']), row('bedrock-sonnet-5-6', ['aws', 'hybrid']), row('bedrock-opus-5-6', ['aws', 'hybrid']),
  row('azure-luna', ['azure', 'hybrid']), row('azure-terra', ['azure', 'hybrid']), row('azure-sol', ['azure', 'hybrid']),
  row('gemini-3-5-flash-lite', ['gcp', 'hybrid']), row('gemini-3-8-flash', ['gcp', 'hybrid']), row('gemini-4-carbon', ['gcp', 'hybrid']),
  row('anthropic-haiku-5-5', ['neutral']), row('anthropic-sonnet-5-6', ['neutral']), row('anthropic-opus-5-6', ['neutral']),
  row('openai-luna', ['neutral']), row('openai-terra', ['neutral']), row('openai-sol', ['neutral']),
  own('own-small-aws', 'Open 8B-class model on your GPUs', 'small', ['aws'], 'Open weights on AWS', aw('endpoint_gpu_h'), 64, 75, 'Four mid-size GPUs in each server. You pay by the hour, busy or not.', 6),
  own('own-small-azure', 'Open 8B-class model on your GPUs', 'small', ['azure'], 'Open weights on Azure', az('a100_h'), 64, 80, 'One large GPU in each server. You pay by the hour, busy or not.', 6),
  own('own-small-gcp', 'Open 8B-class model on your GPUs', 'small', ['gcp', 'neutral'], 'Open weights', az('a100_h', 1, 'VM-hour, one A100 (Azure list price as a reference)'), 64, 80, 'One large GPU in each server. You pay by the hour, busy or not.', 6),
  own('own-medium-aws', 'Open 70B-class model on your GPUs', 'medium', ['aws'], 'Open weights on AWS', aw('endpoint_h100_h'), 220, 48, 'Eight top-end GPUs in each server. A large fixed bill that suits steady, heavy use.', 2),
  own('own-medium-azure', 'Open 70B-class model on your GPUs', 'medium', ['azure'], 'Open weights on Azure', az('h100x8_h'), 220, 48, 'Eight top-end GPUs in each server. A large fixed bill that suits steady, heavy use.', 2),
  own('own-medium-gcp', 'Open 70B-class model on your GPUs', 'medium', ['gcp'], 'Open weights on Google Cloud', gc('h100x8_h'), 220, 48, 'Eight top-end GPUs in each server. A large fixed bill that suits steady, heavy use.', 2),
  own('own-medium-open', 'Open 70B-class model on your GPUs', 'medium', ['neutral'], 'Open weights', az('h100x8_h', 1, 'VM-hour, eight H100s (Azure list price as a reference)'), 220, 48, 'Eight top-end GPUs in each server.', 2),
  own('own-large-aws', 'Open frontier-class model on B200 GPUs', 'large', ['aws'], 'Open weights on AWS', aw('endpoint_b200_h'), 340, 52, 'Eight of the newest GPUs in each server, for the largest open models. The biggest fixed bill there is.', 2),
  own('own-large-azure', 'Open frontier-class model on GB200 GPUs', 'large', ['azure'], 'Open weights on Azure', az('gb200_h'), 190, 52, 'Four of the newest GPUs in each server, for the largest open models. The biggest fixed bill there is.', 3),
  own('own-large-gcp', 'Open frontier-class model on B200 GPUs', 'large', ['gcp'], 'Open weights on Google Cloud', gc('b200x8_year_h'), 340, 52, 'Eight of the newest GPUs in each server, for the largest open models. This price needs a one-year commitment.', 2),
  own('own-large-open', 'Open frontier-class model on GB200 GPUs', 'large', ['neutral'], 'Open weights', az('gb200_h', 1, 'VM-hour, four GB200s (Azure list price as a reference)'), 190, 52, 'Four of the newest GPUs in each server, for the largest open models.', 3),
  row('tuned-aws', ['aws']), row('tuned-azure', ['azure'], [line('Hosting', 'hours', az('tuned_host_h'))]), row('tuned-gcp', ['gcp']),
  own('own-small-dc', 'Open 8B-class model in your data centre', 'small', ['hybrid'], 'Your data centre', guess(1.6, 'server-hour, owned over four years'), 64, 75, 'Nothing leaves your building. Growing means buying more servers.', 4, { onPrem: true }),
  own('own-medium-dc', 'Open 70B-class model in your data centre', 'medium', ['hybrid'], 'Your data centre', guess(14, 'server-hour, owned over four years'), 220, 48, 'Nothing leaves your building. Growing means buying more servers.', 2, { onPrem: true }),
  own('own-large-dc', 'Open frontier-class model in your data centre', 'large', ['hybrid'], 'Your data centre', guess(24, 'server-hour, owned over four years'), 340, 52, 'Eight of the newest GPUs in each server. Nothing leaves your building.', 2, { onPrem: true }),

  product('embed-aws', 'Titan Text Embeddings V2', 'AWS', 'embed', ['aws', 'hybrid'], 'Turns text into numbers so it can be searched by meaning.', '45', [line('Tokens', 'calls*text/1000', aw('embed_1k'))]),
  product('embed-azure', 'text-embedding-3-small', 'Azure', 'embed', ['azure', 'neutral'], 'Turns text into numbers so it can be searched by meaning.', '45', [line('Tokens', 'calls*text/1000', az('embed_1k'))]),
  product('embed-gcp', 'Gemini Embedding', 'Google Cloud', 'embed', ['gcp'], 'Turns text into numbers so it can be searched by meaning.', '45', [line('Tokens', 'calls*text/1000000', { us: 0.15, per: 'million tokens', basis: 'vendor', source: modelSource('google')!, readOn: modelsReadOn })]),

  product('rerank-aws', 'Cohere Rerank 3.5 on Bedrock', 'AWS', 'rerank', ['aws', 'hybrid'], 'Re-orders search results so the best come first.', '130', [line('Searches', 'calls', aw('rerank'))], { caps: [{ what: 'Rerank calls', unit: 'a minute', use: 'peak*60', limit: 250, basis: 'vendor', source: q.bedrock, rejects: true }] }),
  product('rerank-azure', 'AI Search semantic ranker', 'Azure', 'rerank', ['azure'], 'Re-orders search results so the best come first.', '110', [line('Queries', 'calls', az('search_rank'))]),
  product('rerank-gcp', 'Vertex AI ranking', 'Google Cloud', 'rerank', ['gcp'], 'Re-orders search results so the best come first.', '110', [line('Queries', 'calls/1000', guess(1, '1,000 queries'))]),
  ...contained('rerank', 'Open reranker', 4, 2, '140', 'A small open model that re-orders results, with no outside rate limit.'),

  product('vector-aoss', 'OpenSearch Serverless', 'AWS', 'vector', ['aws'], 'Fast search by meaning and by word. Has a monthly floor.', '45', [line('Capacity units', 'max(2,units)*hours', aw('aoss_ocu_h')), line('Storage', 'gb', guess(0.024, 'GB-month'))], { scale: { unit: 'OCU', slots: 2, min: 2, max: 10, raise: [50, 200], delayS: 120, basis: 'assumption' } }),
  product('vector-s3', 'S3 Vectors', 'AWS', 'vector', ['aws'], 'Cheap search for large, quiet collections. Slower.', '170', [line('Queries', 'calls', aw('s3v_query')), line('Storage', 'gb', aw('s3v_gb'))], { caps: [secs('Vector queries', 300, 'assumption')] }),
  product('vector-azure', 'Azure AI Search S1', 'Azure', 'vector', ['azure'], 'Search by meaning and by word, with per-document permissions.', '45', [line('Search units', 'max(2,units)*hours', az('search_s1_h'))], { scale: { unit: 'replica', slots: 2, min: 2, max: 12, raise: [36], delayS: 600, basis: 'assumption' } }),
  product('vector-gcp', 'Vertex AI Vector Search', 'Google Cloud', 'vector', ['gcp'], 'Very fast search for very large collections.', '22', [line('Serving nodes', 'max(2,units)*hours', gc('node_h'))], { scale: { unit: 'node', slots: 10, min: 2, max: 10, raise: [50], delayS: 300, basis: 'assumption' } }),
  product('vector-open', 'Open vector database', 'Open source', 'vector', ['neutral'], 'Runs on your cluster and moves with you.', '30', [line('Server share', 'max(3,units)*4*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true, scale: { unit: 'node', slots: 6, min: 3, max: 9, raise: [30], delayS: 300, basis: 'assumption' } }),
  product('vector-dc', 'Vector database in your data centre', 'Your data centre', 'vector', ['hybrid'], 'Your documents never leave your building.', '32', [line('Server share', 'max(3,units)*8*hours', guess(0.023, 'vCPU-hour, owned'))], { open: true, onPrem: true, scale: { unit: 'node', slots: 6, min: 3, max: 6, raise: [12], delayS: 3600, basis: 'assumption' } }),

  product('guard-aws', 'Bedrock Guardrails', 'AWS', 'guard', ['aws', 'hybrid'], 'Checks messages and answers for attacks, personal data and made-up claims.', '95', [line('Content and attack check', 'calls*ceil(text/250)', aw('guard_content')), line('Personal data check', 'calls*ceil(text/250)', aw('guard_pii'))], { caps: [{ what: 'Text checks', unit: 'text units a second', use: 'peak*ceil(text/250)', limit: 200, eu: 50, raise: [500, 1000], basis: 'vendor', source: q.bedrock, rejects: true }] }),
  product('guard-azure', 'Azure AI Content Safety', 'Azure', 'guard', ['azure'], 'Checks for attacks, harmful text and claims the sources do not support.', '85', [line('Text checks', 'calls*ceil(text/250)', az('safety_text'))], { caps: [secs('Text checks', 100, 'assumption', { raise: [400, 1000] })] }),
  product('guard-gcp', 'Model Armor', 'Google Cloud', 'guard', ['gcp'], 'Screens prompts and answers for attacks and sensitive data.', '80', [line('Tokens checked', 'calls*text/1000000', gc('armor_tok'), 2)], { caps: [secs('Text checks', 20, 'assumption', { raise: [100, 500] })] }),
  ...contained('guard', 'Open guard model', 6, 2, '110', 'An open safety model and rule set that you tune yourself.'),

  product('cache-aws', 'ElastiCache for Valkey', 'AWS', 'cache', ['aws', 'hybrid'], 'Remembers recent answers, sessions and limits.', '2', [line('Nodes', '2*hours', aw('valkey_h'))]),
  product('cache-azure', 'Azure Managed Redis B5', 'Azure', 'cache', ['azure'], 'Remembers recent answers, sessions and limits.', '2', [line('Instances', '2*hours', az('redis_b5_h'))]),
  product('cache-gcp', 'Memorystore for Redis', 'Google Cloud', 'cache', ['gcp'], 'Remembers recent answers, sessions and limits.', '2', [line('Memory', '6*hours', gc('mem_gb_h'))]),
  product('cache-open', 'Valkey on your cluster', 'Open source', 'cache', ['neutral'], 'Remembers recent answers, sessions and limits.', '2', [line('Server share', '4*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true }),

  product('db-ddb', 'DynamoDB', 'AWS', 'db', ['aws'], 'Keeps records and history. Grows without planning.', '7', [line('Writes', 'calls*0.5*ceil(kb)', aw('ddb_write')), line('Reads', 'calls*0.5*ceil(kb/4)', aw('ddb_read')), line('Storage', 'gb', aw('ddb_gb'), 25)], { caps: [secs('Table throughput', 40000, 'vendor', { use: 'peak*ceil(kb)', source: q.ddb, raise: [100000] })] }),
  product('db-rds', 'RDS for PostgreSQL', 'AWS', 'db', ['aws'], 'A familiar SQL database with a standby.', '6', [line('Instances', '2*hours', aw('pg_h')), line('Storage', 'gb*2', guess(0.115, 'GB-month'))]),
  product('db-cosmos', 'Cosmos DB serverless', 'Azure', 'db', ['azure'], 'Keeps records and history. Paid by use.', '8', [line('Request units', 'calls*ceil(kb)*5/1000000', az('cosmos_ru_m')), line('Storage', 'gb', az('cosmos_gb'))], { caps: [secs('Request units', 20000, 'assumption', { use: 'peak*ceil(kb)*5' })] }),
  product('db-azpg', 'Azure PostgreSQL Flexible Server', 'Azure', 'db', ['azure'], 'A familiar SQL database with a standby.', '6', [line('vCores', '4*hours', az('pg_vcore_h')), line('Storage', 'gb*2', guess(0.115, 'GB-month'))]),
  product('db-fs', 'Firestore', 'Google Cloud', 'db', ['gcp'], 'Keeps records and history. Paid by use.', '9', [line('Writes', 'calls*0.5', gc('fs_write')), line('Reads', 'calls*0.5', gc('fs_read')), line('Storage', 'gb', guess(0.15, 'GB-month'))]),
  product('db-sql', 'Cloud SQL for PostgreSQL', 'Google Cloud', 'db', ['gcp'], 'A familiar SQL database with a standby.', '6', [line('vCPU', '4*hours', gc('sql_vcpu_h')), line('Memory', '16*hours', gc('sql_gb_h')), line('Storage', 'gb*2', guess(0.17, 'GB-month'))]),
  product('db-open', 'PostgreSQL on your cluster', 'Open source', 'db', ['neutral'], 'The same database anywhere. You run the backups.', '6', [line('Server share', '8*hours', az('d4_h', 1 / 4, 'vCPU-hour')), line('Storage', 'gb*2', guess(0.1, 'GB-month'))], { open: true }),
  product('db-dc', 'PostgreSQL in your data centre', 'Your data centre', 'db', ['hybrid'], 'Records stay on your own servers.', '6', [line('Server share', '12*hours', guess(0.023, 'vCPU-hour, owned')), line('Storage', 'gb*2', guess(0.04, 'GB-month, owned'))], { open: true, onPrem: true }),

  product('files-aws', 'Amazon S3', 'AWS', 'files', ['aws'], 'Keeps files, recordings and models.', '35', [line('Storage', 'gb', aw('s3_gb')), line('Writes', 'calls', aw('s3_put'))]),
  product('files-azure', 'Azure Blob Storage', 'Azure', 'files', ['azure'], 'Keeps files, recordings and models.', '35', [line('Storage', 'gb', az('blob_gb')), line('Writes', 'calls', az('blob_write'))]),
  product('files-gcp', 'Cloud Storage', 'Google Cloud', 'files', ['gcp'], 'Keeps files, recordings and models.', '35', [line('Storage', 'gb', guess(0.02, 'GB-month')), line('Writes', 'calls', guess(0.000005, 'request'))]),
  product('files-open', 'Open object store', 'Open source', 'files', ['neutral'], 'Keeps files on any cloud or your own disks.', '30', [line('Storage', 'gb*1.5', guess(0.05, 'GB-month of disk')), line('Server share', '4*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true }),
  product('files-dc', 'Storage in your data centre', 'Your data centre', 'files', ['hybrid'], 'Files stay in your building.', '28', [line('Storage', 'gb*1.5', guess(0.02, 'GB-month, owned'))], { onPrem: true }),

  product('queue-aws', 'Amazon SQS', 'AWS', 'queue', ['aws', 'hybrid'], 'Holds work safely until someone can do it.', '9', [line('Requests', 'calls*3', aw('sqs_req'), 1000000)]),
  product('queue-azure', 'Azure Service Bus', 'Azure', 'queue', ['azure'], 'Holds work safely until someone can do it.', '9', [line('Base fee', '1', az('sb_base_mo')), line('Operations', 'calls*3', az('sb_op'), 13000000)]),
  product('queue-gcp', 'Pub/Sub', 'Google Cloud', 'queue', ['gcp'], 'Holds work safely until someone can do it.', '12', [line('Data moved', 'calls*max(1,kb)*2/1000000', gc('ps_gb'), 10)]),
  product('queue-open', 'Open message broker', 'Open source', 'queue', ['neutral'], 'Holds work on your own cluster.', '6', [line('Server share', '6*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true }),

  product('workflow-aws', 'AWS Step Functions', 'AWS', 'workflow', ['aws', 'hybrid'], 'Remembers how far each job has got, so a crash never starts it again.', '30', [line('Steps', 'calls*3', aw('sfn_step'), 4000)]),
  product('workflow-azure', 'Azure Logic Apps', 'Azure', 'workflow', ['azure'], 'Remembers how far each job has got.', '35', [line('Steps', 'calls*3', az('logic_action'))]),
  product('workflow-gcp', 'Google Workflows', 'Google Cloud', 'workflow', ['gcp'], 'Remembers how far each job has got.', '35', [line('Steps', 'calls*3', gc('wf_step'), 5000)]),
  product('workflow-open', 'Open durable workflow engine', 'Open source', 'workflow', ['neutral'], 'Remembers every step, even for jobs that take weeks.', '25', [line('Server share', '12*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true }),

  product('ocr-aws', 'Amazon Textract forms', 'AWS', 'ocr', ['aws', 'hybrid'], 'Reads scanned pages, forms and tables.', 'pages*1100', [line('Pages', 'calls*pages', aw('textract_forms'))], { cv: 0.4, caps: [{ what: 'Pages read', unit: 'pages a second', use: 'peak*pages', limit: 10, eu: 1, raise: [25, 50], basis: 'vendor', source: q.textract, rejects: true }] }),
  product('ocr-aws-read', 'Amazon Textract text only', 'AWS', 'ocr', ['aws'], 'Reads plain text. Far cheaper when you do not need the form fields.', 'pages*700', [line('Pages', 'calls*pages', aw('textract_read'))], { mode: 'plain text', cv: 0.4, caps: [{ what: 'Pages read', unit: 'pages a second', use: 'peak*pages', limit: 25, eu: 1, raise: [50, 100], basis: 'vendor', source: q.textract, rejects: true }] }),
  product('ocr-azure', 'Azure Document Intelligence', 'Azure', 'ocr', ['azure'], 'Reads scanned pages, forms and tables.', 'pages*1000', [line('Pages', 'calls*pages', az('di_custom'))], { cv: 0.4, caps: [{ what: 'Documents read', unit: 'a second', use: 'peak', limit: 15, raise: [50, 100], basis: 'vendor', source: q.di, rejects: true }] }),
  product('ocr-azure-read', 'Azure Document Intelligence, text only', 'Azure', 'ocr', ['azure'], 'Reads plain text. Far cheaper when you do not need the form fields.', 'pages*600', [line('Pages', 'calls*pages', az('di_read'))], { mode: 'plain text', cv: 0.4, caps: [{ what: 'Documents read', unit: 'a second', use: 'peak', limit: 15, raise: [50, 100], basis: 'vendor', source: q.di, rejects: true }] }),
  product('ocr-gcp-read', 'Google Document AI, text only', 'Google Cloud', 'ocr', ['gcp'], 'Reads plain text. Far cheaper when you do not need the form fields.', 'pages*600', [line('Pages', 'calls*pages', gc('doc_read'))], { mode: 'plain text', cv: 0.4, caps: [{ what: 'Documents read', unit: 'a minute', use: 'peak*60', limit: 120, raise: [600, 1800], basis: 'vendor', source: q.docai, rejects: true }] }),
  product('ocr-gcp', 'Google Document AI', 'Google Cloud', 'ocr', ['gcp'], 'Reads scanned pages, forms and tables.', 'pages*1000', [line('Pages', 'calls*pages', gc('doc_form'))], { cv: 0.4, caps: [{ what: 'Documents read', unit: 'a minute', use: 'peak*60', limit: 120, raise: [600, 1800], basis: 'vendor', source: q.docai, rejects: true }] }),
  ...contained('ocr', 'Open document reader', 2, 2, 'pages*1400', 'Open models that read pages on your own servers.'),

  product('stt-aws', 'Amazon Transcribe', 'AWS', 'stt', ['aws', 'hybrid'], 'Turns speech into text as people talk.', '260', [line('Audio', 'calls*minutes*60', aw('stt_stream_s'))], { caps: [{ what: 'Live audio streams', unit: 'at once', use: 'peak*minutes*60', limit: 25, raise: [100, 600], basis: 'vendor', source: q.transcribe, rejects: true }] }),
  product('stt-azure', 'Azure Speech to text', 'Azure', 'stt', ['azure'], 'Turns speech into text as people talk.', '220', [line('Audio', 'calls*minutes/60', az('stt_h'))], { caps: [{ what: 'Live audio streams', unit: 'at once', use: 'peak*minutes*60', limit: 100, raise: [300, 1000], basis: 'vendor', source: q.speech, rejects: true }] }),
  product('stt-gcp', 'Google Speech-to-Text', 'Google Cloud', 'stt', ['gcp'], 'Turns speech into text as people talk.', '240', [line('Audio', 'calls*minutes', gc('stt_min'))], { caps: [{ what: 'Live audio streams', unit: 'at once', use: 'peak*minutes*60', limit: 300, raise: [1000], basis: 'assumption', rejects: true }] }),
  product('stt-open', 'Open speech model', 'Open source', 'stt', ['neutral'], 'Turns speech into text on your own GPUs.', '300', [line('GPU servers', 'max(1,units)*hours', az('a100_h', 1, 'VM-hour, one A100'))], { open: true, scale: { unit: 'GPU server', slots: 60, min: 1, max: 6, raise: [20], delayS: 400, basis: 'assumption' } }),
  product('stt-aws-batch', 'Amazon Transcribe for recordings', 'AWS', 'stt', ['aws', 'hybrid'], 'Turns a whole recording into text, with a name for each speaker. Nobody has to be listening.', 'minutes*6000+15000', [line('Audio', 'calls*minutes*60', aw('stt_batch_s'))], { mode: 'recordings', cv: 0.35, caps: [{ what: 'Recordings in progress', unit: 'at once', use: 'peak*(minutes*6+15)', limit: 250, raise: [500, 1000], basis: 'vendor', source: q.transcribe, rejects: true }] }),
  product('stt-azure-batch', 'Azure Speech for recordings', 'Azure', 'stt', ['azure'], 'Turns a whole recording into text, with a name for each speaker. Far cheaper than live speech.', 'minutes*7000+20000', [line('Audio', 'calls*minutes/60', az('stt_batch_h'))], { mode: 'recordings', cv: 0.4, caps: [{ what: 'Recordings in progress', unit: 'at once', use: 'peak*(minutes*7+20)', limit: 300, raise: [1000], basis: 'assumption', rejects: true }] }),
  product('stt-gcp-batch', 'Google Speech-to-Text for recordings', 'Google Cloud', 'stt', ['gcp'], 'Turns a whole recording into text, with a name for each speaker.', 'minutes*6500+15000', [line('Audio', 'calls*minutes', gc('stt_min'))], { mode: 'recordings', cv: 0.4, caps: [{ what: 'Recordings in progress', unit: 'at once', use: 'peak*(minutes*6.5+15)', limit: 300, raise: [1000], basis: 'assumption', rejects: true }] }),
  product('stt-gcp-slow', 'Google Speech-to-Text, when there is room', 'Google Cloud', 'stt', ['gcp'], 'The same quality at a fifth of the price, if you can wait. Google finishes it when it has spare room, which can take hours.', 'minutes*90000+600000', [line('Audio', 'calls*minutes', gc('stt_batch_min'))], { mode: 'recordings', cv: 0.9 }),
  product('stt-open-batch', 'Open speech model for recordings', 'Open source', 'stt', ['neutral', 'hybrid'], 'Turns recordings into text on your own GPUs, so the audio never leaves.', 'minutes*3000+4000', [line('GPU servers', 'max(1,units)*hours', az('a100_h', 1, 'VM-hour, one A100'))], { mode: 'recordings', open: true, cv: 0.35, scale: { unit: 'GPU server', slots: 8, min: 1, max: 6, raise: [20], delayS: 400, basis: 'assumption' } }),
  product('tts-aws', 'Amazon Polly', 'AWS', 'tts', ['aws', 'hybrid'], 'Reads answers aloud.', '170', [line('Characters', 'calls*chars', aw('tts_char'))], { caps: [secs('Voice requests', 8, 'assumption', { raise: [40, 100] })] }),
  product('tts-azure', 'Azure neural voices', 'Azure', 'tts', ['azure'], 'Reads answers aloud.', '160', [line('Characters', 'calls*chars', az('tts_char'))], { caps: [secs('Voice requests', 200, 'vendor', { source: q.speech })] }),
  product('tts-gcp', 'Google Text-to-Speech', 'Google Cloud', 'tts', ['gcp'], 'Reads answers aloud.', '170', [line('Characters', 'calls*chars', gc('tts_char'), 1000000)], { caps: [secs('Voice requests', 16, 'assumption', { raise: [60] })] }),
  product('tts-open', 'Open voice model', 'Open source', 'tts', ['neutral'], 'Reads answers aloud from your own GPUs.', '210', [line('GPU servers', 'max(1,units)*hours', az('a100_h', 1, 'VM-hour, one A100'))], { open: true, scale: { unit: 'GPU server', slots: 40, min: 1, max: 6, raise: [20], delayS: 400, basis: 'assumption' } }),

  product('policy-any', 'Policy engine', 'Open source', 'policy', all, 'Asks one question before every action: may this person, through this agent, do this now? The rules live outside the prompt.', '5', [line('Server share', '2*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true }),
  product('approval-any', 'Your reviewers', 'Your team', 'approval', all, 'A person who sees the proposed action, the reason and the evidence, then decides.', 'reviewMin*60000', [line('Reviewer time', 'calls*reviewMin/60', guess(48, 'hour of staff time'))], { caps: [{ what: 'Reviewer hours', unit: 'hours a day', use: 'calls/days*reviewMin/60', limit: 13, raise: [26, 65, 260], basis: 'assumption' }] }),

  product('policy-agentcore', 'AgentCore Policy', 'AWS', 'policy', ['aws'], 'The same question before every action, asked of a managed service and paid by the check.', '9', [line('Checks', 'calls', aw('policy_call'))]),

  product('browser-aws', 'AgentCore browser', 'AWS', 'browser', ['aws'], 'A clean, sealed browser for each job. It remembers nothing, and it can only open the sites you list.', '1800', [line('Processor while it works', 'units*0.4*hours', aw('browser_vcpu_h')), line('Memory while it is open', 'units*2*hours', aw('browser_gb_h'))], { cv: 0.7, scale: { unit: 'browser', slots: 1, min: 1, max: 100, raise: [500, 1000], delayS: 5, basis: 'assumption' } }),
  product('browser-azure', 'Playwright Workspaces browser', 'Azure', 'browser', ['azure'], 'A clean, sealed browser for each job, paid by the minute it is open.', '1900', [line('Browser minutes', 'units*hours*60', az('browser_min'))], { cv: 0.7, scale: { unit: 'browser', slots: 1, min: 1, max: 50, raise: [200, 1000], delayS: 8, basis: 'assumption' } }),
  product('browser-gcp', 'Browser in Cloud Run', 'Google Cloud', 'browser', ['gcp'], 'A clean, sealed browser for each job, in a container that is thrown away afterwards.', '2000', [line('vCPU', 'units*hours*3600', gc('run_vcpu_s')), line('Memory', 'units*2*hours*3600', gc('run_gb_s'))], { cv: 0.7, scale: { unit: 'browser', slots: 1, min: 1, max: 100, raise: [1000], delayS: 10, basis: 'vendor', source: q.run } }),
  product('browser-open', 'Browser in a microVM', 'Open source', 'browser', ['neutral', 'hybrid'], 'A clean, sealed browser for each job, in a tiny virtual machine on your own cluster.', '1900', [line('Server share', 'units*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true, cv: 0.7, scale: { unit: 'browser', slots: 1, min: 2, max: 60, raise: [300], delayS: 15, basis: 'assumption' } }),

  product('image-aws', 'Amazon Nova Canvas', 'AWS', 'image', ['aws', 'hybrid'], 'Draws a picture from a description, or changes one you have. Paid by the picture, kept or not.', '7000', [line('Pictures', 'calls', aw('image'))], { cv: 0.4, caps: [{ what: 'Pictures asked for', unit: 'a minute', use: 'peak*60', limit: 150, raise: [300, 1000], basis: 'assumption', rejects: true }] }),
  product('image-azure', 'GPT Image 2.6', 'Azure', 'image', ['azure'], 'Draws a picture from a description, or changes one you have. We count about 1,100 tokens for a medium picture.', '13000', [line('Picture tokens', 'calls*1100/1000000', az('image_out_m'))], { cv: 0.4, caps: [{ what: 'Pictures asked for', unit: 'a minute', use: 'peak*60', limit: 120, raise: [300, 1000], basis: 'assumption', rejects: true }] }),
  product('image-gcp', 'Imagen 4', 'Google Cloud', 'image', ['gcp'], 'Draws a picture from a description, or changes one you have. Paid by the picture, kept or not.', '6000', [line('Pictures', 'calls', gc('image'))], { cv: 0.4, caps: [{ what: 'Pictures asked for', unit: 'a minute', use: 'peak*60', limit: 75, raise: [300, 1000], basis: 'assumption', rejects: true }] }),
  product('image-open', 'Open picture model', 'Open source', 'image', ['neutral'], 'Draws pictures on your own GPUs. A fixed bill, and nobody else sees the brief.', '9000', [line('GPU servers', 'max(1,units)*hours', az('a100_h', 1, 'VM-hour, one A100'))], { open: true, cv: 0.3, scale: { unit: 'GPU server', slots: 2, min: 1, max: 8, raise: [30], delayS: 400, basis: 'assumption' } }),
  product('video-aws', 'Amazon Nova Reel', 'AWS', 'video', ['aws', 'hybrid'], 'Makes a short clip from a description or a picture. Paid by the second of film.', 'clip*14000', [line('Seconds of film', 'calls*clip', aw('video_s'))], { cv: 0.4, caps: [{ what: 'Clips in progress', unit: 'at once', use: 'peak*clip*14', limit: 10, raise: [30, 100], basis: 'assumption', rejects: true }] }),
  product('video-azure', 'Sora 2', 'Azure', 'video', ['azure'], 'Makes a short clip with sound from a description or a picture. Paid by the second of film.', 'clip*12000', [line('Seconds of film', 'calls*clip', az('video_s'))], { cv: 0.4, caps: [{ what: 'Clips in progress', unit: 'at once', use: 'peak*clip*12', limit: 10, raise: [30, 100], basis: 'assumption', rejects: true }] }),
  product('video-gcp', 'Veo 3.1 Fast', 'Google Cloud', 'video', ['gcp'], 'Makes a short clip from a description or a picture. Paid by the second of film.', 'clip*9000', [line('Seconds of film', 'calls*clip', gc('video_s'))], { cv: 0.4, caps: [{ what: 'Clips in progress', unit: 'at once', use: 'peak*clip*9', limit: 10, raise: [30, 100], basis: 'assumption', rejects: true }] }),
  product('video-open', 'Open video model', 'Open source', 'video', ['neutral'], 'Makes short clips on your own GPUs. Slower, with a fixed bill.', 'clip*26000', [line('GPU servers', 'max(1,units)*hours', az('a100_h', 1, 'VM-hour, one A100'))], { open: true, cv: 0.3, scale: { unit: 'GPU server', slots: 1, min: 1, max: 8, raise: [30], delayS: 400, basis: 'assumption' } }),

  product('sandbox-agentcore', 'AgentCore code sandbox', 'AWS', 'sandbox', ['aws'], 'A managed throwaway machine for code a model wrote. Nothing it does can reach your systems.', '1900', [line('Processor', 'calls*2/3600', aw('code_vcpu_h')), line('Memory', 'calls*2*4/3600', aw('code_gb_h'))], { cv: 0.8, scale: { unit: 'sandbox', slots: 1, min: 1, max: 500, raise: [1000], delayS: 5, basis: 'assumption' } }),
  product('sandbox-azure', 'Container Apps sessions', 'Azure', 'sandbox', ['azure'], 'A throwaway machine for each run. Nothing it does can reach your systems.', '1900', [line('Sessions', 'calls*0.05', az('aca_session_h'))], { cv: 0.8, scale: { unit: 'session', slots: 1, min: 10, max: 100, raise: [600], delayS: 10, basis: 'assumption' } }),
  product('sandbox-aws', 'Isolated Lambda functions', 'AWS', 'sandbox', ['aws', 'hybrid'], 'A throwaway machine for each run. Nothing it does can reach your systems.', '2000', [line('Compute', 'calls*2*4', aw('lambda_gb_s')), line('Runs', 'calls', aw('lambda_request'))], { cv: 0.8, scale: { unit: 'sandbox', slots: 1, min: 10, max: 1000, raise: [5000], delayS: 5, basis: 'vendor', source: 'https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html' } }),
  product('sandbox-gcp', 'Isolated Cloud Run jobs', 'Google Cloud', 'sandbox', ['gcp'], 'A throwaway machine for each run. Nothing it does can reach your systems.', '2300', [line('Compute', 'calls*2.3*2', gc('run_vcpu_s')), line('Memory', 'calls*2.3*4', gc('run_gb_s'))], { cv: 0.8, scale: { unit: 'sandbox', slots: 1, min: 5, max: 100, raise: [1000], delayS: 10, basis: 'vendor', source: q.run } }),
  product('sandbox-open', 'MicroVM sandboxes', 'Open source', 'sandbox', ['neutral'], 'Tiny virtual machines on your cluster, one for each run.', '1700', [line('Server share', '16*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true, cv: 0.8, scale: { unit: 'sandbox', slots: 1, min: 10, max: 60, raise: [300], delayS: 10, basis: 'assumption' } }),

  product('monitor-aws', 'Amazon CloudWatch', 'AWS', 'monitor', ['aws', 'hybrid'], 'Collects logs and measures, and wakes someone when they look wrong.', '4', [line('Logs', 'calls*6/1000000', aw('cw_log_gb'), 5)]),
  product('monitor-azure', 'Azure Monitor', 'Azure', 'monitor', ['azure'], 'Collects logs and measures, and wakes someone when they look wrong.', '4', [line('Logs', 'calls*6/1000000', az('log_gb'), 5)]),
  product('monitor-gcp', 'Google Cloud Observability', 'Google Cloud', 'monitor', ['gcp'], 'Collects logs and measures, and wakes someone when they look wrong.', '4', [line('Logs', 'calls*6/1000000', gc('log_gb'), 50)]),
  product('monitor-open', 'Open monitoring stack', 'Open source', 'monitor', ['neutral'], 'Open standards for logs, measures and traces.', '4', [line('Server share', '12*hours', az('d4_h', 1 / 4, 'vCPU-hour')), line('Storage', 'calls*6/1000000', guess(0.05, 'GB-month'))], { open: true }),

  ...contained('trace', 'AI trace store', 200, 1, '6', 'Keeps every prompt, source, tool call and answer, so any result can be explained later.'),
  ...contained('evals', 'Test runner', 20, 1, '900', 'Runs saved cases before every release and on a sample of live traffic.'),

  product('secrets-aws', 'Secrets Manager and KMS', 'AWS', 'secrets', ['aws'], 'Keeps keys out of code and encrypts data with a key you control.', '5', [line('Secrets', '12', aw('secret_mo')), line('Keys', '3', aw('kms_key')), line('Calls', 'calls*0.05', aw('secret_req'))]),
  product('secrets-azure', 'Azure Key Vault', 'Azure', 'secrets', ['azure'], 'Keeps keys out of code and encrypts data with a key you control.', '5', [line('Operations', 'calls*0.05', az('kv_op'))]),
  product('secrets-gcp', 'Secret Manager and Cloud KMS', 'Google Cloud', 'secrets', ['gcp'], 'Keeps keys out of code and encrypts data with a key you control.', '5', [line('Secrets', '12', gc('secret')), line('Keys', '3', guess(0.06, 'key-month'))]),
  product('secrets-open', 'Open secrets vault', 'Open source', 'secrets', ['neutral', 'hybrid'], 'Keeps keys on your own cluster.', '5', [line('Server share', '6*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true }),

  product('stream-aws', 'Kinesis Data Streams', 'AWS', 'stream', ['aws'], 'Carries events in order, as they happen.', '15', [line('Stream', 'hours', aw('kinesis_stream_h')), line('Written', 'calls*kb/1000000', aw('kinesis_in_gb')), line('Read', 'calls*kb*2/1000000', aw('kinesis_out_gb'))], { caps: [secs('Events', 20000, 'assumption', { raise: [200000] })] }),
  product('stream-azure', 'Azure Event Hubs', 'Azure', 'stream', ['azure'], 'Carries events in order, as they happen.', '15', [line('Throughput units', 'max(2,ceil(peak/800))*hours', az('eh_tu_h')), line('Events', 'calls', az('eh_event'))], { caps: [secs('Events', 40000, 'assumption')] }),
  product('stream-gcp', 'Pub/Sub streaming', 'Google Cloud', 'stream', ['gcp'], 'Carries events in order, as they happen.', '18', [line('Data moved', 'calls*max(1,kb)*2/1000000', gc('ps_gb'), 10)]),
  product('stream-open', 'Open event log', 'Open source', 'stream', ['neutral', 'hybrid'], 'Carries events on your own cluster.', '12', [line('Server share', '24*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true, caps: [secs('Events', 60000, 'assumption')] }),

  product('warehouse-aws', 'Amazon Athena', 'AWS', 'warehouse', ['aws'], 'Runs SQL over your data and charges for what it reads.', '2600', [line('Data read', 'calls*scanGb/1000', aw('athena_tb'))], { cv: 0.9, caps: [{ what: 'Queries running', unit: 'at once', use: 'peak*3', limit: 20, raise: [100, 200], basis: 'assumption', rejects: false }] }),
  product('warehouse-azure', 'Azure Synapse serverless SQL', 'Azure', 'warehouse', ['azure'], 'Runs SQL over your data and charges for what it reads.', '2800', [line('Data read', 'calls*scanGb/1000', az('synapse_tb'))], { cv: 0.9, caps: [{ what: 'Queries running', unit: 'at once', use: 'peak*3', limit: 30, raise: [100], basis: 'assumption' }] }),
  product('warehouse-gcp', 'BigQuery', 'Google Cloud', 'warehouse', ['gcp'], 'Runs SQL over very large data and charges for what it reads.', '2200', [line('Data read', 'calls*scanGb/1000', gc('bq_tb'))], { cv: 0.9, caps: [{ what: 'Queries running', unit: 'at once', use: 'peak*3', limit: 100, basis: 'assumption' }] }),
  product('warehouse-open', 'Open SQL engine', 'Open source', 'warehouse', ['neutral'], 'Runs SQL over open tables on your cluster. A fixed bill.', '3000', [line('Server share', '48*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true, cv: 0.9, scale: { unit: 'worker', slots: 3, min: 3, max: 12, raise: [40], delayS: 180, basis: 'assumption' } }),
  product('warehouse-dc', 'Your data warehouse', 'Your data centre', 'warehouse', ['hybrid'], 'The warehouse you already own. Adding queries takes time from everyone else.', '3200', [line('Share of the warehouse', 'calls*scanGb/1000', guess(3, 'TB scanned, owned'))], { onPrem: true, cv: 0.9, scale: { unit: 'queue slot', slots: 1, min: 15, max: 15, delayS: 0, basis: 'assumption' } }),

  product('features-aws', 'Feature store on DynamoDB', 'AWS', 'features', ['aws', 'hybrid'], 'The latest facts a prediction needs, ready in milliseconds.', '5', [line('Reads', 'calls', aw('ddb_read')), line('Writes', 'calls*0.5', aw('ddb_write')), line('Storage', 'gb', aw('ddb_gb'), 25)]),
  product('features-azure', 'Feature store on Managed Redis', 'Azure', 'features', ['azure'], 'The latest facts a prediction needs, ready in milliseconds.', '3', [line('Instances', '4*hours', az('redis_b5_h'))]),
  product('features-gcp', 'Feature store on Memorystore', 'Google Cloud', 'features', ['gcp'], 'The latest facts a prediction needs, ready in milliseconds.', '3', [line('Memory', '24*hours', gc('mem_gb_h'))]),
  product('features-open', 'Open feature store', 'Open source', 'features', ['neutral'], 'The same features in training and in production, on your cluster.', '4', [line('Server share', '12*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true }),

  product('scorer-aws', 'SageMaker endpoint', 'AWS', 'scorer', ['aws', 'hybrid'], 'Serves your own trained model.', '9', [line('Instances', 'units*hours', aw('endpoint_cpu_h'))], { scale: { unit: 'instance', slots: 6, min: 2, max: 20, raise: [100], delayS: 300, basis: 'assumption' } }),
  product('scorer-azure', 'Azure ML endpoint', 'Azure', 'scorer', ['azure'], 'Serves your own trained model.', '9', [line('Servers', 'units*hours', az('d4_h'))], { scale: { unit: 'instance', slots: 6, min: 2, max: 20, raise: [100], delayS: 300, basis: 'assumption' } }),
  product('scorer-gcp', 'Vertex AI endpoint', 'Google Cloud', 'scorer', ['gcp'], 'Serves your own trained model.', '9', [line('Nodes', 'units*hours', gc('node_h'))], { scale: { unit: 'node', slots: 12, min: 2, max: 20, raise: [100], delayS: 240, basis: 'assumption' } }),
  product('scorer-open', 'Open model server', 'Open source', 'scorer', ['neutral'], 'Serves your own trained model on your cluster.', '9', [line('Server share', 'units*4*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true, scale: { unit: 'replica', slots: 6, min: 2, max: 12, raise: [60], delayS: 90, basis: 'assumption' } }),

  product('trainer-aws', 'SageMaker training', 'AWS', 'trainer', ['aws', 'hybrid'], 'Retrains the model on fresh data, then stops.', '0', [line('GPU hours', 'gpuHours', aw('train_gpu_h'))]),
  product('trainer-azure', 'Azure ML training', 'Azure', 'trainer', ['azure'], 'Retrains the model on fresh data, then stops.', '0', [line('GPU hours', 'gpuHours', az('a100_h'))]),
  product('trainer-any', 'Training on rented GPUs', 'Any cloud', 'trainer', ['gcp', 'neutral'], 'Retrains the model on fresh data, then stops.', '0', [line('GPU hours', 'gpuHours', az('a100_h', 1, 'VM-hour, one A100 (Azure list price as a reference)'))]),

  product('trainer-bedrock', 'Bedrock model tuning', 'AWS', 'trainer', ['aws', 'hybrid'], 'You bring examples, and AWS runs the training. You pay by the token of examples.', '0', [line('Examples read', 'trainM*1000', aw('tune_1k')), line('Keeping the model', '1', aw('tune_keep'))], { mode: 'managed' }),
  product('trainer-aoai', 'Azure OpenAI tuning', 'Azure', 'trainer', ['azure'], 'You bring examples, and Azure runs the training. You pay by the token of examples.', '0', [line('Examples read', 'trainM*1000', az('tune_1k'))], { mode: 'managed' }),
  product('trainer-vertex', 'Gemini tuning', 'Google Cloud', 'trainer', ['gcp'], 'You bring examples, and Google runs the training. You pay by the token of examples.', '0', [line('Examples read', 'trainM', guess(10, 'million training tokens'))], { mode: 'managed' }),

  product('edgebox-any', 'Small computer on site', 'Your sites', 'edgebox', all, 'Decides on the spot, with or without the network.', '28', [line('Devices', 'devices', guess(16, 'device-month, bought over three years'))], { onPrem: true }),

  product('graph-aws', 'Amazon Neptune Serverless', 'AWS', 'graph', ['aws'], 'Keeps who is linked to what, and follows the links.', '70', [line('Capacity units', 'max(2.5,units)*hours', aw('neptune_ncu_h'))], { scale: { unit: 'NCU', slots: 3, min: 3, max: 128, delayS: 60, basis: 'assumption' } }),
  product('graph-azure', 'Cosmos DB for graphs', 'Azure', 'graph', ['azure'], 'Keeps who is linked to what, and follows the links.', '75', [line('Request units', 'calls*60/1000000', az('cosmos_ru_m')), line('Storage', 'gb', az('cosmos_gb'))], { caps: [secs('Request units', 20000, 'assumption', { use: 'peak*60' })] }),
  product('graph-open', 'Open graph database', 'Open source', 'graph', ['gcp', 'neutral', 'hybrid'], 'Keeps who is linked to what, on servers you choose.', '60', [line('Server share', 'max(3,units)*8*hours', az('d4_h', 1 / 4, 'vCPU-hour'))], { open: true, onPrem: true, scale: { unit: 'node', slots: 8, min: 3, max: 9, raise: [20], delayS: 600, basis: 'assumption' } }),

  product('external-any', 'Your existing system', 'Already in place', 'external', all, 'A system of record built long before AI. It was never sized for an agent that asks ten times a minute.', '190', [line('Already paid for', '0', free)], { cv: 0.7, caps: [secs('Requests it can take', 60, 'assumption', { raise: [150] })] }),
]

export const productById = new Map(products.map((p) => [p.id, p]))
export const KINDS: Record<Kind, { name: string; group: string }> = {
  channel: { name: 'People', group: 'Entry' }, edge: { name: 'Front door', group: 'Entry' }, identity: { name: 'Sign-in', group: 'Entry' },
  app: { name: 'Application', group: 'Compute' }, worker: { name: 'Workers', group: 'Compute' }, workflow: { name: 'Workflow', group: 'Compute' }, queue: { name: 'Queue', group: 'Compute' }, sandbox: { name: 'Sandbox', group: 'Compute' }, browser: { name: 'Browser', group: 'Compute' }, edgebox: { name: 'On-site computer', group: 'Compute' },
  model: { name: 'Model', group: 'AI' }, modelgw: { name: 'AI gateway', group: 'AI' }, embed: { name: 'Embedding model', group: 'AI' }, rerank: { name: 'Reranker', group: 'AI' }, ocr: { name: 'Document reader', group: 'AI' }, stt: { name: 'Speech to text', group: 'AI' }, tts: { name: 'Voice', group: 'AI' }, image: { name: 'Picture model', group: 'AI' }, video: { name: 'Video model', group: 'AI' }, scorer: { name: 'Prediction model', group: 'AI' }, trainer: { name: 'Training', group: 'AI' },
  vector: { name: 'Search index', group: 'Data' }, cache: { name: 'Cache', group: 'Data' }, db: { name: 'Records', group: 'Data' }, files: { name: 'Files', group: 'Data' }, stream: { name: 'Event stream', group: 'Data' }, warehouse: { name: 'Warehouse', group: 'Data' }, features: { name: 'Feature store', group: 'Data' }, graph: { name: 'Graph', group: 'Data' }, external: { name: 'System of record', group: 'Data' },
  guard: { name: 'Guardrails', group: 'Control' }, policy: { name: 'Policy check', group: 'Control' }, approval: { name: 'Human approval', group: 'Control' }, tools: { name: 'Tool server', group: 'Control' }, monitor: { name: 'Monitoring', group: 'Control' }, trace: { name: 'AI traces', group: 'Control' }, evals: { name: 'Tests', group: 'Control' }, secrets: { name: 'Keys', group: 'Control' },
}

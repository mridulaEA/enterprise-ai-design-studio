#!/usr/bin/env node
/**
 * Refreshes data/prices/aws.json and data/prices/azure.json from the vendors' public price files.
 *
 *   npm run prices:refresh            both vendors
 *   npm run prices:refresh -- aws     one vendor
 *
 * No account or key is needed. Model prices and Google Cloud prices are kept by hand in
 * models.json and gcp.json, because those vendors do not publish an open price file.
 */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'prices')
const today = new Date().toISOString().slice(0, 10)
const only = process.argv[2]
/** Both vendors turn callers away when they ask too fast. Wait as long as they say, then ask again. */
const json = async (url, tries = 6) => {
  for (let i = 1; ; i++) {
    const r = await fetch(url, { signal: AbortSignal.timeout(120_000) })
    if (r.ok) return r.json()
    if (i >= tries || ![429, 500, 502, 503].includes(r.status)) throw new Error(`${r.status} for ${url}`)
    await new Promise((go) => setTimeout(go, (Number(r.headers.get('retry-after')) || 5 * 2 ** (i - 1)) * 1000))
  }
}

/** The page a person can read for each price. The numbers themselves come from the price files. */
const AWS_PAGE = {
  'AmazonS3': 's3/pricing',
  'AmazonBedrock': 'bedrock/pricing',
  'AmazonSageMaker': 'sagemaker/ai/pricing',
  'AmazonECS': 'fargate/pricing',
  'AmazonDynamoDB': 'dynamodb/pricing',
  'AmazonKinesis': 'kinesis/data-streams/pricing',
  'awswaf': 'waf/pricing',
  'AWSELB': 'elasticloadbalancing/pricing',
  'awskms': 'kms/pricing',
  'AWSLambda': 'lambda/pricing',
  'AWSSecretsManager': 'secrets-manager/pricing',
  'transcribe': 'transcribe/pricing',
  'AmazonTextract': 'textract/pricing',
  'AmazonES': 'opensearch-service/pricing',
  'AmazonApiGateway': 'api-gateway/pricing',
  'AmazonAthena': 'athena/pricing',
  'AmazonCognito': 'cognito/pricing',
  'AmazonCloudWatch': 'cloudwatch/pricing',
  'AWSIoT': 'iot-core/pricing',
  'AmazonNeptune': 'neptune/pricing',
  'AmazonRDS': 'rds/postgresql/pricing',
  'AmazonStates': 'step-functions/pricing',
  'AWSQueueService': 'sqs/pricing',
  'AmazonPolly': 'polly/pricing',
  'AmazonElastiCache': 'elasticache/pricing',
  'AmazonBedrockFoundationModels': 'bedrock/pricing',
  'AmazonBedrockAgentCore': 'bedrock/agentcore/pricing',
  'AmazonVPC': 'privatelink/pricing',
  'AmazonSES': 'ses/pricing'
}
const AZURE_PAGE = {
  'Azure OpenAI GPT6': 'azure-openai',
  'Azure OpenAI': 'azure-openai',
  'Azure Container Apps': 'container-apps',
  'General Block Blob v2': 'storage/blobs',
  'Azure Document Intelligence': 'document-intelligence',
  'Event Hubs': 'event-hubs',
  'Flex Consumption': 'functions',
  'Service Bus': 'service-bus',
  'Azure AI Search': 'search',
  'Azure Speech': 'speech',
  'NCads A100 v4 Series Linux': 'virtual-machines/linux',
  'API Management': 'api-management',
  'Azure Cosmos DB': 'cosmos-db/serverless',
  'Azure Cosmos DB serverless': 'cosmos-db/serverless',
  'Virtual Machines Dsv5 Series': 'virtual-machines/linux',
  'Virtual Machines NDsr H100 v5 Series': 'virtual-machines/linux',
  'IoT Hub': 'iot-hub',
  'Key Vault': 'key-vault',
  'Log Analytics': 'monitor',
  'Logic Apps': 'logic-apps',
  'Azure Database for PostgreSQL Flexible Server General Purpose Ddsv5 Series Compute': 'postgresql/flexible-server',
  'Azure Managed Redis - Balanced': 'managed-redis',
  'Content Safety': 'content-safety',
  'Azure Synapse Analytics Serverless SQL Pool': 'synapse-analytics',
  'Azure OpenAI Media': 'azure-openai',
  'Azure AI Foundry Provisioned Throughput Reservation': 'azure-openai',
  'Virtual Network Private Link': 'private-link',
  'Foundry Agents': 'foundry-agent-service',
  'Azure App Testing': 'app-testing',
  'Virtual Machines NDsrGB200NDRv6 Series': 'virtual-machines/linux',
  'Email': 'communication-services'
}

/* ---------------------------------- AWS ---------------------------------- */
// [id, service file, usage type without its region prefix, what it is, per, filter on other attributes, tier]
const AWS = [
  ['fargate_vcpu_h', 'AmazonECS', 'Fargate-vCPU-Hours:perCPU', 'Fargate vCPU, x86', 'vCPU-hour'],
  ['fargate_gb_h', 'AmazonECS', 'Fargate-GB-Hours', 'Fargate memory, x86', 'GB-hour'],
  ['fargate_arm_vcpu_h', 'AmazonECS', 'Fargate-ARM-vCPU-Hours:perCPU', 'Fargate vCPU, ARM', 'vCPU-hour'],
  ['fargate_arm_gb_h', 'AmazonECS', 'Fargate-ARM-GB-Hours', 'Fargate memory, ARM', 'GB-hour'],
  ['lambda_request', 'AWSLambda', 'Request', 'Lambda request', 'request'],
  ['lambda_gb_s', 'AWSLambda', 'Lambda-GB-Second', 'Lambda compute', 'GB-second'],
  ['ddb_read', 'AmazonDynamoDB', 'ReadRequestUnits', 'DynamoDB on-demand read unit', 'unit'],
  ['ddb_write', 'AmazonDynamoDB', 'WriteRequestUnits', 'DynamoDB on-demand write unit', 'unit'],
  ['ddb_gb', 'AmazonDynamoDB', 'TimedStorage-ByteHrs', 'DynamoDB storage', 'GB-month', null, 1],
  ['s3_gb', 'AmazonS3', 'TimedStorage-ByteHrs', 'S3 Standard storage', 'GB-month', (a) => a.volumeType === 'Standard'],
  ['s3_put', 'AmazonS3', 'Requests-Tier1', 'S3 write request', 'request'],
  ['s3_get', 'AmazonS3', 'Requests-Tier2', 'S3 read request', 'request'],
  ['s3v_gb', 'AmazonS3', 'Vectors-TimedStorage-ByteHrs', 'S3 Vectors storage', 'GB-month'],
  ['s3v_query', 'AmazonS3', 'Vectors-Request-Tier3', 'S3 Vectors query', 'query'],
  ['cognito_mau', 'AmazonCognito', 'CognitoEssentialsMAU', 'Cognito Essentials', 'monthly user'],
  ['aoss_ocu_h', 'AmazonES', 'SearchOCU', 'OpenSearch Serverless capacity unit', 'OCU-hour'],
  ['valkey_h', 'AmazonElastiCache', 'NodeUsage:cache.m7g.large', 'ElastiCache Valkey, cache.m7g.large', 'node-hour', (a) => /Valkey/.test(a.operation)],
  ['textract_read', 'AmazonTextract', 'SyncTextPagesProcessed', 'Textract text reading', 'page'],
  ['textract_forms', 'AmazonTextract', 'SyncFormsPagesProcessed', 'Textract forms', 'page'],
  ['cw_log_gb', 'AmazonCloudWatch', 'DataProcessing-Bytes', 'CloudWatch Logs ingestion', 'GB'],
  ['sqs_req', 'AWSQueueService', /^Requests-(RBP|Tier1)$/, 'SQS standard request', 'request'],
  ['sfn_step', 'AmazonStates', 'StateTransition', 'Step Functions state transition', 'step', (a) => !/Global/.test(a.usagetype)],
  ['secret_mo', 'AWSSecretsManager', 'AWSSecretsManager-Secrets', 'Secrets Manager secret', 'secret-month'],
  ['secret_req', 'AWSSecretsManager', 'AWSSecretsManagerAPIRequest', 'Secrets Manager call', 'request'],
  ['kms_key', 'awskms', 'KMS-Keys', 'KMS customer key', 'key-month'],
  ['kms_req', 'awskms', 'KMS-Requests', 'KMS request', 'request', (a) => !/Global/.test(a.usagetype)],
  ['waf_acl', 'awswaf', 'WebACLV2', 'WAF web ACL', 'month'],
  ['waf_rule', 'awswaf', 'RuleV2', 'WAF rule', 'month'],
  ['waf_req', 'awswaf', 'RequestV2-Tier1', 'WAF request', 'request'],
  ['apigw_req', 'AmazonApiGateway', 'ApiGatewayHttpRequest', 'API Gateway HTTP request', 'request'],
  ['kinesis_in_gb', 'AmazonKinesis', 'OnDemand-BilledIncomingBytes', 'Kinesis on-demand write', 'GB'],
  ['kinesis_out_gb', 'AmazonKinesis', 'OnDemand-BilledOutgoingBytes', 'Kinesis on-demand read', 'GB'],
  ['kinesis_stream_h', 'AmazonKinesis', 'OnDemand-StreamHour', 'Kinesis on-demand stream', 'stream-hour'],
  ['stt_stream_s', 'transcribe', 'StreamingAudio', 'Transcribe streaming', 'second'],
  ['stt_batch_s', 'transcribe', 'TranscribeAudio', 'Transcribe batch', 'second'],
  ['tts_char', 'AmazonPolly', 'SynthesizeSpeechNeural-Characters', 'Polly neural voice', 'character'],
  ['alb_h', 'AWSELB', 'LoadBalancerUsage', 'Application Load Balancer', 'hour', (a) => a.operation === 'LoadBalancing:Application'],
  ['alb_lcu_h', 'AWSELB', 'LCUUsage', 'Load balancer capacity unit', 'LCU-hour', (a) => a.operation === 'LoadBalancing:Application'],
  ['athena_tb', 'AmazonAthena', 'DataScannedInTB', 'Athena data scanned', 'TB'],
  ['guard_content', 'AmazonBedrock', 'Guardrail-ContentPolicyUnitsConsumed', 'Guardrails content filter', 'text unit'],
  ['guard_pii', 'AmazonBedrock', 'Guardrail-SensitiveInformationPolicyPaidUnitsConsumed', 'Guardrails personal data filter', 'text unit'],
  ['guard_ground', 'AmazonBedrock', 'Guardrail-ContextualGroundingPolicyUnitsConsumed', 'Guardrails grounding check', 'text unit'],
  ['embed_1k', 'AmazonBedrock', 'TitanEmbeddingV2-Text-input-tokens', 'Titan Text Embeddings V2', '1,000 tokens'],
  ['rerank', 'AmazonBedrockFoundationModels', /MP:\w+_search_units-Units/, 'Cohere Rerank 3.5', 'search', (a) => /Rerank v3\.5/.test(a.servicename)],
  ['endpoint_cpu_h', 'AmazonSageMaker', 'Host:ml.m5.xlarge', 'SageMaker endpoint, ml.m5.xlarge', 'instance-hour'],
  ['endpoint_gpu_h', 'AmazonSageMaker', 'Host:ml.g6.12xlarge', 'SageMaker endpoint, ml.g6.12xlarge with 4 L4 GPUs', 'instance-hour'],
  ['endpoint_h100_h', 'AmazonSageMaker', 'Host:ml.p5.48xlarge', 'SageMaker endpoint, ml.p5.48xlarge with 8 H100 GPUs', 'instance-hour'],
  ['train_gpu_h', 'AmazonSageMaker', 'Train:ml.g6.12xlarge', 'SageMaker training, ml.g6.12xlarge', 'instance-hour'],
  ['pg_h', 'AmazonRDS', 'InstanceUsage:db.m7g.large', 'RDS PostgreSQL, db.m7g.large', 'instance-hour', (a) => a.databaseEngine === 'PostgreSQL' && a.deploymentOption === 'Single-AZ'],
  ['neptune_ncu_h', 'AmazonNeptune', 'Neptune:ServerlessUsage', 'Neptune Serverless capacity unit', 'NCU-hour'],
  ['iot_msg', 'AWSIoT', /^(Messages|.*-Messages|StandardMessages.*)$/, 'IoT Core message', 'message'],
  ['endpoint_b200_h', 'AmazonSageMaker', 'Host:ml.p6-b200.48xlarge', 'SageMaker endpoint, ml.p6-b200.48xlarge with 8 B200 GPUs', 'instance-hour'],
  ['link_h', 'AmazonVPC', 'VpcEndpoint-Hours', 'PrivateLink endpoint in one zone', 'endpoint-hour'],
  ['link_gb', 'AmazonVPC', 'VpcEndpoint-Bytes', 'PrivateLink data', 'GB'],
  ['image', 'AmazonBedrock', 'NovaCanvas-T2I-1024-Standard', 'Nova Canvas picture, 1024 pixels', 'picture'],
  ['video_s', 'AmazonBedrock', 'NovaReel-T2V-Medfps-HDRes', 'Nova Reel video', 'second of video'],
  ['tune_1k', 'AmazonBedrock', 'Nova2.0Lite-Customization-Training', 'Tuning Nova 2 Lite', '1,000 training tokens'],
  ['tune_keep', 'AmazonBedrock', 'Nova2.0Lite-Customization-Storage', 'Keeping a tuned model', 'model-month'],
  ['browser_vcpu_h', 'AmazonBedrockAgentCore', 'BrowserTool:Consumption-based:vCPU', 'AgentCore browser, processor', 'vCPU-hour'],
  ['browser_gb_h', 'AmazonBedrockAgentCore', 'BrowserTool:Consumption-based:Memory', 'AgentCore browser, memory', 'GB-hour'],
  ['code_vcpu_h', 'AmazonBedrockAgentCore', 'CodeInterpreter:Consumption-based:vCPU', 'AgentCore code sandbox, processor', 'vCPU-hour'],
  ['code_gb_h', 'AmazonBedrockAgentCore', 'CodeInterpreter:Consumption-based:Memory', 'AgentCore code sandbox, memory', 'GB-hour'],
  ['tool_call', 'AmazonBedrockAgentCore', 'Gateway:Consumption-based:API-Invocations', 'AgentCore tool gateway', 'call'],
  ['policy_call', 'AmazonBedrockAgentCore', 'Policy:Consumption-based:Authorization-API-Invocations', 'AgentCore policy check', 'check'],
  ['email', 'AmazonSES', 'Recipients', 'Email sent', 'email'],
]
const AWS_REGION = { us: ['us-east-1', 'USE1'], eu: ['eu-central-1', 'EUC1'] }

async function aws() {
  const items = {}
  const services = [...new Set(AWS.map((x) => x[1]))]
  for (const [area, [region, prefix]] of Object.entries(AWS_REGION)) {
    await Promise.all(services.map(async (service) => {
      const url = `https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/${service}/current/${region}/index.json`
      const file = await json(url)
      for (const [id, svc, usage, what, per, filter, tier = 0] of AWS) {
        if (svc !== service) continue
        for (const [sku, p] of Object.entries(file.products)) {
          const a = p.attributes
          const u = (a.usagetype || '').replace(new RegExp(`^(${prefix}|${region})-`), '')
          if (!(usage instanceof RegExp ? usage.test(u) : usage === u) || (filter && !filter(a))) continue
          const term = Object.values(file.terms.OnDemand?.[sku] || {})[0]
          if (!term) continue
          const dims = Object.values(term.priceDimensions).sort((x, y) => Number(x.beginRange || 0) - Number(y.beginRange || 0))
          const usd = Number(dims[Math.min(tier, dims.length - 1)].pricePerUnit.USD)
          if (!(usd > 0)) continue
          items[id] ??= { what, per, source: `https://aws.amazon.com/${AWS_PAGE[service] ? `${AWS_PAGE[service]}/` : ''}`, file: service }
          items[id][area] = usd
          break
        }
      }
    }))
  }
  return { vendor: 'AWS', readOn: today, method: 'AWS public price files', regions: { us: 'us-east-1', eu: 'eu-central-1' }, missing: AWS.map((x) => x[0]).filter((id) => !items[id]), items }
}

/* --------------------------------- Azure --------------------------------- */
// [id, filter, exact meter name, what it is, per, divide by, other test]
const AZ = [
  ['aca_vcpu_s', "serviceName eq 'Azure Container Apps'", 'Standard vCPU Active Usage', 'Container Apps vCPU', 'vCPU-second', 1],
  ['aca_gb_s', "serviceName eq 'Azure Container Apps'", 'Standard Memory Active Usage', 'Container Apps memory', 'GB-second', 1],
  ['aca_req', "serviceName eq 'Azure Container Apps'", 'Standard Requests', 'Container Apps request', 'request', 1e6],
  ['aca_session_h', "serviceName eq 'Azure Container Apps'", 'Dynamic Sessions', 'Container Apps code session', 'session-hour', 1],
  ['fn_gb_s', "serviceName eq 'Functions'", 'On Demand Execution Time', 'Functions Flex compute', 'GB-second', 1],
  ['fn_exec', "serviceName eq 'Functions'", 'On Demand Total Executions', 'Functions Flex execution', 'execution', 10],
  ['cosmos_ru_m', "serviceName eq 'Azure Cosmos DB'", '1M RUs', 'Cosmos DB serverless', 'million request units', 1],
  ['cosmos_gb', "serviceName eq 'Azure Cosmos DB'", 'Data Stored', 'Cosmos DB storage', 'GB-month', 1, (i) => i.productName === 'Azure Cosmos DB'],
  ['blob_gb', "serviceName eq 'Storage' and productName eq 'General Block Blob v2'", 'Hot LRS Data Stored', 'Blob hot storage', 'GB-month', 1],
  ['blob_write', "serviceName eq 'Storage' and productName eq 'General Block Blob v2'", 'Hot LRS Write Operations', 'Blob write', 'request', 1e4],
  ['blob_read', "serviceName eq 'Storage' and productName eq 'General Block Blob v2'", 'Hot Read Operations', 'Blob read', 'request', 1e4],
  ['search_s1_h', "serviceName eq 'Azure Cognitive Search'", 'Standard S1 Unit', 'AI Search S1 unit', 'unit-hour', 1],
  ['search_rank', "serviceName eq 'Azure Cognitive Search'", 'Semantic Ranker queries', 'AI Search semantic ranker', 'query', 1e3],
  ['redis_b5_h', "serviceName eq 'Redis Cache'", 'B5 Cache Instance', 'Managed Redis B5', 'instance-hour', 1],
  ['di_read', "productName eq 'Azure Document Intelligence'", 'S0 Batch Read Pages', 'Document Intelligence text reading', 'page', 1e3],
  ['di_custom', "productName eq 'Azure Document Intelligence'", 'S0 Custom Pages', 'Document Intelligence custom forms', 'page', 1e3],
  ['safety_text', "contains(productName,'Content Safety')", 'Standard Text Records', 'AI Content Safety', 'text record', 1e3],
  ['log_gb', "serviceName eq 'Log Analytics'", 'Analytics Logs Data Ingestion', 'Log Analytics ingestion', 'GB', 1],
  ['sb_base_mo', "serviceName eq 'Service Bus'", 'Standard Base Unit', 'Service Bus Standard base fee', 'month', 1, (i) => i.unitOfMeasure === '1/Month'],
  ['sb_op', "serviceName eq 'Service Bus'", 'Standard Messaging Operations', 'Service Bus operation', 'operation', 1e6],
  ['logic_action', "serviceName eq 'Logic Apps'", 'Consumption Standard Connector Actions', 'Logic Apps connector action', 'step', 1],
  ['kv_op', "serviceName eq 'Key Vault'", 'Operations', 'Key Vault operation', 'request', 1e4],
  ['apim_std_h', "serviceName eq 'API Management'", 'Standard v2 Unit', 'API Management Standard v2', 'unit-hour', 1],
  ['eh_tu_h', "serviceName eq 'Event Hubs'", 'Standard Throughput Unit', 'Event Hubs throughput unit', 'unit-hour', 1],
  ['eh_event', "serviceName eq 'Event Hubs'", 'Standard Ingress Events', 'Event Hubs event', 'event', 1e6],
  ['stt_h', "productName eq 'Azure Speech'", 'S1 Speech To Text', 'Speech to text, real time', 'audio-hour', 1],
  ['tts_char', "productName eq 'Azure Speech'", 'S1 Neural Text To Speech Characters', 'Neural voice', 'character', 1e6],
  ['pg_vcore_h', "serviceName eq 'Azure Database for PostgreSQL' and contains(productName,'General Purpose Ddsv5')", 'vCore', 'PostgreSQL Flexible Server, Ddsv5', 'vCore-hour', 1, (i) => i.skuName === '2 vCore', 2],
  ['d4_h', "armSkuName eq 'Standard_D4s_v5'", 'D4s v5', 'D4s v5 virtual machine', 'VM-hour', 1, (i) => !/Windows/.test(i.productName)],
  ['a100_h', "armSkuName eq 'Standard_NC24ads_A100_v4'", 'NC24ads_A100_v4', 'NC24ads A100 v4, one A100 GPU', 'VM-hour', 1, (i) => !/Windows/.test(i.productName)],
  ['h100x8_h', "armSkuName eq 'Standard_ND96isr_H100_v5'", 'ND96isrH100v5', 'ND96isr H100 v5, eight H100 GPUs', 'VM-hour', 1, (i) => !/Windows/.test(i.productName)],
  ['synapse_tb', "productName eq 'Azure Synapse Analytics Serverless SQL Pool'", 'Standard Data Processed', 'Synapse serverless SQL', 'TB scanned', 1],
  ['iot_s1_mo', "serviceName eq 'IoT Hub'", 'S1 Unit', 'IoT Hub S1', 'unit-month', 1],
  ['embed_1k', "contains(productName,'OpenAI')", 'text-embedding-3-small-glbl Tokens', 'text-embedding-3-small', '1,000 tokens', 1],
  ...[['luna', '6-luna ShortCo', 'GPT-6 Luna'], ['terra', '61 terra ShortCo', 'GPT-6.1 Terra'], ['sol', '6.2-sol ShCo', 'GPT-6.2 Sol']].flatMap(([id, m, n]) => [
    [`${id}_in`, "contains(productName,'OpenAI GPT6')", `${m} Inp Std Gl 1M Tokens`, `${n} input, global`, 'million tokens', 1],
    [`${id}_cached`, "contains(productName,'OpenAI GPT6')", `${m} Cd Inp Std Gl 1M Tokens`, `${n} cached input, global`, 'million tokens', 1],
    [`${id}_out`, "contains(productName,'OpenAI GPT6')", `${m} Opt Std Gl 1M Tokens`, `${n} output, global`, 'million tokens', 1],
    [`${id}_in_dz`, "contains(productName,'OpenAI GPT6')", `${m} Inp Std DZ 1M Tokens`, `${n} input, data zone`, 'million tokens', 1],
    [`${id}_cached_dz`, "contains(productName,'OpenAI GPT6')", `${m} Cd Inp Std DZ 1M Tokens`, `${n} cached input, data zone`, 'million tokens', 1],
    [`${id}_out_dz`, "contains(productName,'OpenAI GPT6')", `${m} Opt Std DZ 1M Tokens`, `${n} output, data zone`, 'million tokens', 1],
  ]),
]
AZ.push(
  ['link_h', "productName eq 'Virtual Network Private Link' and armRegionName eq 'Global'", 'Standard Private Endpoint', 'Private endpoint', 'endpoint-hour', 1],
  ['link_gb', "productName eq 'Virtual Network Private Link' and armRegionName eq 'Global'", 'Standard Data Processed - Ingress', 'Private endpoint data', 'GB', 1],
  ['stt_batch_h', "productName eq 'Azure Speech'", 'S1 Speech to Text Batch', 'Speech to text, recordings', 'audio-hour', 1],
  ['image_out_m', "productName eq 'Azure OpenAI Media'", 'Image-2.6-flare img opt Gl 1M Tokens', 'GPT Image 2.6, picture tokens', 'million tokens', 1],
  ['video_s', "productName eq 'Azure OpenAI Media'", 'Sora 2 glbl Second', 'Sora 2 video', 'second of video', 1],
  ['tune_1k', "contains(productName,'OpenAI')", 'gpt-4.1-mini FT Training global Tokens', 'Tuning GPT-4.1 mini', '1,000 training tokens', 1],
  ['tuned_host_h', "contains(productName,'OpenAI')", 'gpt-4.1-mini-ft hosting global Unit', 'Hosting a tuned GPT-4.1 mini', 'hour', 1],
  ['ptu_h', "contains(productName,'OpenAI')", 'Provisioned Managed Global Unit', 'Provisioned throughput unit, global, no commitment', 'PTU-hour', 1],
  ['agent_vcpu_h', "productName eq 'Foundry Agents'", 'Hosted vCPU Usage', 'Foundry hosted agent, processor', 'vCPU-hour', 1],
  ['agent_gb_h', "productName eq 'Foundry Agents'", 'Hosted Memory Usage', 'Foundry hosted agent, memory', 'GB-hour', 1],
  ['gb200_h', "armSkuName eq 'Standard_ND128isr_NDR_GB200_v6'", 'ND128isrNDRGB200v6', 'ND128isr GB200 v6, four Blackwell GPUs', 'VM-hour', 1, (i) => !/Windows/.test(i.productName)],
  ['browser_min', "productName eq 'Azure App Testing'", 'Playwright Linux Test Minutes', 'Playwright Workspaces cloud browser', 'browser-minute', 1],
  ['email', "productName eq 'Email'", 'Basic Sent Email', 'Email sent', 'email', 1],
)
// Prices that come with a commitment are listed for the whole term, so they are divided back to one month.
const AZ_TERM = [
  ['ptu_month', "productName eq 'Azure AI Foundry Provisioned Throughput Reservation'", 'Provisioned Managed Global Unit', '1 Month', 1, 'Provisioned throughput unit, global, one-month reservation'],
  ['ptu_year', "productName eq 'Azure AI Foundry Provisioned Throughput Reservation'", 'Provisioned Managed Global Unit', '1 Year', 12, 'Provisioned throughput unit, global, one-year reservation'],
]
const AZ_REGION = { us: 'eastus', eu: 'westeurope' }

async function azure() {
  const items = {}
  const filters = [...new Set(AZ.map((x) => x[1]))]
  const get = async (filter, region, kind = 'Consumption') => {
    let url = 'https://prices.azure.com/api/retail/prices?$filter=' + encodeURIComponent(`${filter}${filter.includes('armRegionName') ? '' : ` and armRegionName eq '${region}'`} and priceType eq '${kind}'`)
    const out = []
    while (url && out.length < 4000) { const page = await json(url); out.push(...page.Items); url = page.NextPageLink }
    return out
  }
  for (const [area, region] of Object.entries(AZ_REGION)) {
    for (let k = 0; k < filters.length; k += 6) {
      await Promise.all(filters.slice(k, k + 6).map(async (filter) => {
        const rows = await get(filter, region)
        for (const [id, f, meter, what, per, divide, test, units = 1] of AZ) {
          if (f !== filter) continue
          const hit = rows.filter((i) => i.meterName.toLowerCase() === meter.toLowerCase() && i.retailPrice > 0 && (!test || test(i))).sort((a, b) => a.tierMinimumUnits - b.tierMinimumUnits)[0]
          if (!hit) continue
          items[id] ??= { what, per, source: `https://azure.microsoft.com/en-us/pricing/${AZURE_PAGE[hit.productName] ? `details/${AZURE_PAGE[hit.productName]}/` : ''}`, file: hit.productName }
          items[id][area] = Number((hit.retailPrice / divide / units).toPrecision(8))
        }
      }))
    }
    for (const [id, filter, meter, term, months, what] of AZ_TERM) {
      const hit = (await get(filter, region, 'Reservation')).find((i) => i.meterName === meter && i.reservationTerm === term)
      if (!hit) continue
      items[id] ??= { what, per: 'PTU-month', source: `https://azure.microsoft.com/en-us/pricing/details/${AZURE_PAGE[hit.productName]}/`, file: hit.productName }
      items[id][area] = Number((hit.retailPrice / months).toPrecision(8))
    }
  }
  return { vendor: 'Azure', readOn: today, method: 'Azure Retail Prices service', regions: AZ_REGION, missing: [...AZ, ...AZ_TERM].map((x) => x[0]).filter((id) => !items[id]), items }
}

for (const [name, fn] of Object.entries({ aws, azure })) {
  if (only && only !== name) continue
  const data = await fn()
  const { missing, ...rest } = data
  rest.items = Object.fromEntries(Object.entries(rest.items).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(join(OUT, `${name}.json`), JSON.stringify(rest, null, 2) + '\n')
  const noEu = Object.entries(rest.items).filter(([, v]) => v.eu === undefined).map(([k]) => k)
  console.log(`${name}: ${Object.keys(rest.items).length} prices written.`, missing.length ? `Not found: ${missing.join(', ')}.` : 'All found.', noEu.length ? `US only: ${noEu.join(', ')}.` : '')
}

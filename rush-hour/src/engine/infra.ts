import { fmt, privateLinks, type Assessment, type Part } from './model.ts'
import type { Cloud, DataClass } from './types.ts'

/** Starter infrastructure for the design on screen. It is meant to be read, planned and approved by a person. Nothing here applies anything. */
export interface File { name: string; text: string; kind: 'hcl' | 'yaml' | 'md' | 'json' | 'csv' | 'text' | 'sheet'; data?: Uint8Array<ArrayBuffer> }

const q = (s: string) => JSON.stringify(s)
const id = (s: string) => s.replace(/[^a-zA-Z0-9]+/g, '_').toLowerCase()
export const dash = (s: string) => s.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()
const SERVICE = /-(fargate|aca|run|k8s|dc)$/
export const isService = (p: Part) => SERVICE.test(p.product.id)
export const dataClass = (d: DataClass[]) => (d.some((x) => ['health', 'payment', 'children', 'biometric', 'secret'].includes(x)) ? 'restricted' : d.includes('personal') ? 'confidential' : d.includes('internal') ? 'internal' : 'public')
export const sizes = (p: Part) => ({ min: Math.max(2, Math.ceil(p.minUnits)), max: Math.max(2, Math.ceil(p.maxUnits)) })
const byKind = (a: Assessment, ...k: string[]) => [...a.parts.values()].filter((p) => k.includes(p.kind))

/** The choices made in the lab, handed to the running code as settings. */
export function settings(a: Assessment, p: Part): [string, string][] {
  const k = a.design.knobs, out: [string, string][] = [['SYSTEM', a.scenario.id], ['PART', p.id]]
  if (['app', 'worker'].includes(p.kind)) {
    out.push(['REQUEST_TIMEOUT_SECONDS', String(k.timeoutS)], ['RETRIES', String(k.retries)], ['CIRCUIT_BREAKER', String(k.breaker)], ['REQUIRE_ACTION_NUMBER', String(k.idempotent)], ...(k.checkFirst ? [['LOOK_BEFORE_RETRY', 'true'] as [string, string]] : []))
    if (k.stepCap) out.push(['MAX_STEPS_PER_JOB', String(k.stepCap)])
    if (k.cacheHit) out.push(['ANSWER_CACHE', 'true'])
    if (byKind(a, 'approval').length) out.push(['SHARE_SENT_TO_A_PERSON', String(k.reviewShare)])
  }
  if (p.kind === 'modelgw') {
    out.push(['SECOND_REGION', String(k.routes > 1)], ['SECOND_VENDOR', String(k.spare)], ['SHARE_SENT_TO_SMALL_MODEL', String(k.smallShare)], ['KEEP_MODEL_CALLS_IN_REGION', String(k.regional)])
    if (k.outputCap) out.push(['MAX_OUTPUT_TOKENS', String(k.outputCap)])
  }
  return out
}
export const head = (a: Assessment, c = '#') => [`${c} ${a.scenario.title}`, `${c} A starting point, sized for the design you were looking at. Read it, run a plan, and have a person approve it.`, `${c} Nothing here has been applied. Names, networks and images are yours to fill in.`, ''].join('\n')
export const budget = (a: Assessment) => Math.max(100, Math.ceil((a.tech * 1.2) / 100) * 100)
const block = (type: string, name: string, body: string) => `resource ${q(type)} ${q(name)} {\n${body.trim().split('\n').map((l) => (l ? `  ${l}` : l)).join('\n')}\n}\n`
const variable = (name: string, type: string, what: string, other?: string) => `variable ${q(name)} {\n  type        = ${type}\n  description = ${q(what)}${other === undefined ? '' : `\n  default     = ${other}`}\n}\n`
const TAGS = ['environment', 'owner', 'cost-center', 'managed-by', 'system', 'data-classification']
const common = (a: Assessment) => [
  variable('environment', 'string', 'dev, test or prod', '"dev"'), variable('owner', 'string', 'The person who answers for this system'), variable('cost_center', 'string', 'Where the bill goes'),
  variable('image_registry', 'string', 'Where your container images live, without the image name'), variable('image_tag', 'string', 'The version to run. Use a fixed one, never latest'),
  variable('monthly_budget', 'number', 'An alert is sent before this much is spent in a month, in dollars', String(budget(a))), variable('alert_email', 'string', 'Who hears about it'),
].join('\n')

/** The endpoint AWS gives each service inside your own network. */
const AWS_DOOR: Record<string, string> = { 'queue-aws': 'sqs', 'secrets-aws': 'secretsmanager', 'workflow-aws': 'states', 'ocr-aws': 'textract', 'ocr-aws-read': 'textract', 'stt-aws': 'transcribestreaming', 'stt-aws-batch': 'transcribe', 'tts-aws': 'polly', 'stream-aws': 'kinesis-streams', 'warehouse-aws': 'athena', 'scorer-aws': 'sagemaker.runtime', 'monitor-aws': 'logs', 'files-aws': 's3', 'db-ddb': 'dynamodb', 'features-aws': 'dynamodb', 'browser-aws': 'bedrock-agentcore', 'tools-agentcore': 'bedrock-agentcore.gateway', 'policy-agentcore': 'bedrock-agentcore', 'sandbox-agentcore': 'bedrock-agentcore', 'sandbox-aws': 'lambda' }
const doors = (parts: Part[]) => [...new Set(privateLinks(parts).filter((l) => l.cloud === 'aws').map((l) => { const p = parts.find((x) => x.id === l.part)!; return l.service === 'Bedrock' ? 'bedrock-runtime' : AWS_DOOR[p.product.id] }).filter((x): x is string => !!x))]
const booked = (parts: Part[]) => parts.find((p) => p.booked)

/* --------------------------------- AWS --------------------------------- */
function aws(a: Assessment, parts: Part[]): File[] {
  const s = a.scenario, arm = a.design.knobs.arm, out: string[] = [], notes: string[] = []
  const services = parts.filter(isService), has = (...k: string[]) => parts.filter((p) => k.includes(p.kind) && !isService(p))
  const region = a.design.area === 'eu' ? 'eu-central-1' : 'us-east-1'
  out.push(head(a), `terraform {
  required_version = ">= 1.7"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.region
  default_tags {
    tags = local.tags
  }
}

locals {
  system = ${q(s.id)}
  name   = "${'${local.system}-${var.environment}'}"
  tags = {
    environment           = var.environment
    owner                 = var.owner
    "cost-center"         = var.cost_center
    "managed-by"          = "terraform"
    system                = local.system
    "data-classification" = ${q(dataClass(s.data))}
  }
}
`)
  if (services.length) {
    out.push(block('aws_ecs_cluster', 'main', `name = local.name\nsetting {\n  name  = "containerInsights"\n  value = "enabled"\n}`))
    out.push(block('aws_cloudwatch_log_group', 'services', 'name              = "/ecs/${local.name}"\nretention_in_days = 90'))
    out.push(`data "aws_iam_policy_document" "ecs_assume" {\n  statement {\n    actions = ["sts:AssumeRole"]\n    principals {\n      type        = "Service"\n      identifiers = ["ecs-tasks.amazonaws.com"]\n    }\n  }\n}\n`)
    out.push(block('aws_iam_role', 'execution', 'name               = "${local.name}-start"\nassume_role_policy = data.aws_iam_policy_document.ecs_assume.json'))
    out.push(block('aws_iam_role_policy_attachment', 'execution', 'role       = aws_iam_role.execution.name\npolicy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"'))
  }
  for (const p of services) {
    const n = id(p.id), z = sizes(p)
    out.push(`# ${p.name}. ${p.spec.why}`)
    out.push(block('aws_iam_role', n, `name               = "\${local.name}-${dash(p.id)}"\nassume_role_policy = data.aws_iam_policy_document.ecs_assume.json`))
    out.push(block('aws_ecs_task_definition', n, `family                   = "\${local.name}-${dash(p.id)}"
network_mode             = "awsvpc"
requires_compatibilities = ["FARGATE"]
cpu                      = 1024
memory                   = 2048
execution_role_arn       = aws_iam_role.execution.arn
task_role_arn            = aws_iam_role.${n}.arn
runtime_platform {
  operating_system_family = "LINUX"
  cpu_architecture        = ${q(arm ? 'ARM64' : 'X86_64')}
}
container_definitions = jsonencode([{
  name                   = ${q(dash(p.id))}
  image                  = "\${var.image_registry}/${dash(p.id)}:\${var.image_tag}"
  essential              = true
  readonlyRootFilesystem = true
  environment = [
${settings(a, p).map(([k, v]) => `    { name = ${q(k)}, value = ${q(v)} },`).join('\n')}
  ]
  logConfiguration = {
    logDriver = "awslogs"
    options = {
      "awslogs-group"         = aws_cloudwatch_log_group.services.name
      "awslogs-region"        = var.region
      "awslogs-stream-prefix" = ${q(dash(p.id))}
    }
  }
}])`))
    out.push(block('aws_ecs_service', n, `name            = ${q(dash(p.id))}
cluster         = aws_ecs_cluster.main.id
task_definition = aws_ecs_task_definition.${n}.arn
desired_count   = ${z.min}
launch_type     = "FARGATE"
network_configuration {
  subnets          = var.private_subnet_ids
  security_groups  = var.security_group_ids
  assign_public_ip = false
}
deployment_circuit_breaker {
  enable   = true
  rollback = true
}
lifecycle {
  ignore_changes = [desired_count]
}`))
    out.push(block('aws_appautoscaling_target', n, `service_namespace  = "ecs"\nresource_id        = "service/\${aws_ecs_cluster.main.name}/\${aws_ecs_service.${n}.name}"\nscalable_dimension = "ecs:service:DesiredCount"\nmin_capacity       = ${z.min}\nmax_capacity       = ${z.max}`))
    out.push(block('aws_appautoscaling_policy', n, `name               = "\${local.name}-${dash(p.id)}"\npolicy_type        = "TargetTrackingScaling"\nservice_namespace  = aws_appautoscaling_target.${n}.service_namespace\nresource_id        = aws_appautoscaling_target.${n}.resource_id\nscalable_dimension = aws_appautoscaling_target.${n}.scalable_dimension\ntarget_tracking_scaling_policy_configuration {\n  target_value = 65\n  predefined_metric_specification {\n    predefined_metric_type = "ECSServiceAverageCPUUtilization"\n  }\n}`))
  }
  const caller = services.find((p) => p.kind === 'modelgw') ?? services.find((p) => p.kind === 'app') ?? services[0]
  const models = has('model', 'embed', 'rerank', 'image', 'video').filter((p) => !p.product.model?.selfHosted)
  if (models.length && caller) {
    out.push(`# Only ${caller.name} may call models, and only the ones you list: ${models.map((m) => m.product.name).join(', ')}.`)
    out.push(block('aws_iam_role_policy', 'models', `name = "call-approved-models"\nrole = aws_iam_role.${id(caller.id)}.id\npolicy = jsonencode({\n  Version = "2012-10-17"\n  Statement = [{\n    Effect   = "Allow"\n    Action   = ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"]\n    Resource = var.approved_model_arns\n  }]\n})`))
  }
  for (const p of has('files')) {
    const n = id(p.id)
    out.push(`# ${p.name}. ${p.spec.why}`, block('aws_s3_bucket', n, `bucket_prefix = "${dash(s.id)}-${dash(p.id)}-"`), block('aws_s3_bucket_public_access_block', n, `bucket                  = aws_s3_bucket.${n}.id\nblock_public_acls       = true\nblock_public_policy     = true\nignore_public_acls      = true\nrestrict_public_buckets = true`), block('aws_s3_bucket_versioning', n, `bucket = aws_s3_bucket.${n}.id\nversioning_configuration {\n  status = "Enabled"\n}`))
  }
  for (const p of has('queue')) { const n = id(p.id); out.push(`# ${p.name}. Work that fails five times waits in a second queue for a person to look at.`, block('aws_sqs_queue', `${n}_failed`, `name                      = "\${local.name}-${dash(p.id)}-failed"\nmessage_retention_seconds = 1209600\nsqs_managed_sse_enabled   = true`), block('aws_sqs_queue', n, `name                       = "\${local.name}-${dash(p.id)}"\nvisibility_timeout_seconds = ${Math.min(43200, Math.ceil(a.scenario.slo.p95 * 3))}\nsqs_managed_sse_enabled    = true\nredrive_policy = jsonencode({\n  deadLetterTargetArn = aws_sqs_queue.${n}_failed.arn\n  maxReceiveCount     = 5\n})`)) }
  for (const p of has('db', 'features')) out.push(`# ${p.name}. ${p.spec.why}`, p.product.id === 'db-rds' ? `# ${p.product.name}: use your own database module here.\n` : block('aws_dynamodb_table', id(p.id), `name         = "\${local.name}-${dash(p.id)}"\nbilling_mode = "PAY_PER_REQUEST"\nhash_key     = "id"\nattribute {\n  name = "id"\n  type = "S"\n}\npoint_in_time_recovery {\n  enabled = true\n}\nserver_side_encryption {\n  enabled = true\n}`))
  for (const p of has('cache')) out.push(`# ${p.name}. ${p.spec.why}`, block('aws_elasticache_serverless_cache', id(p.id), `name               = "\${local.name}-${dash(p.id)}"\nengine             = "valkey"\nsubnet_ids         = var.private_subnet_ids\nsecurity_group_ids = var.security_group_ids`))
  for (const p of has('vector')) if (p.product.id === 'vector-aoss') out.push(`# ${p.name}. ${p.spec.why}`, block('aws_opensearchserverless_security_policy', id(p.id), `name = "\${substr(local.name, 0, 24)}-enc"\ntype = "encryption"\npolicy = jsonencode({\n  Rules = [{\n    ResourceType = "collection"\n    Resource     = ["collection/\${substr(local.name, 0, 24)}-${dash(p.id).slice(0, 6)}"]\n  }]\n  AWSOwnedKey = true\n})`), block('aws_opensearchserverless_collection', id(p.id), `name       = "\${substr(local.name, 0, 24)}-${dash(p.id).slice(0, 6)}"\ntype       = "VECTORSEARCH"\ndepends_on = [aws_opensearchserverless_security_policy.${id(p.id)}]`)); else notes.push(`${p.name}: ${p.product.name}`)
  for (const p of has('guard')) out.push(`# ${p.name}. ${p.spec.why}`, block('aws_bedrock_guardrail', id(p.id), `name                      = "\${local.name}-${dash(p.id)}"\nblocked_input_messaging   = "I can’t help with that here."\nblocked_outputs_messaging = "I can’t share that. Let me pass you to a person."\ncontent_policy_config {\n  filters_config {\n    type            = "PROMPT_ATTACK"\n    input_strength  = "HIGH"\n    output_strength = "NONE"\n  }\n  filters_config {\n    type            = "MISCONDUCT"\n    input_strength  = "HIGH"\n    output_strength = "HIGH"\n  }\n}${s.data.some((d) => ['personal', 'health', 'payment'].includes(d)) ? '\nsensitive_information_policy_config {\n  pii_entities_config {\n    type   = "CREDIT_DEBIT_CARD_NUMBER"\n    action = "BLOCK"\n  }\n  pii_entities_config {\n    type   = "EMAIL"\n    action = "ANONYMIZE"\n  }\n}' : ''}`))
  for (const p of has('stream')) out.push(`# ${p.name}. ${p.spec.why}`, block('aws_kinesis_stream', id(p.id), `name             = "\${local.name}-${dash(p.id)}"\nretention_period = 48\nencryption_type  = "KMS"\nkms_key_id       = "alias/aws/kinesis"\nstream_mode_details {\n  stream_mode = "ON_DEMAND"\n}`))
  for (const p of has('browser')) out.push(`# ${p.name}. ${p.spec.why}`, block('aws_bedrockagentcore_browser', id(p.id), `name        = replace("\${local.name}_${id(p.id)}", "-", "_")\ndescription = ${q(p.spec.why)}\nnetwork_configuration {\n  network_mode = "VPC"\n  vpc_config {\n    security_groups = var.security_group_ids\n    subnets         = var.private_subnet_ids\n  }\n}`))
  for (const p of has('sandbox')) if (p.product.id === 'sandbox-agentcore') out.push(`# ${p.name}. ${p.spec.why}`, block('aws_bedrockagentcore_code_interpreter', id(p.id), `name        = replace("\${local.name}_${id(p.id)}", "-", "_")\ndescription = ${q(p.spec.why)}\nnetwork_configuration {\n  network_mode = "SANDBOX"\n}`))
  for (const p of has('tools')) if (p.product.id === 'tools-agentcore') out.push(`# ${p.name}, speaking MCP. Only callers with a signed AWS identity get in.`, `data "aws_iam_policy_document" "gateway_assume" {\n  statement {\n    actions = ["sts:AssumeRole"]\n    principals {\n      type        = "Service"\n      identifiers = ["bedrock-agentcore.amazonaws.com"]\n    }\n  }\n}\n`, block('aws_iam_role', `${id(p.id)}_gateway`, `name               = "\${local.name}-gateway"\nassume_role_policy = data.aws_iam_policy_document.gateway_assume.json`), block('aws_bedrockagentcore_gateway', id(p.id), `name            = "\${local.name}-${dash(p.id)}"\ndescription     = ${q(p.spec.why)}\nauthorizer_type = "AWS_IAM"\nprotocol_type   = "MCP"\nrole_arn        = aws_iam_role.${id(p.id)}_gateway.arn`))
  if (a.design.knobs.links) {
    out.push('# Private links: calls to these services never touch the public internet.')
    for (const d of doors(parts)) { const gate = d === 's3' || d === 'dynamodb'; out.push(block('aws_vpc_endpoint', id(d), `vpc_id            = var.vpc_id\nservice_name      = "com.amazonaws.\${var.region}.${d}"\nvpc_endpoint_type = ${q(gate ? 'Gateway' : 'Interface')}\n${gate ? 'route_table_ids   = var.private_route_table_ids' : 'private_dns_enabled = true\nsubnet_ids          = var.private_subnet_ids\nsecurity_group_ids  = var.security_group_ids'}`)) }
  }
  const lane = booked(parts)
  if (lane?.booked) out.push(`# Reserved capacity is ordered through your AWS account team, not with Terraform. This design asks for ${fmt(lane.booked.units * 1000)} tokens a minute of ${lane.product.name}.\n# ${a.design.knobs.spill ? 'Anything above that goes to the standard tier by itself.' : 'The application must refuse anything above that. AWS would send it to the standard tier.'}\n`)
  out.push('# Keys live here, never in code or prompts.', block('aws_secretsmanager_secret', 'keys', 'name                    = "${local.name}/keys"\nrecovery_window_in_days = 30'))
  out.push('# Tells a person before the money is gone.', block('aws_budgets_budget', 'monthly', `name         = local.name\nbudget_type  = "COST"\nlimit_amount = tostring(var.monthly_budget)\nlimit_unit   = "USD"\ntime_unit    = "MONTHLY"\ncost_filter {\n  name   = "TagKeyValue"\n  values = ["user:system$\${local.system}"]\n}\nnotification {\n  comparison_operator        = "GREATER_THAN"\n  threshold                  = 80\n  threshold_type             = "PERCENTAGE"\n  notification_type          = "FORECASTED"\n  subscriber_email_addresses = [var.alert_email]\n}`))
  const done = new Set(['files', 'queue', 'db', 'features', 'cache', 'vector', 'guard', 'stream', 'secrets', 'model', 'embed', 'rerank', 'browser']), made = new Set(['tools-agentcore', 'sandbox-agentcore'])
  for (const p of parts) if (!isService(p) && !done.has(p.kind) && !made.has(p.product.id) && !['channel', 'external', 'approval', 'policy'].includes(p.kind)) notes.push(`${p.name}: ${p.product.name}`)
  if (notes.length) out.push(`# Set these up with your own modules, or in the console first:\n${notes.map((n) => `#   ${n}`).join('\n')}\n`)
  const vars = [common(a), variable('region', 'string', 'Where it runs', q(region)), variable('private_subnet_ids', 'list(string)', 'Private subnets, in at least two zones'), variable('security_group_ids', 'list(string)', 'What may talk to these services'), ...(a.design.knobs.links ? [variable('vpc_id', 'string', 'Your own network'), ...(doors(parts).some((d) => d === 's3' || d === 'dynamodb') ? [variable('private_route_table_ids', 'list(string)', 'The route tables of the private subnets')] : [])] : []), ...(models.length && caller ? [variable('approved_model_arns', 'list(string)', 'The exact models this system may call')] : [])].join('\n')
  return [{ name: 'main.tf', text: tidy(out.join('\n')), kind: 'hcl' }, { name: 'variables.tf', text: tidy(vars), kind: 'hcl' }]
}

/* -------------------------------- Azure --------------------------------- */
function azure(a: Assessment, parts: Part[]): File[] {
  const s = a.scenario, out: string[] = [], notes: string[] = []
  const services = parts.filter(isService), has = (...k: string[]) => parts.filter((p) => k.includes(p.kind) && !isService(p))
  const place = 'location            = azurerm_resource_group.main.location\nresource_group_name = azurerm_resource_group.main.name\ntags                = local.tags'
  const short = id(s.id).replace(/_/g, '').slice(0, 12)
  out.push(head(a), `terraform {
  required_version = ">= 1.7"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}

provider "azurerm" {
  features {}
  subscription_id = var.subscription_id
}

data "azurerm_client_config" "me" {}

locals {
  system = ${q(s.id)}
  name   = "${'${local.system}-${var.environment}'}"
  short  = "${short}${'${var.environment}'}"
  tags = {
    environment           = var.environment
    owner                 = var.owner
    "cost-center"         = var.cost_center
    "managed-by"          = "terraform"
    system                = local.system
    "data-classification" = ${q(dataClass(s.data))}
  }
}
`, block('azurerm_resource_group', 'main', 'name     = "rg-${local.name}"\nlocation = var.location\ntags     = local.tags'), block('azurerm_log_analytics_workspace', 'main', `name                = "log-\${local.name}"\n${place}\nsku                 = "PerGB2018"\nretention_in_days   = 90`))
  if (services.length) out.push(block('azurerm_container_app_environment', 'main', `name                       = "cae-\${local.name}"\n${place}\nlog_analytics_workspace_id = azurerm_log_analytics_workspace.main.id`))
  for (const p of services) {
    const z = sizes(p), name = dash(p.id).slice(0, 30)
    out.push(`# ${p.name}. ${p.spec.why}`, block('azurerm_container_app', id(p.id), `name                         = ${q(name)}
container_app_environment_id = azurerm_container_app_environment.main.id
resource_group_name          = azurerm_resource_group.main.name
revision_mode                = "Single"
tags                         = local.tags
identity {
  type = "SystemAssigned"
}
template {
  min_replicas = ${z.min}
  max_replicas = ${Math.min(1000, z.max)}
  container {
    name   = ${q(name)}
    image  = "\${var.image_registry}/${dash(p.id)}:\${var.image_tag}"
    cpu    = 1
    memory = "2Gi"
${settings(a, p).map(([k, v]) => `    env {\n      name  = ${q(k)}\n      value = ${q(v)}\n    }`).join('\n')}
  }
}
ingress {
  external_enabled = false
  target_port      = 8080
  traffic_weight {
    latest_revision = true
    percentage      = 100
  }
}`))
  }
  const caller = services.find((p) => p.kind === 'modelgw') ?? services.find((p) => p.kind === 'app') ?? services[0]
  const models = has('model', 'embed', 'image', 'video').filter((p) => !p.product.model?.selfHosted), shut = a.design.knobs.links ? '\npublic_network_access_enabled = false' : '', lane = booked(parts), ends: [string, string, string][] = []
  if (models.length) {
    ends.push(['models', 'azurerm_cognitive_account.models.id', 'account'])
    out.push(`# Models: ${models.map((m) => m.product.name).join(', ')}. Add one deployment for each, with the exact name and version you approved.`, block('azurerm_cognitive_account', 'models', `name                  = "oai-\${local.name}"\n${place}\nkind                  = "OpenAI"\nsku_name              = "S0"\ncustom_subdomain_name = "oai-\${local.name}"\nlocal_auth_enabled    = false${shut}`))
    out.push(block('azurerm_cognitive_deployment', 'approved', `for_each             = var.approved_models\nname                 = each.key\ncognitive_account_id = azurerm_cognitive_account.models.id\nmodel {\n  format  = "OpenAI"\n  name    = each.value.name\n  version = each.value.version\n}\nsku {\n  name     = ${q(a.design.knobs.regional ? 'Standard' : 'GlobalStandard')}\n  capacity = each.value.thousand_tokens_a_minute\n}`))
    if (lane?.booked) out.push(`# Reserved capacity, sized on today’s busiest minute.${a.design.knobs.spill ? ' Turn on overflow to the standard deployment in the portal or with Bicep.' : ''}`, block('azurerm_cognitive_deployment', 'reserved', `name                 = "\${var.reserved_model.name}-reserved"\ncognitive_account_id = azurerm_cognitive_account.models.id\nmodel {\n  format  = "OpenAI"\n  name    = var.reserved_model.name\n  version = var.reserved_model.version\n}\nsku {\n  name     = ${q(a.design.knobs.regional ? 'ProvisionedManaged' : 'GlobalProvisionedManaged')}\n  capacity = ${lane.booked.units}\n}`))
    if (caller) out.push(block('azurerm_role_assignment', 'models', `scope                = azurerm_cognitive_account.models.id\nrole_definition_name = "Cognitive Services OpenAI User"\nprincipal_id         = azurerm_container_app.${id(caller.id)}.identity[0].principal_id`))
  }
  if (has('files').length) { out.push(block('azurerm_storage_account', 'main', `name                            = substr("st\${local.short}", 0, 24)\n${place}\naccount_tier                    = "Standard"\naccount_replication_type        = "ZRS"\npublic_network_access_enabled   = false\nallow_nested_items_to_be_public = false\nmin_tls_version                 = "TLS1_2"`)); for (const p of has('files')) out.push(`# ${p.name}. ${p.spec.why}`, block('azurerm_storage_container', id(p.id), `name               = ${q(dash(p.id))}\nstorage_account_id = azurerm_storage_account.main.id`)) }
  if (has('queue').length) { out.push(block('azurerm_servicebus_namespace', 'main', `name                = "sb-\${local.name}"\n${place}\nsku                 = "Standard"`)); for (const p of has('queue')) out.push(`# ${p.name}. Work that fails five times is set aside for a person to look at.`, block('azurerm_servicebus_queue', id(p.id), `name                                 = ${q(dash(p.id))}\nnamespace_id                         = azurerm_servicebus_namespace.main.id\nmax_delivery_count                   = 5\nlock_duration                        = "PT5M"\ndead_lettering_on_message_expiration = true`)) }
  for (const p of has('db', 'features')) out.push(`# ${p.name}. ${p.spec.why}`, p.product.id === 'db-azpg' ? `# ${p.product.name}: use your own database module here.\n` : block('azurerm_cosmosdb_account', id(p.id), `name                = "cosmos-\${local.name}-${dash(p.id)}"\n${place}\noffer_type          = "Standard"\nkind                = "GlobalDocumentDB"\nconsistency_policy {\n  consistency_level = "Session"\n}\ngeo_location {\n  location          = azurerm_resource_group.main.location\n  failover_priority = 0\n}\nbackup {\n  type = "Continuous"\n}`))
  for (const p of has('vector')) out.push(`# ${p.name}. ${p.spec.why}`, block('azurerm_search_service', id(p.id), `name                          = "srch-\${local.name}"\n${place}\nsku                           = "standard"\nreplica_count                 = 2\nlocal_authentication_enabled  = false\npublic_network_access_enabled = false\nidentity {\n  type = "SystemAssigned"\n}`))
  for (const p of has('stream')) out.push(`# ${p.name}. ${p.spec.why}`, block('azurerm_eventhub_namespace', id(p.id), `name                     = "evh-\${local.name}"\n${place}\nsku                      = "Standard"\nauto_inflate_enabled     = true\nmaximum_throughput_units = 20`))
  for (const p of has('guard')) out.push(`# ${p.name}. ${p.spec.why}`, block('azurerm_cognitive_account', id(p.id), `name                  = "safe-\${local.name}"\n${place}\nkind                  = "ContentSafety"\nsku_name              = "S0"\ncustom_subdomain_name = "safe-\${local.name}"\nlocal_auth_enabled    = false`))
  if (a.design.knobs.links) {
    if (has('files').length) ends.push(['storage', 'azurerm_storage_account.main.id', 'blob'])
    for (const p of has('vector')) ends.push([id(p.id), `azurerm_search_service.${id(p.id)}.id`, 'searchService'])
    for (const p of has('db', 'features')) if (p.product.id === 'db-cosmos') ends.push([id(p.id), `azurerm_cosmosdb_account.${id(p.id)}.id`, 'Sql'])
    for (const p of has('stream')) ends.push([id(p.id), `azurerm_eventhub_namespace.${id(p.id)}.id`, 'namespace'])
    for (const p of has('guard')) ends.push([id(p.id), `azurerm_cognitive_account.${id(p.id)}.id`, 'account'])
    ends.push(['keys', 'azurerm_key_vault.keys.id', 'vault'])
    out.push('# Private links: each service gets an address inside your own network. Point private DNS at them as well.')
    for (const [name, target, group] of ends) out.push(block('azurerm_private_endpoint', name, `name                = "pe-\${local.name}-${dash(name)}"\n${place}\nsubnet_id           = var.private_subnet_id\nprivate_service_connection {\n  name                           = ${q(dash(name))}\n  private_connection_resource_id = ${target}\n  subresource_names              = [${q(group)}]\n  is_manual_connection           = false\n}`))
  }
  out.push('# Keys live here, never in code or prompts.', block('azurerm_key_vault', 'keys', `name                       = substr("kv\${local.short}", 0, 24)\n${place}\ntenant_id                  = data.azurerm_client_config.me.tenant_id\nsku_name                   = "standard"\nrbac_authorization_enabled = true\npurge_protection_enabled   = true`))
  out.push('# Tells a person before the money is gone.', block('azurerm_consumption_budget_resource_group', 'monthly', 'name              = local.name\nresource_group_id = azurerm_resource_group.main.id\namount            = var.monthly_budget\ntime_grain        = "Monthly"\ntime_period {\n  start_date = var.budget_start\n}\nnotification {\n  threshold      = 80\n  operator       = "GreaterThan"\n  threshold_type = "Forecasted"\n  contact_emails = [var.alert_email]\n}'))
  const done = new Set(['files', 'queue', 'db', 'features', 'vector', 'guard', 'stream', 'secrets', 'model', 'embed', 'monitor', 'image', 'video'])
  for (const p of parts) if (!isService(p) && !done.has(p.kind) && !['channel', 'external', 'approval', 'policy'].includes(p.kind)) notes.push(`${p.name}: ${p.product.name}`)
  if (notes.length) out.push(`# Set these up with your own modules, or in the portal first:\n${notes.map((n) => `#   ${n}`).join('\n')}\n`)
  const vars = [common(a), variable('subscription_id', 'string', 'The subscription it runs in'), variable('location', 'string', 'Where it runs', q(a.design.area === 'eu' ? 'westeurope' : 'eastus')), variable('budget_start', 'string', 'First day of a month, such as 2027-02-01T00:00:00Z'), ...(models.length ? [variable('approved_models', 'map(object({ name = string, version = string, thousand_tokens_a_minute = number }))', 'The exact models this system may call')] : []), ...(lane?.booked && models.length ? [variable('reserved_model', 'object({ name = string, version = string })', 'The model that gets reserved capacity')] : []), ...(a.design.knobs.links ? [variable('private_subnet_id', 'string', 'The subnet that holds private endpoints')] : [])].join('\n')
  return [{ name: 'main.tf', text: tidy(out.join('\n')), kind: 'hcl' }, { name: 'variables.tf', text: tidy(vars), kind: 'hcl' }]
}

/* ------------------------------ Google Cloud ----------------------------- */
function gcp(a: Assessment, parts: Part[]): File[] {
  const s = a.scenario, out: string[] = [], notes: string[] = []
  const services = parts.filter(isService), has = (...k: string[]) => parts.filter((p) => k.includes(p.kind) && !isService(p))
  out.push(head(a), `terraform {
  required_version = ">= 1.7"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 7.0"
    }
  }
}

provider "google" {
  project        = var.project
  region         = var.region
  default_labels = local.labels
}

locals {
  system = ${q(s.id)}
  name   = "${'${local.system}-${var.environment}'}"
  # Google Cloud labels must be lower case, so the standard tags are written this way.
  labels = {
    environment         = lower(var.environment)
    owner               = lower(replace(var.owner, "/[^a-zA-Z0-9_-]/", "-"))
    cost_center         = lower(replace(var.cost_center, "/[^a-zA-Z0-9_-]/", "-"))
    managed_by          = "terraform"
    system              = local.system
    data_classification = ${q(dataClass(s.data))}
  }
}
`)
  for (const p of services) {
    const n = id(p.id), z = sizes(p), account = dash(`${s.id}-${p.id}`).slice(0, 28).replace(/-$/, '')
    out.push(`# ${p.name}. ${p.spec.why}`, block('google_service_account', n, `account_id   = ${q(account)}\ndisplay_name = ${q(`${s.title}: ${p.name}`.slice(0, 95))}`), block('google_cloud_run_v2_service', n, `name                = "\${local.name}-${dash(p.id)}"
location            = var.region
ingress             = "INGRESS_TRAFFIC_INTERNAL_ONLY"
deletion_protection = true
template {
  service_account                  = google_service_account.${n}.email
  timeout                          = "${Math.min(3600, Math.ceil(a.design.knobs.timeoutS))}s"
  max_instance_request_concurrency = ${Math.max(1, Math.min(1000, p.slots))}
  scaling {
    min_instance_count = ${z.min}
    max_instance_count = ${z.max}
  }
  containers {
    image = "\${var.image_registry}/${dash(p.id)}:\${var.image_tag}"
    resources {
      limits = {
        cpu    = "1"
        memory = "2Gi"
      }
    }
${settings(a, p).map(([k, v]) => `    env {\n      name  = ${q(k)}\n      value = ${q(v)}\n    }`).join('\n')}
  }
}`))
  }
  const caller = services.find((p) => p.kind === 'modelgw') ?? services.find((p) => p.kind === 'app') ?? services[0]
  const models = has('model', 'embed', 'rerank', 'image', 'video').filter((p) => !p.product.model?.selfHosted)
  if (models.length && caller) out.push(`# Only ${caller.name} may call models: ${models.map((m) => m.product.name).join(', ')}.`, block('google_project_iam_member', 'models', `project = var.project\nrole    = "roles/aiplatform.user"\nmember  = "serviceAccount:\${google_service_account.${id(caller.id)}.email}"`))
  for (const p of has('files')) out.push(`# ${p.name}. ${p.spec.why}`, block('google_storage_bucket', id(p.id), `name                        = "\${var.project}-\${local.name}-${dash(p.id)}"\nlocation                    = var.region\nuniform_bucket_level_access = true\npublic_access_prevention    = "enforced"\nversioning {\n  enabled = true\n}`))
  for (const p of has('queue', 'stream')) { const n = id(p.id); out.push(`# ${p.name}. Work that fails five times goes to a second topic for a person to look at.`, block('google_pubsub_topic', n, `name = "\${local.name}-${dash(p.id)}"`), block('google_pubsub_topic', `${n}_failed`, `name = "\${local.name}-${dash(p.id)}-failed"`), block('google_pubsub_subscription', n, `name                 = "\${local.name}-${dash(p.id)}"\ntopic                = google_pubsub_topic.${n}.id\nack_deadline_seconds = 600\ndead_letter_policy {\n  dead_letter_topic     = google_pubsub_topic.${n}_failed.id\n  max_delivery_attempts = 5\n}\nretry_policy {\n  minimum_backoff = "10s"\n  maximum_backoff = "600s"\n}`)) }
  for (const p of has('db', 'features')) out.push(`# ${p.name}. ${p.spec.why}`, p.product.id === 'db-sql' ? `# ${p.product.name}: use your own database module here.\n` : block('google_firestore_database', id(p.id), `name                              = "\${local.name}-${dash(p.id)}"\nlocation_id                       = var.region\ntype                              = "FIRESTORE_NATIVE"\npoint_in_time_recovery_enablement = "POINT_IN_TIME_RECOVERY_ENABLED"\ndelete_protection_state           = "DELETE_PROTECTION_ENABLED"`))
  for (const p of has('cache')) out.push(`# ${p.name}. ${p.spec.why}`, block('google_redis_instance', id(p.id), `name                    = "\${local.name}-${dash(p.id)}"\nregion                  = var.region\ntier                    = "STANDARD_HA"\nmemory_size_gb          = 5\nauth_enabled            = true\ntransit_encryption_mode = "SERVER_AUTHENTICATION"`))
  const lane = booked(parts)
  if (a.design.knobs.links) out.push('# One private address for every Google API. Point private DNS for googleapis.com at it as well.', block('google_compute_global_address', 'google_apis', 'name         = "${local.name}-google-apis"\naddress_type = "INTERNAL"\npurpose      = "PRIVATE_SERVICE_CONNECT"\nnetwork      = var.network_id\naddress      = var.private_api_address'), block('google_compute_global_forwarding_rule', 'google_apis', `name                  = ${q(s.id.replace(/[^a-z0-9]/g, '').slice(0, 18))}\ntarget                = "all-apis"\nnetwork               = var.network_id\nip_address            = google_compute_global_address.google_apis.id\nload_balancing_scheme = ""`))
  if (lane?.booked) out.push(`# Reserved capacity is ordered in the console, not with Terraform. This design asks for ${lane.booked.units} units (GSU) of ${lane.product.name}.\n# ${a.design.knobs.spill ? 'Overflow pays by the token unless a request forbids it.' : 'Send the header X-Vertex-AI-LLM-Request-Type: dedicated, so nothing pays by the token.'}\n`)
  out.push('# Keys live here, never in code or prompts.', block('google_secret_manager_secret', 'keys', 'secret_id = "${local.name}-keys"\nreplication {\n  user_managed {\n    replicas {\n      location = var.region\n    }\n  }\n}'))
  out.push('# Tells a person before the money is gone.', block('google_monitoring_notification_channel', 'owner', 'display_name = "${local.name} owner"\ntype         = "email"\nlabels = {\n  email_address = var.alert_email\n}'), block('google_billing_budget', 'monthly', 'billing_account = var.billing_account\ndisplay_name    = local.name\nbudget_filter {\n  projects = ["projects/${var.project}"]\n  labels = {\n    system = local.system\n  }\n}\namount {\n  specified_amount {\n    currency_code = "USD"\n    units         = tostring(var.monthly_budget)\n  }\n}\nthreshold_rules {\n  threshold_percent = 0.8\n  spend_basis       = "FORECASTED_SPEND"\n}\nall_updates_rule {\n  monitoring_notification_channels = [google_monitoring_notification_channel.owner.id]\n}'))
  const done = new Set(['files', 'queue', 'stream', 'db', 'features', 'cache', 'secrets', 'model', 'embed', 'rerank', 'image', 'video'])
  for (const p of parts) if (!isService(p) && !done.has(p.kind) && !['channel', 'external', 'approval', 'policy'].includes(p.kind)) notes.push(`${p.name}: ${p.product.name}`)
  if (notes.length) out.push(`# Set these up with your own modules, or in the console first:\n${notes.map((n) => `#   ${n}`).join('\n')}\n`)
  const vars = [common(a), variable('project', 'string', 'The project it runs in'), variable('billing_account', 'string', 'The billing account for the budget alert'), variable('region', 'string', 'Where it runs', q(a.design.area === 'eu' ? 'europe-west4' : 'us-central1')), ...(a.design.knobs.links ? [variable('network_id', 'string', 'Your own network'), variable('private_api_address', 'string', 'A free address in that network, such as 10.255.0.2')] : [])].join('\n')
  return [{ name: 'main.tf', text: tidy(out.join('\n')), kind: 'hcl' }, { name: 'variables.tf', text: tidy(vars), kind: 'hcl' }]
}

/* ------------------------------- Kubernetes ------------------------------- */
export function kubernetes(a: Assessment, parts: Part[]): File {
  const s = a.scenario, ns = dash(s.id), arm = a.design.knobs.arm
  const services = parts.filter(isService)
  const labels = (extra: string, pad: string) => [`system: ${ns}`, `managed-by: gitops`, `data-classification: ${dataClass(s.data)}`, ...(extra ? [`app: ${extra}`] : [])].map((l) => pad + l).join('\n')
  const docs = [`apiVersion: v1
kind: Namespace
metadata:
  name: ${ns}
  labels:
${labels('', '    ')}
    pod-security.kubernetes.io/enforce: restricted
  annotations:
    owner: "fill in"
    cost-center: "fill in"`, `# Nothing may talk to anything until you say so.
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: closed-by-default
  namespace: ${ns}
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]`, `# Parts of this system may talk to each other, and look up names.
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: inside-only
  namespace: ${ns}
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
  ingress:
    - from:
        - podSelector: {}
  egress:
    - to:
        - podSelector: {}
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: kube-system
      ports:
        - protocol: UDP
          port: 53`]
  for (const p of services) {
    const n = dash(p.id), z = sizes(p)
    docs.push(`# ${p.name}. ${p.spec.why}
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${n}
  namespace: ${ns}
  labels:
${labels(n, '    ')}
spec:
  replicas: ${z.min}
  selector:
    matchLabels:
      app: ${n}
  template:
    metadata:
      labels:
${labels(n, '        ')}
    spec:
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        seccompProfile:
          type: RuntimeDefault
${arm ? '      nodeSelector:\n        kubernetes.io/arch: arm64\n' : ''}      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: topology.kubernetes.io/zone
          whenUnsatisfiable: ScheduleAnyway
          labelSelector:
            matchLabels:
              app: ${n}
      containers:
        - name: ${n}
          image: registry.example.internal/${n}:set-a-fixed-version
          ports:
            - containerPort: 8080
          env:
${settings(a, p).map(([k, v]) => `            - name: ${k}\n              value: ${q(v)}`).join('\n')}
          resources:
            requests:
              cpu: "1"
              memory: 2Gi
            limits:
              memory: 2Gi
          readinessProbe:
            httpGet:
              path: /ready
              port: 8080
          livenessProbe:
            httpGet:
              path: /alive
              port: 8080
            initialDelaySeconds: 20
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: [ALL]`, `apiVersion: v1
kind: Service
metadata:
  name: ${n}
  namespace: ${ns}
spec:
  selector:
    app: ${n}
  ports:
    - port: 80
      targetPort: 8080`, `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: ${n}
  namespace: ${ns}
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: ${n}
  minReplicas: ${z.min}
  maxReplicas: ${z.max}
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 65`, `apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: ${n}
  namespace: ${ns}
spec:
  minAvailable: 1
  selector:
    matchLabels:
      app: ${n}`)
  }
  const rest = parts.filter((p) => !isService(p) && !['channel', 'external', 'approval', 'policy'].includes(p.kind))
  return { name: 'kubernetes.yaml', kind: 'yaml', text: `${head(a)}${rest.length ? `# Install these separately, and keep them patched:\n${rest.map((p) => `#   ${p.name}: ${p.product.name}`).join('\n')}\n` : ''}---\n${docs.join('\n---\n')}\n` }
}
const tidy = (t: string) => `${align(t.replace(/\n{3,}/g, '\n\n').trim())}\n`
/** Lines up the equals signs the way the standard formatter does. */
function align(text: string): string {
  const lines = text.split('\n'), out: string[] = []
  for (let i = 0; i < lines.length;) {
    const group: [string, string, string][] = []
    while (i < lines.length) { const m = /^(\s*)([\w"-]+)\s*= (.*[^{[(])$/.exec(lines[i]!); if (!m || (group.length && m[1] !== group[0]![0])) break; group.push([m[1]!, m[2]!, m[3]!]); i++ }
    if (!group.length) { out.push(lines[i]!); i++; continue }
    const wide = Math.max(...group.map((g) => g[1].length))
    for (const [pad, key, value] of group) out.push(`${pad}${key.padEnd(wide)} = ${value}`)
  }
  return out.join('\n')
}

export function infrastructure(a: Assessment): File[] {
  const { target, base } = a.design, all = [...a.parts.values()]
  const make: Record<Cloud, (a: Assessment, p: Part[]) => File[]> = { aws, azure, gcp }
  if (target === 'neutral') return [kubernetes(a, all)]
  if (target !== 'hybrid') return make[target](a, all)
  const home = all.filter((p) => p.product.onPrem || /-(dc|open)$/.test(p.product.id)), cloud = all.filter((p) => !home.includes(p))
  return [...make[base](a, cloud), kubernetes(a, home)]
}
export const STANDARD_TAGS = TAGS

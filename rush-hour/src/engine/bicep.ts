import { budget, dash, dataClass, head, isService, settings, sizes, type File } from './infra.ts'
import type { Assessment, Part } from './model.ts'

/** The Azure design as Bicep. Like the Terraform, it is a starting point to read, plan and approve. It applies nothing. */
const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\$\{/g, '\\${')}'`
const id = (s: string) => s.replace(/[^a-zA-Z0-9]+(.)?/g, (_, c: string | undefined) => (c ?? '').toUpperCase())
const ROLE = '5e0bd9bd-7b93-4f28-af87-19fc36ad61bd' // Cognitive Services OpenAI User

export function bicep(a: Assessment, parts: Part[] = [...a.parts.values()]): File[] {
  const s = a.scenario, k = a.design.knobs, out: string[] = [], notes: string[] = [], used: string[] = []
  const services = parts.filter(isService), has = (...kinds: string[]) => parts.filter((p) => kinds.includes(p.kind) && !isService(p) && p.product.vendor === 'Azure')
  const short = s.id.replace(/[^a-z0-9]/g, '').slice(0, 12), open = k.links ? "'Disabled'" : "'Enabled'", res = (name: string, type: string, body: string, more = '') => { used.push(name); out.push(`resource ${name} '${type}' = ${more}{\n${body.trim().split('\n').map((l) => (l ? `  ${l}` : l)).join('\n')}\n}\n`) }
  const say = (p: Part, extra = '') => out.push(`// ${p.name}. ${extra || p.spec.why}`)
  const ends: { name: string; target: string; group: string; label: string }[] = []
  res('logs', 'Microsoft.OperationalInsights/workspaces@2023-09-01', "name: 'log-${name}'\nlocation: location\ntags: tags\nproperties: {\n  sku: {\n    name: 'PerGB2018'\n  }\n  retentionInDays: 90\n}")
  if (services.length) res('apps', 'Microsoft.App/managedEnvironments@2024-03-01', "name: 'cae-${name}'\nlocation: location\ntags: tags\nproperties: {\n  appLogsConfiguration: {\n    destination: 'log-analytics'\n    logAnalyticsConfiguration: {\n      customerId: logs.properties.customerId\n      sharedKey: logs.listKeys().primarySharedKey\n    }\n  }\n}")
  for (const p of services) {
    const z = sizes(p), name = dash(p.id).slice(0, 30)
    say(p)
    res(id(`app-${p.id}`), 'Microsoft.App/containerApps@2024-03-01', `name: ${q(name)}
location: location
tags: tags
identity: {
  type: 'SystemAssigned'
}
properties: {
  managedEnvironmentId: apps.id
  configuration: {
    activeRevisionsMode: 'Single'
    ingress: {
      external: false
      targetPort: 8080
    }
  }
  template: {
    containers: [
      {
        name: ${q(name)}
        image: '\${imageRegistry}/${dash(p.id)}:\${imageTag}'
        resources: {
          cpu: json('1.0')
          memory: '2Gi'
        }
        env: [
${settings(a, p).map(([n, v]) => `          {\n            name: ${q(n)}\n            value: ${q(v)}\n          }`).join('\n')}
        ]
      }
    ]
    scale: {
      minReplicas: ${z.min}
      maxReplicas: ${Math.min(1000, z.max)}
    }
  }
}`)
  }
  const caller = services.find((p) => p.kind === 'modelgw') ?? services.find((p) => p.kind === 'app') ?? services[0], models = has('model', 'embed', 'image', 'video').filter((p) => !p.product.model?.selfHosted), main = [...a.parts.values()].find((p) => p.booked)
  if (models.length) {
    out.push(`// Models: ${models.map((m) => m.product.name).join(', ')}. Give one deployment for each, with the exact name and version you approved.`)
    res('models', 'Microsoft.CognitiveServices/accounts@2025-06-01', `name: 'oai-\${name}'\nlocation: location\ntags: tags\nkind: 'OpenAI'\nsku: {\n  name: 'S0'\n}\nproperties: {\n  customSubDomainName: 'oai-\${name}'\n  disableLocalAuth: true\n  publicNetworkAccess: ${open}\n}`)
    used.push('approved')
    out.push(`// Deployments are made one at a time, because the service refuses several at once.\n@batchSize(1)\nresource approved 'Microsoft.CognitiveServices/accounts/deployments@2025-06-01' = [for m in approvedModels: {\n  parent: models\n  name: m.name\n  sku: {\n    name: ${q(k.regional ? 'Standard' : 'GlobalStandard')}\n    capacity: m.thousandTokensAMinute\n  }\n  properties: {\n    model: {\n      format: 'OpenAI'\n      name: m.name\n      version: m.version\n    }\n  }\n}]\n`)
    if (main?.booked) out.push(`// Reserved capacity: ${main.booked.units} units, sized on today’s busiest minute. ${k.spill ? 'Overflow goes to the pay-by-token deployment of the same model.' : 'There is no overflow, so the rest is turned away.'}\nresource reserved 'Microsoft.CognitiveServices/accounts/deployments@2025-06-01' = {\n  parent: models\n  name: '\${reservedModel.name}-reserved'\n  sku: {\n    name: ${q(k.regional ? 'ProvisionedManaged' : 'GlobalProvisionedManaged')}\n    capacity: ${main.booked.units}\n  }\n  properties: {\n    model: {\n      format: 'OpenAI'\n      name: reservedModel.name\n      version: reservedModel.version\n    }\n${k.spill ? '    spilloverDeploymentName: reservedModel.name\n' : ''}  }\n  dependsOn: [\n    approved\n  ]\n}\n`)
    if (caller) res('mayCallModels', 'Microsoft.Authorization/roleAssignments@2022-04-01', `name: guid(models.id, ${q(dash(caller.id))}, '${ROLE}')\nscope: models\nproperties: {\n  principalId: ${id(`app-${caller.id}`)}.identity.principalId\n  principalType: 'ServicePrincipal'\n  roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '${ROLE}')\n}`)
    ends.push({ name: 'models', target: 'models.id', group: 'account', label: 'Azure OpenAI' })
  }
  if (has('files').length) {
    res('storage', 'Microsoft.Storage/storageAccounts@2023-05-01', `name: take('st\${short}', 24)\nlocation: location\ntags: tags\nkind: 'StorageV2'\nsku: {\n  name: 'Standard_ZRS'\n}\nproperties: {\n  allowBlobPublicAccess: false\n  minimumTlsVersion: 'TLS1_2'\n  publicNetworkAccess: 'Disabled'\n  supportsHttpsTrafficOnly: true\n}`)
    res('blobs', 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01', "parent: storage\nname: 'default'")
    for (const p of has('files')) { say(p); res(id(`files-${p.id}`), 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01', `parent: blobs\nname: ${q(dash(p.id))}`) }
    ends.push({ name: 'storage', target: 'storage.id', group: 'blob', label: 'Blob Storage' })
  }
  if (has('queue').length) {
    res('bus', 'Microsoft.ServiceBus/namespaces@2022-10-01-preview', `name: 'sb-\${name}'\nlocation: location\ntags: tags\nsku: {\n  name: ${k.links ? "'Premium'" : "'Standard'"}\n  tier: ${k.links ? "'Premium'" : "'Standard'"}\n}${k.links ? `\nproperties: {\n  publicNetworkAccess: 'Disabled'\n}` : ''}`)
    for (const p of has('queue')) { say(p, 'Work that fails five times is set aside for a person to look at.'); res(id(`queue-${p.id}`), 'Microsoft.ServiceBus/namespaces/queues@2022-10-01-preview', `parent: bus\nname: ${q(dash(p.id))}\nproperties: {\n  maxDeliveryCount: 5\n  lockDuration: 'PT5M'\n  deadLetteringOnMessageExpiration: true\n}`) }
    ends.push({ name: 'bus', target: 'bus.id', group: 'namespace', label: 'Service Bus' })
  }
  for (const p of has('db', 'features').filter((x) => x.product.id === 'db-cosmos')) { const n = id(`db-${p.id}`); say(p); res(n, 'Microsoft.DocumentDB/databaseAccounts@2024-05-15', `name: 'cosmos-\${name}-${dash(p.id)}'\nlocation: location\ntags: tags\nkind: 'GlobalDocumentDB'\nproperties: {\n  databaseAccountOfferType: 'Standard'\n  consistencyPolicy: {\n    defaultConsistencyLevel: 'Session'\n  }\n  locations: [\n    {\n      locationName: location\n      failoverPriority: 0\n    }\n  ]\n  backupPolicy: {\n    type: 'Continuous'\n  }\n  capabilities: [\n    {\n      name: 'EnableServerless'\n    }\n  ]\n  publicNetworkAccess: ${open}\n}`); ends.push({ name: n, target: `${n}.id`, group: 'Sql', label: p.name }) }
  for (const p of has('vector')) { const n = id(`search-${p.id}`); say(p); res(n, 'Microsoft.Search/searchServices@2023-11-01', `name: 'srch-\${name}'\nlocation: location\ntags: tags\nidentity: {\n  type: 'SystemAssigned'\n}\nsku: {\n  name: 'standard'\n}\nproperties: {\n  replicaCount: 2\n  partitionCount: 1\n  disableLocalAuth: true\n  publicNetworkAccess: 'disabled'\n}`); ends.push({ name: n, target: `${n}.id`, group: 'searchService', label: 'AI Search' }) }
  for (const p of has('stream')) { say(p); res(id(`events-${p.id}`), 'Microsoft.EventHub/namespaces@2024-01-01', `name: 'evh-\${name}'\nlocation: location\ntags: tags\nsku: {\n  name: 'Standard'\n  tier: 'Standard'\n}\nproperties: {\n  isAutoInflateEnabled: true\n  maximumThroughputUnits: 20\n  publicNetworkAccess: ${open}\n}`); ends.push({ name: id(`events-${p.id}`), target: `${id(`events-${p.id}`)}.id`, group: 'namespace', label: 'Event Hubs' }) }
  for (const p of has('guard')) { const n = id(`safety-${p.id}`); say(p); res(n, 'Microsoft.CognitiveServices/accounts@2025-06-01', `name: 'safe-\${name}'\nlocation: location\ntags: tags\nkind: 'ContentSafety'\nsku: {\n  name: 'S0'\n}\nproperties: {\n  customSubDomainName: 'safe-\${name}'\n  disableLocalAuth: true\n  publicNetworkAccess: ${open}\n}`); ends.push({ name: n, target: `${n}.id`, group: 'account', label: 'Content Safety' }) }
  out.push('// Keys live here, never in code or prompts.')
  res('vault', 'Microsoft.KeyVault/vaults@2023-07-01', `name: take('kv\${short}', 24)\nlocation: location\ntags: tags\nproperties: {\n  tenantId: tenant().tenantId\n  sku: {\n    family: 'A'\n    name: 'standard'\n  }\n  enableRbacAuthorization: true\n  enablePurgeProtection: true\n  publicNetworkAccess: ${open}\n}`)
  ends.push({ name: 'vault', target: 'vault.id', group: 'vault', label: 'Key Vault' })
  if (k.links) {
    out.push('// Private links: each service gets an address inside your own network. Point private DNS at them as well.')
    for (const e of ends) res(id(`link-${e.name}`), 'Microsoft.Network/privateEndpoints@2023-11-01', `name: 'pe-\${name}-${dash(e.name)}'\nlocation: location\ntags: tags\nproperties: {\n  subnet: {\n    id: privateSubnetId\n  }\n  privateLinkServiceConnections: [\n    {\n      name: ${q(dash(e.name))}\n      properties: {\n        privateLinkServiceId: ${e.target}\n        groupIds: [\n          ${q(e.group)}\n        ]\n      }\n    }\n  ]\n}`)
  }
  out.push('// Tells a person before the money is gone.')
  res('monthly', 'Microsoft.Consumption/budgets@2023-11-01', "name: name\nproperties: {\n  category: 'Cost'\n  amount: monthlyBudget\n  timeGrain: 'Monthly'\n  timePeriod: {\n    startDate: budgetStart\n  }\n  notifications: {\n    soon: {\n      enabled: true\n      operator: 'GreaterThan'\n      threshold: 80\n      thresholdType: 'Forecasted'\n      contactEmails: [\n        alertEmail\n      ]\n    }\n  }\n}")
  const done = new Set(['files', 'queue', 'vector', 'guard', 'stream', 'secrets', 'model', 'embed', 'image', 'video', 'monitor'])
  for (const p of parts) if (!isService(p) && !(done.has(p.kind) && p.product.vendor === 'Azure') && p.product.id !== 'db-cosmos' && !['channel', 'external', 'approval', 'policy'].includes(p.kind)) notes.push(`${p.name}: ${p.product.name}`)
  if (notes.length) out.push(`// Set these up with your own modules, or in the portal first:\n${notes.map((n) => `//   ${n}`).join('\n')}\n`)
  const param = (name: string, type: string, what: string, other?: string) => `@description(${q(what)})\nparam ${name} ${type}${other === undefined ? '' : ` = ${other}`}\n`
  const params = [param('environment', 'string', 'dev, test or prod', "'dev'"), param('owner', 'string', 'The person who answers for this system'), param('costCenter', 'string', 'Where the bill goes'), param('location', 'string', 'Where it runs', 'resourceGroup().location'), ...(services.length ? [param('imageRegistry', 'string', 'Where your container images live, without the image name'), param('imageTag', 'string', 'The version to run. Use a fixed one, never latest')] : []), param('monthlyBudget', 'int', 'An alert is sent before this much is spent in a month, in dollars', String(budget(a))), param('alertEmail', 'string', 'Who hears about it'), param('budgetStart', 'string', 'First day of a month, such as 2027-02-01'),
    ...(models.length ? [`@description('The exact models this system may call')\nparam approvedModels approvedModel[]\n`] : []), ...(main?.booked && models.length ? [`@description('The model that gets reserved capacity. It must be one of the approved models')\nparam reservedModel approvedModel\n`] : []), ...(k.links ? [param('privateSubnetId', 'string', 'The subnet that holds private endpoints')] : [])]
  const type = models.length ? "type approvedModel = {\n  name: string\n  version: string\n  @description('Thousands of tokens a minute')\n  thousandTokensAMinute: int\n}\n\n" : ''
  const body = `${head(a, '//')}targetScope = 'resourceGroup'\n\n${type}${params.join('\n')}\nvar name = '${s.id}-\${environment}'\n${used.some((u) => u === 'storage' || u === 'vault') ? `var short = '${short}\${take(uniqueString(resourceGroup().id), 6)}'\n` : ''}var tags = {\n  environment: environment\n  owner: owner\n  'cost-center': costCenter\n  'managed-by': 'bicep'\n  system: '${s.id}'\n  'data-classification': '${dataClass(s.data)}'\n}\n\n${out.join('\n')}`
  return [{ name: 'main.bicep', kind: 'text', text: `${body.replace(/\n{3,}/g, '\n\n').trim()}\n` }]
}

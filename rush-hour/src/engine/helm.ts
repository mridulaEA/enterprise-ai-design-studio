import { dash, dataClass, head, isService, settings, sizes, type File } from './infra.ts'
import type { Assessment } from './model.ts'

/** The design's own containers as a Helm chart, sized from the lab. Every setting sits in values.yaml. */
const q = (s: string) => JSON.stringify(s)
export function helm(a: Assessment): File[] {
  const s = a.scenario, name = dash(s.id), services = [...a.parts.values()].filter(isService), rest = [...a.parts.values()].filter((p) => !isService(p) && !['channel', 'external', 'approval', 'policy', 'identity'].includes(p.kind))
  if (!services.length) return []
  const values = `${head(a)}environment: dev
owner: "fill in"
costCenter: "fill in"
dataClassification: ${dataClass(s.data)}

image:
  registry: registry.example.internal
  # A fixed version, never latest.
  tag: "1.0.0"
  pullPolicy: IfNotPresent

# Only these parts of the cluster may be reached from here. Add the addresses of the services you call.
egress: []
#  - to:
#      - ipBlock:
#          cidr: 10.0.0.0/8
#    ports:
#      - protocol: TCP
#        port: 443
${a.design.knobs.arm ? '\nnodeSelector:\n  kubernetes.io/arch: arm64\n' : '\nnodeSelector: {}\n'}
services:
${services.map((p) => { const z = sizes(p); return `  # ${p.name}. ${p.spec.why}\n  ${dash(p.id)}:\n    replicas:\n      min: ${z.min}\n      max: ${z.max}\n    targetCPU: 65\n    resources:\n      cpu: "1"\n      memory: 2Gi\n    env:\n${settings(a, p).map(([k, v]) => `      ${k}: ${q(v)}`).join('\n')}` }).join('\n')}
${rest.length ? `\n# Install these separately, and keep them patched:\n${rest.map((p) => `#   ${p.name}: ${p.product.name}`).join('\n')}\n` : ''}`
  const each = (body: string) => `{{- range $name, $s := .Values.services }}\n---\n${body}\n{{- end }}\n`, labels = (pad: number) => `{{- include "chart.labels" (dict "root" $ "name" $name) | nindent ${pad} }}`
  const files: [string, string][] = [
    ['Chart.yaml', `apiVersion: v2\nname: ${name}\ndescription: ${q(s.title)}\ntype: application\nversion: 0.1.0\nappVersion: "1.0.0"\nkubeVersion: ">=1.29.0-0"\n`],
    ['values.yaml', values],
    ['templates/_helpers.tpl', `{{- define "chart.labels" -}}\napp.kubernetes.io/name: {{ .name }}\napp.kubernetes.io/part-of: {{ .root.Chart.Name }}\napp.kubernetes.io/instance: {{ .root.Release.Name }}\napp.kubernetes.io/managed-by: {{ .root.Release.Service }}\nhelm.sh/chart: {{ printf "%s-%s" .root.Chart.Name .root.Chart.Version }}\ndata-classification: {{ .root.Values.dataClassification }}\nenvironment: {{ .root.Values.environment }}\n{{- end }}\n{{- define "chart.pick" -}}\napp.kubernetes.io/name: {{ .name }}\napp.kubernetes.io/instance: {{ .root.Release.Name }}\n{{- end }}\n`],
    ['templates/workloads.yaml', each(`apiVersion: v1
kind: ServiceAccount
metadata:
  name: {{ $name }}
  labels:
    ${labels(4)}
  annotations:
    owner: {{ $.Values.owner | quote }}
    cost-center: {{ $.Values.costCenter | quote }}
automountServiceAccountToken: false
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ $name }}
  labels:
    ${labels(4)}
spec:
  replicas: {{ $s.replicas.min }}
  selector:
    matchLabels:
      {{- include "chart.pick" (dict "root" $ "name" $name) | nindent 6 }}
  template:
    metadata:
      labels:
        ${labels(8)}
    spec:
      serviceAccountName: {{ $name }}
      automountServiceAccountToken: false
      securityContext:
        runAsNonRoot: true
        seccompProfile:
          type: RuntimeDefault
      {{- with $.Values.nodeSelector }}
      nodeSelector:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: topology.kubernetes.io/zone
          whenUnsatisfiable: ScheduleAnyway
          labelSelector:
            matchLabels:
              {{- include "chart.pick" (dict "root" $ "name" $name) | nindent 14 }}
      containers:
        - name: {{ $name }}
          image: "{{ $.Values.image.registry }}/{{ $name }}:{{ required "Set image.tag to a fixed version" $.Values.image.tag }}"
          imagePullPolicy: {{ $.Values.image.pullPolicy }}
          ports:
            - name: http
              containerPort: 8080
          env:
            {{- range $key, $value := $s.env }}
            - name: {{ $key }}
              value: {{ $value | quote }}
            {{- end }}
          resources:
            requests:
              cpu: {{ $s.resources.cpu | quote }}
              memory: {{ $s.resources.memory }}
            limits:
              memory: {{ $s.resources.memory }}
          readinessProbe:
            httpGet:
              path: /ready
              port: http
          livenessProbe:
            httpGet:
              path: /alive
              port: http
            initialDelaySeconds: 20
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              drop: [ALL]
---
apiVersion: v1
kind: Service
metadata:
  name: {{ $name }}
  labels:
    ${labels(4)}
spec:
  selector:
    {{- include "chart.pick" (dict "root" $ "name" $name) | nindent 4 }}
  ports:
    - name: http
      port: 80
      targetPort: http`)],
    ['templates/scaling.yaml', each(`apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: {{ $name }}
  labels:
    ${labels(4)}
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: {{ $name }}
  minReplicas: {{ $s.replicas.min }}
  maxReplicas: {{ $s.replicas.max }}
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: {{ $s.targetCPU }}
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: {{ $name }}
  labels:
    ${labels(4)}
spec:
  minAvailable: 1
  selector:
    matchLabels:
      {{- include "chart.pick" (dict "root" $ "name" $name) | nindent 6 }}`)],
    ['templates/network.yaml', `# Nothing may talk to anything until you say so. Parts of this system may talk to each other, and look up names.
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: {{ .Release.Name }}-inside-only
spec:
  podSelector:
    matchLabels:
      app.kubernetes.io/part-of: {{ .Chart.Name }}
  policyTypes: [Ingress, Egress]
  ingress:
    - from:
        - podSelector:
            matchLabels:
              app.kubernetes.io/part-of: {{ .Chart.Name }}
  egress:
    - to:
        - podSelector:
            matchLabels:
              app.kubernetes.io/part-of: {{ .Chart.Name }}
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: kube-system
      ports:
        - protocol: UDP
          port: 53
    {{- with .Values.egress }}
    {{- toYaml . | nindent 4 }}
    {{- end }}
`],
    ['templates/NOTES.txt', `${s.title} is installed as {{ .Release.Name }}.\n\nBefore you send it real work:\n  1. Fill in owner and costCenter in values.yaml.\n  2. Add the services it calls to egress. Everything else is closed.\n  3. Check that each image answers on /ready and /alive.\n\nThese sizes come from a simulation. Test them with your own load.\n`],
  ]
  return files.map(([n, text]) => ({ name: `${name}/${n}`, text, kind: 'yaml' as const }))
}

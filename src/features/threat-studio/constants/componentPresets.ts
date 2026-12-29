import type { ComponentType } from '../components/ComponentPalette';

export interface ComponentPreset {
  id: string;
  label: string;
  component_type: ComponentType;
  description: string;
}

export const COMPONENT_PRESETS: ComponentPreset[] = [
  // External Entities
  {
    id: 'web_client',
    label: 'Web / Mobile Client',
    component_type: 'external_entity',
    description: 'Browser SPA, iOS/Android app, or end-user device',
  },
  {
    id: 'admin_user',
    label: 'Admin / Internal User',
    component_type: 'external_entity',
    description: 'Privileged operator or internal staff user',
  },
  {
    id: 'third_party_saas',
    label: 'Third-Party SaaS / API',
    component_type: 'external_entity',
    description: 'External vendor API, payment processor, or webhook source',
  },

  // Gateways
  {
    id: 'api_gateway',
    label: 'API Gateway',
    component_type: 'gateway',
    description: 'Central API ingress, routing, and rate-limiting layer',
  },
  {
    id: 'load_balancer',
    label: 'Load Balancer / Proxy',
    component_type: 'gateway',
    description: 'Reverse proxy, ingress controller, or L4/L7 balancer',
  },
  {
    id: 'waf_cdn',
    label: 'WAF / CDN Edge',
    component_type: 'gateway',
    description: 'Edge firewall, DDoS protection, or content delivery network',
  },
  {
    id: 'identity_provider',
    label: 'Identity Provider (IdP)',
    component_type: 'gateway',
    description: 'OIDC / SAML / OAuth2 authentication & SSO provider',
  },

  // Processes
  {
    id: 'microservice',
    label: 'Microservice / API',
    component_type: 'process',
    description: 'Backend application service, REST/GraphQL/gRPC server',
  },
  {
    id: 'worker',
    label: 'Background Worker',
    component_type: 'process',
    description: 'Async job processor, cron task, or serverless function',
  },
  {
    id: 'auth_service',
    label: 'Auth / Token Service',
    component_type: 'process',
    description: 'Session management, JWT issuer, or RBAC policy engine',
  },
  {
    id: 'message_queue',
    label: 'Message Queue / Bus',
    component_type: 'process',
    description: 'Kafka, RabbitMQ, SQS, or event streaming broker',
  },

  // Datastores
  {
    id: 'relational_db',
    label: 'Relational / NoSQL DB',
    component_type: 'datastore',
    description: 'PostgreSQL, MySQL, MongoDB, or DynamoDB',
  },
  {
    id: 'cache',
    label: 'In-Memory Cache',
    component_type: 'datastore',
    description: 'Redis, Memcached, or ephemeral session store',
  },
  {
    id: 'object_storage',
    label: 'Object / Blob Storage',
    component_type: 'datastore',
    description: 'S3 bucket, GCS, or file/media storage',
  },
  {
    id: 'secrets_vault',
    label: 'Secrets Vault / KMS',
    component_type: 'datastore',
    description: 'HashiCorp Vault, AWS KMS, or credential store',
  },
];

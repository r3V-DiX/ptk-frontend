/**
 * TypeScript types for Threat Studio V2 create, import, template, and link-target flows.
 */
export const ARCHETYPE_OPTIONS = [
    {
        id: 'three_tier_web',
        label: 'Three-Tier Web',
        description: 'Classic web frontend, application API tier, and relational/cache data stores.',
    },
    {
        id: 'cloud_native_microservices',
        label: 'Cloud-Native Microservices',
        description: 'API gateway, containerized services, message brokers, and managed cloud stores.',
    },
    {
        id: 'iot_embedded_device',
        label: 'IoT & Embedded Device',
        description: 'Edge hardware, local radio/bus interfaces, firmware, and cloud telemetry.',
    },
    {
        id: 'enterprise_corporate_ad',
        label: 'Enterprise Corporate AD',
        description: 'Identity directory, internal workstations, domain controllers, and SaaS bridges.',
    },
];

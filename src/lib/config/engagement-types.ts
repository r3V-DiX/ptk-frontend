// src/lib/config/engagement-types.ts
// Central config — engagement type drives OWASP dropdown, extra fields, AI context
// Add new types here; everything else picks them up automatically

export const ENGAGEMENT_TYPE_CONFIG = {
  web_pentest: {
    label: "Web Penetration Test",
    standard: "OWASP Top 10 2021",
    owasp_categories: [
      { code: "A01:2021", label: "Broken Access Control" },
      { code: "A02:2021", label: "Cryptographic Failures" },
      { code: "A03:2021", label: "Injection" },
      { code: "A04:2021", label: "Insecure Design" },
      { code: "A05:2021", label: "Security Misconfiguration" },
      { code: "A06:2021", label: "Vulnerable Components" },
      { code: "A07:2021", label: "Authn & Access Failures" },
      { code: "A08:2021", label: "Software & Data Integrity" },
      { code: "A09:2021", label: "Logging & Monitoring Failures" },
      { code: "A10:2021", label: "SSRF" },
    ],
    extra_fields: ["affected_endpoints"],
    ai_context: "web application penetration test targeting HTTP/HTTPS endpoints",
  },
  mobile_pentest: {
    label: "Mobile Penetration Test",
    standard: "OWASP MASVS 2.0",
    owasp_categories: [
      { code: "MASVS-STORAGE",    label: "Storage" },
      { code: "MASVS-CRYPTO",     label: "Cryptography" },
      { code: "MASVS-AUTH",       label: "Authentication" },
      { code: "MASVS-NETWORK",    label: "Network" },
      { code: "MASVS-PLATFORM",   label: "Platform Interaction" },
      { code: "MASVS-CODE",       label: "Code Quality" },
      { code: "MASVS-RESILIENCE", label: "Resilience" },
    ],
    extra_fields: ["affected_platform", "affected_endpoints"],
    ai_context: "mobile application penetration test (iOS/Android)",
  },
  sast: {
    label: "SAST / Code Review",
    standard: "CWE / SANS Top 25",
    owasp_categories: [
      { code: "CWE-89",  label: "SQL Injection" },
      { code: "CWE-79",  label: "Cross-Site Scripting" },
      { code: "CWE-78",  label: "OS Command Injection" },
      { code: "CWE-502", label: "Insecure Deserialization" },
      { code: "CWE-22",  label: "Path Traversal" },
      { code: "CWE-798", label: "Hardcoded Credentials" },
      { code: "CWE-311", label: "Missing Encryption" },
      { code: "CWE-434", label: "Unrestricted Upload" },
    ],
    extra_fields: ["file_path", "line_number", "affected_component"],
    ai_context: "static application security testing (SAST) and code review",
  },
  iot_pentest: {
    label: "IoT Penetration Test",
    standard: "OWASP IoT Top 10",
    owasp_categories: [
      { code: "I1",  label: "Weak / Guessable Passwords" },
      { code: "I2",  label: "Insecure Network Services" },
      { code: "I3",  label: "Insecure Ecosystem Interfaces" },
      { code: "I4",  label: "Lack of Update Mechanism" },
      { code: "I5",  label: "Use of Insecure Components" },
      { code: "I6",  label: "Insufficient Privacy Protection" },
      { code: "I7",  label: "Insecure Data Transfer & Storage" },
      { code: "I8",  label: "Lack of Device Management" },
      { code: "I9",  label: "Insecure Default Settings" },
      { code: "I10", label: "Lack of Physical Hardening" },
    ],
    extra_fields: ["affected_endpoints", "firmware_version", "affected_component"],
    ai_context: "IoT device penetration test",
  },
  api_pentest: {
    label: "API Penetration Test",
    standard: "OWASP API Security Top 10 2023",
    owasp_categories: [
      { code: "API1:2023",  label: "Broken Object Level Authorization" },
      { code: "API2:2023",  label: "Broken Authentication" },
      { code: "API3:2023",  label: "Broken Object Property Level Auth" },
      { code: "API4:2023",  label: "Unrestricted Resource Consumption" },
      { code: "API5:2023",  label: "Broken Function Level Authorization" },
      { code: "API6:2023",  label: "Unrestricted Sensitive Business Flows" },
      { code: "API7:2023",  label: "Server Side Request Forgery" },
      { code: "API8:2023",  label: "Security Misconfiguration" },
      { code: "API9:2023",  label: "Improper Inventory Management" },
      { code: "API10:2023", label: "Unsafe Consumption of APIs" },
    ],
    extra_fields: ["affected_endpoints", "http_method"],
    ai_context: "API penetration test targeting REST/GraphQL/SOAP endpoints",
  },
  network_pentest: {
    label: "Network Penetration Test",
    standard: "CVE / CVSS",
    owasp_categories: [],
    extra_fields: ["affected_endpoints", "affected_component", "cve_id"],
    ai_context: "network infrastructure penetration test",
  },
  red_team: {
    label: "Red Team Exercise",
    standard: "MITRE ATT&CK",
    owasp_categories: [],
    extra_fields: ["affected_endpoints", "mitre_technique_id", "kill_chain_phase"],
    ai_context: "red team exercise mapped to MITRE ATT&CK framework",
  },
  vulnerability_assessment: {
    label: "Vulnerability Assessment",
    standard: "CVSS v3.1",
    owasp_categories: [],
    extra_fields: ["affected_endpoints", "affected_component", "cve_id"],
    ai_context: "vulnerability assessment",
  },
} as const;

export type EngagementType = keyof typeof ENGAGEMENT_TYPE_CONFIG;

export function getOwaspOptions(type: string): { code: string; label: string }[] {
  const categories = ENGAGEMENT_TYPE_CONFIG[type as EngagementType]?.owasp_categories ?? [];
  return [...categories];
}
 

export function getExtraFields(type: string): string[] {
  return [...(ENGAGEMENT_TYPE_CONFIG[type as EngagementType]?.extra_fields ?? [])] as string[];
}

export function getAIContext(type: string, engagementName: string): string {
  const base = ENGAGEMENT_TYPE_CONFIG[type as EngagementType]?.ai_context ?? "penetration test";
  return `This is a ${base}. Engagement: ${engagementName}`;
}

export function getStandardLabel(type: string): string {
  return ENGAGEMENT_TYPE_CONFIG[type as EngagementType]?.standard ?? "OWASP Top 10 2021";
}
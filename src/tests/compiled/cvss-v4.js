"use strict";
/**
 * CVSS v4.0 Base Score Calculator & Vector Parser
 * Reference: https://www.first.org/cvss/v4.0/specification-document
 * Complies with official FIRST.org reference implementation (FIRSTdotorg/cvss-v4-calculator)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_CVSS4_METRICS = exports.METRIC_DEFINITIONS_V4 = void 0;
exports.computeCvss4MacroVector = computeCvss4MacroVector;
exports.getSeverityRating = getSeverityRating;
exports.calculateCvssV4 = calculateCvssV4;
exports.generateCvss4Vector = generateCvss4Vector;
exports.parseCvss4Vector = parseCvss4Vector;
const cvss_v4_data_1 = require("./cvss-v4-data");
exports.METRIC_DEFINITIONS_V4 = {
    AV: {
        key: 'AV',
        name: 'Attack Vector',
        category: 'Exploitability',
        description: 'Reflects the context by which vulnerability exploitation is possible.',
        options: [
            { value: 'N', label: 'Network', description: 'Remotely exploitable from across the internet without physical or adjacent access.', shortDesc: 'Internet / Remote' },
            { value: 'A', label: 'Adjacent', description: 'Requires access to the local subnet or network broadcast domain.', shortDesc: 'Local Subnet' },
            { value: 'L', label: 'Local', description: 'Requires local access or user interaction like running a downloaded file.', shortDesc: 'Local System' },
            { value: 'P', label: 'Physical', description: 'Requires direct physical touch to the hardware, port, or console.', shortDesc: 'Physical Device' },
        ],
    },
    AC: {
        key: 'AC',
        name: 'Attack Complexity',
        category: 'Exploitability',
        description: 'Reflects the complexity of the attack requirements (e.g. evasion, race condition).',
        options: [
            { value: 'L', label: 'Low', description: 'Specialized access conditions or extenuating circumstances do not exist.', shortDesc: 'Trivial / Repeatable' },
            { value: 'H', label: 'High', description: 'Successful attack depends on conditions beyond attacker control (e.g. race conditions).', shortDesc: 'Complex Conditions' },
        ],
    },
    AT: {
        key: 'AT',
        name: 'Attack Requirements',
        category: 'Exploitability',
        description: 'Captures the prerequisite target deployment and execution environment requirements.',
        options: [
            { value: 'N', label: 'None', description: 'The attack can be applied to any deployment of the vulnerable system.', shortDesc: 'Standard / Default' },
            { value: 'P', label: 'Present', description: 'Successful attack depends on specific deployment conditions (e.g. man-in-the-middle position or specific configuration).', shortDesc: 'Specific Topology' },
        ],
    },
    PR: {
        key: 'PR',
        name: 'Privileges Required',
        category: 'Exploitability',
        description: 'The level of privileges an attacker must possess before exploiting the vulnerability.',
        options: [
            { value: 'N', label: 'None', description: 'No authorization or credentials required prior to attack.', shortDesc: 'Unauthenticated' },
            { value: 'L', label: 'Low', description: 'Requires basic user privileges (e.g., standard authenticated member).', shortDesc: 'Standard User' },
            { value: 'H', label: 'High', description: 'Requires administrative, root, or elevated system privileges.', shortDesc: 'Admin / Root' },
        ],
    },
    UI: {
        key: 'UI',
        name: 'User Interaction',
        category: 'Exploitability',
        description: 'Captures the requirement for a human user other than the attacker to participate in the compromise.',
        options: [
            { value: 'N', label: 'None', description: 'The vulnerability can be exploited without any human interaction.', shortDesc: 'Zero Interaction' },
            { value: 'P', label: 'Passive', description: 'Requires limited user interaction (e.g. victim visits a malicious link or sub-domain).', shortDesc: 'Passive Interaction' },
            { value: 'A', label: 'Active', description: 'Requires targeted user interaction (e.g. victim executes malicious code or overrides security warning).', shortDesc: 'Active Execution' },
        ],
    },
    VC: {
        key: 'VC',
        name: 'Vulnerable System Confidentiality',
        category: 'Vulnerable System Impact',
        description: 'Measures the impact to the confidentiality of information on the vulnerable system.',
        options: [
            { value: 'H', label: 'High', description: 'Total loss of confidentiality, resulting in all internal system data disclosed.', shortDesc: 'Total Data Breach' },
            { value: 'L', label: 'Low', description: 'Considerable access restriction, but some data disclosure is possible.', shortDesc: 'Partial Disclosure' },
            { value: 'N', label: 'None', description: 'No loss of confidentiality within the vulnerable component.', shortDesc: 'No Data Leak' },
        ],
    },
    VI: {
        key: 'VI',
        name: 'Vulnerable System Integrity',
        category: 'Vulnerable System Impact',
        description: 'Measures the impact to the integrity and correctness of information on the vulnerable system.',
        options: [
            { value: 'H', label: 'High', description: 'Total compromise of system integrity; arbitrary data modification or execution.', shortDesc: 'Total Modification' },
            { value: 'L', label: 'Low', description: 'Modification of limited data is possible without overall control.', shortDesc: 'Limited Modification' },
            { value: 'N', label: 'None', description: 'No loss of integrity within the vulnerable component.', shortDesc: 'No Tampering' },
        ],
    },
    VA: {
        key: 'VA',
        name: 'Vulnerable System Availability',
        category: 'Vulnerable System Impact',
        description: 'Measures the impact to the availability and uptime of the vulnerable system.',
        options: [
            { value: 'H', label: 'High', description: 'Total shutdown or sustained denial of service across the component.', shortDesc: 'Total Denial of Service' },
            { value: 'L', label: 'Low', description: 'Performance degradation or temporary interruption without full outage.', shortDesc: 'Degraded Performance' },
            { value: 'N', label: 'None', description: 'No impact to availability within the vulnerable component.', shortDesc: 'Fully Available' },
        ],
    },
    SC: {
        key: 'SC',
        name: 'Subsequent System Confidentiality',
        category: 'Subsequent System Impact',
        description: 'Measures the impact to confidentiality of downstream or host systems beyond the vulnerable component.',
        options: [
            { value: 'H', label: 'High', description: 'Total loss of confidentiality on connected systems or underlying host (e.g. container escape).', shortDesc: 'Host / Cross-System Breach' },
            { value: 'L', label: 'Low', description: 'Limited data disclosure on subsequent or downstream systems.', shortDesc: 'Partial Secondary Leak' },
            { value: 'N', label: 'None', description: 'No impact to subsequent systems beyond the vulnerable component.', shortDesc: 'No Secondary Impact' },
        ],
    },
    SI: {
        key: 'SI',
        name: 'Subsequent System Integrity',
        category: 'Subsequent System Impact',
        description: 'Measures the impact to integrity of downstream or host systems beyond the vulnerable component.',
        options: [
            { value: 'H', label: 'High', description: 'Total loss of integrity on connected systems or underlying host.', shortDesc: 'Total Secondary Tampering' },
            { value: 'L', label: 'Low', description: 'Limited modification of data on downstream systems.', shortDesc: 'Partial Secondary Modification' },
            { value: 'N', label: 'None', description: 'No impact to subsequent systems beyond the vulnerable component.', shortDesc: 'No Secondary Impact' },
        ],
    },
    SA: {
        key: 'SA',
        name: 'Subsequent System Availability',
        category: 'Subsequent System Impact',
        description: 'Measures the impact to availability of downstream or host systems beyond the vulnerable component.',
        options: [
            { value: 'H', label: 'High', description: 'Total loss of availability on connected systems or underlying host.', shortDesc: 'Secondary System Outage' },
            { value: 'L', label: 'Low', description: 'Reduced availability or intermittent issues on subsequent systems.', shortDesc: 'Partial Secondary Disruption' },
            { value: 'N', label: 'None', description: 'No impact to subsequent systems beyond the vulnerable component.', shortDesc: 'No Secondary Impact' },
        ],
    },
};
exports.DEFAULT_CVSS4_METRICS = {
    AV: 'N',
    AC: 'L',
    AT: 'N',
    PR: 'N',
    UI: 'N',
    VC: 'H',
    VI: 'H',
    VA: 'H',
    SC: 'N',
    SI: 'N',
    SA: 'N',
};
// Metric severity level indexes for distance computation
const AV_LEVELS = { N: 0.0, A: 0.1, L: 0.2, P: 0.3 };
const PR_LEVELS = { N: 0.0, L: 0.1, H: 0.2 };
const UI_LEVELS = { N: 0.0, P: 0.1, A: 0.2 };
const AC_LEVELS = { L: 0.0, H: 0.1 };
const AT_LEVELS = { N: 0.0, P: 0.1 };
const VC_LEVELS = { H: 0.0, L: 0.1, N: 0.2 };
const VI_LEVELS = { H: 0.0, L: 0.1, N: 0.2 };
const VA_LEVELS = { H: 0.0, L: 0.1, N: 0.2 };
const SC_LEVELS = { H: 0.1, L: 0.2, N: 0.3 };
const SI_LEVELS = { S: 0.0, H: 0.1, L: 0.2, N: 0.3 };
const SA_LEVELS = { S: 0.0, H: 0.1, L: 0.2, N: 0.3 };
const CR_LEVELS = { H: 0.0, M: 0.1, L: 0.2 };
const IR_LEVELS = { H: 0.0, M: 0.1, L: 0.2 };
const AR_LEVELS = { H: 0.0, M: 0.1, L: 0.2 };
function extractValueMetric(metric, str) {
    const index = str.indexOf(metric);
    if (index === -1)
        return '';
    const extracted = str.slice(index + metric.length + 1);
    const slash = extracted.indexOf('/');
    return slash > 0 ? extracted.substring(0, slash) : extracted;
}
function getEQMaxes(lookup, eq) {
    return cvss_v4_data_1.MAX_COMPOSED['eq' + eq][lookup[eq - 1]];
}
function computeCvss4MacroVector(m) {
    // Base default assumptions for threat & environmental in CVSS-B
    const E = 'A';
    const CR = 'H';
    const IR = 'H';
    const AR = 'H';
    // EQ1: AV, PR, UI
    let eq1 = '2';
    if (m.AV === 'N' && m.PR === 'N' && m.UI === 'N') {
        eq1 = '0';
    }
    else if ((m.AV === 'N' || m.PR === 'N' || m.UI === 'N') &&
        !(m.AV === 'N' && m.PR === 'N' && m.UI === 'N') &&
        !(m.AV === 'P')) {
        eq1 = '1';
    }
    else {
        eq1 = '2';
    }
    // EQ2: AC, AT
    const eq2 = (m.AC === 'L' && m.AT === 'N') ? '0' : '1';
    // EQ3: VC, VI, VA
    let eq3 = 2;
    if (m.VC === 'H' && m.VI === 'H') {
        eq3 = 0;
    }
    else if (!(m.VC === 'H' && m.VI === 'H') &&
        (m.VC === 'H' || m.VI === 'H' || m.VA === 'H')) {
        eq3 = 1;
    }
    else {
        eq3 = 2;
    }
    // EQ4: SC, SI, SA (with MSI/MSA not modified => not S)
    let eq4 = 2;
    if (m.SC === 'H' || m.SI === 'H' || m.SA === 'H') {
        eq4 = 1;
    }
    else {
        eq4 = 2;
    }
    // EQ5: E
    let eq5 = 0;
    if (E === 'A')
        eq5 = 0;
    else if (E === 'P')
        eq5 = 1;
    else if (E === 'U')
        eq5 = 2;
    // EQ6: Security requirements
    let eq6 = 1;
    if ((CR === 'H' && m.VC === 'H') ||
        (IR === 'H' && m.VI === 'H') ||
        (AR === 'H' && m.VA === 'H')) {
        eq6 = 0;
    }
    else {
        eq6 = 1;
    }
    return `${eq1}${eq2}${eq3}${eq4}${eq5}${eq6}`;
}
function getSeverityRating(score) {
    if (score === 0.0)
        return 'None';
    if (score <= 3.9)
        return 'Low';
    if (score <= 6.9)
        return 'Medium';
    if (score <= 8.9)
        return 'High';
    return 'Critical';
}
function calculateCvssV4(metrics) {
    // Shortcut if all impact metrics are 'N'
    if (metrics.VC === 'N' &&
        metrics.VI === 'N' &&
        metrics.VA === 'N' &&
        metrics.SC === 'N' &&
        metrics.SI === 'N' &&
        metrics.SA === 'N') {
        const vector = generateCvss4Vector(metrics);
        return {
            score: 0.0,
            severity: 'None',
            vector,
            macroVector: '212201',
        };
    }
    const macroVectorResult = computeCvss4MacroVector(metrics);
    const baseValue = cvss_v4_data_1.CVSS4_LOOKUP[macroVectorResult];
    if (baseValue === undefined) {
        return {
            score: 0.0,
            severity: 'None',
            vector: generateCvss4Vector(metrics),
            macroVector: macroVectorResult,
        };
    }
    const eq1 = parseInt(macroVectorResult[0], 10);
    const eq2 = parseInt(macroVectorResult[1], 10);
    const eq3 = parseInt(macroVectorResult[2], 10);
    const eq4 = parseInt(macroVectorResult[3], 10);
    const eq5 = parseInt(macroVectorResult[4], 10);
    const eq6 = parseInt(macroVectorResult[5], 10);
    // Compute next lower macro
    const eq1_next_lower_macro = `${eq1 + 1}${eq2}${eq3}${eq4}${eq5}${eq6}`;
    const eq2_next_lower_macro = `${eq1}${eq2 + 1}${eq3}${eq4}${eq5}${eq6}`;
    let eq3eq6_next_lower_macro = '';
    let eq3eq6_next_lower_macro_left = '';
    let eq3eq6_next_lower_macro_right = '';
    if (eq3 === 1 && eq6 === 1) {
        eq3eq6_next_lower_macro = `${eq1}${eq2}${eq3 + 1}${eq4}${eq5}${eq6}`;
    }
    else if (eq3 === 0 && eq6 === 1) {
        eq3eq6_next_lower_macro = `${eq1}${eq2}${eq3 + 1}${eq4}${eq5}${eq6}`;
    }
    else if (eq3 === 1 && eq6 === 0) {
        eq3eq6_next_lower_macro = `${eq1}${eq2}${eq3}${eq4}${eq5}${eq6 + 1}`;
    }
    else if (eq3 === 0 && eq6 === 0) {
        eq3eq6_next_lower_macro_left = `${eq1}${eq2}${eq3}${eq4}${eq5}${eq6 + 1}`;
        eq3eq6_next_lower_macro_right = `${eq1}${eq2}${eq3 + 1}${eq4}${eq5}${eq6}`;
    }
    else {
        eq3eq6_next_lower_macro = `${eq1}${eq2}${eq3 + 1}${eq4}${eq5}${eq6 + 1}`;
    }
    const eq4_next_lower_macro = `${eq1}${eq2}${eq3}${eq4 + 1}${eq5}${eq6}`;
    const eq5_next_lower_macro = `${eq1}${eq2}${eq3}${eq4}${eq5 + 1}${eq6}`;
    const score_eq1_next_lower_macro = cvss_v4_data_1.CVSS4_LOOKUP[eq1_next_lower_macro];
    const score_eq2_next_lower_macro = cvss_v4_data_1.CVSS4_LOOKUP[eq2_next_lower_macro];
    let score_eq3eq6_next_lower_macro;
    if (eq3 === 0 && eq6 === 0) {
        const left = cvss_v4_data_1.CVSS4_LOOKUP[eq3eq6_next_lower_macro_left];
        const right = cvss_v4_data_1.CVSS4_LOOKUP[eq3eq6_next_lower_macro_right];
        if (left !== undefined && right !== undefined) {
            score_eq3eq6_next_lower_macro = left > right ? left : right;
        }
        else {
            score_eq3eq6_next_lower_macro = left ?? right;
        }
    }
    else {
        score_eq3eq6_next_lower_macro = cvss_v4_data_1.CVSS4_LOOKUP[eq3eq6_next_lower_macro];
    }
    const score_eq4_next_lower_macro = cvss_v4_data_1.CVSS4_LOOKUP[eq4_next_lower_macro];
    const score_eq5_next_lower_macro = cvss_v4_data_1.CVSS4_LOOKUP[eq5_next_lower_macro];
    // Maximal scoring differences
    const diffs = [];
    if (score_eq1_next_lower_macro !== undefined)
        diffs.push(baseValue - score_eq1_next_lower_macro);
    else
        diffs.push(NaN);
    if (score_eq2_next_lower_macro !== undefined)
        diffs.push(baseValue - score_eq2_next_lower_macro);
    else
        diffs.push(NaN);
    if (score_eq3eq6_next_lower_macro !== undefined)
        diffs.push(baseValue - score_eq3eq6_next_lower_macro);
    else
        diffs.push(NaN);
    if (score_eq4_next_lower_macro !== undefined)
        diffs.push(baseValue - score_eq4_next_lower_macro);
    else
        diffs.push(NaN);
    if (score_eq5_next_lower_macro !== undefined)
        diffs.push(baseValue - score_eq5_next_lower_macro);
    else
        diffs.push(NaN);
    // Compose max vectors
    const eq1_maxes = getEQMaxes(macroVectorResult, 1);
    const eq2_maxes = getEQMaxes(macroVectorResult, 2);
    const eq3_eq6_maxes = getEQMaxes(macroVectorResult, 3)[macroVectorResult[5]];
    const eq4_maxes = getEQMaxes(macroVectorResult, 4);
    const eq5_maxes = getEQMaxes(macroVectorResult, 5);
    const max_vectors = [];
    for (const eq1_max of eq1_maxes) {
        for (const eq2_max of eq2_maxes) {
            for (const eq3_eq6_max of eq3_eq6_maxes) {
                for (const eq4_max of eq4_maxes) {
                    for (const eq5max of eq5_maxes) {
                        max_vectors.push(eq1_max + eq2_max + eq3_eq6_max + eq4_max + eq5max);
                    }
                }
            }
        }
    }
    // Find right max vector
    let severity_distance_AV = 0;
    let severity_distance_PR = 0;
    let severity_distance_UI = 0;
    let severity_distance_AC = 0;
    let severity_distance_AT = 0;
    let severity_distance_VC = 0;
    let severity_distance_VI = 0;
    let severity_distance_VA = 0;
    let severity_distance_SC = 0;
    let severity_distance_SI = 0;
    let severity_distance_SA = 0;
    let severity_distance_CR = 0;
    let severity_distance_IR = 0;
    let severity_distance_AR = 0;
    for (let i = 0; i < max_vectors.length; i++) {
        const max_vector = max_vectors[i];
        severity_distance_AV = AV_LEVELS[metrics.AV] - AV_LEVELS[extractValueMetric('AV', max_vector)];
        severity_distance_PR = PR_LEVELS[metrics.PR] - PR_LEVELS[extractValueMetric('PR', max_vector)];
        severity_distance_UI = UI_LEVELS[metrics.UI] - UI_LEVELS[extractValueMetric('UI', max_vector)];
        severity_distance_AC = AC_LEVELS[metrics.AC] - AC_LEVELS[extractValueMetric('AC', max_vector)];
        severity_distance_AT = AT_LEVELS[metrics.AT] - AT_LEVELS[extractValueMetric('AT', max_vector)];
        severity_distance_VC = VC_LEVELS[metrics.VC] - VC_LEVELS[extractValueMetric('VC', max_vector)];
        severity_distance_VI = VI_LEVELS[metrics.VI] - VI_LEVELS[extractValueMetric('VI', max_vector)];
        severity_distance_VA = VA_LEVELS[metrics.VA] - VA_LEVELS[extractValueMetric('VA', max_vector)];
        severity_distance_SC = SC_LEVELS[metrics.SC] - SC_LEVELS[extractValueMetric('SC', max_vector)];
        severity_distance_SI = SI_LEVELS[metrics.SI] - SI_LEVELS[extractValueMetric('SI', max_vector)];
        severity_distance_SA = SA_LEVELS[metrics.SA] - SA_LEVELS[extractValueMetric('SA', max_vector)];
        severity_distance_CR = CR_LEVELS['H'] - CR_LEVELS[extractValueMetric('CR', max_vector)];
        severity_distance_IR = IR_LEVELS['H'] - IR_LEVELS[extractValueMetric('IR', max_vector)];
        severity_distance_AR = AR_LEVELS['H'] - AR_LEVELS[extractValueMetric('AR', max_vector)];
        if (severity_distance_AV < 0 ||
            severity_distance_PR < 0 ||
            severity_distance_UI < 0 ||
            severity_distance_AC < 0 ||
            severity_distance_AT < 0 ||
            severity_distance_VC < 0 ||
            severity_distance_VI < 0 ||
            severity_distance_VA < 0 ||
            severity_distance_SC < 0 ||
            severity_distance_SI < 0 ||
            severity_distance_SA < 0 ||
            severity_distance_CR < 0 ||
            severity_distance_IR < 0 ||
            severity_distance_AR < 0) {
            continue;
        }
        break;
    }
    const current_severity_distances = [
        severity_distance_AV + severity_distance_PR + severity_distance_UI,
        severity_distance_AC + severity_distance_AT,
        severity_distance_VC + severity_distance_VI + severity_distance_VA + severity_distance_CR + severity_distance_IR + severity_distance_AR,
        severity_distance_SC + severity_distance_SI + severity_distance_SA,
        0, // EQ5 distance is 0 for base metrics
    ];
    const step = 0.1;
    const available_distances = [];
    for (let i = 0; i < 5; i++) {
        const diff = diffs[i];
        if (isNaN(diff)) {
            available_distances.push(NaN);
        }
        else {
            available_distances.push(diff - step);
        }
    }
    // Calculate mean proportional distance
    let percent_to_next_severity_sum = 0;
    let count = 0;
    for (let i = 0; i < 5; i++) {
        const avail = available_distances[i];
        if (isNaN(avail))
            continue;
        let max_sev = 0;
        if (i === 0)
            max_sev = cvss_v4_data_1.MAX_SEVERITY["eq1"][eq1];
        else if (i === 1)
            max_sev = cvss_v4_data_1.MAX_SEVERITY["eq2"][eq2];
        else if (i === 2)
            max_sev = cvss_v4_data_1.MAX_SEVERITY["eq3eq6"][`${eq3}`][eq6];
        else if (i === 3)
            max_sev = cvss_v4_data_1.MAX_SEVERITY["eq4"][eq4];
        else if (i === 4)
            max_sev = cvss_v4_data_1.MAX_SEVERITY["eq5"][eq5];
        let percent_to_next_severity = 0;
        if (max_sev === 0) {
            percent_to_next_severity = 0;
        }
        else {
            percent_to_next_severity = current_severity_distances[i] / max_sev;
        }
        percent_to_next_severity_sum += percent_to_next_severity * avail;
        count += 1;
    }
    let mean_distance = 0;
    if (count > 0) {
        mean_distance = percent_to_next_severity_sum / count;
    }
    let final_score = baseValue - mean_distance;
    if (isNaN(final_score) || !isFinite(final_score) || final_score < 0)
        final_score = 0.0;
    if (final_score > 10)
        final_score = 10.0;
    final_score = Math.round(final_score * 10) / 10;
    const vector = generateCvss4Vector(metrics);
    const severity = getSeverityRating(final_score);
    return {
        score: final_score,
        severity,
        vector,
        macroVector: macroVectorResult,
    };
}
function generateCvss4Vector(metrics) {
    return `CVSS:4.0/AV:${metrics.AV}/AC:${metrics.AC}/AT:${metrics.AT}/PR:${metrics.PR}/UI:${metrics.UI}/VC:${metrics.VC}/VI:${metrics.VI}/VA:${metrics.VA}/SC:${metrics.SC}/SI:${metrics.SI}/SA:${metrics.SA}`;
}
/**
 * Parses a raw CVSS v4.0 vector string e.g. "CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N"
 * Robust against URL wrappers, surrounding quotes, markdown backticks, and lowercase input.
 */
function parseCvss4Vector(vector) {
    try {
        if (!vector || typeof vector !== 'string')
            return null;
        let clean = vector.trim().replace(/^[`"'\s]+|[`"'\s;,]+$/g, '');
        try {
            if (clean.includes('%')) {
                clean = decodeURIComponent(clean);
            }
        }
        catch {
            // Ignore URI decode errors and proceed with raw string
        }
        if (!clean.includes('/'))
            return null;
        // Extract vector substring if URL or text precedes it
        const cvssIndex = clean.search(/CVSS:?4\.0\//i);
        if (cvssIndex !== -1) {
            clean = clean.substring(cvssIndex);
        }
        if (clean.toUpperCase().startsWith('CVSS:4.0/')) {
            clean = clean.substring(clean.indexOf('/') + 1);
        }
        else if (clean.toUpperCase().startsWith('4.0/')) {
            clean = clean.substring(clean.indexOf('/') + 1);
        }
        const segments = clean.split('/');
        const map = {};
        for (const seg of segments) {
            const [k, v] = seg.split(':');
            if (k && v) {
                map[k.toUpperCase()] = v.toUpperCase();
            }
        }
        // Subsequent system impact defaults to 'N' if omitted
        if (!map['SC'])
            map['SC'] = 'N';
        if (!map['SI'])
            map['SI'] = 'N';
        if (!map['SA'])
            map['SA'] = 'N';
        // Attack requirements defaults to 'N' if omitted
        if (!map['AT'])
            map['AT'] = 'N';
        const requiredKeys = [
            'AV', 'AC', 'AT', 'PR', 'UI', 'VC', 'VI', 'VA', 'SC', 'SI', 'SA'
        ];
        for (const rk of requiredKeys) {
            if (!map[rk])
                return null;
        }
        // Validate metric values
        const result = {
            AV: map['AV'],
            AC: map['AC'],
            AT: map['AT'],
            PR: map['PR'],
            UI: map['UI'],
            VC: map['VC'],
            VI: map['VI'],
            VA: map['VA'],
            SC: map['SC'],
            SI: map['SI'],
            SA: map['SA'],
        };
        if (!['N', 'A', 'L', 'P'].includes(result.AV))
            return null;
        if (!['L', 'H'].includes(result.AC))
            return null;
        if (!['N', 'P'].includes(result.AT))
            return null;
        if (!['N', 'L', 'H'].includes(result.PR))
            return null;
        if (!['N', 'P', 'A'].includes(result.UI))
            return null;
        if (!['H', 'L', 'N'].includes(result.VC))
            return null;
        if (!['H', 'L', 'N'].includes(result.VI))
            return null;
        if (!['H', 'L', 'N'].includes(result.VA))
            return null;
        if (!['H', 'L', 'N'].includes(result.SC))
            return null;
        if (!['H', 'L', 'N'].includes(result.SI))
            return null;
        if (!['H', 'L', 'N'].includes(result.SA))
            return null;
        return result;
    }
    catch {
        return null;
    }
}

// src/lib/utils/score-grade.ts
// The one A–F scale for security scores. Pure (no imports) so it can be unit-tested with `node --test`.
// A 85+, B 65+, C 45+, D 20+, F below.

export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

/** Lowest score of each grade, best first. */
export const GRADE_FLOORS: readonly { grade: Grade; min: number }[] = [
    { grade: 'A', min: 85 },
    { grade: 'B', min: 65 },
    { grade: 'C', min: 45 },
    { grade: 'D', min: 20 },
    { grade: 'F', min: 0 },
];

export function gradeFor(score: number): Grade {
    return (GRADE_FLOORS.find(g => score >= g.min) ?? GRADE_FLOORS[GRADE_FLOORS.length - 1]).grade;
}

/** Healthy is A or B; At risk is C, D or F. */
export function isHealthyGrade(grade: Grade): boolean {
    return grade === 'A' || grade === 'B';
}

/** The next better grade and the whole points still needed to reach it. `null` at grade A. */
export function pointsToNextGrade(score: number): { grade: Grade; points: number } | null {
    const idx = GRADE_FLOORS.findIndex(g => score >= g.min);
    if (idx <= 0) return null;
    const next = GRADE_FLOORS[idx - 1];
    return { grade: next.grade, points: Math.ceil(next.min - score) };
}

/** Plain-language label for each grade (Dashboard hero and Target header). */
export const GRADE_LABEL: Record<Grade, string> = {
    A: 'Secure',
    B: 'Moderate risk',
    C: 'High risk',
    D: 'Critical risk',
    F: 'Severe',
};

/** Theme token for each grade. */
export const GRADE_COLOR: Record<Grade, string> = {
    A: 'var(--status-success)',
    B: 'var(--sev-low-text)',
    C: 'var(--sev-medium-text)',
    D: 'var(--sev-high-text)',
    F: 'var(--sev-critical-text)',
};

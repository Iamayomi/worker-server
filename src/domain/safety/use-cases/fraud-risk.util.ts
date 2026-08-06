import { FraudSeverity } from "@/common";

export const FRAUD_SEVERITY_WEIGHTS: Record<FraudSeverity, number> = {
  [FraudSeverity.LOW]: 1,
  [FraudSeverity.MEDIUM]: 5,
  [FraudSeverity.HIGH]: 10,
  [FraudSeverity.CRITICAL]: 25,
};

export function riskLevelForScore(score: number): FraudSeverity {
  if (score >= 40) return FraudSeverity.CRITICAL;
  if (score >= 15) return FraudSeverity.HIGH;
  if (score >= 5) return FraudSeverity.MEDIUM;
  return FraudSeverity.LOW;
}

export function computeRiskScore(
  severityCounts: Record<string, number>,
): number {
  return (Object.entries(severityCounts) as [FraudSeverity, number][]).reduce(
    (sum, [severity, count]) =>
      sum + (FRAUD_SEVERITY_WEIGHTS[severity] ?? 1) * count,
    0,
  );
}

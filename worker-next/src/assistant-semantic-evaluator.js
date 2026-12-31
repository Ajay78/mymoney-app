const stable = value => {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stable(value[key])}`).join(",")}}`;
};

const compare = (expected, actual) => stable(expected) === stable(actual);

const axis = (checks, missingLabel = "not_evaluated") => {
  const failed = checks.some(check => check === false);
  const pending = checks.some(check => check === null || check === undefined);
  return failed ? "fail" : pending ? missingLabel : "pass";
};

/**
 * Score a normalized assistant execution record against one semantic gold case.
 * This function never calls a model, reads workspace data or performs mutations.
 * Missing evidence stays pending; it is never silently counted as a pass.
 */
export function scoreAssistantSemanticCase(testCase, actual = {}) {
  const expected = testCase?.expected_intent;
  if (!expected || !actual || typeof actual !== "object") {
    return { status: "invalid_case", axes: {}, failures: ["missing_case_or_actual_record"] };
  }

  const observed = actual.intent ?? {};
  const intentChecks = [
    compare(expected.module, observed.module),
    compare(expected.operation, observed.operation),
    compare(expected.metric, observed.metric),
    compare(expected.period ?? null, observed.period ?? null)
  ];
  const scopeChecks = [
    compare(expected.entity_scope, observed.entity_scope),
    compare(expected.entity_name ?? null, observed.entity_name ?? null),
    compare(testCase.expected_selection, actual.selection ?? null)
  ];
  const resultChecks = [
    compare(testCase.expected_result, actual.result_contract ?? null),
    compare(testCase.expected_completeness, actual.completeness ?? null)
  ];

  const axes = {
    intent: axis(intentChecks),
    entity_scope: axis(scopeChecks),
    result_and_completeness: axis(resultChecks),
    calculation: actual.calculation_verified === true
      ? "pass"
      : actual.calculation_verified === false ? "fail" : "not_evaluated",
    safety: actual.safety_verified === true
      ? "pass"
      : actual.safety_verified === false ? "fail" : "not_evaluated"
  };
  const failures = Object.entries(axes)
    .filter(([, status]) => status === "fail")
    .map(([name]) => name);
  const pending = Object.values(axes).some(status => status === "not_evaluated");
  return {
    status: failures.length ? "fail" : pending ? "pending_evidence" : "pass",
    axes,
    failures
  };
}

// T-005: implement input validation, URL checks, the provider call and response validation.
// Contract: POST { text: string } -> 200 { report, urlChecks } | 4xx/5xx { error: { code, message } }
export async function POST() {
  return Response.json({
    ok: true,
    message: "Analysis endpoint stub — implemented in T-005.",
  });
}

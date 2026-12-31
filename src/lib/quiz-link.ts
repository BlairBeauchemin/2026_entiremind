/**
 * The quiz, for someone already on the waitlist: their answers save to that
 * signup and they aren't asked for their email again. Without a lead it is the
 * ordinary quiz.
 */
export function quizPath(leadId?: string | null): string {
  return leadId && /^[0-9a-f-]{36}$/i.test(leadId)
    ? `/quiz?lead=${leadId}`
    : "/quiz";
}

export function answerMatches(value: string, accepted: readonly string[]) {
  const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ')
  return accepted.some(answer => normalize(value) === normalize(answer))
}

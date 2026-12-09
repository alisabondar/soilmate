/** A provider's error body as one short log line, e.g. "UNAVAILABLE: The model is overloaded." */
export function errorText(error: { message?: string; status?: string } | undefined): string | undefined {
  if (!error?.message) return error?.status;
  const text = error.status ? `${error.status}: ${error.message}` : error.message;
  return text.length > 300 ? `${text.slice(0, 300)}…` : text;
}

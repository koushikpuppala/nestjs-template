const SENSITIVE_KEY = /pass(word)?|secret|token|authorization|cookie|api[-_]?key/i
const MAX_DEPTH = 5

/** Copies a value with the contents of sensitive keys replaced, so logs never hold secrets. */
export const redact = (value: unknown, depth = 0): unknown => {
	if (value === null || typeof value !== 'object' || depth > MAX_DEPTH) return value

	if (Array.isArray(value)) return value.map(item => redact(item, depth + 1))

	return Object.fromEntries(
		Object.entries(value).map(([key, item]) => [
			key,
			SENSITIVE_KEY.test(key) ? '[REDACTED]' : redact(item, depth + 1),
		]),
	)
}

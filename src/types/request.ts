/** Facts about the current request, filled in by RequestContextMiddleware. */
export type RequestInfo = {
	ip: string
	userAgent: string
}

/** What the AsyncLocalStorage holds for the length of one request. */
export type RequestContextData = {
	requestId?: string
	ip?: string
	userAgent?: string
}

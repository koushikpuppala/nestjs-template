export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export type LogEntry = {
	time: string
	level: LogLevel
	message: string
	context?: string
	requestId?: string
	error?: string
	stack?: string
	meta?: unknown
}

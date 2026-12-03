import { Injectable, type LoggerService as NestLogger } from '@nestjs/common'
import { Configuration } from '../../config/configuration.js'
import type { LogEntry, LogLevel } from '../../types/logger.js'
import { getRequestId } from '../context/request-context.js'
import { redact } from '../utils/redact.js'

const ORDER: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 }

/**
 * One logger for the whole app, also used for Nest's own messages (see `app.useLogger` in main.ts).
 * Every method takes a message and then, in any order: an Error, a context name (string) and a meta object.
 *   logger.error('Could not save', error, 'NotesService', { noteId })
 * Production prints one JSON object per line. Development prints readable lines.
 */
@Injectable()
export class LoggerService implements NestLogger {
	constructor(private readonly config: Configuration) {}

	debug(message: unknown, ...params: unknown[]) {
		this.write('debug', message, params)
	}

	verbose(message: unknown, ...params: unknown[]) {
		this.write('debug', message, params)
	}

	log(message: unknown, ...params: unknown[]) {
		this.write('info', message, params)
	}

	info(message: unknown, ...params: unknown[]) {
		this.write('info', message, params)
	}

	warn(message: unknown, ...params: unknown[]) {
		this.write('warn', message, params)
	}

	error(message: unknown, ...params: unknown[]) {
		this.write('error', message, params)
	}

	private write(level: LogLevel, message: unknown, params: unknown[]) {
		if (ORDER[level] < ORDER[this.config.logLevel]) return

		const { error, strings, meta } = this.sort(params)

		// Nest calls error(message, stack, context). Our own calls pass just a context.
		const context = strings.length > 1 ? strings[1] : strings[0]
		const stack = strings.length > 1 ? strings[0] : error?.stack

		const entry: LogEntry = {
			time: new Date().toISOString(),
			level,
			message: typeof message === 'string' ? message : JSON.stringify(redact(message)),
			context,
			requestId: getRequestId(),
			error: error?.message,
			stack: this.config.production ? undefined : stack,
			meta: meta ? redact(meta) : undefined,
		}

		const line = this.config.production ? JSON.stringify(entry) : this.pretty(entry)

		;(level === 'error' ? process.stderr : process.stdout).write(`${line}\n`)
	}

	private sort(params: unknown[]) {
		const strings: string[] = []
		let error: Error | undefined
		let meta: object | undefined

		for (const param of params) {
			if (param instanceof Error) error = param
			else if (typeof param === 'string') strings.push(param)
			else if (param && typeof param === 'object') meta = param
		}

		return { error, strings, meta }
	}

	private pretty(entry: LogEntry): string {
		const parts = [
			entry.time,
			entry.level.toUpperCase().padEnd(5),
			entry.context ? `[${entry.context}]` : '',
			entry.message,
			entry.requestId ? `(${entry.requestId})` : '',
			entry.error ? `error="${entry.error}"` : '',
			entry.meta ? JSON.stringify(entry.meta) : '',
			entry.stack ? `\n${entry.stack}` : '',
		]

		return parts.filter(Boolean).join(' ')
	}
}

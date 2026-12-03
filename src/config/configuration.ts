import { Injectable } from '@nestjs/common'
import { parseTrustProxy } from '../common/utils/trust-proxy.js'
import type { LogLevel } from '../types/logger.js'

const LOG_LEVELS: LogLevel[] = ['debug', 'info', 'warn', 'error']

/**
 * Every setting the app reads from the environment, read once and typed.
 * Add a setting here (and to .env.example) instead of reading process.env in other files.
 */
@Injectable()
export class Configuration {
	readonly production = process.env.NODE_ENV === 'production'
	readonly port = this.number('PORT', 8080)
	readonly origin = this.get('ORIGIN', 'http://localhost:3000').split(',')
	readonly databaseUrl = this.required('DATABASE_URL')
	readonly redisUrl = this.get('REDIS_URL', 'redis://localhost:6379')
	readonly apiKey = this.optional('API_KEY')
	readonly trustProxy = parseTrustProxy(process.env.TRUST_PROXY)
	readonly logLevel = this.logLevelFrom(process.env.LOG_LEVEL)
	readonly storageDir = this.get('STORAGE_DIR', 'storage')

	private required(key: string): string {
		const value = process.env[key]

		if (!value) throw new Error(`Missing environment variable: ${key}`)

		return value
	}

	private get(key: string, fallback: string): string {
		return process.env[key] || fallback
	}

	private optional(key: string): string | undefined {
		return process.env[key] || undefined
	}

	private number(key: string, fallback: number): number {
		const value = process.env[key]

		return value ? Number.parseInt(value, 10) : fallback
	}

	private logLevelFrom(value: string | undefined): LogLevel {
		const level = LOG_LEVELS.find(item => item === value)

		return level ?? (this.production ? 'info' : 'debug')
	}
}

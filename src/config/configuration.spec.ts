import { Configuration } from './configuration.js'

describe('Configuration', () => {
	const original = { ...process.env }

	afterEach(() => {
		process.env = { ...original }
	})

	it('reads settings and applies defaults', () => {
		process.env.DATABASE_URL = 'postgresql://x'
		process.env.PORT = ''
		process.env.ORIGIN = 'http://a.test,http://b.test'

		const config = new Configuration()

		expect(config.port).toBe(8080)
		expect(config.origin).toEqual(['http://a.test', 'http://b.test'])
		expect(config.databaseUrl).toBe('postgresql://x')
	})

	it('fails fast when DATABASE_URL is missing', () => {
		delete process.env.DATABASE_URL

		expect(() => new Configuration()).toThrow('DATABASE_URL')
	})

	it('falls back to a default log level for unknown values', () => {
		process.env.DATABASE_URL = 'postgresql://x'
		process.env.LOG_LEVEL = 'loud'
		process.env.NODE_ENV = 'test'

		expect(new Configuration().logLevel).toBe('debug')
	})
})

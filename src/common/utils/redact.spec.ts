import { redact } from './redact.js'

describe('redact', () => {
	it('hides sensitive keys at any depth', () => {
		expect(
			redact({ user: 'ada', password: 'x', nested: { apiKey: 'y', list: [{ token: 'z' }] } }),
		).toEqual({
			user: 'ada',
			password: '[REDACTED]',
			nested: { apiKey: '[REDACTED]', list: [{ token: '[REDACTED]' }] },
		})
	})

	it('leaves plain values alone', () => {
		expect(redact('text')).toBe('text')
		expect(redact(null)).toBeNull()
	})
})

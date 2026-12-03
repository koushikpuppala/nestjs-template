import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { createApp } from './app.js'

describe('API key (e2e)', () => {
	let app: INestApplication
	const original = process.env.API_KEY

	beforeAll(async () => {
		process.env.API_KEY = 'test-key'
		app = await createApp()
	})

	afterAll(async () => {
		process.env.API_KEY = original
		await app.close()
	})

	it('rejects a protected route without the key', async () => {
		await request(app.getHttpServer()).get('/api/v1/notes').expect(401)
	})

	it('accepts the key', async () => {
		await request(app.getHttpServer()).get('/api/v1/notes').set('x-api-key', 'test-key').expect(200)
	})

	it('keeps health open', async () => {
		await request(app.getHttpServer()).get('/api/health').expect(200)
	})
})

import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types.js'
import { AppModule } from '../src/app.module.js'
import { configureApp } from '../src/bootstrap.js'

describe('App (e2e)', () => {
	let app: INestApplication<App>

	beforeEach(async () => {
		const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile()
		app = moduleFixture.createNestApplication()
		configureApp(app)
		await app.init()
	})

	afterEach(async () => {
		await app.close()
	})

	it('GET /api returns the greeting', () =>
		request(app.getHttpServer()).get('/api').expect(200).expect('Hello World!'))

	it('GET /api/health returns ok', () =>
		request(app.getHttpServer()).get('/api/health').expect(200).expect({ status: 'ok' }))
})

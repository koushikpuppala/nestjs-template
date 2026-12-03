import { type INestApplication, ValidationPipe, VersioningType } from '@nestjs/common'
import helmet from 'helmet'
import { RequestContextMiddleware } from './common/middlewares/request-context.middleware.js'
import { RequestIdMiddleware } from './common/middlewares/request-id.middleware.js'
import { Configuration } from './config/configuration.js'

/**
 * Everything a request passes through. Shared by main.ts and the e2e tests, so both run the same app.
 * Logging and listening stay in main.ts.
 */
export const configureApp = (app: INestApplication): INestApplication => {
	const config = app.get(Configuration)

	// Express treats req.ip as the proxy's address unless told how many proxies to trust.
	app.getHttpAdapter().getInstance().set('trust proxy', config.trustProxy)

	app.use(new RequestIdMiddleware().use)
	app.use(new RequestContextMiddleware().use)

	app.use(helmet())
	app.enableCors({ origin: config.origin, methods: ['GET', 'POST', 'PATCH', 'DELETE'] })
	app.enableShutdownHooks()

	// Routes become /api/v1/... Routes marked VERSION_NEUTRAL (health) stay at /api/...
	app.setGlobalPrefix('api')
	app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' })

	// Check every request body and query against its DTO class. Unknown fields are rejected.
	app.useGlobalPipes(
		new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }),
	)

	return app
}

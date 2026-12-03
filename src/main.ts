import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module.js'
import { configureApp } from './bootstrap.js'
import { LoggerService } from './common/logger/logger.service.js'
import { Configuration } from './config/configuration.js'

// Local development: read .env when it exists. Docker and CI pass real environment variables instead,
// and variables that are already set are never overwritten.
try {
	process.loadEnvFile()
} catch {
	// No .env file: use the environment as it is.
}

const bootstrap = async () => {
	// bufferLogs holds Nest's startup messages until our logger is ready, so all of them use one format.
	const app = await NestFactory.create(AppModule, { bufferLogs: true })
	const logger = app.get(LoggerService)

	app.useLogger(logger)
	configureApp(app)

	const { port } = app.get(Configuration)

	await app.listen(port)

	logger.info(`Listening on http://localhost:${port}/api`, 'Bootstrap')
}

await bootstrap()

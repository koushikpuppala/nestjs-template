import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module.js'
import { configureApp } from './bootstrap.js'

const bootstrap = async () => {
	const app = await NestFactory.create(AppModule)
	configureApp(app)
	await app.listen(process.env.PORT ?? 3000)
}

await bootstrap()

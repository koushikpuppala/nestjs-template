import { type INestApplication, ValidationPipe } from '@nestjs/common'

/** Settings shared by the real server and the e2e tests, so both behave the same. */
export const configureApp = (app: INestApplication): void => {
	app.setGlobalPrefix('api')
	app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
}

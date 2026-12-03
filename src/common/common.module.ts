import { Global, Module } from '@nestjs/common'
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core'
import { GlobalExceptionFilter } from './filters/global-exception.filter.js'
import { ApiKeyGuard } from './guards/api-key.guard.js'
import { LoggerInterceptor } from './interceptors/logger.interceptor.js'
import { ResponseInterceptor } from './interceptors/response.interceptor.js'
import { PaginationService } from './service/pagination.service.js'
import { StorageModule } from './storage/storage.module.js'

/** Wires the shared pieces into every request: filter, guard and interceptors run app wide. */
@Global()
@Module({
	imports: [StorageModule],
	providers: [
		PaginationService,
		{ provide: APP_FILTER, useClass: GlobalExceptionFilter },
		{ provide: APP_GUARD, useClass: ApiKeyGuard },
		// Interceptors run in the order listed on the way in, and in reverse on the way out.
		{ provide: APP_INTERCEPTOR, useClass: LoggerInterceptor },
		{ provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
	],
	exports: [PaginationService, StorageModule],
})
export class CommonModule {}

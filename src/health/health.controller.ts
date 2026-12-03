import { Controller, Get } from '@nestjs/common'

@Controller('health')
export class HealthController {
	/** Liveness check used by the Docker HEALTHCHECK and any load balancer. */
	@Get()
	check(): { status: 'ok' } {
		return { status: 'ok' }
	}
}

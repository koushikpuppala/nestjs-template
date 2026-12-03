import { NotFoundException } from '@nestjs/common'
import { PaginationService } from '../../common/service/pagination.service.js'
import type { DatabaseService } from '../../database/database.service.js'
import type { CacheService } from '../../redis/cache.service.js'
import { NotesService } from './notes.service.js'

const note = {
	id: 'a',
	title: 'Hello',
	content: null,
	createdAt: new Date(),
	updatedAt: new Date(),
}

const build = (db: Record<string, unknown>) => {
	const cache = {
		version: vi.fn().mockResolvedValue(0),
		invalidate: vi.fn(),
		remember: vi.fn((_key: string, _ttl: number, load: () => Promise<unknown>) => load()),
	}
	const service = new NotesService(
		db as unknown as DatabaseService,
		cache as unknown as CacheService,
		new PaginationService(),
	)

	return { service, cache }
}

describe('NotesService', () => {
	it('lists a page with pagination numbers', async () => {
		const { service } = build({
			note: { findMany: vi.fn(), count: vi.fn() },
			$transaction: vi.fn().mockResolvedValue([[note], 1]),
		})

		expect(await service.list({ page: 1, limit: 10 })).toEqual({
			data: [note],
			pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
		})
	})

	it('answers 404 for an unknown id', async () => {
		const { service } = build({ note: { findUnique: vi.fn().mockResolvedValue(null) } })

		await expect(service.get('missing')).rejects.toBeInstanceOf(NotFoundException)
	})

	it('clears the cache after a create', async () => {
		const { service, cache } = build({ note: { create: vi.fn().mockResolvedValue(note) } })

		await service.create({ title: 'Hello' })

		expect(cache.invalidate).toHaveBeenCalledWith('notes')
	})

	it('turns a missing row into a 404 on update and delete', async () => {
		const missing = { code: 'P2025' }
		const { service } = build({
			note: {
				update: vi.fn().mockRejectedValue(missing),
				delete: vi.fn().mockRejectedValue(missing),
			},
		})

		await expect(service.update('x', { title: 'New' })).rejects.toBeInstanceOf(NotFoundException)
		await expect(service.remove('x')).rejects.toBeInstanceOf(NotFoundException)
	})
})

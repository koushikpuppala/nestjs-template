import { Injectable, NotFoundException } from '@nestjs/common'
import { PaginationService } from '../../common/service/pagination.service.js'
import { DatabaseService } from '../../database/database.service.js'
import { isNotFoundError } from '../../database/database-errors.js'
import type { Note, Prisma } from '../../generated/prisma/client.js'
import { CacheService } from '../../redis/cache.service.js'
import type { Paginated } from '../../types/api.js'
import type { CreateNoteDto } from './dto/create-note.dto.js'
import type { ListNotesQueryDto } from './dto/list-notes-query.dto.js'
import type { UpdateNoteDto } from './dto/update-note.dto.js'

const CACHE_NAMESPACE = 'notes'
const LIST_TTL_SECONDS = 60

/** The business logic. Controllers stay thin and call this; this talks to PostgreSQL and Redis. */
@Injectable()
export class NotesService {
	constructor(
		private readonly db: DatabaseService,
		private readonly cache: CacheService,
		private readonly pagination: PaginationService,
	) {}

	/** One page of notes, newest first. Cached in Redis for a minute, and the cache resets on every write. */
	async list(query: ListNotesQueryDto): Promise<Paginated<Note>> {
		const window = this.pagination.resolve(query)
		const search = query.search?.trim()

		const version = await this.cache.version(CACHE_NAMESPACE)
		const key = `${CACHE_NAMESPACE}:list:v${version}:${window.page}:${window.limit}:${search ?? ''}`

		// A cache hit comes back as JSON, so dates are strings. The client gets JSON either way.
		return this.cache.remember(key, LIST_TTL_SECONDS, async () => {
			const where: Prisma.NoteWhereInput = search
				? { title: { contains: search, mode: 'insensitive' } }
				: {}

			const [data, total] = await this.db.$transaction([
				this.db.note.findMany({
					where,
					orderBy: { createdAt: 'desc' },
					skip: window.skip,
					take: window.take,
				}),
				this.db.note.count({ where }),
			])

			return this.pagination.build(data, total, window)
		})
	}

	async get(id: string): Promise<Note> {
		const note = await this.db.note.findUnique({ where: { id } })

		if (!note) throw new NotFoundException('Note not found.')

		return note
	}

	async create(dto: CreateNoteDto): Promise<Note> {
		const note = await this.db.note.create({ data: dto })

		await this.cache.invalidate(CACHE_NAMESPACE)

		return note
	}

	async update(id: string, dto: UpdateNoteDto): Promise<Note> {
		try {
			const note = await this.db.note.update({ where: { id }, data: dto })

			await this.cache.invalidate(CACHE_NAMESPACE)

			return note
		} catch (error) {
			throw this.notFoundOr(error)
		}
	}

	async remove(id: string): Promise<void> {
		try {
			await this.db.note.delete({ where: { id } })

			await this.cache.invalidate(CACHE_NAMESPACE)
		} catch (error) {
			throw this.notFoundOr(error)
		}
	}

	// Prisma reports "no row with that id" as P2025. Turn it into a 404, and rethrow anything else.
	private notFoundOr(error: unknown): unknown {
		return isNotFoundError(error) ? new NotFoundException('Note not found.') : error
	}
}

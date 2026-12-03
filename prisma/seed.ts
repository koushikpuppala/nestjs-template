import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client.js'

// Fills an empty database with a few example notes. Run it with `pnpm db:seed`.
const main = async () => {
	const databaseUrl = process.env.DATABASE_URL

	if (!databaseUrl) throw new Error('DATABASE_URL is not set.')

	const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) })

	try {
		if ((await prisma.note.count()) > 0) return console.log('Notes already exist, nothing to seed.')

		await prisma.note.createMany({
			data: [
				{ title: 'Welcome', content: 'This note came from prisma/seed.ts.' },
				{ title: 'Edit me', content: 'Try PATCH /api/v1/notes/:id.' },
				{ title: 'Delete me' },
			],
		})

		console.log('Seeded 3 notes.')
	} finally {
		await prisma.$disconnect()
	}
}

await main()

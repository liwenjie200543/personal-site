import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import sharp from 'sharp'
import { Users } from './collections/Users'
import { getEnvironment } from './lib/environment'

const configDir = path.dirname(fileURLToPath(import.meta.url))
const env = getEnvironment(process.env)
export default buildConfig({
  admin: { user: 'users', importMap: { baseDir: configDir } },
  collections: [Users],
  db: postgresAdapter({
    pool: { connectionString: env.databaseURL },
    push: false,
    migrationDir: path.join(configDir, 'migrations'),
  }),
  editor: lexicalEditor(),
  secret: env.secret,
  serverURL: env.siteURL,
  sharp,
  typescript: { outputFile: path.join(configDir, 'payload-types.ts') },
})

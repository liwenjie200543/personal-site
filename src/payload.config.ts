import { postgresAdapter } from '@payloadcms/db-postgres'
import { en } from '@payloadcms/translations/languages/en'
import { zh } from '@payloadcms/translations/languages/zh'
import { BlocksFeature, EXPERIMENTAL_TableFeature, FixedToolbarFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import sharp from 'sharp'
import { Categories, Friends, Media, Posts, Projects, Tags } from './collections/Content'
import { HomePage, Profile, SiteSettings } from './globals/Site'
import { Users } from './collections/Users'
import { getEnvironment } from './lib/environment'
import { codeBlockWithDiagrams } from './lib/editor-code-block'

const configDir = path.dirname(fileURLToPath(import.meta.url))
const env = getEnvironment(process.env)
export default buildConfig({
  i18n: { supportedLanguages: { zh, en }, fallbackLanguage: 'zh' },
  admin: {
    user: 'users',
    importMap: { baseDir: configDir },
    components: {
      graphics: { Logo: '/components/admin/Entry#EntryHeader' },
      beforeLogin: ['/components/admin/Entry#LoginHeading'],
      views: { createFirstUser: { Component: '/components/admin/Entry#FirstUser' } },
    },
  },
  collections: [Users, Posts, Projects, Categories, Tags, Friends, Media],
  globals: [Profile, SiteSettings, HomePage],
  upload: { limits: { fileSize: 12 * 1024 * 1024 } },
  db: postgresAdapter({
    pool: { connectionString: env.databaseURL },
    push: false,
    migrationDir: path.join(configDir, 'migrations'),
  }),
  editor: lexicalEditor({ features: ({ defaultFeatures }) => [...defaultFeatures, FixedToolbarFeature(), EXPERIMENTAL_TableFeature(), BlocksFeature({ blocks: [codeBlockWithDiagrams()] })] }),
  secret: env.secret,
  serverURL: env.siteURL,
  sharp,
  typescript: { outputFile: path.join(configDir, 'payload-types.ts') },
})

export function getEnvironment(env: Record<string, string | undefined>) {
  const secret = env.PAYLOAD_SECRET
  if (!secret || secret.trim().length < 32) {
    throw new Error('PAYLOAD_SECRET must contain at least 32 characters')
  }
  const database = new URL(env.DATABASE_URL ?? '')
  if (!['postgres:', 'postgresql:'].includes(database.protocol) || database.pathname.length < 2) {
    throw new Error('DATABASE_URL must identify a PostgreSQL database')
  }
  const site = new URL(env.SITE_URL ?? '')
  if (!['https:', 'http:'].includes(site.protocol) || site.href !== site.origin + '/') {
    throw new Error('SITE_URL must be an HTTP(S) origin')
  }
  return { secret, databaseURL: database.href, siteURL: site.origin }
}

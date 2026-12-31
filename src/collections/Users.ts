import type { Access, CollectionConfig } from 'payload'
import { names } from '../lib/content-fields'

const authenticated: Access = ({ req }) => Boolean(req.user)
export const Users: CollectionConfig = {
  slug: 'users',
  labels: names('用户', 'User', 'Users'),
  auth: true,
  admin: { useAsTitle: 'email' },
  access: {
    admin: ({ req }) => Boolean(req.user),
    read: authenticated, create: authenticated, update: authenticated, delete: authenticated,
  },
  fields: [],
}

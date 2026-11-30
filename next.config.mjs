import { withPayload } from '@payloadcms/next/withPayload'

export default withPayload({
  output: 'standalone',
  async rewrites() {
    const pages = ['about', 'friends', 'projects/:path*', 'blog/:path*']
    return [
      { source: '/en', destination: '/' },
      ...pages.map(page => ({ source: '/en/' + page, destination: '/' + page })),
    ]
  },
  reactStrictMode: true,
  experimental: { globalNotFound: true },
  devIndicators: false,
  agentRules: false,
  poweredByHeader: false,
}, { devBundleServerPackages: false })

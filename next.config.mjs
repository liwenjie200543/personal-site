import { withPayload } from '@payloadcms/next/withPayload'

export default withPayload({
  output: 'standalone',
  reactStrictMode: true,
  experimental: { globalNotFound: true },
  devIndicators: false,
  agentRules: false,
  poweredByHeader: false,
}, { devBundleServerPackages: false })

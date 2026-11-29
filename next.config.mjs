import { withPayload } from '@payloadcms/next/withPayload'

export default withPayload({
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
}, { devBundleServerPackages: false })

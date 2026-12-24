import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import type { Connect } from 'vite'
import { inventory } from '../src/catalog.ts'

// Only the fixed viewer catalog is addressable. The archive bucket is never signed.
const paths = new Map<string, string>()
for (const { id, model, thumbnail } of inventory) {
  paths.set(`/models/${id}.glb`, model)
  paths.set(`/portraits/${id}.png`, thumbnail)
}

export function storage(env: Record<string, string>): Connect.NextHandleFunction {
  const {
    S3_ENDPOINT: endpoint,
    S3_REGION: region,
    S3_ACCESS_KEY: accessKeyId,
    S3_SECRET_KEY: secretAccessKey,
    S3_BUCKET: bucket,
    S3_FORCE_PATH_STYLE: pathStyle,
  } = env
  const client =
    endpoint && region && accessKeyId && secretAccessKey && bucket
      ? new S3Client({
          endpoint,
          region,
          credentials: { accessKeyId, secretAccessKey },
          forcePathStyle: pathStyle !== 'false',
          responseChecksumValidation: 'WHEN_REQUIRED',
        })
      : undefined
  return async (req, res, next) => {
    const path = req.url ?? ''
    if (!/^\/(models|portraits)\//.test(path)) return next()
    res.setHeader('Cache-Control', 'private, no-store')
    const { host, origin, 'sec-fetch-site': site } = req.headers
    if (
      !host ||
      !/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(host) ||
      (origin && origin !== 'http://' + host) ||
      (site && site !== 'same-origin' && site !== 'none')
    ) {
      res.writeHead(403).end()
      return
    }
    const key = paths.get(path)
    if (req.method !== 'GET' || !key) {
      res.writeHead(404).end()
      return
    }
    if (!client) {
      res.writeHead(503).end('S3 is not configured. See README.md.')
      return
    }
    try {
      const command = new GetObjectCommand({ Bucket: bucket, Key: key })
      const location = await getSignedUrl(client, command, { expiresIn: 300 })
      res.writeHead(307, { Location: location, 'Referrer-Policy': 'no-referrer' }).end()
    } catch {
      res.writeHead(503).end('Unable to sign asset URL.')
    }
  }
}

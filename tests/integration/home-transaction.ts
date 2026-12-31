import assert from 'node:assert/strict'
import type { Payload } from 'payload'

export async function withHomeTransaction(cms: Payload, run: (homeCMS: Payload) => Promise<void>) {
  const transactionID = await cms.db.beginTransaction()
  assert.ok(transactionID, 'Home page tests require a database transaction')
  try {
    const homeCMS: Payload = Object.create(cms)
    homeCMS.findGlobal = options => cms.findGlobal({ ...options, req: { transactionID } })
    homeCMS.updateGlobal = options => cms.updateGlobal({ ...options, req: { transactionID } })
    await run(homeCMS)
  } finally {
    await cms.db.rollbackTransaction(transactionID)
  }
}

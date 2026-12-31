import config from '@payload-config'
import '@payloadcms/next/css'
import '@/components/admin/field-errors.css'
import '@/components/admin/navigation.css'
import '@/components/admin/document-actions.css'
import { RootLayout, handleServerFunctions } from '@payloadcms/next/layouts'
import { buildFormStateHandler } from '@payloadcms/ui/utilities/buildFormState'
import { isDeepStrictEqual } from 'node:util'
import type { FieldState, ServerFunctionClient } from 'payload'
import type { ReactNode } from 'react'
import { importMap } from './admin/importMap'

function hasFieldUpdate(previous: FieldState | undefined, field: FieldState) {
  if (!previous || field.addedByServer) return true
  if (previous.passesCondition === false && field.passesCondition !== false) return true
  if (previous.blocksFilterOptions && !field.blocksFilterOptions) return true

  const snapshot: Record<string, unknown> = previous
  return Object.entries(field).some(([key, value]) => {
    if (key === 'value' || key === 'initialValue') return false
    if (key !== 'rows' || !field.rows) return !isDeepStrictEqual(snapshot[key], value)

    // Payload merges each row, so omitted keys such as addedByServer stay on the client.
    if (previous.rows?.length !== field.rows.length) return true
    for (const [index, row] of field.rows.entries()) {
      const previousRow: Record<string, unknown> = previous.rows[index]
      if (Object.entries(row).some(([name, entry]) => !isDeepStrictEqual(previousRow[name], entry))) return true
    }
    return false
  })
}

const editorFormState: typeof buildFormStateHandler = async args => {
  const result = await buildFormStateHandler(args)
  const { data, formState, renderAllFields, skipValidation } = args
  if (!result.state || !formState || data !== undefined || renderAllFields !== false || !skipValidation) {
    return result
  }

  // Payload marks every merged field valid by default, even after a newer save failed.
  const updates = Object.entries(result.state).filter(([path, field]) => hasFieldUpdate(formState[path], field))
  return { ...result, state: Object.fromEntries(updates) }
}

const serverFunction: ServerFunctionClient = async (args) => {
  'use server'
  return handleServerFunctions({ ...args, config, importMap, serverFunctions: { 'form-state': editorFormState } })
}
export default function Layout({ children }: { children: ReactNode }) {
  return <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>{children}</RootLayout>
}

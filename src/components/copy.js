let activeFallback

function openManualCopy(trigger) {
  const { copyText, copyTitle } = trigger.dataset
  const en = document.documentElement.lang === 'en'
  const dialog = document.createElement('dialog')
  dialog.className = 'copy-dialog'
  dialog.setAttribute('aria-label', copyTitle)
  const heading = document.createElement('h2')
  heading.textContent = copyTitle
  const help = document.createElement('p')
  help.textContent = en
    ? 'Press Ctrl+C (⌘C on Mac) or touch and hold the selection to copy.'
    : '按 Ctrl+C（Mac 上按 ⌘C）复制，或长按选中的文字选择“复制”。'
  const field = document.createElement('textarea')
  field.readOnly = true
  field.rows = copyText.includes('\n') ? 6 : 3
  field.value = copyText
  field.setAttribute('aria-label', en ? 'Text to copy' : '待复制的原文')
  field.setAttribute('aria-description', help.textContent)
  const form = document.createElement('form')
  form.method = 'dialog'
  const done = document.createElement('button')
  done.className = 'copy-dismiss'
  done.textContent = en ? 'Done' : '完成'
  form.append(done)
  dialog.append(heading, help, field, form)

  document.body.append(dialog)
  trigger.focus({ preventScroll: true })
  dialog.showModal()
  field.select()
  field.scrollTop = 0
  return dialog
}

export function attachCopy(trigger) {
  const status = trigger.closest('.copy-control').querySelector('[role=status]')
  let timer
  let attempt

  async function copy() {
    clearTimeout(timer)
    status.textContent = ''
    activeFallback?.abort()
    const fallback = new AbortController()
    activeFallback = fallback
    attempt = fallback
    const { signal } = fallback
    const dismiss = () => fallback.abort()
    const url = location.href
    window.addEventListener('popstate', dismiss, { signal })
    window.addEventListener('pagehide', dismiss, { signal })
    try {
      await navigator.clipboard.writeText(trigger.dataset.copyText)
    } catch {
      if (signal.aborted || !trigger.isConnected || location.href !== url) return dismiss()
      const dialog = openManualCopy(trigger)
      dialog.addEventListener('close', dismiss, { signal })
      signal.addEventListener('abort', () => dialog.remove(), { once: true })
      return
    }
    dismiss()
    if (attempt !== fallback || !trigger.isConnected || location.href !== url) return
    status.textContent = status.dataset.copied
    timer = setTimeout(() => { status.textContent = '' }, 2500)
  }

  trigger.addEventListener('click', copy)
  trigger.disabled = false
  return () => {
    clearTimeout(timer)
    attempt?.abort()
    attempt = undefined
    trigger.removeEventListener('click', copy)
  }
}

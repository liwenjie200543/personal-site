export function formatDate(value?: string | null, english = false) {
  if (!value) return ''
  return new Intl.DateTimeFormat(english ? 'en-US' : 'zh-CN', { year:'numeric', month:'short', day:'numeric', timeZone:'Asia/Shanghai' }).format(new Date(value))
}

export function normalizeOwner(value) {
  const id = String(value).trim()
  if (/^[0-9]+@(?:lid|s\.whatsapp\.net)$/.test(id)) return id
  if (/^[+\d\s()-]+$/.test(id)) return id.replace(/\D/g, '') + '@s.whatsapp.net'
  return ''
}

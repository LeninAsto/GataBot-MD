const fs = require('node:fs')
const path = require('node:path')

const baileys = path.join(__dirname, '..', 'node_modules', '@whiskeysockets', 'baileys', 'lib')
const patches = [
  [
    'Socket/messages-recv.js',
    'msg.key.remoteJid = node.attrs.sender_pn || node.attrs.peer_recipient_pn;',
    'msg.key.remoteJid = node.attrs.sender_pn || node.attrs.peer_recipient_pn || msg.key.remoteJid;'
  ],
  [
    'Socket/messages-recv.js',
    'msg.key.participant = node.attrs.participant_pn || authState.creds.me.id;',
    'msg.key.participant = node.attrs.participant_pn || msg.key.participant;'
  ],
  [
    'WABinary/jid-utils.js',
    "const lidToJid = jid => jid && jid.endsWith('@lid') ? jid.replace('@lid','@s.whatsapp.net') : jid;",
    'const lidToJid = jid => jid;'
  ]
]

for (const [relativePath, original, replacement] of patches) {
  const file = path.join(baileys, relativePath)
  let source = fs.readFileSync(file, 'utf8')
  if (source.includes(replacement)) continue
  if (source.split(original).length !== 2) {
    throw new Error(`No se pudo aplicar el parche de Baileys: ${original}`)
  }
  source = source.replace(original, replacement)
  fs.writeFileSync(file, source)
}
console.log('Parche de identificadores de Baileys aplicado.')

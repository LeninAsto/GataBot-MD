const fs = require('node:fs')
const path = require('node:path')

const file = path.join(__dirname, '..', 'node_modules', '@whiskeysockets', 'baileys', 'lib', 'Socket', 'messages-recv.js')
const patches = [
  [
    'msg.key.remoteJid = node.attrs.sender_pn || node.attrs.peer_recipient_pn;',
    'msg.key.remoteJid = node.attrs.sender_pn || node.attrs.peer_recipient_pn || msg.key.remoteJid;'
  ],
  [
    'msg.key.participant = node.attrs.participant_pn || authState.creds.me.id;',
    'msg.key.participant = node.attrs.participant_pn || msg.key.participant;'
  ]
]

let source = fs.readFileSync(file, 'utf8')
let changed = false
for (const [original, replacement] of patches) {
  if (source.includes(replacement)) continue
  if (source.split(original).length !== 2) {
    throw new Error(`No se pudo aplicar el parche de Baileys: ${original}`)
  }
  source = source.replace(original, replacement)
  changed = true
}
if (changed) fs.writeFileSync(file, source)
console.log('Parche de identificadores de Baileys aplicado.')

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { all as handleResponse } from '../plugins/_templateResponse.js'

function makeButtonHelper() {
  const source = readFileSync(new URL('../lib/simple.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const start = source.indexOf('sendButton: {')
  const end = source.indexOf('\n/**\n     * Send nativeFlowMessage', start)
  const snippet = source.slice(start, end).trim().replace(/,$/, '')
  const calls = []
  const generated = []
  const conn = {
    user: { jid: '1@s.whatsapp.net' },
    getFile: async () => ({ mime: 'image/png', data: Buffer.from('image') }),
    waUploadToServer: async () => {},
    relayMessage: async (jid, message, options) => { calls.push({ jid, message, options }); return 'sent' }
  }
  const context = {
    conn, Buffer, console,
    prepareWAMessageMedia: async (content) => content.image ? { imageMessage: { jpegThumbnail: content.image } } : {},
    generateWAMessageFromContent: (jid, message, options) => { generated.push({ jid, options }); return { key: { id: 'generated' }, message, options } }
  }
  vm.createContext(context)
  const helper = vm.runInContext(`({${snippet}}).sendButton.value`, context)
  return { helper, calls, generated }
}

test('legacy text-only button arguments preserve buttons and quoted message', async () => {
  const { helper, calls, generated } = makeButtonHelper()
  const quoted = { key: { id: 'original' }, message: { conversation: 'hola' } }
  assert.equal(await helper('123@lid', 'text', 'footer', [['Menu', '#menu']], quoted), 'sent')
  const flow = calls[0].message.viewOnceMessage.message.interactiveMessage.nativeFlowMessage
  assert.equal(JSON.parse(flow.buttons[0].buttonParamsJson).id, '#menu')
  assert.equal(calls[0].jid, '123@lid')
  assert.equal(generated[0].options.quoted, quoted)
})

test('buffer media is passed as bytes', async () => {
  const { helper, calls } = makeButtonHelper()
  await helper('123@lid', 'text', 'footer', Buffer.from('image'), [['Menu', '.menu']])
  const header = calls[0].message.viewOnceMessage.message.interactiveMessage.header
  assert.equal(header.hasMediaAttachment, true)
  assert.equal(Buffer.isBuffer(header.imageMessage.jpegThumbnail), true)
})

test('interactive responses use the configured prefix and preserve LID', async () => {
  global.opts = {}; global.plugins = { 'menu.js': Object.assign(async () => {}, { command: /^menu$/i }) }
  let emitted
  const conn = { user: { id: '1@s.whatsapp.net' }, ev: { emit: (event, value) => { emitted = { event, value } } } }
  const m = { isBaileys: false, message: { interactiveResponseMessage: { nativeFlowResponseMessage: { paramsJson: JSON.stringify({ id: '#menu' }) } } }, chat: '123@lid', sender: '123@lid', key: { id: 'button-id' }, mentionedJid: [], name: 'User', isGroup: false }
  await handleResponse.call(conn, m, { prefix: /^[.#]/ })
  assert.equal(emitted.event, 'messages.upsert')
  assert.equal(emitted.value.messages[0].key.remoteJid, '123@lid')
  assert.equal(emitted.value.messages[0].message.conversation || emitted.value.messages[0].message.extendedTextMessage?.text, '#menu')
})

test('interactive list includes the quoted message and returns the relay result', async () => {
  const source = readFileSync(new URL('../lib/simple.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const start = source.indexOf('sendList: {')
  const end = source.indexOf('\n/**\n     * Send Contact Array', start)
  const snippet = source.slice(start, end).trim().replace(/,$/, '')
  let generated, relayed
  const conn = { user: { jid: '1@s.whatsapp.net' }, relayMessage: async (...args) => { relayed = args; return 'sent' } }
  const context = { conn, JSON, generateWAMessageFromContent: (jid, message, options) => { generated = { jid, message, options }; return { key: { id: 'generated' }, message } } }
  vm.createContext(context)
  const helper = vm.runInContext(`({${snippet}}).sendList.value`, context)
  const quoted = { key: { id: 'original' } }
  const rows = [{ title: 'Opciones', rows: [{ title: 'Menu', id: '#menu' }] }]
  assert.equal(await helper('123@lid', 'Titulo', 'Texto', 'Elegir', rows, quoted), 'sent')
  assert.equal(generated.options.quoted, quoted)
  assert.equal(relayed[0], '123@lid')
  const button = generated.message.viewOnceMessage.message.interactiveMessage.nativeFlowMessage.buttons[0]
  assert.equal(JSON.parse(button.buttonParamsJson).sections[0].rows[0].id, '#menu')
})

test('event and album fallbacks send readable content with the original destination', async () => {
  const source = readFileSync(new URL('../lib/simple.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const start = source.indexOf('sendEvent: {')
  const end = source.indexOf('/**\n     * Send Contact Array', start)
  const snippet = source.slice(start, end).trim().replace(/,$/, '')
  const calls = []
  const conn = { sendMessage: async (...args) => { calls.push(args); return calls.length } }
  const context = { conn, setTimeout }
  vm.createContext(context)
  const helpers = vm.runInContext(`({${snippet}})`, context)
  conn.sendEvent = helpers.sendEvent.value
  assert.equal(await helpers.sendEventV2.value('123@lid', 'Titulo', 'Descripcion', 'Detalle', false), 1)
  assert.equal(calls[0][0], '123@lid')
  assert.match(calls[0][1].text, /Descripcion/)
  assert.match(calls[0][1].text, /Detalle/)
  const quoted = { key: { id: 'original' } }
  const result = await helpers.sendAlbumMessage.value('123@lid', [{ video: { url: 'first' } }, { video: { url: 'second' } }], { quoted, caption: 'Resultados' })
  assert.equal(result.length, 2)
  assert.equal(calls[1][1].caption, 'Resultados')
  assert.equal(calls[2][1].caption, undefined)
  assert.equal(calls[1][2].quoted, quoted)
})

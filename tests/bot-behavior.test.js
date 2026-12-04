import test from 'node:test'
import assert from 'node:assert/strict'
import { unwatchFile } from 'node:fs'
import { fileURLToPath } from 'node:url'
import menu from '../plugins/menu-lista.js'
import sounds, { findAudio } from '../plugins/so-lista.js'
import audioMenu from '../plugins/menu-audios.js'
import audioA from '../plugins/so-a.js'
import categoryMenu from '../plugins/multi-menu.js'

test('the menu sends its content as text to a private LID', async () => {
  const sender = '123@lid'
  global.db = { data: { users: { [sender]: { exp: 0, limit: 10, level: 1, role: 'test', money: 0, joincount: 0, premiumTime: 0, registered: false, pasatiempo: 0 } }, chats: {} } }
  global.opts = {}; global.multiplier = 1000; global.wm = 'GataBot'; global.vs = '1'
  global.lenguajeGB = new Proxy({}, { get: () => () => 'test' })
  let sent
  const conn = { user: { id: '1@s.whatsapp.net', jid: '1@s.whatsapp.net' }, getName: () => 'Usuario', sendMessage: async (jid, content) => { sent = { jid, content } } }
  global.conn = conn
  const m = { chat: sender, sender, key: { id: 'ABC' }, reply: async () => assert.fail('menu failed') }
  await menu(m, { conn, usedPrefix: '.' })
  assert.equal(sent.jid, sender)
  assert.match(sent.content.text, /\.stickermenu/)
  assert.match(sent.content.text, /\.menucompleto/)
})

test('word-triggered audio respects the chat setting and waits for send', async () => {
  const chat = '123@g.us', sender = '456@lid'
  global.db = { data: { chats: { [chat]: { audios: false } }, users: { [sender]: { exp: 0, money: 0 } } } }
  const sent = []
  const conn = { sendPresenceUpdate: async () => {}, sendMessage: async (...args) => sent.push(args) }
  const message = { chat, sender, text: 'ara ara', isGroup: true, fromMe: false }
  await sounds.all.call(conn, message)
  assert.equal(sent.length, 0)
  assert.equal(global.db.data.users[sender].money, 0)
  global.db.data.chats[chat].audios = true
  await sounds.all.call(conn, message)
  assert.equal(sent.length, 1)
  assert.equal(global.db.data.users[sender].money, 50)
  assert.equal(sent[0][0], chat)
  assert.equal(sent[0][1].audio.url, 'https://qu.ax/PPgt.mp3')
})

test('the a audio triggers only on the whole word', () => {
  assert.equal(audioA.customPrefix.test('a'), true)
  assert.equal(audioA.customPrefix.test('A'), true)
  assert.equal(audioA.customPrefix.test('casa'), false)
  assert.equal(audioA.customPrefix.test('.menu'), false)
})

test('audio menu lists available triggers without relying on interactive lists', async () => {
  let sent
  const conn = { sendMessage: async (chat, content) => { sent = { chat, content } } }
  const m = { chat: '123@lid' }
  await audioMenu(m, { conn, usedPrefix: '.' })
  assert.equal(sent.chat, '123@lid')
  assert.match(sent.content.text, /Ara ara/)
  assert.match(sent.content.text, /\.on audios/)
  assert.ok(!sent.content.text.includes('Noche de paz'))
  const phrases = sent.content.text.split('\n').filter((line) => line.startsWith('- ')).map((line) => line.slice(2))
  assert.ok(phrases.length > 0)
  for (const phrase of phrases) assert.ok(findAudio(phrase), phrase)
  assert.ok(findAudio('bienvenido'))
  assert.ok(findAudio('bienvenido'))
})

test('category menu falls back to text when local media cannot be sent', async () => {
  const sender = '123@lid'
  global.db = { data: { users: { [sender]: { exp: 0, limit: 10, level: 1, role: 'test', money: 0, premiumTime: 0, registered: false, pasatiempo: 0 } }, chats: {} } }
  global.opts = {}; global.multiplier = 1000; global.wm = 'GataBot'; global.vs = '1'
  global.gataVidMenu = ''; global.gataImg = Buffer.from('image'); global.imagen4 = Buffer.from('image'); global.redesMenu = ''; global.fkontak = { key: { id: 'x' } }
  global.lenguajeGB = new Proxy({ lenguaje: () => 'es' }, { get: (target, key) => target[key] || (() => 'test') })
  const sent = []
  const conn = { user: { jid: '1@s.whatsapp.net' }, getName: () => 'User', sendFile: async () => { throw Error('media unavailable') }, sendMessage: async (jid, content) => sent.push({ jid, content }), sendButton: async () => assert.fail('category menu failed') }
  global.conn = conn
  const m = { chat: sender, sender, mentionedJid: [], reply: async () => assert.fail('category menu failed') }
  await categoryMenu(m, { conn, usedPrefix: '.', command: 'stickermenu', text: '', args: [] })
  assert.equal(sent.length, 1)
  assert.equal(sent[0].jid, sender)
  assert.match(sent[0].content.text, /stickersonido/)
})

test('complete menu accepts private IDs and messages sent by the bot account', async (t) => {
  t.after(() => unwatchFile(fileURLToPath(new URL('../config.js', import.meta.url))))
  global.opts = {}
  await import('../config.js')
  await import('../plugins/_content.js')
  const { protoType } = await import('../lib/simple.js')
  protoType()
  const { default: completeMenu } = await import('../plugins/menu-menu.js')
  const sender = '123456789@lid'
  global.db = { data: { users: { [sender]: { exp: 0, limit: 10, level: 1, role: 'test', money: 0, joincount: 0, premiumTime: 0, registered: false, pasatiempo: 0 } }, chats: { [sender]: {} }, settings: { '1@s.whatsapp.net': {} } } }
  const sent = []
  const conn = { user: { id: '1@s.whatsapp.net', jid: '1@s.whatsapp.net' }, getName: () => 'Usuario', sendFile: async () => { throw Error('media unavailable') }, sendMessage: async (jid, content) => sent.push({ jid, content }) }
  global.conn = conn
  const m = { chat: sender, sender, key: { id: 'ABC' }, fromMe: true, isGroup: false, mentionedJid: [], reply: async () => assert.fail('complete menu failed') }
  await completeMenu(m, { conn, usedPrefix: '.', __dirname: process.cwd() + '/plugins', text: '', command: 'menucompleto' })
  assert.equal(sent.length, 1)
  assert.equal(sent[0].jid, sender)
  assert.match(sent[0].content.text, /stickersonido/)
})

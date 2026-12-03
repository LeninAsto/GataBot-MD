import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { proto } from '@whiskeysockets/baileys'
import { enableSoundStickers } from '../lib/sound-sticker.js'
import { normalizeOwner } from '../lib/identity.js'

const require = createRequire(import.meta.url)
const baileysRequire = createRequire(require.resolve('@whiskeysockets/baileys/WAProto'))
const { Reader } = baileysRequire('protobufjs/minimal')
enableSoundStickers(proto)

function fields(bytes) {
  const reader = Reader.create(bytes)
  const found = []
  while (reader.pos < reader.len) {
    const tag = reader.uint32()
    found.push(tag >>> 3)
    reader.skipType(tag & 7)
  }
  return found
}

test('sound stickers preserve sticker and audio through encode, decode and fromObject', () => {
  const input = proto.Message.fromObject({ stickerMessage: {
    url: 'https://example.test/sticker', mimetype: 'image/webp',
    audioMessage: { url: 'https://example.test/audio', mimetype: 'audio/ogg; codecs=opus', seconds: 3 }
  } })
  const encoded = proto.Message.encode(input).finish()
  assert.ok(fields(encoded).includes(134))
  assert.ok(!fields(encoded).includes(26))
  const output = proto.Message.decode(encoded)
  assert.equal(output.stickerMessage.url, input.stickerMessage.url)
  assert.equal(output.stickerMessage.audioMessage.url, input.stickerMessage.audioMessage.url)
  assert.equal(proto.Message.fromObject(output).stickerMessage.audioMessage.seconds, 3)
})

test('sound stickers survive nested device messages and ordinary message conversion', () => {
  const sticker = { stickerMessage: { mimetype: 'image/webp', audioMessage: { mimetype: 'audio/ogg; codecs=opus', seconds: 2 } } }
  const encoded = proto.Message.encode({ deviceSentMessage: { destinationJid: '123@lid', message: sticker } }).finish()
  const decoded = proto.Message.decode(encoded)
  assert.equal(decoded.deviceSentMessage.message.stickerMessage.audioMessage.seconds, 2)
  const webMessage = proto.WebMessageInfo.fromObject({ key: { remoteJid: '123@lid', id: 'id' }, message: decoded.deviceSentMessage.message })
  assert.equal(webMessage.message.stickerMessage.audioMessage.seconds, 2)
})

test('ordinary text and stickers remain unchanged', () => {
  const text = proto.Message.decode(proto.Message.encode({ conversation: 'hola' }).finish())
  assert.equal(text.conversation, 'hola')
  const encoded = proto.Message.encode({ stickerMessage: { mimetype: 'image/webp' } }).finish()
  assert.ok(fields(encoded).includes(26))
  assert.ok(!fields(encoded).includes(134))
})

test('phone numbers and private identifiers keep their original domains', () => {
  assert.equal(normalizeOwner('+51 912 345 678'), '51912345678@s.whatsapp.net')
  assert.equal(normalizeOwner('123456789@lid'), '123456789@lid')
  assert.notEqual(normalizeOwner('123456789@lid'), normalizeOwner('123456789'))
  assert.equal(normalizeOwner('someone@example.com'), '')
})

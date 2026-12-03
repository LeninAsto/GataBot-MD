import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const baileysRequire = createRequire(require.resolve('@whiskeysockets/baileys/WAProto'))
const { Reader } = baileysRequire('protobufjs/minimal')

function fieldBytes(reader, length, field) {
  const start = reader.pos
  const end = length == null ? reader.len : start + length
  const scan = Reader.create(reader.buf.subarray(start, end))
  while (scan.pos < scan.len) {
    const tag = scan.uint32()
    if ((tag >>> 3) === field && (tag & 7) === 2) return scan.bytes()
    scan.skipType(tag & 7)
  }
  return null
}

export function enableSoundStickers(proto) {
  const Message = proto.Message
  const Sticker = Message.StickerMessage
  if (Message.__soundStickerSupport) return
  Object.defineProperty(Message, '__soundStickerSupport', { value: true })
  const decodeMessage = Message.decode
  const decodeSticker = Sticker.decode
  const encodeMessage = Message.encode
  const encodeSticker = Sticker.encode
  const messageFromObject = Message.fromObject
  const stickerFromObject = Sticker.fromObject

  Sticker.decode = function (input, length) {
    const reader = input instanceof Reader ? input : Reader.create(input)
    const audioBytes = fieldBytes(reader, length, 26)
    const sticker = decodeSticker.call(this, reader, length)
    if (audioBytes) sticker.audioMessage = Message.AudioMessage.decode(audioBytes)
    return sticker
  }
  Sticker.fromObject = function (object) {
    const sticker = stickerFromObject.call(this, object)
    if (object?.audioMessage) sticker.audioMessage = Message.AudioMessage.fromObject(object.audioMessage)
    return sticker
  }
  Sticker.encode = function (sticker, writer) {
    const result = encodeSticker.call(this, sticker, writer)
    if (sticker.audioMessage) {
      result.uint32(192).uint32(0)
      Message.AudioMessage.encode(sticker.audioMessage, result.uint32(210).fork()).ldelim()
    }
    return result
  }
  Message.decode = function (input, length) {
    const reader = input instanceof Reader ? input : Reader.create(input)
    const soundBytes = fieldBytes(reader, length, 134)
    const message = decodeMessage.call(this, reader, length)
    if (soundBytes) {
      const nested = fieldBytes(Reader.create(soundBytes), undefined, 1)
      const inner = nested && Message.decode(nested)
      if (inner?.stickerMessage) message.stickerMessage = inner.stickerMessage
    }
    return message
  }
  Message.fromObject = function (object) {
    const message = messageFromObject.call(this, object)
    if (object?.stickerMessage?.audioMessage && message.stickerMessage) {
      message.stickerMessage.audioMessage = Message.AudioMessage.fromObject(object.stickerMessage.audioMessage)
    }
    return message
  }
  Message.encode = function (message, writer) {
    if (!message.stickerMessage?.audioMessage) return encodeMessage.call(this, message, writer)
    const ordinary = { ...message }
    delete ordinary.stickerMessage
    const result = encodeMessage.call(this, ordinary, writer)
    const encodedSticker = Sticker.encode(message.stickerMessage).finish()
    result.uint32(1074).fork().uint32(10).fork().uint32(210).bytes(encodedSticker).ldelim().ldelim()
    return result
  }
}

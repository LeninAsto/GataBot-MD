import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { prepareWAMessageMedia, generateWAMessageFromContent, proto } from '@whiskeysockets/baileys'
import { addExif } from '../lib/sticker.js'

const exec = promisify(execFile)

const handler = async (m, { conn, usedPrefix, command }) => {
  const media = m.quoted || m
  const info = media.msg || media
  if (!/^video\//.test(info.mimetype || '')) {
    return m.reply(`Responde a un video con audio usando ${usedPrefix + command}.`)
  }
  if (info.seconds > 10) return m.reply('El video debe durar 10 segundos o menos.')
  const data = await media.download?.()
  if (!data || data.length > 20 * 1024 * 1024) return m.reply('No pude descargar el video o supera los 20 MB.')

  const dir = await mkdtemp(join(tmpdir(), 'gatabot-sound-sticker-'))
  try {
    const input = join(dir, 'input')
    const image = join(dir, 'sticker.webp')
    const sound = join(dir, 'audio.ogg')
    await writeFile(input, data)
    await exec('ffmpeg', ['-y', '-i', input, '-t', '10', '-an', '-vf', 'fps=15,scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000', '-c:v', 'libwebp', '-loop', '0', '-f', 'webp', image], { timeout: 120000 })
    await exec('ffmpeg', ['-y', '-i', input, '-t', '10', '-map', '0:a:0', '-vn', '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '48k', '-f', 'ogg', sound], { timeout: 120000 })
    const user = global.db.data.users[m.sender] || {}
    const sticker = await addExif(await readFile(image), user.packname || global.packname || '', user.author || global.author || '')
    const audio = await readFile(sound)
    if (sticker.length > 1000000 || audio.length > 1000000) return m.reply('El sticker o su audio supera el limite de 1 MB. Prueba un video mas corto.')
    const upload = conn.waUploadToServer
    const stickerMedia = await prepareWAMessageMedia({ sticker }, { upload })
    const audioMedia = await prepareWAMessageMedia({ audio, mimetype: 'audio/ogg; codecs=opus', ptt: false }, { upload })
    stickerMedia.stickerMessage.audioMessage = audioMedia.audioMessage
    const content = proto.Message.fromObject(stickerMedia)
    const message = generateWAMessageFromContent(m.chat, content, { userJid: conn.user.id, quoted: m })
    await conn.relayMessage(m.chat, message.message, { messageId: message.key.id })
  } catch (error) {
    console.error('No se pudo crear el sticker con sonido:', error.message)
    await m.reply('No pude crear el sticker. Comprueba que el video tenga audio y que FFmpeg este instalado con libwebp y libopus.')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

handler.help = ['stickersonido']
handler.tags = ['sticker']
handler.command = /^(stickersonido|stickeraudio|sconaudio)$/i
export default handler

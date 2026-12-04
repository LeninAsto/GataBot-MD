import * as fs from 'fs'
import * as path from 'path'
import * as crypto from 'crypto'
import { tmpdir } from 'node:os'
import fluent_ffmpeg from 'fluent-ffmpeg'
import {fileTypeFromBuffer} from 'file-type'
import webp from 'node-webpmux'
import fetch from 'node-fetch'

async function convertSticker(img, size) {
const type = await fileTypeFromBuffer(img)
if (!type) throw new Error('Formato de imagen o video no reconocido')
const dir = await fs.promises.mkdtemp(path.join(tmpdir(), 'gatabot-sticker-'))
const input = path.join(dir, `input.${type.ext}`)
const output = path.join(dir, 'sticker.webp')
try {
await fs.promises.writeFile(input, img)
await new Promise((resolve, reject) => {
fluent_ffmpeg(input)
.on('error', reject)
.on('end', resolve)
.addOutputOptions([
'-vcodec', 'libwebp',
'-vf', `scale='min(${size},iw)':'min(${size},ih)':force_original_aspect_ratio=decrease,fps=15,format=rgba,pad=${size}:${size}:-1:-1:color=0x00000000`
])
.toFormat('webp')
.save(output)
})
return await fs.promises.readFile(output)
} finally {
await fs.promises.rm(dir, { recursive: true, force: true })
}
}

async function sticker6(img, url) {
if (url) {
const res = await fetch(url)
if (!res.ok) throw new Error(`No se pudo descargar la imagen o video: HTTP ${res.status}`)
img = Buffer.from(await res.arrayBuffer())
}
if (!Buffer.isBuffer(img)) throw new TypeError('Se esperaba una imagen o video')
const result = await convertSticker(img, 320)
return result.length > 1000000 ? convertSticker(img, 224) : result
}

/*
Kurt18: Se establece el setQuality en 10
El metodo sticker5() es usando principalmente en host Replit porque su ffmpeg no tiene encoder: libwebp
*/
async function sticker5(img, url, packname, author, categories = [''], extra = {}) {
const {Sticker} = await import('wa-sticker-formatter')
/*
      const stickerMetadata = {
          type: "default",
          pack: packname,
          author,
          categories,
          ...extra,
      };
      */
//return new Sticker(img ? img : url, stickerMetadata).toBuffer();

const buffer = await new Sticker(img ? img : url)
.setPack(packname)
.setAuthor(author)
.setQuality(10) //Kurt18: El valor por default es 100 (se queda en 10, porque si subo a 20 se pierde la animacion)
.toBuffer()

return buffer
}

/**
 * Add WhatsApp JSON Exif Metadata
 * Taken from https://github.com/pedroslopez/whatsapp-web.js/pull/527/files
 * @param {Buffer} webpSticker
 * @param {String} packname
 * @param {String} author
 * @param {String} categories
 * @param {Object} extra
 * @returns
 */
async function addExif(webpSticker, packname, author, categories = [''], extra = {}) {
const img = new webp.Image()
const stickerPackId = crypto.randomBytes(32).toString('hex')
const json = {
'sticker-pack-id': stickerPackId,
'sticker-pack-name': packname,
'sticker-pack-publisher': author,
emojis: categories,
...extra
}
const exifAttr = Buffer.from([
0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00
])
const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8')
const exif = Buffer.concat([exifAttr, jsonBuffer])
exif.writeUIntLE(jsonBuffer.length, 14, 4)
await img.load(webpSticker)
img.exif = exif
return await img.save(null)
}

/**
 * Image/Video to Sticker
 * @param {Buffer} img Image/Video Buffer
 * @param {String} url Image/Video URL
 * @param {...String}
 */
async function sticker(img, url, ...args) {
let lastError
let stiker
for (const func of [
global.support.ffmpeg && sticker6,
sticker5 //, Kurt18: [aqui se puede agregar un nuevo metodo]
].filter((f) => f)) {
try {
console.log(`En sticker.js metodo en ejecucion: ${func.name}`)
stiker = await func(img, url, ...args)
if (stiker.includes('html')) continue
if (stiker.includes('WEBP')) {
try {
return await addExif(stiker, ...args)
} catch (e) {
console.error(e)
return stiker
}
}
throw stiker.toString()
} catch (err) {
lastError = err
continue
}
}
console.error(lastError)
return lastError
}

const support = {
ffmpeg: true,
ffprobe: true,
ffmpegWebp: true,
convert: true,
magick: false,
gm: false,
find: false
}

export {sticker, sticker6, addExif, support}

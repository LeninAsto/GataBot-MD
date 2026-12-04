import moment from 'moment-timezone'
import { xpRange } from '../lib/levelling.js'

const handler = async (m, { conn, usedPrefix }) => {
try {
const user = global.db.data.users[m.sender]
const { exp = 0, limit = 0, level = 0, role = '', money = 0, joincount = 0 } = user
const { min, xp } = xpRange(level, global.multiplier)
const name = await conn.getName(m.sender) || user.name || 'Usuario'
const taguser = name
const pareja = user.pasangan
const totalreg = Object.keys(global.db.data.users).length
const rtotalreg = Object.values(global.db.data.users).filter((entry) => entry.registered).length
const uptime = clockString(process.uptime() * 1000)
const emoji = String(level).split('').map((digit) => ({'0':'0\ufe0f\u20e3','1':'1\ufe0f\u20e3','2':'2\ufe0f\u20e3','3':'3\ufe0f\u20e3','4':'4\ufe0f\u20e3','5':'5\ufe0f\u20e3','6':'6\ufe0f\u20e3','7':'7\ufe0f\u20e3','8':'8\ufe0f\u20e3','9':'9\ufe0f\u20e3'})[digit] || '?').join('')
const horarioFecha = moment().tz('America/Lima').locale('es').format('dddd, DD [de] MMMM [del] YYYY || HH:mm')
let menu =
`${lenguajeGB['smsConfi2']()} *${user.genero === 0 ? '👤' : user.genero == 'Ocultado 🕶️' ? '🕶️' : user.genero == 'Mujer 🚺' ? '🚺' : user.genero == 'Hombre 🚹' ? '🚹' : '👤'} ${user.registered === true ? user.name : taguser} 💖*

⎔ \`\`\`${horarioFecha}\`\`\`
⎔ *${lenguajeGB['smsTotalUsers']()}* ➺ _${Object.keys(global.db.data.users).length}_ 
⎔ *Registrados »* ${rtotalreg}/${totalreg}    
⎔ *${lenguajeGB['smsUptime']()}* ➺ _${uptime}_ 
⎔ *${lenguajeGB['smsVersion']()}* ➺ _${vs}_
⎔ *${lenguajeGB['smsMode']()} ➺* _${global.opts['self'] ? `${lenguajeGB['smsModePrivate']().charAt(0).toUpperCase() + lenguajeGB['smsModePrivate']().slice(1).toLowerCase()}` : `${lenguajeGB['smsModePublic']().charAt(0).toUpperCase() + lenguajeGB['smsModePublic']().slice(1).toLowerCase()}`}_
⎔ *${lenguajeGB['smsBanChats']()}* ➺ _${Object.entries(global.db.data.chats).filter((chat) => chat[1].isBanned).length}_ 
⎔ *${lenguajeGB['smsBanUsers']()}* ➺ _${Object.entries(global.db.data.users).filter((user) => user[1].banned).length}_ ${(conn.user.jid == global.conn.user.jid ? '' : `\n⎔ *SOY SUB BOT DE: https://wa.me/${global.conn.user.jid.split`@`[0]}*`) || ''}

✨ *◜INFORMACIÓN DEL USUARIO◞* ✨
⊜ *Tipo de registro »* ${user.registered === true ? `_${user.registroC === true ? 'Registro Completo 🗂️' : 'Registro Rápido 📑'}_` : '❌ _Sin registro_'}
⊜ *Mi estado »* ${typeof user.miestado !== 'string' ? '❌ _' + usedPrefix + 'miestado_' : '_Me siento ' + user.miestado + '_'}
⊜ *Registrado »* ${user.registered === true ? '✅' : '❌ _' + usedPrefix + 'verificar_'}
⊜ *${lenguajeGB['smsBotonM7']().charAt(0).toUpperCase() + lenguajeGB['smsBotonM7']().slice(1).toLowerCase()} »* ${user.premiumTime > 0 ? '✅' : '❌ _' + usedPrefix + 'pase premium_'}
⊜ *${lenguajeGB['smsBotonM5']().charAt(0).toUpperCase() + lenguajeGB['smsBotonM5']().slice(1).toLowerCase()} »* ${role}
⊜ *${lenguajeGB['smsBotonM6']().charAt(0).toUpperCase() + lenguajeGB['smsBotonM6']().slice(1).toLowerCase()} »* ${emoji} || ${user.exp - min}/${xp}
⊜ *${lenguajeGB['smsPareja']()}* ${pareja ? `\n*»* ${name} 💕 ${conn.getName(pareja)}` : `🛐 ${lenguajeGB['smsResultPareja']()}`}
⊜ *Pasatiempo(s)* ➺ ${user.pasatiempo === 0 ? '*Sin Registro*' : user.pasatiempo + '\n'}
⊜ *Experiencia ➟* ${exp} ⚡
⊜ *Diamantes ➟* ${limit} 💎
⊜ *GataCoins ➟* ${money} 🐈
⊜ *Tokens ➟* ${joincount} 🪙

*╭━〔 🐈 OPCIONES DE MENU 🐈 〕⬣*
┃
┃Ⓜ️ _*MENÚ COMPLETO*_ Ⓜ️
┃➺ _${usedPrefix}menucompleto | allmenu_
┃
┃🔊 _*MENÚ DE AUDIOS*_ 🔊
┃➺ _${usedPrefix}menuaudio | menuaudios_
┃
┃💫 _${lenguajeGB['smsTex13']()}_ 💫
┃➺ _${usedPrefix}infomenu_
┃
┃👾 _${lenguajeGB['smsTex10']()}_ 👾
┃➺ _${usedPrefix}juegosmenu_
┃
┃🚀 _${lenguajeGB['smsTex9']()}_ 🚀
┃➺ _${usedPrefix}descargasmenu_
┃
┃🔐 _${lenguajeGB['smsTex11']()}_ 🔐
┃➺ _${usedPrefix}grupomenu_
┃
┃🧸 _${lenguajeGB['smsTex22']()}_ 🧸
┃➺ _${usedPrefix}stickermenu_
┃
┃🛠️ _${lenguajeGB['smsTex12']()}_ 🛠️
┃➺ _${usedPrefix}herramientasmenu_
┃
┃⛩️ _${lenguajeGB['smsTex23']()}_ ⛩️
┃➺ _${usedPrefix}randommenu_
┃
┃🛰️ _${lenguajeGB['smsTex8']()}_ 🛰️
┃➺ _${usedPrefix}convertidormenu_
┃
┃🎈 _${lenguajeGB['smsTex1']()}_🎈
┃➺ _${usedPrefix}buscarmenu_
┃
┃🎧 _${lenguajeGB['smsTex2']()}_ 🎧
┃➺ _${usedPrefix}audioefectomenu_
┃
┃🔞 _${lenguajeGB['smsTex3']()}_ 🔞
┃➺ _${usedPrefix}menu18 | hornymenu_
┃
┃⚗️ _${lenguajeGB['smsTex21']()}_ ⚗️
┃➺ _${usedPrefix}rpgmenu_
┃
┃⛺ _${lenguajeGB['smsTex14']()}_ ⛺
┃➺ _${usedPrefix}makermenu_
┃
┃💮 _${lenguajeGB['smsTex15']()}_ 💮
┃➺ _${usedPrefix}menulogos2_
┃
┃🌅 _${lenguajeGB['smsTex15']()}_ 🌅
┃➺ _${usedPrefix}menulogos2_
┃
┃💎 _${lenguajeGB['smsTex20']()}_ 💎
┃➺ _${usedPrefix}ownermenu_
┃
┃✅ *_CUENTAS OFICIALES GATABOT_* ✅
┃➺ _${usedPrefix}cuentasgatabot | cuentasgb_
┃
*╰━━━━━━━━━━━━━⬣*`.trim()
await conn.sendMessage(m.chat, { text: menu }, { quoted: m })
} catch (error) {
console.error('No se pudo enviar el menu:', error)
await m.reply('No pude mostrar el menu. Prueba nuevamente en unos segundos.')
}
}

handler.command = /^(menu|men\u00fa|memu|mem\u00fa|help|2help|commands|commandos)$/i
export default handler

function clockString(ms) {
const hours = Math.floor(ms / 3600000)
const minutes = Math.floor(ms / 60000) % 60
const seconds = Math.floor(ms / 1000) % 60
return [hours, minutes, seconds].map((value) => value.toString().padStart(2, '0')).join(':')
}

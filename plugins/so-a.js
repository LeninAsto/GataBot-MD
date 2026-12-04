import util from 'util'
import path from 'path'
let handler = async (m, {conn}) => {
if (!db.data.chats[m.chat].audios) return

let vn = './media/a.mp3'
await conn.sendFile(m.chat, vn, 'a.mp3', null, m, true, {
type: 'audioMessage',
ptt: true
})
global.db.data.users[m.sender].money += 100
global.db.data.users[m.sender].exp += 100
}
handler.customPrefix = /^(?:a|ª)$/i
handler.command = new RegExp()
export default handler

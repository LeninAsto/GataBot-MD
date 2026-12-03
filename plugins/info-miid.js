const handler = async (m) => {
  await m.reply(`Tu ID de WhatsApp para este bot es:\n${m.sender}`)
}

handler.command = /^(miid|myid)$/i
export default handler

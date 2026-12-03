import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const configPath = fileURLToPath(new URL('./config.local.json', import.meta.url))
const rl = createInterface({ input: stdin, output: stdout })

try {
  if (!stdin.isTTY) throw new Error('Ejecuta npm run setup en una terminal interactiva.')
  let current = {}
  if (existsSync(configPath)) current = JSON.parse(readFileSync(configPath, 'utf8'))
  console.log('\nConfiguración del propietario / Owner setup')
  console.log('Incluye el código del país. Ejemplo para Perú: 51912345678.')
  console.log('Tambien puedes usar un ID completo terminado en @lid, obtenido con .miid.')
  console.log('El propietario puede administrar el bot; usa solo identidades de confianza.')
  let owners
  do {
    const answer = (await rl.question(`Número(s) del propietario, separados por comas${current.owners?.length ? ' (Enter para conservar)' : ''}: `)).trim()
    owners = answer ? answer.split(',').map(number => number.replace(/[\s()+-]/g, '')) : current.owners
    if (!Array.isArray(owners) || !owners.length || owners.some(number => !/^(?:[1-9]\d{7,14}|[1-9]\d{5,20}@lid)$/.test(number))) {
      console.log('Identidad invalida. Usa numero internacional o un ID completo terminado en @lid.')
      owners = null
    }
  } while (!owners)
  let botNumberCode
  do {
    const answer = (await rl.question(`Numero del bot con codigo de pais${current.botNumberCode ? ' (Enter para conservar; 0 para borrar)' : ' (Enter para preguntar al vincular)'}: `)).trim()
    botNumberCode = answer === '0' ? '' : answer ? answer.replace(/[\s()+-]/g, '') : (current.botNumberCode || '')
    if (botNumberCode && !/^[1-9]\d{7,14}$/.test(botNumberCode)) {
      console.log('Numero invalido. Usa entre 8 y 15 digitos, incluido el codigo del pais.')
      botNumberCode = null
    }
  } while (botNumberCode === null)
  writeFileSync(configPath, JSON.stringify({ ...current, owners, botNumberCode }, null, 2) + '\n', { mode: 0o600 })
  console.log('\nConfiguración guardada. Al iniciar, elige QR o código para vincular el bot.')
} catch (error) {
  console.error(`No se pudo completar la configuración: ${error.message}`)
  process.exitCode = 1
} finally {
  rl.close()
}

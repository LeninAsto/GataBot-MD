import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import Datastore from '@seald-io/nedb'
import audioDownload from '../plugins/descargas-yta.js'
import tts from '../plugins/convertidor-tts.js'
import games from '../plugins/fun-juegos.js'
import list from '../plugins/lista-lista.js'
import groupLink from '../plugins/grupo-link.js'
import removeWarning from '../plugins/grupo-advertencia_eliminar.js'

class MemoryStore extends Datastore {
  constructor() { super({ inMemoryOnly: true, autoload: true }) }
  setAutocompactionInterval() {}
}

test('database saves and reloads private LID identities', async () => {
  const source = readFileSync(new URL('../main.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const code = source.slice(source.indexOf('const collections = {'), source.indexOf('try {\nawait global.db.loadDatabase()'))
  const state = { Datastore: MemoryStore, dbPath: 'unused', path, global: {}, console }
  vm.createContext(state)
  vm.runInContext(code, state)
  const db = state.global.db
  db.data.users['123456@lid'] = { exp: 42 }
  db.data.users['51912345678@s.whatsapp.net'] = { exp: 99 }
  await db.save()
  for (const collection of Object.keys(db.data)) db.data[collection] = {}
  await db.loadDatabase()
  assert.equal(db.data.users['123456@lid'].exp, 42)
  assert.equal(db.data.users['51912345678@s.whatsapp.net'].exp, 99)
})

test('command matchers do not steal unrelated commands', () => {
  assert.equal(audioDownload.command.test('audio'), true)
  assert.equal(audioDownload.command.test('audioefectomenu'), false)
  assert.equal(tts.command.test('ttsearch'), false)
  assert.equal(games.command.test('darxp'), false)
  assert.equal(games.command.test('dar'), false)
  assert.equal(games.command.test('enviar'), false)
  assert.equal(games.command.test('toppajeros'), true)
  assert.equal(games.command.test('gay'), true)
  assert.equal(list.command.test('grouplist'), false)
  assert.equal(groupLink.command.test('resetlink'), false)
  assert.equal(removeWarning.command.test('quitardiamantes'), false)
  assert.equal(removeWarning.command.test('delwarn'), true)
})

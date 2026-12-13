import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parseEnv } from 'node:util'
import { defineConfig, mergeConfig } from 'vite'
import site from '../vite.config.ts'
import { personalGrader } from './personal-grader.mjs'
import { graderSettings } from './grading-providers.mjs'

export default defineConfig(({ command, mode, isPreview }) => {
  if (command !== 'serve' || isPreview) throw new Error('Use a personal dev server for provider grading.')
  const settings = graderSettings(mode, process.env, () => {
    try { return parseEnv(readFileSync(join(homedir(), '.env.csc179.local'), 'utf8')) }
    catch (error) { if (error.code === 'ENOENT') return {}; throw new Error('Cannot read .env.csc179.local in your home folder.') }
  })
  return mergeConfig(site, {
    define: { 'import.meta.env.CSC179_PERSONAL_GRADER': JSON.stringify(settings.label) },
    server: { host: '127.0.0.1', port: 5174, strictPort: true, cors: false, headers: { 'X-Frame-Options': 'DENY' } },
    plugins: [{
      name: 'personal-written-grader',
      configureServer(server) {
        if (server.config.server.host !== '127.0.0.1') throw new Error('The personal grader must listen only on 127.0.0.1.')
        server.middlewares.use(personalGrader(settings))
      },
    }],
  })
})

const assert = require('node:assert/strict')
const { spawn, execFileSync } = require('node:child_process')
const { randomBytes, randomUUID } = require('node:crypto')
const { once } = require('node:events')
const { mkdir, readFile, writeFile } = require('node:fs/promises')
const net = require('node:net')
const path = require('node:path')
const { setTimeout: delay } = require('node:timers/promises')
const test = require('node:test')
const { chromium } = require('playwright-core')
const { Client } = require('pg')

const backend = path.resolve(__dirname, '..')
const frontend = path.resolve(backend, '..')
const entry = path.join(backend, 'dist/backend/src/main.js')
const maintenance = path.join(backend, 'dist/backend/src/database/maintenance.js')
const artifacts = path.join(frontend, 'artifacts')

async function freePort() {
  const socket = net.createServer()
  socket.listen(0, '127.0.0.1')
  await once(socket, 'listening')
  const { port } = socket.address()
  await new Promise((resolve, reject) => socket.close((error) => error ? reject(error) : resolve()))
  return port
}

async function waitFor(url) {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(750) })).ok) return
    } catch {}
    await delay(250)
  }
  throw new Error(`Servicio no disponible: ${url}`)
}

async function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return
  const closed = once(child, 'exit')
  child.kill('SIGTERM')
  await closed
}

function watch(page) {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(30000)
  return errors
}

const button = (page, name) => page.getByRole('button', { name, exact: true })
const count = (page, expected) => page.waitForFunction(
  (value) => document.querySelector('.progress-count strong')?.textContent === String(value), expected,
)

async function findFelix(page) {
  for (const name of ['Encontrar mi luz', 'P', 'F', 'Pretell, Félix']) await button(page, name).click()
}

async function identify(page, employeeId) {
  await page.getByLabel('Identidad ficticia de desarrollo').selectOption(employeeId)
  await button(page, 'Continuar hacia mi luz').click()
}

test('PostgreSQL, API y dos navegadores con el directorio de Navidad', { timeout: 280000 }, async (t) => {
  await mkdir(artifacts, { recursive: true })
  const [dbPort, apiPort, webPort, demoPort, productionPort, expiryPort] =
    await Promise.all(Array.from({ length: 6 }, freePort))
  const api = `http://127.0.0.1:${apiPort}/api`
  const web = `http://127.0.0.1:${webPort}`
  const env = {
    ...process.env, NODE_ENV: 'development', ENABLE_DEMO_API: 'true', ENABLE_MOCK_AUTH: 'true',
    POSTGRES_HOST: '127.0.0.1', POSTGRES_PORT: String(dbPort), POSTGRES_USER: 'intexa_test',
    POSTGRES_DB: 'intexa_test', POSTGRES_PASSWORD: randomBytes(24).toString('hex'),
    API_HOST: '127.0.0.1', API_PORT: String(apiPort), CORS_ORIGINS: web,
    SESSION_COOKIE_NAME: 'intexa_test_session', SESSION_TTL_SECONDS: '1800',
  }
  const scope = `intexa-test-${randomBytes(5).toString('hex')}`
  const compose = (...args) => execFileSync('docker', ['compose', '-p', scope, ...args], {
    cwd: frontend, env, stdio: 'inherit', timeout: 90000,
  })
  const run = (args, overrides = env, cwd = backend) => spawn(process.execPath, args, {
    cwd, env: overrides, stdio: 'inherit',
  })
  const task = (operation) => execFileSync(process.execPath, [maintenance, operation], {
    env, cwd: backend, stdio: 'inherit',
  })
  const vite = (port, mode) => run([
    path.join(frontend, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort',
  ], { ...env, VITE_EXPERIENCE_MODE: mode, VITE_API_URL: api }, frontend)
  const call = async (route, options) => {
    const response = await fetch(api + route, { ...options, signal: AbortSignal.timeout(10000) })
    assert.equal(response.status, 200, `${route}: ${response.status}`)
    return response.json()
  }
  const json = (body, cookie) => ({
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  })
  async function login(employeeId, base = api, cookie) {
    const response = await fetch(base + '/auth/dev/session', json({ employeeId }, cookie))
    assert.equal(response.status, 200)
    const header = response.headers.get('set-cookie')
    assert.match(header, /HttpOnly; SameSite=Strict/)
    return header.split(';')[0]
  }
  const post = (cookie) => call('/participations', json({}, cookie))
  const executablePath = process.env.CHROMIUM_PATH || chromium.executablePath()
  let server, webServer, demoServer, production, expiry, desktop, fallback

  try {
    compose('up', '-d', '--wait', 'postgres')
    task('migrate')
    task('seed')
    task('seed')
    server = run([entry])
    webServer = vite(webPort, 'api')
    demoServer = vite(demoPort, 'demo')
    await Promise.all([waitFor(api + '/health'), waitFor(web)])

    const initial = await call('/tree/status')
    assert.deepEqual(Object.keys(initial).sort(), ['celebration', 'litBulbIds', 'litCount', 'percentage', 'total'])
    assert.equal(initial.total, 100)
    assert.equal(initial.litCount, 36)
    assert.equal(initial.percentage, 36)
    assert.equal(initial.celebration, false)
    assert(!initial.litBulbIds.includes('luz-66'))
    for (const route of ['/directory/surname-initials', '/directory/name-initials?surnameInitial=P',
      '/directory/employees?surnameInitial=P&nameInitial=F', '/auth/session', '/participation']) {
      assert.equal((await fetch(api + route)).status, 401)
    }
    assert.equal((await fetch(api + '/participations', json({}))).status, 401)
    const { identities } = await call('/auth/dev/identities')
    assert.equal(identities.length, 100)
    const fixture = identities.find(({ lastName, firstName }) => lastName === 'Pretell' && firstName === 'Félix')
    const other = identities.find(({ id }) => id !== fixture.id)
    const originalCookie = await login(fixture.id)
    const cookie = await login(fixture.id, api, originalCookie)
    assert.equal((await fetch(api + '/auth/session', { headers: { Cookie: originalCookie } })).status, 401)
    const options = { headers: { Cookie: cookie } }
    assert.deepEqual((await call('/directory/surname-initials', options)).initials, ['P'])
    assert.deepEqual((await call('/directory/name-initials?surnameInitial=p', options)).initials, ['F'])
    const { employees } = await call('/directory/employees?surnameInitial=P&nameInitial=F', options)
    assert.equal(employees.length, 1)
    const [felix] = employees
    assert.equal(felix.bulbId, 'luz-66')
    assert.equal((await call('/participation', options)).participated, false)
    assert.deepEqual((await call('/directory/employees?surnameInitial=Z&nameInitial=Z', options)).employees, [])
    assert.equal((await fetch(api + '/directory/employees?surnameInitial=PP&nameInitial=F', options)).status, 400)
    assert.equal((await fetch(api + '/participations', json({ employeeId: other.id }, cookie))).status, 400)
    assert.equal((await fetch(api + `/participations?employeeId=${other.id}`, json({}, cookie))).status, 400)
    const logout = await fetch(api + '/auth/session', { ...options, method: 'DELETE' })
    assert.equal(logout.status, 204)
    assert.match(logout.headers.get('set-cookie'), /Max-Age=0/)
    assert.equal((await fetch(api + '/auth/session', options)).status, 401)
    const headers = (await fetch(api + '/tree/status')).headers
    assert.equal(headers.get('cache-control'), 'no-store')
    assert.equal(headers.get('x-content-type-options'), 'nosniff')
    assert.equal((await fetch(api + '/tree/status', { headers: { Origin: 'https://example.com' } })).status, 403)
    assert.equal((await fetch(api + '/auth/dev/session', json({ employeeId: randomUUID() }))).status, 403)
    const denied = spawn(process.execPath, [entry], { env: { ...env, NODE_ENV: 'production' }, stdio: 'ignore' })
    assert.deepEqual(await once(denied, 'exit'), [1, null])
    const prod = `http://127.0.0.1:${productionPort}/api`
    const short = `http://127.0.0.1:${expiryPort}/api`
    production = run([entry], { ...env, API_PORT: String(productionPort), NODE_ENV: 'production', ENABLE_MOCK_AUTH: 'false' })
    expiry = run([entry], { ...env, API_PORT: String(expiryPort), NODE_ENV: 'test', SESSION_TTL_SECONDS: '1' })
    await Promise.all([waitFor(prod + '/health'), waitFor(short + '/health')])
    assert.equal((await fetch(prod + '/auth/dev/identities')).status, 404)
    assert.equal((await fetch(prod + '/auth/dev/session', json({ employeeId: felix.id }))).status, 404)
    const expiring = await login(felix.id, short)
    assert.equal((await fetch(short + '/auth/session', { headers: { Cookie: expiring } })).status, 200)
    await delay(1100)
    assert.equal((await fetch(short + '/auth/session', { headers: { Cookie: expiring } })).status, 401)
    t.diagnostic('DTO, CORS, sesión anónima y caducada, rotación, cierre, directorio privado y bloqueo de simulación en producción.')

    desktop = await chromium.launch({
      executablePath, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    })
    fallback = await chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-webgl'] })
    // Usa el perfil WebGL de bajo consumo con SwiftShader en hosts sin GPU.
    const a = await desktop.newPage({ viewport: { width: 1280, height: 900 } })
    const b = await fallback.newPage({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
    })
    const errorsA = watch(a)
    const errorsB = watch(b)
    await Promise.all([a.goto(web), b.goto(web)])
    const sound = a.getByRole('button', { name: /Sonido/ })
    assert.equal(await sound.getAttribute('aria-pressed'), 'false')
    await sound.click()
    assert.equal(await sound.getAttribute('aria-pressed'), 'true')
    await sound.click()
    assert.equal(await sound.getAttribute('aria-pressed'), 'false')
    await Promise.all([identify(a, felix.id), identify(b, felix.id)])
    await a.locator('canvas').waitFor()
    assert.equal(await a.locator('.tree-viewport').getAttribute('data-graphics-profile'), 'low')
    assert.equal(await a.locator('.tree-fallback').isVisible(), false)
    await b.locator('.tree-fallback').waitFor()
    assert.equal(await b.locator('[data-bulb]').count(), 100)
    assert.equal(await b.locator('[data-bulb].is-lit').count(), 36)
    assert.equal(await b.evaluate(() => innerWidth === document.documentElement.scrollWidth), true)
    assert.equal(await a.locator('.demo').count(), 0)
    await findFelix(a)

    await a.route('**/api/participations', (route) => route.abort('failed'))
    await button(a, 'Encender mi luz').click()
    await a.getByRole('alert').filter({ hasText: 'No hay conexión' }).waitFor()
    assert.equal(await a.locator('[data-active-bulb]').count(), 0)
    await count(a, 36)
    await a.unroute('**/api/participations')
    await a.route('**/api/participations', async (route) => {
      await delay(6500)
      await route.abort().catch(() => {})
    })
    await button(a, 'Encender mi luz').click()
    await a.getByRole('alert').filter({ hasText: 'tardó demasiado' }).waitFor()
    assert.equal(await a.locator('[data-active-bulb]').count(), 0)
    await a.unroute('**/api/participations')
    await button(a, 'Encender mi luz').click()
    await a.locator('[data-active-bulb="luz-66"]').waitFor()
    const replay = await login(felix.id)
    assert.equal((await call('/participation', { headers: { Cookie: replay } })).participated, true)
    assert.equal((await post(replay)).created, false)
    await Promise.all([count(a, 37), count(b, 37)])
    assert.equal(await b.locator('[data-bulb="luz-66"].is-lit').count(), 1)
    await a.getByRole('heading', { name: '¡Feliz Navidad, Félix Pretell!' }).waitFor()
    await button(a, 'Salud').click()
    await a.getByText('Que el 2027 nos encuentre con salud y energía para seguir creciendo.').waitFor()
    const cardDownload = button(a, 'Descargar mi tarjeta')
    await cardDownload.waitFor()
    await a.waitForFunction(() => !document.querySelector('.card-actions .primary-button')?.hasAttribute('disabled'))
    const downloadEvent = a.waitForEvent('download')
    await cardDownload.click()
    const download = await downloadEvent
    assert.equal(download.suggestedFilename(), 'navidad-intexa-2026.png')
    await download.cancel()
    const cardPath = path.join(artifacts, 'tarjeta-felix-pretell.png')
    const cardBytes = await a.evaluate(async () => {
      const { cardFile } = await import('/src/card.ts')
      const file = await cardFile('Félix Pretell', 'Salud')
      return [...new Uint8Array(await file.arrayBuffer())]
    })
    await writeFile(cardPath, Buffer.from(cardBytes))
    const png = await readFile(cardPath)
    assert.equal(png.toString('ascii', 1, 4), 'PNG')
    assert.equal(png.readUInt32BE(16), 1080)
    assert.equal(png.readUInt32BE(20), 1080)
    await a.screenshot({ path: path.join(artifacts, 'experiencia-escritorio.png'), fullPage: true })
    await a.reload()
    await count(a, 37)
    await stop(server)
    await b.getByText('Mostramos el último estado conocido.', { exact: false }).waitFor()
    await count(b, 37)
    server = run([entry])
    await waitFor(api + '/health')
    assert.equal((await call('/tree/status')).litCount, 37)
    await b.getByText('Mostramos el último estado conocido.', { exact: false }).waitFor({ state: 'hidden' })
    await button(b, 'Encontrar mi luz').click()
    await b.getByRole('alert').filter({ hasText: 'Tu sesión terminó' }).waitFor()
    await a.reload()
    await Promise.all([identify(a, felix.id), identify(b, felix.id)])
    await findFelix(b)
    await button(b, 'Volver a ver mi luz').click()
    await count(b, 37)
    await b.getByRole('heading', { name: '¡Feliz Navidad, Félix Pretell!' }).waitFor()
    await b.screenshot({ path: path.join(artifacts, 'experiencia-movil.png'), fullPage: true })
    t.diagnostic('36 → 37, foco 66, saludo, deseo, PNG 1080 × 1080, audio opt-in, capturas, polling, recarga, reinicio, timeout y recuperación.')

    const db = new Client({
      host: env.POSTGRES_HOST, port: dbPort, user: env.POSTGRES_USER, database: env.POSTGRES_DB, password: env.POSTGRES_PASSWORD,
    })
    await db.connect()
    try {
      const unlit = (await db.query('SELECT id FROM employees WHERE id NOT IN (SELECT employee_id FROM participations) LIMIT 1')).rows[0]
      const otherCookie = await login(unlit.id)
      const concurrent = await Promise.all(Array.from({ length: 12 }, () => post(otherCookie)))
      assert.equal(concurrent.filter(({ created }) => created).length, 1)
      assert(concurrent.every(({ participation }) => participation.employeeId === unlit.id))
      assert.equal(new Set(concurrent.map(({ participation }) => participation.activatedAt)).size, 1)
      assert.equal((await call('/tree/status')).litCount, 38)
      task('seed')
      assert.equal((await call('/tree/status')).litCount, 38)
      t.diagnostic('12 solicitudes concurrentes: una inserción y una fecha de activación común; reseed conserva 38.')

      const search = (route) => fetch(api + route, { headers: { Cookie: otherCookie } })
      let response
      do {
        response = await search('/directory/surname-initials')
        assert.equal(response.status, 200)
        await response.json()
      } while (response.headers.get('ratelimit-remaining') !== '0')
      assert.equal((await search('/Directory/Name-Initials/?surnameInitial=P')).status, 429)

      await db.query(`
        INSERT INTO participations (id, employee_id)
        SELECT gen_random_uuid(), id FROM employees
        ON CONFLICT (employee_id) DO NOTHING
      `)
    } finally {
      await db.end()
    }
    await Promise.all([count(a, 100), count(b, 100)])
    const collective = '¡Juntos hemos iluminado nuestra Navidad!'
    await Promise.all([a.getByRole('heading', { name: collective }).waitFor(), b.getByRole('heading', { name: collective }).waitFor()])
    await delay(5200)
    assert.equal(await a.getByRole('heading', { name: collective }).count(), 1)
    assert.equal(await a.locator('[data-active-bulb]').count(), 0)
    assert.deepEqual(errorsA, [])
    assert.deepEqual(errorsB, [])

    const demo = await fallback.newPage({ reducedMotion: 'reduce' })
    await demo.goto(`http://127.0.0.1:${demoPort}`)
    await count(demo, 36)
    await findFelix(demo)
    await button(demo, 'Encender mi luz').click()
    await count(demo, 37)
    await demo.getByText('Panel de demostración').click()
    await button(demo, 'Reiniciar la experiencia').click()
    await count(demo, 36)
    t.diagnostic('Celebración en 100, SVG móvil con movimiento reducido y modo local independiente.')
  } finally {
    await Promise.allSettled([desktop?.close(), fallback?.close(), stop(server), stop(webServer), stop(demoServer), stop(production), stop(expiry)])
    compose('down', '-v')
  }
})

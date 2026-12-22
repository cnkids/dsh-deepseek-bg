import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8')
const pkg = JSON.parse(read('package.json'))
const client = read('lib/client.js')

test('包元数据与发布白名单正确', () => {
  assert.equal(pkg.name, '@cnkids/dsh-deepseek-bg')
  assert.match(pkg.version, /^\d+\.\d+\.\d+$/)
  assert.equal(pkg.license, 'MIT')
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.exports['.'], './lib/index.js')
  assert.equal(pkg.exports['./client'], './lib/client.js')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.equal(pkg.publishConfig.registry, 'https://registry.npmjs.org/')
  assert.equal(pkg.publishConfig.access, 'public')
  for (const file of ['lib/index.js', 'lib/client.js', 'cordis.patch.yml', 'README.md', 'LICENSE']) {
    assert.ok(pkg.files.includes(file), `发布白名单缺少 ${file}`)
  }
  assert.match(pkg.repository.url, /github\.com\/cnkids\/dsh-deepseek-bg/)
})

test('模块 id、bundle patch 与版本标记和包身份一致', () => {
  const escapedName = pkg.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  assert.match(client, new RegExp(`id:\\s*"${escapedName}"`))
  assert.ok(client.includes(`container.dataset.version = "${pkg.version}"`))
  assert.ok(read('lib/index.js').includes(pkg.name))
  const patch = read('cordis.patch.yml')
  assert.match(patch, /id:\s*dsh-deepseek-bg\b/)
  assert.ok(patch.includes(`name: '${pkg.name}'`))
})

test('客户端脚本语法有效', () => {
  const result = spawnSync(process.execPath, ['--check', path.join(root, 'lib/client.js')], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
})

test('宿主入口导出空操作 apply', async () => {
  const mod = await import(pathToFileURL(path.join(root, 'lib/index.js')).href)
  assert.equal(typeof mod.apply, 'function')
  assert.equal(mod.apply(), undefined)
})

test('README 与许可证覆盖关键使用说明', () => {
  const readme = read('README.md')
  assert.ok(readme.includes('@cnkids/dsh-deepseek-bg'))
  assert.ok(readme.includes('dsh plugin --profile web add @cnkids/dsh-deepseek-bg'))
  assert.ok(readme.includes('document.getElementById(\'dsh-ds-bg\')'))
  assert.ok(readme.includes('MIT'))
  assert.match(read('LICENSE'), /^MIT License/)
})

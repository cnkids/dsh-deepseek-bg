import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const clientSource = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8')

function createStyle() {
  const values = new Map()
  return {
    cssText: '',
    setProperty(name, value, priority = '') {
      values.set(name, { value: String(value), priority: String(priority) })
    },
    getPropertyValue(name) {
      return values.get(name)?.value ?? ''
    },
    getPropertyPriority(name) {
      return values.get(name)?.priority ?? ''
    },
    removeProperty(name) {
      const previous = values.get(name)?.value ?? ''
      values.delete(name)
      return previous
    },
  }
}

function createElement(tag) {
  const classes = new Set()
  const attributes = new Map()
  const style = createStyle()
  const element = {
    tagName: tag.toUpperCase(),
    id: '',
    className: '',
    dataset: {},
    style,
    children: [],
    listeners: [],
    classList: {
      toggle(name, force) {
        const enabled = force === undefined ? !classes.has(name) : Boolean(force)
        if (enabled) classes.add(name)
        else classes.delete(name)
        return enabled
      },
      contains(name) {
        return classes.has(name)
      },
      add(name) {
        classes.add(name)
      },
      remove(name) {
        classes.delete(name)
      },
    },
    setAttribute(name, value) {
      attributes.set(name, String(value))
    },
    getAttribute(name) {
      return attributes.has(name) ? attributes.get(name) : null
    },
    hasAttribute(name) {
      return attributes.has(name)
    },
    removeAttribute(name) {
      attributes.delete(name)
    },
    appendChild(child) {
      this.children.push(child)
      return child
    },
    addEventListener(type, listener) {
      this.listeners.push({ type, listener })
    },
    querySelector() {
      return null
    },
    querySelectorAll() {
      return []
    },
    getContext() {
      return null
    },
  }
  return element
}

function loadClient() {
  const observers = []
  class FakeMutationObserver {
    constructor(callback) {
      this.callback = callback
      observers.push(this)
    }
    observe() {}
    disconnect() {}
  }

  const document = {
    head: createElement('head'),
    body: createElement('body'),
    documentElement: createElement('html'),
    hidden: false,
    visibilityState: 'visible',
    listeners: [],
    createElement,
    getElementById(id) {
      return this.head.children.find((child) => child.id === id) ?? null
    },
    querySelector() {
      return null
    },
    querySelectorAll() {
      return []
    },
    addEventListener(type, listener) {
      this.listeners.push({ type, listener })
    },
  }
  const location = { search: '' }
  const windowObject = {
    __ModuleLoader__: {
      load(definition) {
        this.definition = definition
      },
    },
    matchMedia() {
      return { matches: false, addEventListener() {}, removeEventListener() {} }
    },
    MutationObserver: FakeMutationObserver,
    addEventListener() {},
    removeEventListener() {},
    devicePixelRatio: 1,
    innerWidth: 1280,
    innerHeight: 800,
    location,
  }
  const context = vm.createContext({
    window: windowObject,
    document,
    location,
    navigator: { userAgent: 'node-test' },
    MutationObserver: FakeMutationObserver,
    Image: class {},
    console,
    performance: { now: () => Date.now() },
    setInterval: () => 1,
    clearInterval() {},
    setTimeout: () => 1,
    clearTimeout() {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
  })
  new vm.Script(clientSource, { filename: 'lib/client.js' }).runInContext(context)
  const definition = windowObject.__ModuleLoader__.definition
  const module = definition.factory(() => {
    throw new Error('client.js 不应在运行时 require 其他模块')
  })
  module.apply()
  return { document, observers, definition, windowObject }
}

test('客户端注册为 scoped 包并注入双主题 CSS', () => {
  const { definition, document } = loadClient()
  assert.equal(definition.id, pkg.name)
  const styleTag = document.head.children.find((child) => child.id === 'dsh-deepseek-bg-css')
  assert.ok(styleTag, '应注入皮肤样式')
  assert.ok(styleTag.textContent.includes('body[data-ds-dark-theme]'))
  assert.ok(styleTag.textContent.includes('body:not([data-ds-dark-theme])'))
  assert.ok(styleTag.textContent.includes('rgba(255, 255, 255, 0.24)'), '浅色对话区应有淡白幕布')
  assert.ok(styleTag.textContent.includes('rgba(255, 255, 255, 0.78)'), '浅色气泡/代码块应有高白度玻璃')
})

test('浅色主题启用背景与大鲸鱼并保留正常混合', () => {
  const { document } = loadClient()
  const container = document.body.children.find((child) => child.id === 'dsh-ds-bg')
  assert.ok(container, '应挂载背景层')
  assert.equal(container.dataset.version, pkg.version)
  assert.equal(container.classList.contains('dsh-ds-dark'), false)
  assert.equal(container.style.display, 'block')
  const whale = container.children.find((child) => child.className === 'dsh-ds-whale')
  assert.ok(whale, '应挂载鲸鱼层')
  assert.equal(whale.style.display, 'flex')
  assert.equal(whale.style.mixBlendMode, 'normal')
  assert.equal(document.body.style.getPropertyValue('background'), 'transparent')
  assert.equal(document.body.children.some((child) => child.id === 'dsh-ds-bg-indicator'), false)
  assert.equal(document.listeners.some((item) => item.type === 'keydown'), false, '不应再有 d 键调试监听')
})

test('主题切换实时切换鲸鱼混合方式与深色类名', () => {
  const { document, observers } = loadClient()
  const container = document.body.children.find((child) => child.id === 'dsh-ds-bg')
  const whale = container.children.find((child) => child.className === 'dsh-ds-whale')
  const notify = () => observers.forEach((observer) => observer.callback([]))

  document.body.setAttribute('data-ds-dark-theme', '')
  notify()
  assert.equal(container.classList.contains('dsh-ds-dark'), true)
  assert.equal(whale.style.mixBlendMode, 'screen')
  assert.equal(whale.style.display, 'flex')

  document.body.removeAttribute('data-ds-dark-theme')
  notify()
  assert.equal(container.classList.contains('dsh-ds-dark'), false)
  assert.equal(whale.style.mixBlendMode, 'normal')
  assert.equal(whale.style.display, 'flex')
})

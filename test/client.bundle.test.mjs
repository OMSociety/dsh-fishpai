/**
 * 客户端 bundle 的形态守卫。
 *
 * 这几条一旦破掉，插件在浏览器里会**整块不加载**，而宿主侧测试全绿也发现不了：
 *   1. 产物必须是 `window.__ModuleLoader__.load({ id, factory })`（DSH 客户端模块系统的唯一形态）
 *   2. factory 只允许 require 平台种子表里的裸模块（react / react-dom / cordis / dsh-client-store /
 *      dsh-client-ui-slots / dsh-client-ui-primitives / dsh-client-ui-dockkit）——
 *      多一个没被 external 掉的依赖就会在运行时 MODULE_NOT_FOUND
 *   3. 必须导出 name / inject / apply（Cordis 靠这三个挂载插件）
 *   4. 在没有右侧栏服务时 apply 也不能抛，并且注册的东西可收回
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { bundleClient } from '../scripts/build-client.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BUNDLE = path.join(ROOT, 'lib', 'client.js')

/**
 * factory 允许 require 的 specifier —— 逐字对齐 rc2 的**平台种子表**（`dsh-client-modules`
 * 里 materialize 的那 9 项）。写成 `/^@deepseek-ai\//` 那样的通配等于没守：宿主有 280 多个包名，
 * 放行全部之后，将来 import 一个没被 external 掉的包，测试照样绿、运行时才炸
 * （`client-modules: require("…") missed the module table … a build-time externals drift`）。
 */
const PLATFORM_SEEDS = new Set([
  'react',
  'react/jsx-runtime',
  'react-dom',
  'react-dom/client',
  '@deepseek-ai/cordis',
  '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-dockkit',
])

/** 允许出现在产物里的 specifier：种子表，外加种子表内包的子路径。 */
function allowedExternal(spec) {
  if (PLATFORM_SEEDS.has(spec)) return true
  return [...PLATFORM_SEEDS].some((seed) => spec.startsWith(`${seed}/`))
}

/**
 * 在独立的 vm realm 里加载 bundle —— 与浏览器一样，它是"另一份全局环境"。
 *
 * `inject` **必须异步触发回调**：cordis 的 `ctx.inject(deps, cb)` 是
 * `this.plugin({apply: cb})`，而 Fiber._reload 里先 `await Promise.resolve()` 才跑 apply。
 * 桩里若同步触发，会掩盖"双通道同时注册"这类真实竞态（漏一次，测试就测不出来）。
 */
function loadBundle(options = {}) {
  const source = fs.readFileSync(BUNDLE, 'utf8')
  let registration = null
  const appended = []
  const timers = []
  const effects = []
  const seatHandles = []
  const registeredTabs = []
  const registeredSlots = []
  const opened = []
  const fetchCalls = []

  const documentStub = {
    querySelector: () => null,
    createElement: () => ({ dataset: {}, style: {}, remove() {}, set textContent(_v) {}, textContent: '' }),
    head: { appendChild: (el) => appended.push(el) },
    body: { appendChild: () => {}, removeChild: () => {} },
    addEventListener: () => {},
    removeEventListener: () => {},
    visibilityState: 'visible',
  }

  const slots = {
    inject: (_seat, cb) => {
      const dispose = cb()
      return typeof dispose === 'function' ? dispose : () => {}
    },
    register: (descriptor, component) => {
      registeredSlots.push({ descriptor, component })
      return () => {}
    },
  }
  const sidebarRightTabs = {
    register: (definition) => {
      registeredTabs.push(definition)
      return () => {}
    },
  }
  const sidebarRight = {
    mounted: { getSnapshot: () => 's1' },
    openTab: (kind) => opened.push(kind),
  }
  const serviceTable = {
    slots,
    sidebarRightTabs,
    sidebarRight,
    ...(options.services || {}),
  }

  const fakeFetch = async (url, init) => {
    fetchCalls.push({ url, init })
    const body = options.fetchImpl ? options.fetchImpl(url, init) : { ok: true }
    return { ok: true, status: 200, json: async () => body }
  }

  const sandbox = {
    console,
    document: documentStub,
    navigator: {},
    fetch: fakeFetch,
    window: {
      __ModuleLoader__: {
        load: (reg) => {
          registration = reg
        },
      },
      addEventListener: () => {},
      removeEventListener: () => {},
    },
    setInterval: (fn) => {
      timers.push(fn)
      return { id: timers.length }
    },
    clearInterval: () => {},
    setTimeout: () => 0,
    clearTimeout: () => {},
  }
  vm.createContext(sandbox)
  vm.runInContext(source, sandbox, { filename: 'lib/client.js' })

  const stub = (spec) => {
    if (spec === 'react/jsx-runtime') return { jsx: () => null, jsxs: () => null, Fragment: Symbol('f') }
    return {
      createElement: options.createElement || (() => null),
      useSyncExternalStore: (_sub, get) => get(),
      useMemo: (fn) => fn(),
      useEffect: () => {},
      useRef: () => ({ current: null }),
      useState: (v) => [v, () => {}],
      useCallback: (fn) => fn,
    }
  }

  assert.ok(registration, 'bundle 必须通过 window.__ModuleLoader__.load 注册')
  const exports = registration.factory(stub)

  /** 按真实时序（微任务）触发注入回调：cordis 的 inject 回调不是同步跑的。 */
  const fireInject = (run) => {
    queueMicrotask(run)
  }

  const ctx = {
    slots,
    effect: (fn) => {
      effects.push(fn())
    },
    inject: (deps, callback) => {
      const available = deps.every((d) => serviceTable[d] !== undefined)
      if (available) {
        fireInject(() => {
          const inner = callback({
            get: (key) => serviceTable[key],
            ...serviceTable,
          })
          if (typeof inner === 'function') effects.push(inner)
        })
      }
      // cordis 的 `fiber.dispose()` 是异步的（`(): Promise<void>`）：这里也必须异步，
      // 否则插件清理链里那句 `await seatHandle.dispose()` 在测试里等于没写——
      // 同步 dispose 的 await 永远是空操作，谁都测不出漏 await。
      const handle = {
        disposed: false,
        async dispose() {
          await new Promise((resolve) => setTimeout(resolve, 0))
          handle.disposed = true
        },
      }
      seatHandles.push(handle)
      return handle
    },
    get: (key) => serviceTable[key],
  }

  return {
    registration,
    exports,
    ctx,
    appended,
    timers,
    effects,
    seatHandles,
    registeredTabs,
    registeredSlots,
    opened,
    fetchCalls,
    apply: () => exports.apply(ctx),
  }
}

test('客户端 bundle 以 __ModuleLoader__.load 注册，且 id 与包名一致', () => {
  const { registration } = loadBundle()
  assert.equal(registration.id, 'dsh-fishpai')
  assert.equal(typeof registration.factory, 'function')
})

test('客户端 bundle 只依赖模块表里有的裸模块', () => {
  const source = fs.readFileSync(BUNDLE, 'utf8')
  const specifiers = new Set([...source.matchAll(/require\("([^"]+)"\)/g)].map((m) => m[1]))
  for (const spec of specifiers) {
    assert.ok(
      allowedExternal(spec),
      `bundle 里有未被 external 的依赖：${spec}（会打进产物或在运行时解析失败）`,
    )
  }
  assert.ok(specifiers.has('react'), '应当 require react，而不是把 React 打进来')
  // rc2 官方禁止客户端 bundle 加载 Harness Client 包（practices.md:35）；图标几何已复制进本包
  const hostPackages = [...specifiers].filter((s) => s.startsWith('@deepseek-ai/'))
  assert.deepEqual(hostPackages, [], `bundle 仅加载 react 系与声明过的模块：${hostPackages.join(', ')}`)
})

test('客户端 bundle 导出 name / inject / apply', () => {
  const { exports } = loadBundle()
  assert.equal(exports.name, 'dsh-fishpai')
  assert.deepEqual([...exports.inject], ['slots'])
  assert.equal(typeof exports.apply, 'function')
})

/**
 * `dsh.client.inject` 使用包名声明客户端模块的加载/预取顺序；
 * bundle 导出的 `inject` 使用服务名声明运行依赖。
 * 槽位属主包先加载，本包通过 `ctx.slots` 注册；本测试核对字段与包名形态。
 */
test('dsh.client 使用包名声明槽位属主边', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
  const decl = (pkg.dsh && pkg.dsh.client) || {}
  assert.equal(decl.platform, 'web')

  for (const dep of decl.inject || []) {
    assert.match(
      dep,
      /^@[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/,
      `dsh.client.inject 里的 "${dep}" 不是包名——写服务名（slots / sessions）或写错包名都会被静默忽略`,
    )
  }

  assert.ok(decl.inject?.includes('@deepseek-ai/dsh-client-ui-sidebar-right'), '侧栏槽位的属主必须先加载')

  const source = fs.readFileSync(BUNDLE, 'utf8')
  const required = new Set([...source.matchAll(/require\("([^"]+)"\)/g)].map((m) => m[1]))
  for (const dep of decl.external || []) {
    assert.ok(required.has(dep), `dsh.client.external 里的 "${dep}" 没被 bundle require`)
  }
})

/**
 * esbuild metafile 核对 bundle 输入清单。
 * external 仅匹配列出的包，其它依赖会被内联；所有输入必须位于 client/，
 * 使依赖边界在构建期可验证。
 */
test('产物输入全部来自本仓库 client/ 源码', async () => {
  const result = await bundleClient({ metafile: true })
  const inputs = Object.keys(result.metafile.inputs)
  assert.ok(inputs.length > 0, 'metafile 应包含输入清单')
  const outside = inputs.filter((input) => {
    const normalized = input.replace(/\\/g, '/')
    return !normalized.startsWith('client/') || normalized.includes('..')
  })
  assert.deepEqual(
    outside,
    [],
    `以下输入越出 client/ 源码边界：${outside.join(', ')}`,
  )
  const foreign = inputs.filter((input) => input.replace(/\\/g, '/').includes('node_modules'))
  assert.deepEqual(foreign, [], `node_modules 输入清单应为空：${foreign.join(', ')}`)
})

test('交付边界：字体适用范围、组件模板与主题变量', () => {
  const source = fs.readFileSync(BUNDLE, 'utf8')
  assert.ok(source.includes('仅用于导出 HTML'), '衬线和等宽字不能承诺粘贴保真')
  for (const name of ['expand', 'swap', 'swiper', 'spotlight', 'danmaku', 'progress', 'timeline', 'compare']) {
    assert.ok(source.includes(`:::${name}`), `组件模板缺失：${name}`)
  }
  assert.doesNotMatch(source, /--dsw-alias-(interactive-bg-hover|button-primary-fill|label-primary-foreground)\b/)
  assert.doesNotMatch(source, /["']\/(?:publish|auth)\b/, '面板不访问草稿发布或登录接口')
})

test('apply() 在右侧栏服务不存在时也安全，注册的东西可收回', async () => {
  const harness = loadBundle({ services: { sidebarRightTabs: undefined, sidebarRight: undefined } })
  harness.apply()
  await flush()

  assert.ok(harness.appended.length >= 1, '样式应被注入一次')
  assert.equal(harness.registeredTabs.length, 0, '官方席位决定 tab 注册数量')
  assert.equal(harness.registeredSlots.length, 0)
  assert.equal(harness.effects.length, 2, '样式 + 轮询两个 effect')
  assert.equal(harness.timers.length, 1, '应挂一个轮询')
  // 清理链要 await 到底：cordis 的 `fiber.dispose()` 返回 Promise，
  // await 确保槽位注销完成，重新挂载使用当前席位。
  // 这里必须**await**清理函数，否则测不出漏 await（同步返回的 Promise 永远"已完成"）。
  for (const dispose of harness.effects) if (typeof dispose === 'function') await dispose()
  assert.equal(harness.seatHandles.length, 1, '注入过一次席位')
  assert.equal(harness.seatHandles[0].disposed, true, '清理时必须等席位 dispose 完成，不能只发起不等待')
})

/** 让 vm 里那些 `void tick()` 的异步链跑完（setInterval 回调返回 undefined，await 它没用）。 */
async function flush(times = 4) {
  for (let i = 0; i < times; i++) await new Promise((resolve) => setTimeout(resolve, 0))
}

test('官方席位：注册 tab 类型与两个槽位，openRequest 到达时自动打开面板', async () => {
  const harness = loadBundle({
    fetchImpl: (url) => {
      if (String(url).startsWith('/fishpai/api/state')) {
        return { ok: true, cwd: 'C:/ws', active: { key: 'k1', path: 'a.md', title: 't', revision: 3 }, openRequest: { key: 'k1', at: 1 }, docs: [] }
      }
      return { ok: true }
    },
  })
  harness.apply()
  await flush()

  // 注册契约
  assert.equal(harness.registeredTabs.length, 1)
  const tab = harness.registeredTabs[0]
  assert.equal(tab.id, 'dsh-fishpai')
  assert.equal(tab.kind, 'fishpai')
  assert.equal(tab.priority, 'extension')
  assert.equal(tab.title(), '鱼排编辑器')
  assert.equal(tab.guide.length, 1)
  assert.match(tab.guide[0].title(), /鱼排/)

  const keys = harness.registeredSlots.map((s) => `${s.descriptor.name}#${s.descriptor.key}`)
  assert.deepEqual(keys, ['sidebar.right.pane.tab#dsh-fishpai', 'sidebar.right.pane.tab.title#dsh-fishpai'])
  for (const slot of harness.registeredSlots) assert.equal(typeof slot.component, 'function')

  // effect 挂载时会立刻轮询一次：openRequest 应当被消费，并且面板被打开。
  // 主动再驱动一次轮询，免得测试依赖"微任务与 fetch 的先后"这种偶然顺序。
  await flush()
  harness.timers[0]()
  await flush()
  assert.ok(harness.opened.length >= 1, '收到 openRequest 应自动打开面板')
  assert.ok(
    harness.opened.every((k) => k === 'fishpai'),
    `打开的面板类型应始终是 fishpai（而不是回退 tab），实际：${JSON.stringify(harness.opened)}`,
  )
  const tabOpened = harness.fetchCalls.find((c) => String(c.url).includes('/tab-opened'))
  assert.ok(tabOpened, '应回调 /tab-opened 清掉打开请求')
  assert.match(String(tabOpened.init.body), /"docKey":"k1"/)
})

for (const initial of ['empty', 'loading']) test(`启动时面板为 ${initial}：首次成功轮询载入活动文档`, async () => {
  let stateCalls = 0
  let release
  const firstPoll = new Promise(resolve => { release = resolve })
  const active = { key: 'k1', path: 'k1.md', title: '启动恢复', revision: 1 }
  const harness = loadBundle({
    createElement: (type, props, ...children) => ({ type, props: { ...(props || {}), children } }),
    fetchImpl: (url) => {
      const target = String(url)
      if (target.startsWith('/fishpai/api/state')) {
        stateCalls += 1
        if (initial === 'empty') return stateCalls === 1 ? firstPoll : { ok: true, docs: [] }
        if (stateCalls <= 2) throw new Error('无法解析会话工作目录：s1')
        return { ok: true, active, docs: [active] }
      }
      if (target.startsWith('/fishpai/api/themes')) return { ok: true, themes: [], presets: [], sizes: [], fonts: [] }
      if (target.startsWith('/fishpai/api/doc')) {
        return {
          ok: true,
          doc: { key: 'k1', path: 'k1.md', title: '启动恢复', markdown: '恢复后的正文', revision: 1 },
          meta: { target: 'professional' },
          blocks: [], notes: [], placeholders: [], images: [], history: [],
        }
      }
      if (target.startsWith('/fishpai/api/render')) return { ok: true, html: '<p>恢复后的正文</p>', linkCount: 0, hasCode: false }
      return { ok: true }
    },
  })
  harness.apply()
  await flush()
  const host = harness.registeredSlots.find((s) => s.descriptor.name === 'sidebar.right.pane.tab')
  assert.ok(host, '面板槽位已注册')
  const panel = host.component({ sessionId: 's1' })
  const store = panel.props.store
  await store.actions.init({ startup: true })
  assert.equal(store.getSnapshot().status, initial)
  assert.equal(store.getSnapshot().error, null, '启动未就绪只保持加载提示，不落错误页')

  if (initial === 'empty') release({ ok: true, active, docs: [active], openRequest: { key: active.key } })
  else harness.timers[0]()
  await flush(8)

  assert.equal(store.getSnapshot().status, 'ready')
  assert.equal(store.getSnapshot().docKey, 'k1')
  assert.equal(store.getSnapshot().markdown, '恢复后的正文')
  assert.equal(store.getSnapshot().error, null)
})

test('仅轮询已挂载会话；切换会话后不打开或确认迟到的请求', async () => {
  let mounted
  const opened = []
  const harness = loadBundle({
    services: {
      sidebarRight: { mounted: { getSnapshot: () => mounted }, openTab: (kind) => opened.push(kind) },
    },
    fetchImpl: () => ({ ok: true, openRequest: { key: 'k1' } }),
  })
  harness.apply()
  await flush()
  assert.equal(harness.fetchCalls.length, 0)
  mounted = 's9'
  harness.timers[0]()
  mounted = 's10'
  await flush()
  assert.match(harness.fetchCalls[0].url, /sessionId=s9/)
  assert.deepEqual(opened, [])
  assert.equal(harness.fetchCalls.length, 1)
  harness.timers[0]()
  await flush()
  assert.match(harness.fetchCalls[1].url, /sessionId=s10/)
  assert.deepEqual(opened, ['fishpai'])
  assert.match(harness.fetchCalls[2].url, /tab-opened/)
})

test('面板只使用自身槽位的会话，不借用前台会话', async () => {
  const harness = loadBundle({ createElement: (type, props) => ({ type, props }) })
  harness.apply()
  await flush()
  const host = harness.registeredSlots.find((s) => s.descriptor.name === 'sidebar.right.pane.tab')
  assert.equal(host.component({ sessionId: 's2' }).props.sessionId, 's2')
  assert.equal(host.component({}).props.store, undefined)
})

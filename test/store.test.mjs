/**
 * 客户端状态机（client/store.ts）的时序测试。
 *
 * 为什么这里要单独搭一套 mock：这个文件测的全是「await 前后」的窗口——
 * 切文档前先落盘、载入期间用户敲的字不被覆盖、外部更新横幅在场时的保存口径。
 * 这些在真实面板里要靠「打字 → 恰好同时点按钮」的人肉时序，测不了也不稳定；
 * 把 api 换成桩（全局 `__fpStub`，每个用例自己塞行为）之后，时序完全可控，
 * 测的就是面板真正跑的那份 store 代码（esbuild 现场打包，不改源码）。
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const STORE_SRC = path.join(ROOT, 'client', 'store.ts')

/** api 桩的源码：所有方法都转发到全局 `__fpStub` 上，没准备的调用直接大声报错。 */
const STUB_CODE = `
export class ConflictError extends Error {
  constructor(revision, markdown) {
    super('revision 冲突：服务端是 ' + revision)
    this.revision = revision
    this.markdown = markdown
  }
}
globalThis.__fpConflictError = ConflictError
const need = (name) => (...args) => {
  const h = globalThis.__fpStub
  if (!h || typeof h[name] !== 'function') throw new Error('测试桩没有准备 ' + name)
  return h[name](...args)
}
export const api = {
  state: need('state'),
  themes: need('themes'),
  doc: need('doc'),
  save: need('save'),
  createDoc: need('createDoc'),
  activate: need('activate'),
  meta: need('meta'),
  clearTheme: need('clearTheme'),
  renderPreview: need('renderPreview'),
  renderCopyHtml: need('renderCopyHtml'),
  upload: need('upload'),
  notes: need('notes'),
  history: need('history'),
  tabOpened: need('tabOpened'),
  assetUrl: (sid, key, src) => '/asset/' + key + '/' + src,
}
`

const stubPlugin = {
  name: 'fishpai-api-stub',
  setup(b) {
    b.onResolve({ filter: /\.\/api$/ }, () => ({ path: 'stub:api', namespace: 'fp-stub' }))
    b.onLoad({ filter: /^stub:api$/, namespace: 'fp-stub' }, () => ({ contents: STUB_CODE, loader: 'js' }))
  },
}

const result = await build({
  entryPoints: [STORE_SRC],
  bundle: true,
  write: false,
  format: 'esm',
  target: 'es2020',
  charset: 'utf8',
  plugins: [stubPlugin],
})
const { createFishpaiStore, buildSrcdoc } = await import(
  `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text, 'utf8').toString('base64')}`
)

/** 给全局桩换一套行为。 */
const stub = (methods) => {
  globalThis.__fpStub = methods
}

const docPayload = (key, markdown, revision) => ({
  doc: { key, path: `${key}.md`, title: '测试文档', markdown, revision, updatedAt: 1, updatedBy: 'human', baseline: null },
  meta: { theme: 'default', color: null, font: 'sans', fontSize: '16px', footnotes: true, macCodeBlock: true, target: 'professional', professionalSpec: {} },
  blocks: [],
  notes: [],
  placeholders: [],
  images: [],
  history: [],
})

const emptyPreview = () => ({
  html: '',
  themeName: '默认公众号',
  linkCount: 0,
  hasCode: false,
  blocks: [],
  notes: [],
  placeholders: [],
  images: [],
})

/** 造一个已经载入好 `key`（正文 `markdown`、版本 `revision`）的 store。 */
async function readyStore(sid, key, markdown, revision) {
  let release = null
  stub({
    activate: async () => ({ ok: true }),
    doc: () => new Promise((resolve) => { release = resolve }),
    renderPreview: async () => emptyPreview(),
  })
  const store = createFishpaiStore(sid)
  const pending = store.actions.openDocByKey(key)
  for (let i = 0; i < 20 && !release; i++) await Promise.resolve()
  if (!release) throw new Error('测试自身写错了：api.doc 没被调用')
  release(docPayload(key, markdown, revision))
  await pending
  return store
}

test('loadDoc：fetch 期间用户敲的字不被服务端版本整片覆盖', async () => {
  // 载入请求挂起，趁它没回来时打一个字——回来后正文必须仍是用户的那一份
  let release = null
  stub({
    activate: async () => ({ ok: true }),
    doc: () => new Promise((resolve) => { release = resolve }),
    renderPreview: async () => emptyPreview(),
  })
  const store = createFishpaiStore('s1')
  const pending = store.actions.openDocByKey('k1')
  for (let i = 0; i < 20 && !release; i++) await Promise.resolve()
  if (!release) throw new Error('测试自身写错了：api.doc 没被调用')

  store.actions.setMarkdown('用户在 fetch 期间敲的字')
  release(docPayload('k1', '服务端的正文', 3))
  await pending

  const st = store.getSnapshot()
  assert.equal(st.docKey, 'k1')
  assert.equal(st.markdown, '用户在 fetch 期间敲的字', '用户的输入要留住')
  assert.equal(st.dirty, true)
  assert.equal(st.revision, 3, '版本号照服务端的来')
  store.dispose()
})

test('新建文档：有未保存的改动时先落盘，保存失败就不新建（字不丢）', async () => {
  const store = await readyStore('s1', 'k1', '服务端的正文', 3)
  store.actions.setMarkdown('未保存的字')

  let created = false
  stub({
    save: async () => {
      throw new Error('网络断了')
    },
    createDoc: async () => {
      created = true
      return { docKey: 'k2', path: 'k2.md' }
    },
  })
  await store.actions.createDoc()

  assert.equal(created, false, '保存失败时不应新建文档')
  const st = store.getSnapshot()
  assert.equal(st.markdown, '未保存的字', '用户的字要留住')
  assert.equal(st.docKey, 'k1', '文档不该被切走')
  store.dispose()
})

test('新建文档：保存成功后正常切到新文档', async () => {
  const store = await readyStore('s1', 'k1', '服务端的正文', 3)
  store.actions.setMarkdown('改过的字')

  let savedRev = null
  let created = false
  stub({
    save: async (sid, key, md, rev) => {
      savedRev = rev
      return { ok: true, revision: 4, updatedAt: 2 }
    },
    createDoc: async () => {
      created = true
      return { docKey: 'k2', path: 'k2.md' }
    },
    doc: async () => docPayload('k2', '', 1),
    renderPreview: async () => emptyPreview(),
  })
  await store.actions.createDoc()

  assert.equal(savedRev, 3, '保存用的应是载入时的版本号')
  assert.equal(created, true)
  assert.equal(store.getSnapshot().docKey, 'k2')
  store.dispose()
})

test('「最近打开」切文档：同样先落盘，保存失败就停在手上的文档', async () => {
  const store = await readyStore('s1', 'k1', '服务端的正文', 3)
  store.actions.setMarkdown('未保存的字')

  let activated = false
  stub({
    save: async () => {
      throw new Error('网络断了')
    },
    activate: async () => {
      activated = true
      return { ok: true, docKey: 'k2' }
    },
  })
  await store.actions.openDocByKey('k2')

  assert.equal(activated, false, '保存失败时不应切走')
  assert.equal(store.getSnapshot().markdown, '未保存的字')
  assert.equal(store.getSnapshot().docKey, 'k1')
  store.dispose()
})

test('flush：「外部更新」在场时用服务端版本号写（就是「保留我的」）', async () => {
  const store = await readyStore('s1', 'k1', '服务端的正文', 3)
  store.actions.setMarkdown('我的草稿')
  // 轮询发现服务端已经是 rev 5，本地还停在 3 → 挂外部横幅
  await store.actions.onActiveDoc('k1', 5)
  assert.notEqual(store.getSnapshot().external, null, '前置条件：外部横幅该挂出来')

  let savedRev = null
  stub({
    save: async (sid, key, md, rev) => {
      savedRev = rev
      return { ok: true, revision: rev + 1, updatedAt: 3 }
    },
  })
  await store.actions.flush()

  assert.equal(savedRev, 5, '应采用服务端报回来的版本号，而不是过期的 3')
  assert.equal(store.getSnapshot().external, null, '横幅该收掉')
  store.dispose()
})

test('自动保存：外部横幅在场时跳过，不把提示换成语义重叠的冲突条', async () => {
  const store = await readyStore('s1', 'k1', '服务端的正文', 3)
  store.actions.setMarkdown('我的草稿')
  await store.actions.onActiveDoc('k1', 5)

  let saveCalls = 0
  stub({
    save: async () => {
      saveCalls += 1
      return { ok: true, revision: 6, updatedAt: 4 }
    },
  })
  // 等过 800ms 的保存防抖
  await new Promise((resolve) => setTimeout(resolve, 1100))

  assert.equal(saveCalls, 0, 'external 在场时不应发起必然 409 的保存')
  assert.notEqual(store.getSnapshot().external, null, '横幅仍在，等用户点按钮')
  store.dispose()
})

test('载入失败：当前这篇读不出来时保留屏幕上的正文，只挂错误（绝不显示成"文档被清空"）', async () => {
  const store = await readyStore('s1', 'k1', '服务端的正文', 3)
  store.actions.setMarkdown('我改过的字')

  stub({
    // 先把字存下去（这是 reloadSafely 的前置），再让载入失败：
    // 宿主 404 —— 正文文件被人在编辑器外删了/改名了
    save: async (sid, key, md, rev) => ({ ok: true, revision: rev + 1, updatedAt: 2 }),
    doc: async () => {
      throw new Error('正文文件读不出来（可能被删除或改名）：a.md')
    },
    renderPreview: async () => emptyPreview(),
  })
  await store.actions.reloadSafely()

  const st = store.getSnapshot()
  assert.equal(st.docKey, 'k1', '文档不该被切走')
  assert.equal(st.markdown, '我改过的字', '屏幕上的字必须原样留着')
  assert.equal(st.dirty, false, '已经落盘成功，脏标记该收掉')
  assert.match(String(st.error), /正文文件读不出来/, '要让用户看见失败原因')
  store.dispose()
})

test('载入失败：切不过去的那篇不会把当前文档变成空白，且错误要说清', async () => {
  const store = await readyStore('s1', 'k1', '服务端的正文', 3)

  let activated = false
  stub({
    activate: async () => {
      activated = true
      return { ok: true, docKey: 'k2' }
    },
    doc: async () => {
      throw new Error('正文文件读不出来（可能被删除或改名）：k2.md')
    },
    renderPreview: async () => emptyPreview(),
  })
  await store.actions.openDocByKey('k2')

  const st = store.getSnapshot()
  assert.equal(activated, true, '前置条件：确实试着切了')
  assert.equal(st.docKey, 'k1', '切不过去就留在原来那篇')
  assert.equal(st.markdown, '服务端的正文', '不能显示成空文档')
  assert.match(String(st.error), /打开失败/)
  assert.match(String(st.error), /正文文件读不出来/)
  store.dispose()
})

test('载入成功会把上一次的载入错误清掉（不然横幅永远挂着）', async () => {
  const store = await readyStore('s1', 'k1', '服务端的正文', 3)

  stub({
    doc: async () => {
      throw new Error('正文文件读不出来')
    },
    renderPreview: async () => emptyPreview(),
  })
  await store.actions.reload()
  assert.ok(store.getSnapshot().error, '前置条件：先制造一次失败')

  stub({ doc: async () => docPayload('k1', '服务端的正文', 3), renderPreview: async () => emptyPreview() })
  await store.actions.reload()
  assert.equal(store.getSnapshot().error, null, '成功了就该把错误收掉')
  store.dispose()
})

test('轮询已载入文档时，迟到的初始化响应不能切回空态', async t => {
  const store = createFishpaiStore('s1')
  t.after(() => store.dispose())
  let release
  const pending = new Promise(resolve => { release = resolve })
  let finishDoc
  let reads = 0
  const slowDoc = new Promise(resolve => { finishDoc = resolve })
  stub({
    themes: async () => ({ themes: [], presets: [], sizes: [], fonts: [] }),
    state: () => pending,
    doc: () => { reads++; return slowDoc },
    renderPreview: async () => emptyPreview(),
  })
  const init = store.actions.init({ startup: true })
  const polls = [store.actions.onActiveDoc('k1', 1), store.actions.onActiveDoc('k1', 1)]
  finishDoc(docPayload('k1', '新正文', 1))
  await Promise.all(polls)
  assert.equal(reads, 1, '相同轮询不能让超过轮询间隔的载入一直失效')
  release({ docs: [], active: null })
  await init
  assert.equal(store.getSnapshot().status, 'ready')
  assert.equal(store.getSnapshot().markdown, '新正文')
})

test('重开面板时当前文档读不出来：状态要落到 error，不能停在 loading 转圈', async () => {
  // 面板每次挂载都调 init()，而 init 先 patch({status:'loading'})。
  // 载入失败时 loadDoc **不抛**（当前这篇读不出来只挂错误并返回 false），
  // 所以 init 必须自己判返回值收尾；漏了的话 status 永远停在 loading，
  // 而 panel.tsx 的 loading 分支是早退的——用户看到的是一直转圈，
  // 既没有错误提示也没有重试按钮，比"文档被清空"更难查。
  const store = await readyStore('s1', 'k1', '服务端的正文', 3)

  stub({
    themes: async () => ({ themes: [], presets: [], sizes: [], fonts: [] }),
    state: async () => ({ docs: [{ key: 'k1', path: 'k1.md', title: '测试文档' }], active: { key: 'k1' } }),
    doc: async () => {
      throw new Error('正文文件读不出来（可能被删除或改名）：k1.md')
    },
    renderPreview: async () => emptyPreview(),
  })
  await store.actions.init()

  const st = store.getSnapshot()
  assert.equal(st.status, 'error', '失败必须落到 error 态，否则面板永远转圈')
  assert.match(String(st.error), /正文文件读不出来/, '要让用户看见失败原因')
  assert.equal(st.markdown, '服务端的正文', '屏幕上的正文不该被清空')
  store.dispose()
})

test('预览：缺省的面板字段按空集合处理', async () => {
  let releasePreview = null
  stub({
    activate: async () => ({ ok: true }),
    doc: async () => docPayload('k1', '正文', 1),
    renderPreview: () => new Promise((resolve) => { releasePreview = resolve }),
  })
  const store = createFishpaiStore('s-preview')
  await store.actions.openDocByKey('k1')
  assert.equal(typeof releasePreview, 'function', '前置条件：载入后应发起预览')

  releasePreview({ html: '<p>正文</p>', themeName: '专业', linkCount: 0, hasCode: false })
  for (let i = 0; i < 20; i++) await Promise.resolve()

  const st = store.getSnapshot()
  for (const field of ['blocks', 'notes', 'placeholders', 'images']) {
    assert.deepEqual(st[field], [], `${field} 必须保持数组`)
  }
  assert.equal(st.error, null)
  store.dispose()
})

test('复制 HTML：先保存当前正文，再按文档目标生成复制形态', async () => {
  const store = await readyStore('s-copy', 'k1', '服务端的正文', 3)
  store.actions.setMarkdown('待复制的正文')
  const calls = []
  stub({
    save: async (sid, key, markdown, baseRevision) => {
      calls.push(['save', sid, key, markdown, baseRevision])
      return { ok: true, revision: 4, updatedAt: 2, history: [] }
    },
    renderCopyHtml: async (sid, key, markdown, meta, options) => {
      calls.push(['render', sid, key, markdown, meta.target, options])
      return { ok: true, html: '<section>待复制的正文</section>', themeName: '默认公众号', target: meta.target }
    },
  })

  const html = await store.actions.copyHtml()
  assert.equal(html, '<section>待复制的正文</section>')
  assert.deepEqual(calls, [
    ['save', 's-copy', 'k1', '待复制的正文', 3],
    ['render', 's-copy', 'k1', '待复制的正文', 'professional', { target: 'professional' }],
  ])
  assert.equal(store.getSnapshot().savedMarkdown, '待复制的正文')
  assert.equal(store.getSnapshot().dirty, false)
  store.dispose()
})

test('acceptExternal：采用外部版本前先把未保存草稿存进历史', async (t) => {
  const store = await readyStore('s-external', 'k1', '服务端的旧正文', 3)
  t.after(() => store.dispose())
  store.actions.setMarkdown('还没保存的草稿')
  await store.actions.onActiveDoc('k1', 5)
  assert.notEqual(store.getSnapshot().external, null, '前置条件：外部更新横幅已出现')

  const calls = []
  stub({
    history: async (sid, key, options) => {
      calls.push(['stash', sid, key, options])
      return { ok: true }
    },
    activate: async () => ({ ok: true }),
    doc: async (sid, key) => {
      calls.push(['doc', sid, key])
      return docPayload(key, 'AI 的新正文', 5)
    },
    renderPreview: async () => emptyPreview(),
  })

  await store.actions.acceptExternal()

  assert.equal(calls[0][0], 'stash', '必须先留历史快照，再读取并采用外部正文')
  assert.deepEqual(calls[0].slice(1, 3), ['s-external', 'k1'])
  assert.equal(calls[0][3].action, 'stash')
  assert.equal(calls[0][3].markdown, '还没保存的草稿')
  assert.ok(calls.some(([name]) => name === 'doc'), '快照成功后才会载入外部正文')
  assert.equal(store.getSnapshot().markdown, 'AI 的新正文')
  assert.equal(store.getSnapshot().dirty, false)
  store.dispose()
})

test('acceptExternal：历史快照失败就中止切换，草稿和横幅都保留', async (t) => {
  const store = await readyStore('s-stash-fail', 'k1', '服务端的旧正文', 3)
  t.after(() => store.dispose())
  store.actions.setMarkdown('不能丢的草稿')
  await store.actions.onActiveDoc('k1', 5)

  let docCalls = 0
  stub({
    history: async () => {
      throw new Error('历史存储没有写权限')
    },
    activate: async () => ({ ok: true }),
    doc: async (sid, key) => {
      docCalls += 1
      return docPayload(key, 'AI 的新正文', 5)
    },
    renderPreview: async () => emptyPreview(),
  })

  await store.actions.acceptExternal()

  assert.equal(docCalls, 0, '快照失败时不能开始覆盖编辑器正文')
  assert.equal(store.getSnapshot().markdown, '不能丢的草稿')
  assert.equal(store.getSnapshot().dirty, true)
  assert.notEqual(store.getSnapshot().external, null, '横幅留着，用户处理权限后可以重试')
  assert.match(String(store.getSnapshot().toast?.text), /历史存储没有写权限/)
  assert.equal(store.getSnapshot().toast?.kind, 'error')
  store.dispose()
})

test('saveNow：普通保存失败保留 dirty、提示原因，并可立即重试', async (t) => {
  const store = await readyStore('s-save-retry', 'k1', '旧正文', 3)
  t.after(() => store.dispose())
  store.actions.setMarkdown('仍要保存的草稿')
  let attempts = 0
  stub({
    save: async () => {
      attempts += 1
      if (attempts === 1) throw new Error('磁盘暂时只读')
      return { ok: true, revision: 4, updatedAt: 2 }
    },
  })

  const first = await store.actions.flush()
  assert.equal(first, false)
  assert.equal(store.getSnapshot().markdown, '仍要保存的草稿')
  assert.equal(store.getSnapshot().savedMarkdown, '旧正文')
  assert.equal(store.getSnapshot().dirty, true)
  assert.match(String(store.getSnapshot().toast?.text), /保存失败.*磁盘暂时只读/)
  assert.equal(store.getSnapshot().toast?.kind, 'error')

  const second = await store.actions.flush()
  assert.equal(second, true)
  assert.equal(attempts, 2)
  assert.equal(store.getSnapshot().savedMarkdown, '仍要保存的草稿')
  assert.equal(store.getSnapshot().dirty, false)
  store.dispose()
})

test('resolveConflict(mine)：覆盖保存失败不能提示已覆盖', async (t) => {
  const store = await readyStore('s-conflict-save', 'k1', '旧正文', 3)
  t.after(() => store.dispose())
  store.actions.setMarkdown('我的冲突草稿')
  stub({
    save: async () => {
      throw new globalThis.__fpConflictError(5, 'AI 的冲突正文')
    },
  })
  await store.actions.flush()
  assert.equal(store.getSnapshot().conflict?.revision, 5, '前置条件：先进入真实冲突态')

  stub({
    save: async () => {
      throw new Error('覆盖写入被拒绝')
    },
  })
  await store.actions.resolveConflict('mine')

  assert.equal(store.getSnapshot().markdown, '我的冲突草稿')
  assert.equal(store.getSnapshot().dirty, true)
  assert.match(String(store.getSnapshot().toast?.text), /覆盖写入被拒绝/)
  assert.doesNotMatch(String(store.getSnapshot().toast?.text), /已用你的版本覆盖/)
  assert.equal(store.getSnapshot().toast?.kind, 'error')
  store.dispose()
})

test('buildSrcdoc：hljs 配色注入预览 iframe，不注入时代码块是黑的', () => {
  // 预览 iframe 是沙箱 srcdoc，里面没有 highlight.js 样式表：宿主把同一份色表生成 CSS
  // 随预览响应下发，这里要保证它真的落进 srcdoc，且只在给了的时候才出现
  const html = '<pre><code><span class="hljs-keyword">const</span> x = 1;</code></pre>'
  const withCss = buildSrcdoc(html, {}, '.hljs-keyword{color: rgb(198, 120, 221);}')
  assert.match(withCss, /\.hljs-keyword\{color: rgb\(198, 120, 221\);\}/, '配色要进 srcdoc 的样式表')
  assert.match(withCss, /<span class="hljs-keyword">/, '预览正文本身仍是 class（内联在复制/导出路上做）')

  const noCss = buildSrcdoc(html)
  assert.doesNotMatch(noCss, /\.hljs-keyword\{/, '没给配色时不该凭空出现')
  assert.match(noCss, /<span class="hljs-keyword">/, '正文不受影响')
})

test('buildSrcdoc：raw HTML 与 SVG 本地图片共用预览素材映射', () => {
  const html = '<img src="assets/a.png"><svg><image href="assets/a.png"/></svg>'
  const out = buildSrcdoc(html, { 'assets/a.png': 'data:image/png;base64,AA==' })
  assert.equal((out.match(/data:image\/png;base64,AA==/g) || []).length, 2)
  assert.match(out, /scrollbar-width:none/, '预览保留滚动能力但不显示滚动条')
  assert.match(out, /::-webkit-scrollbar\{width:0;height:0;display:none\}/)
})

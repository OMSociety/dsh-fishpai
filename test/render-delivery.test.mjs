import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { Readable } from 'node:stream'
import { createTools } from '../plugin/host/tools.mjs'
import { createApiHandler } from '../plugin/host/routes.mjs'
import { readState } from '../plugin/host/store.mjs'

async function setup(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'fishpai-delivery-'))
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
  const deps = { resolveCwd: () => cwd }
  const tools = new Map(createTools(deps).map(tool => [tool.name, tool]))
  const exec = { agent: { session: { id: 'delivery' } } }
  const opened = await tools.get('fishpai_open').execute({ path: 'article.md', markdown: '样稿', professional_spec: { body_size: 19, body_color: '#123456' } }, exec)
  assert.equal(opened.isError, false, opened.text)
  const handler = createApiHandler({ ...deps })
  const route = async (options) => {
    const body = { sessionId: 'delivery', docKey: opened.doc_key, mode: 'publish', ...options }
    const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), {
      method: 'POST', url: '/fishpai/api/render', headers: { host: 'example.test', origin: 'http://example.test', 'content-type': 'application/json' },
    })
    let result
    await handler(req, { writeHead() {}, end(text) { result = JSON.parse(text) } }, { principal: { kind: 'owner' } })
    return result
  }
  return {
    cwd, key: opened.doc_key, route,
    lint: html => tools.get('fishpai_lint').execute({ html }, exec),
    render: args => tools.get('fishpai_render').execute(args, exec),
    read: name => fs.readFileSync(path.join(cwd, name), 'utf8'),
  }
}

test('专业预览：工具导出专业 HTML，面板回带文稿与占位信息', async t => {
  const { render, route } = await setup(t)
  const args = { target: 'professional', markdown: '# 标题\n\n正文\n\n<!-- 鱼排: 补一句 -->' }
  const out = await render({ ...args, publish: false })
  assert.equal(out.isError, false, out.text)
  assert.match(out.text, /已导出专业 HTML/)
  const body = await route({ ...args, mode: 'preview' })
  assert.equal(body.ok, true, body.error)
  assert.equal(body.target, 'professional')
  assert.equal(body.themeKey, 'professional')
  assert.match(body.html, /标题/)
  for (const key of ['blocks', 'notes', 'placeholders', 'images']) assert.ok(Array.isArray(body[key]), key)
  assert.equal(body.placeholders.length, 1)
  assert.match(body.placeholders[0].text, /补一句/)
  assert.equal(body.linkCount, 0)
  assert.equal(body.hasCode, false)
  assert.equal(body.hljsCss, '')
})

test('默认及显式导出分别保留同名输入、其他 HTML 和前一次导出', async (t) => {
  const { cwd, render, read } = await setup(t)
  fs.writeFileSync(path.join(cwd, 'article.html'), '来源内容')
  fs.writeFileSync(path.join(cwd, 'article-2.html'), '其他内容')
  for (const [args, name] of [[{}, 'article-3.html'], [{ out_path: 'article.html', markdown: '第二份' }, 'article-4.html']]) {
    const result = await render(args)
    assert.equal(result.isError, false, result.text)
    assert.ok(result.text.includes(`：${name}\n`), result.text)
  }
  assert.equal(read('article.html'), '来源内容')
  assert.equal(read('article-2.html'), '其他内容')
  assert.match(read('article-3.html'), /样稿/)
  assert.match(read('article-4.html'), /第二份/)
})

for (const target of ['professional', 'quick']) {
  test(`${target}：按最终图片校验，缺图不落盘、不开下载，保留引用模式可用`, async (t) => {
    const { cwd, render, route, read } = await setup(t)
    const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
    fs.writeFileSync(path.join(cwd, 'pic.png'), Buffer.from(png, 'base64'))
    const base = { target, out_path: 'out.html', markdown: '![图](pic.png)\n\n`![示意](example.png)`' }
    const missing = { ...base, markdown: base.markdown + '\n\n![待补](missing.png)' }
    await assert.rejects(render(missing), /missing.png（文件不存在）/)
    assert.equal(fs.existsSync(path.join(cwd, 'out.html')), false)
    const blocked = await route({ ...missing, selfContained: true })
    assert.equal(blocked.ok, false)
    assert.match(blocked.error, /missing.png/)
    assert.equal(blocked.html, undefined)
    const preview = await route({ ...missing, mode: 'preview' })
    assert.equal(preview.ok, true)
    const complete = await render(base)
    assert.equal(complete.isError, false, complete.text)
    assert.match(complete.text, /已内嵌 1 项，保留引用 0 项/)
    assert.ok(read('out.html').includes(png))
    const kept = await render({ ...missing, embed_images: false })
    assert.equal(kept.isError, false, kept.text)
    assert.match(kept.text, /已内嵌 0 项，保留引用 2 项（关闭内嵌）/)
    assert.match(read('out-2.html'), /src="missing.png"/)
  })
}

test('单次专业规格仅覆盖指定字段，工具、面板预览、面板文件导出一致', async (t) => {
  const { cwd, key, render, route, read } = await setup(t)
  const args = { target: 'professional', professional_spec: { body_size: 22 } }
  const result = await render(args)
  assert.equal(result.isError, false, result.text)
  for (const html of [read('article.html'), (await route({ ...args, mode: 'preview' })).html, (await route({ ...args, selfContained: true })).html]) {
    assert.match(html, /font-size:22px/)
    assert.match(html, /#123456/)
  }
  assert.equal(readState(cwd, key).professionalSpec.body_size, 19)
})

test('专业目标不接受快速主题；快速导出保留可供质检定位的低对比文本', async t => {
  const { render, read, lint } = await setup(t)
  const theme_spec = { base: 'default', styles: { strong: 'color: #777777; font-weight: 700;' } }
  await assert.rejects(render({ theme_spec }), /theme_spec.*quick/)
  const exported = await render({ target: 'quick', theme_spec, markdown: '# 标题 **浅灰粗体**' })
  assert.equal(exported.isError, false, exported.text)
  const html = read('article.html')
  assert.ok(html.startsWith('<div style="'))
  const report = await lint(html)
  assert.equal(report.isError, false, report.text)
  assert.ok(JSON.parse(report.text).errors.some(error => error.rule === 'contrast' && error.ratio < 4.5))
})

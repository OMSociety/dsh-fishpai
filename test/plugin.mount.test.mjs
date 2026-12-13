import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import ToolsService from '@deepseek-ai/dsh-tools'
import { NativeToolRegistry } from '@deepseek-ai/dsh-tools/pipeline'
import * as plugin from '../plugin/index.mjs'
import { armLazyTools } from '../plugin/host/lazy-tools.mjs'
import { createTools } from '../plugin/host/tools.mjs'

// 用实际宿主服务做作用域解析和卸载；无作用域 getAll() 是目录，不能代替 Agent 的视图。
async function host(t, web = true) {
  const cwd = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'fishpai-mount-')))
  const app = new Context()
  const agents = new Map()
  const routes = new Set()
  const skills = new Set()
  const service = set => ({ register(value) { set.add(value); return () => set.delete(value) } })
  app.provide('systemPrompt', { tools() {} })
  await app.plugin(ToolsService)
  app.tools.setRoot(new NativeToolRegistry())
  app.provide('webServer', web ? service(routes) : undefined)
  app.provide('skills', service(skills))
  app.provide('agents', { get: id => agents.get(id), list: () => [...agents.values()] })
  app.provide('sessions', { get: id => agents.get(id)?.session, list: () => [...agents.values()].map(a => a.session) })
  t.after(async () => {
    try { await app.fiber.dispose() } finally { fs.rmSync(cwd, { recursive: true, force: true }) }
  })
  function create(id, names) {
    const agent = { session: { id, header: { cwd }, requestHeader: () => names && { tools: names.map(name => ({ name })) } } }
    agents.set(id, agent)
    app.emit('agent/created', { agent })
    return agent
  }
  return { app, create, skills, routes, visible: agent => app.tools.getAll(agent).map(tool => tool.name).sort() }
}

test('模型调用技能只影响调用方；挂载、卸载和重载不泄漏工具、技能或路由', async t => {
  const { app, create, visible, routes, skills } = await host(t)
  const agent = create('s1')
  const fiber = app.plugin(plugin)
  await fiber
  assert.equal(routes.size, 1)
  const [route] = routes
  assert.equal(route.kind, 'prefix')
  assert.equal(route.path, '/fishpai/api')
  assert.equal(route.auth, 'required')
  let status
  await route.handler({ method: 'GET', url: '/fishpai/api/themes', headers: {} }, { writeHead(code) { status = code }, end() {} })
  assert.equal(status, 403, '缺少 Peer 不应读到面板数据')
  assert.equal(skills.size, 1)
  const [skill] = skills
  assert.equal(skill.name, 'fishpai')
  assert.equal(skill.source, 'bundled')
  assert.match(skill.description, /公众号/)
  assert.equal(skill.resourceBase.kind, 'directory')
  assert.ok(skill.content.trim())

  const invoke = (name, isError) => app.emit('tools/result', { agent, name: 'skill', arguments: { name } }, { isError })
  invoke('fishpai', true)
  invoke('ppt-maker', false)
  assert.deepEqual(visible(agent), [])
  invoke('fishpai', false)
  invoke('fishpai', false)
  assert.equal(visible(agent).length, 8)
  assert.deepEqual(visible({ session: agent.session }), [])
  assert.deepEqual(visible(create('fork')), [])
  assert.deepEqual(fs.readdirSync(agent.session.header.cwd), [], '挂载插件和展开工具都不应写入工作区')
  const { results: [{ result: failed }] } = await app.tools.execute({
    agent, signal: new AbortController().signal,
    calls: [{ id: 'read-empty', name: 'fishpai_read', arguments: '{}' }],
  })
  assert.equal(failed.isError, true)
  assert.equal(failed.value, undefined)
  assert.match(JSON.stringify(failed.content), /还没有打开任何鱼排文档/)
  const opened = await app.tools.get('fishpai_open', agent).execute({ markdown: '# 标题\n\n正文。\n' }, { agent })
  assert.equal(opened.isError, false, opened.text)
  const read = await app.tools.get('fishpai_read', agent).execute({ include: 'summary' }, { agent })
  assert.equal(read.isError, false, read.text)
  assert.match(read.text, /自你上次写入以来，用户没有改动正文/)

  await fiber.dispose()
  invoke('fishpai', false)
  assert.deepEqual(app.tools.getAll(), [])
  assert.equal(routes.size, 0)
  assert.equal(skills.size, 0)
  await app.plugin(plugin)
  assert.deepEqual(visible(agent), [])
  invoke('fishpai', false)
  assert.equal(visible(agent).length, 8)
})

test('用户显式调用只认当前会话对象；启动及恢复按请求头展开，不依赖面板', async t => {
  const { app, create, skills, visible } = await host(t, false)
  const existing = create('existing', ['fishpai_write'])
  await app.plugin(plugin)
  assert.equal(skills.size, 1)
  assert.equal(visible(existing).length, 8)
  assert.deepEqual(visible(create('restored', ['fishpai_read'])), visible(existing))
  const agent = create('active', ['run_code'])
  const user = (session, source) => app.emit('session/event', session, { type: 'user/message', data: { source } })
  const skill = { kind: 'skill-invocation', name: 'fishpai' }
  user({ ...agent.session }, skill)
  user(agent.session, { kind: 'text', name: 'fishpai' })
  assert.deepEqual(visible(agent), [])
  user(agent.session, skill)
  assert.deepEqual(visible(agent), visible(existing))
})

test('工具重名时拒绝整组接入，不留下部分注册', async t => {
  const { app } = await host(t)
  const definitions = createTools({})
  app.tools.register({ ...definitions.find(tool => tool.name === 'fishpai_write') })
  assert.throws(() => armLazyTools(app, definitions), /fishpai_write/)
  assert.deepEqual(app.tools.getAll().map(tool => tool.name), ['fishpai_write'])
})

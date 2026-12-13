import { AgentToolRegistry } from '@deepseek-ai/dsh-tools/pipeline'

/** 注册表由插件持有；只有调用技能的 Agent 才能在下一步看到这组工具。 */
export function armLazyTools(ctx, definitions) {
  const registry = new AgentToolRegistry()
  const names = definitions.map(tool => tool.name)
  // 全部定义通过校验之后才纳入宿主，冲突直接中止挂载。
  for (const tool of definitions) ctx.effect(() => registry.register(tool))
  ctx.tools.include(registry)

  ctx.on('tools/result', (exec, result) => {
    if (exec.agent && exec.name === 'skill' && exec.arguments?.name === 'fishpai' && result.isError === false) {
      registry.set(exec.agent, names)
    }
  })
  ctx.on('session/event', (session, event) => {
    if (event.type !== 'user/message') return
    const source = event.data.source
    if (source?.kind !== 'skill-invocation' || source.name !== 'fishpai') return
    const agent = ctx.agents.get(session.id)
    if (agent?.session === session) registry.set(agent, names)
  })

  // 只认最近请求实际声明过的工具，不从继承的消息记录推断技能状态。
  function restore(agent) {
    const tools = agent.session.requestHeader()?.tools
    if (Array.isArray(tools) && tools.some(tool => names.includes(tool?.name))) registry.set(agent, names)
  }
  ctx.on('agent/created', ({ agent }) => restore(agent))
  for (const agent of ctx.agents.list()) restore(agent)
}

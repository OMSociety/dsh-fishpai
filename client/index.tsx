/**
 * 客户端入口：把鱼排面板挂到 **官方右侧栏**（`sidebarRightTabs` + `sidebar.right.pane.tab`）。
 *
 * 轮询（3s）承担"宿主 → 浏览器"的唯一推送：
 *   - `openRequest` 出现 → 自动打开/展开面板（模型调用 fishpai_open 后用户立刻看到）
 *   - `active.revision` 变了 → 通知面板（干净就静默重载，有改动只提示）
 */
import * as React from 'react'
import { Panel } from './panel'
import { createFishpaiStore, type FishpaiStore } from './store'
import { ensureStyles } from './styles'
import { FishMark } from './icons'
import { api } from './api'

export const name = 'dsh-fishpai'

export const inject = ['slots']

const TAB_ID = 'dsh-fishpai'
const TAB_KIND = 'fishpai'
const POLL_MS = 3000

export function apply(ctx: any): void {
  const stores = new Map<string, FishpaiStore>()
  const disposeStyles = ensureStyles()
  ctx.effect(() => () => disposeStyles(), 'fishpai: 面板样式')

  // 只轮询右侧栏当前挂载的会话；未挂载时不推断目标。
  let sidebar: { mounted: { getSnapshot(): string | undefined }; openTab(kind: string): void } | undefined

  const storeFor = (sessionId: string): FishpaiStore => {
    let store = stores.get(sessionId)
    if (!store) {
      store = createFishpaiStore(sessionId)
      stores.set(sessionId, store)
    }
    return store
  }

  /** 面板组件：per-session 取同一个 store，保证开关面板不丢编辑状态。 */
  function PanelHost({ sessionId }: { sessionId: string }) {
    const store = React.useMemo(() => (sessionId ? storeFor(sessionId) : null), [sessionId])
    if (!sessionId || !store) {
      return React.createElement('div', { className: 'fp-root' }, '鱼排：拿不到当前会话，请在一个会话里打开。')
    }
    return React.createElement(Panel, { store, sessionId })
  }

  /**
   * 标签页（tab chip）里的标题。鱼形标画在这里——官方右侧栏的 chip 内容就是本组件，
   * 不注册它 chip 就只有一行字（没有图标位可填）。
   */
  function Title() {
    return React.createElement(
      'span',
      { className: 'fp-title-label' },
      React.createElement(FishMark, { size: 14, className: 'fp-title-glyph' }),
      '鱼排编辑器',
    )
  }

  const openIfRequested = (sessionId: string, docKey: string) => {
    if (!sidebar) return
    try {
      sidebar.openTab(TAB_KIND)
    } catch (error) {
      console.warn('[dsh-fishpai] 打开面板失败，下一次轮询会重试：', error)
      return
    }
    storeFor(sessionId)
    void api.tabOpened(sessionId, docKey).catch(() => {})
  }

  // ── 轮询：唯一的"宿主 → 页面"推送 ───────────────────────────
  ctx.effect(() => {
    let stopped = false
    let warned = false
    let lastRevision = -1
    let lastKey: string | null = null
    let lastTheme = ''
    let lastSession = ''
    const tick = async () => {
      if (stopped || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return
      const current = sidebar
      const sessionId = current?.mounted.getSnapshot()
      if (!sessionId) return
      try {
        const st = await api.state(sessionId)
        // 请求期间可能已切换会话或卸载；不能代另一个面板确认打开。
        if (stopped || sidebar !== current || current?.mounted.getSnapshot() !== sessionId) return
        warned = false
        if (sessionId !== lastSession) {
          lastSession = sessionId
          lastKey = null
          lastRevision = -1
          lastTheme = ''
        }
        if (st.openRequest && st.openRequest.key) {
          openIfRequested(sessionId, st.openRequest.key)
        }
        const activeKey = st.active ? st.active.key : null
        const revision = st.active ? st.active.revision : -1
        // 主题也要看：模型换主题（`fishpai_theme`）**不会**动 revision，只看 revision 就发现不了
        const themeKey = st.active ? st.active.theme : ''
        // 面板初始化与轮询各自取状态，首次轮询也可能带来新文档。
        const switched = activeKey !== lastKey || revision !== lastRevision || themeKey !== lastTheme
        lastKey = activeKey
        lastRevision = revision
        lastTheme = themeKey
        // 不仅看 revision：模型可能换了一篇文档（fishpai_open 另一篇），此时 key 会变
        const store = stores.get(sessionId)
        const snapshot = store?.getSnapshot()
        const needsRecovery = (snapshot?.status === 'loading' || snapshot?.status === 'error') && !snapshot.docKey
        if (store && activeKey && (switched || !snapshot?.docKey)) {
          void store.actions.onActiveDoc(activeKey, revision, themeKey)
        } else if (store && !activeKey && needsRecovery) {
          void store.actions.init({ startup: true })
        }
      } catch (error) {
        // 宿主刚起来时路由可能还没注册：每个"未就绪期"只报一次，别每 3 秒刷屏
        if (!warned) {
          warned = true
          console.warn('[dsh-fishpai] 轮询失败（宿主路由可能尚未就绪）：', error)
        }
      }
    }
    const seatHandle = ctx.inject(['sidebarRightTabs', 'sidebarRight'], (injected: any) => {
      const tabs = injected.sidebarRightTabs
      const disposers: Array<() => void> = []
      disposers.push(
        tabs.register({
          id: TAB_ID,
          kind: TAB_KIND,
          priority: 'extension',
          title: () => '鱼排编辑器',
          guide: [
            {
              id: 'editor',
              order: 45,
              title: () => '鱼排编辑器',
              description: () => '公众号排版：Markdown + 实时预览 + 与模型来回改稿',
              // 不给 icon 的话，新标签页的引导列表画一个默认的立方体占位（就是"看着像缺图标"的那个）
              icon: FishMark,
            },
          ],
        }),
      )

      const slots = ctx.slots
      disposers.push(
        slots.inject('sidebar.right.pane.tab', () =>
          slots.register({ name: 'sidebar.right.pane.tab', key: TAB_ID }, PanelHost),
        ),
        slots.inject('sidebar.right.pane.tab.title', () =>
          slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID }, Title),
        ),
      )
      sidebar = injected.sidebarRight
      void tick()
      return () => {
        sidebar = undefined
        for (const off of disposers.reverse()) {
          try {
            off()
          } catch {
            /* 卸载失败不影响其它席位 */
          }
        }
      }
    })
    const timer = setInterval(() => void tick(), POLL_MS)
    return async () => {
      stopped = true
      clearInterval(timer)
      // 席位的 dispose 是异步的（cordis 的 `fiber.dispose(): Promise<void>`）：不 await 的话
      // 面板的槽位注销可能还排在微任务里，紧接着的重新挂载就会撞上旧席位。
      // effect 的清理链本身支持返回 Promise（cordis 会把每个 disposer 串进同一条 then 链）。
      try {
        await seatHandle?.dispose?.()
      } catch {
        /* 席位已随 fiber 销毁时不重复报错 */
      }
      for (const store of stores.values()) store.dispose()
      stores.clear()
    }
  }, 'fishpai: 轮询与生命周期')
}

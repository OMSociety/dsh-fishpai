// 图标渲染只校验结构；几何来源和逐字比对要求见 NOTICE.md 与 AGENTS.md。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { transform } from 'esbuild'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ICONS_SRC = path.join(ROOT, 'client', 'icons.tsx')
const GLYPH_SRC = path.join(ROOT, 'client', 'theme-icons.tsx')
const BUNDLE = path.join(ROOT, 'lib', 'client.js')

/** 把 TSX 编译成 ESM，`react/jsx-runtime` 走桩（只要求 jsx/jsxs 记账，不需要真 React）。 */
async function loadGlyphs() {
  const compiled = await transform(fs.readFileSync(GLYPH_SRC, 'utf8'), {
    loader: 'tsx',
    format: 'esm',
    target: 'es2020',
    jsx: 'automatic',
    charset: 'utf8',
  })
  const stub =
    'data:text/javascript,' +
    encodeURIComponent(
      'export const jsx = (type, props) => ({ type, props });\n' +
        'export const jsxs = (type, props) => ({ type, props });\n' +
        'export const Fragment = Symbol("fragment");\n',
    )
  const code = compiled.code.replace(/from\s*["']react\/jsx-runtime["']/g, `from "${stub}"`)
  return import(`data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`)
}

test('导出的每一支几何都渲染出 16 画板的 svg、图形非空、颜色走 currentColor', async () => {
  const glyphs = await loadGlyphs()
  const names = Object.keys(glyphs).filter(name => name.endsWith('Glyph'))
  assert.equal(names.length, 14)
  const source = fs.readFileSync(ICONS_SRC, 'utf8')
  // 控件几何（不在 THEME_GLYPH 里）也要有真实调用点，不能只是导出摆着
  for (const name of ['ChevronDownGlyph', 'CheckGlyph']) {
    assert.ok(source.includes(`<${name} `), `${name} 应当在 icons.tsx 里被渲染`)
  }

  // 逐支核对：14 支一个不落，全都得是 16 画板、非空、currentColor
  for (const name of names) {
    const Comp = glyphs[name]
    assert.equal(typeof Comp, 'function', `${name} 没有从 client/theme-icons.tsx 导出`)
    const tree = Comp({ size: 16, className: 'x' })
    assert.equal(tree.type, 'svg', `${name} 的根节点应当是 svg`)
    assert.equal(tree.props.viewBox, '0 0 16 16', `${name} 应当用 16 画板`)
    assert.equal(tree.props.width, 16)
    const kids = Array.isArray(tree.props.children) ? tree.props.children : [tree.props.children]
    assert.ok(kids.length > 0, `${name} 没有任何图形节点`)
    for (const kid of kids) {
      assert.ok(['path', 'circle', 'rect', 'line', 'polyline'].includes(kid.type), `${name} 里有意外节点：${kid.type}`)
      const paint = kid.props.stroke ?? kid.props.fill
      assert.equal(paint, 'currentColor', `${name} 的图形要跟随 currentColor`)
    }
  }
})

test('FishMark 与包根 icon.svg 同轮廓（渐变标，不随主题）', () => {
  const source = fs.readFileSync(ICONS_SRC, 'utf8')
  const svg = fs.readFileSync(path.join(ROOT, 'icon.svg'), 'utf8')
  const bodyPath = svg.match(/<path\s+d="([^"]+)"/)?.[1]
  assert.ok(bodyPath && source.includes(bodyPath), '鱼身路径与 icon.svg 不一致')
  assert.ok(fs.readFileSync(BUNDLE, 'utf8').includes(bodyPath), '品牌标须随客户端打包')
  // 取景与视觉重量：两处是有意相同的 36 画板与 2.0 描边，眼睛圆心也要一致
  assert.ok(/viewBox="0 0 36 36"/.test(source), 'FishMark 应当用 36 画板（与 icon.svg 同取景）')
  assert.ok(/viewBox="0 0 36 36"/.test(svg), 'icon.svg 的画板变了')
  assert.ok(/strokeWidth="2"/.test(source), 'FishMark 的鱼身描边应为 2.0（与 icon.svg 的 stroke-width="2" 同）')
  assert.ok(/stroke-width="2"/.test(svg), 'icon.svg 的描边变了')
  assert.ok(/cx="12\.2"\s+cy="16\.5"\s+r="1\.3"/.test(source), 'FishMark 的眼睛圆心/半径要与 icon.svg 一致')
  assert.ok(/cx="12\.2"\s+cy="16\.5"\s+r="1\.3"/.test(svg), 'icon.svg 的眼睛变了')
  // 两处渐变端点也要同（FishMark 自带渐变，因为宿主在侧边栏读不到主题色）
  for (const stop of ['#7FA0FF', '#3B54C9']) {
    assert.ok(source.includes(stop), `FishMark 的渐变少了 ${stop}`)
    assert.ok(svg.includes(stop), `icon.svg 的渐变少了 ${stop}`)
  }
})

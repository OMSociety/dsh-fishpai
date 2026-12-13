import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_SPEC } from '../plugin/core/professional/spec.mjs'
import { HTML_COMPONENTS, SVG_COMPONENTS, WECHAT_COMPONENTS } from '../plugin/core/professional/components.mjs'
import { buildPage, componentsFromMarkdown, renderProfessional, renderProfessionalPublish } from '../plugin/core/professional/index.mjs'
import { render as renderCore } from '../plugin/core/render.mjs'

const md = '# 标题\n\n正文 **加粗**。\n\n- 甲\n- 乙'

test('专业：规格十九键与静态组件、交互组件注册表', () => {
  assert.deepEqual(Object.keys(DEFAULT_SPEC).sort(), ['title_color','title_size','title_align','body_color','body_size','body_align','body_spacing','line_height','muted_color','page_bg','page_width','page_padding_x','page_padding_y','page_padding_bottom','card_bg','card_radius','card_padding','accent','accent2'].sort())
  assert.deepEqual(Object.keys(HTML_COMPONENTS), ['heading','paragraph','card','two_columns','table','quote','divider'])
  assert.deepEqual(Object.keys(SVG_COMPONENTS), ['svg_gradient_banner','svg_wave_divider','svg_number_icons'])
  assert.deepEqual(Object.keys(WECHAT_COMPONENTS), ['wc_heading','wc_paragraph','wc_card','wc_bullet_list','wc_gradient_banner','wc_wave_divider','wc_number_steps','wc_info_card','wc_chapter_header','wc_highlight','wc_credits','wc_quote','wc_two_columns','wc_table','wc_raw','wc_full_bleed'])
})
test('专业：Markdown 与指令经 wc 别名组成页面', () => {
  const components = componentsFromMarkdown('# 标题\n\n正文\n\n:::card\n卡片\n:::\n\n:::gradient_banner\n渐变\n:::')
  assert.deepEqual(components.map((x) => x.type), ['heading','paragraph','card','gradient_banner'])
  const html = buildPage(components)
  assert.match(html, /^<section style="max-width:677px;margin:0 auto;padding:0px 20px 0;box-sizing:border-box;background-color:#ffffff;/)
  assert.match(html, /linear-gradient\(135deg, #3f63d7 0%, #5b7cdb 100%\)/)
  assert.match(SVG_COMPONENTS.svg_wave_divider({}, DEFAULT_SPEC), /^<svg/)
})
test('专业：自定义规格与未知组件边界', () => {
  assert.match(buildPage([{ type: 'paragraph', text: '正文' }], { spec: { body_color: '#111111' } }), /color:#111111/)
  assert.throws(() => buildPage([{ type: '未知', text: 'x' }]), /未知组件/)
  assert.throws(() => componentsFromMarkdown(':::wat\nx\n:::'), /未知指令/)
  assert.throws(() => componentsFromMarkdown(':::chapter_header\n#1\n:::'), /需要编号与主标题/)
  assert.throws(() => componentsFromMarkdown(':::info_card\n:::'), /需要正文/)
  assert.throws(() => componentsFromMarkdown(':::highlight\n:::'), /需要一行重点内容/)
  assert.throws(() => componentsFromMarkdown(':::credits\n:::'), /至少需要一行/)
  assert.throws(() => componentsFromMarkdown(':::card\nx'), /未闭合/)
})
test('专业：自由画布与语义组件共享同一份规格', () => {
  const source = [
    ':::chapter_header', '#1', '内容结构', '从信息到阅读', ':::',
    ':::info_card', '@核心信息', '正文保持 **Markdown** 表达。', ':::',
    ':::highlight', '**重点日期**', ':::',
    '正文居中。', ':::credits', '文案｜鱼排', '排版｜鱼排', ':::',
  ].join('\n\n')
  const html = renderProfessional(source, { spec: { page_bg: '#f2f2f2', page_padding_x: 0, page_padding_y: 0, body_align: 'center', body_spacing: 2, accent: '#96d23a', accent2: '#111111', card_bg: '#ffffff' } }).html
  assert.match(html, /max-width:677px;margin:0 auto;padding:0px 0px 0/)
  assert.match(html, /background-color:#f2f2f2/)
  assert.match(html, /letter-spacing:2px/)
  assert.match(html, /#1<\/span>/)
  assert.match(html, /内容结构/)
  assert.match(html, /width:90%/)
  assert.match(html, /<strong[^>]*>Markdown<\/strong>/)
  assert.match(html, /<strong style="color:#ffffff;font-weight:700;white-space:nowrap;">重点日期<\/strong>/)
  assert.match(html, /margin:18px 0;text-align:center/, '重点行上方与下方都保留独立间距')
  assert.match(html, /text-align:center/)
  assert.match(html, /文案<\/strong>/)
})
test('专业：短强调词不拆行，长强调句子允许正常换行', () => {
  const html = renderProfessional('**信息卡**与**展开组件**\n\n**这是一段需要允许正常换行的长强调句子**').html
  assert.match(html, /<strong style="color:[^;]+;font-weight:700;white-space:nowrap;">信息卡<\/strong>/)
  assert.match(html, /<strong style="color:[^;]+;font-weight:700;white-space:nowrap;">展开组件<\/strong>/)
  assert.match(html, /<strong style="color:[^;]+;font-weight:700;">这是一段需要允许正常换行的长强调句子<\/strong>/)
})

test('专业：全幅容器按页面留白扩展，并复用 raw 安全边界', () => {
  const html = renderProfessional(':::full_bleed\n<section style="margin:0 0 30px;"><span>整幅主视觉</span></section>\n:::', { spec: { page_padding_x: 24 } }).html
  assert.match(html, /max-width:none !important;margin:0 -24px;/)
  assert.match(html, /margin:0 0 30px;/)
  assert.throws(() => renderProfessional(':::full_bleed\n:::'), /需要 HTML\/SVG 内容/)
  assert.throws(() => renderProfessional(':::full_bleed\n<script>alert(1)</script>\n:::'), /raw 不允许/)
})

test('专业：顶部留白与底部画布底色延伸独立控制', () => {
  const withBottom = renderProfessional('正文', { spec: { page_padding_bottom: 32 } }).html
  assert.match(withBottom, /padding:0px 20px 0;/, '顶部留白默认为 0，且不重复产生底部 padding')
  assert.match(withBottom, /<section style="height:32px;max-width:none !important;margin:0 -20px;background-color:#ffffff;line-height:0;font-size:0;">&nbsp;<\/section>/, '底部块带占位字符，避免被当作空节点清除')
  const withTop = renderProfessional('正文', { spec: { page_padding_y: 12, page_padding_bottom: 0 } }).html
  assert.match(withTop, /padding:12px 20px 0;/, 'page_padding_y 只控制顶部留白')
  assert.doesNotMatch(withTop, /height:32px|height:24px/, 'page_padding_bottom=0 时不生成底部块')
  const publish = renderProfessionalPublish('正文').html
  assert.match(publish, /height:24px;[^>]*><span>&nbsp;<\/span><\/section><\/section>$/, '默认复制产物保留 24px 底部延伸，并满足文本包裹约束')
})

test('专业：raw 保留 HTML/SVG 并拒绝主动内容', () => {
  const source = '<section data-p="1">原文<svg><foreignObject><div xmlns="http://www.w3.org/1999/xhtml">叠字</div></foreignObject></svg></section>'
  const html = renderProfessional(`:::raw\n${source}\n:::`).html
  assert.match(html, /data-p="1">原文<svg><foreignObject>/)
  assert.throws(() => renderProfessional(':::raw\n<script>alert(1)</script>\n:::'), /raw 不允许/)
  assert.throws(() => renderProfessional(':::raw\n<section onclick="alert(1)">x</section>\n:::'), /raw 不允许/)
  assert.throws(() => renderProfessional(':::raw\n<a href="javascript:alert(1)">x</a>\n:::'), /raw 不允许/)
})

const TABLE = '| 左 | 中 | 右 |\n| :--- | :---: | ---: |\n| 甲 | 乙 | 丙 |'

function openingTags(html, tag) {
  return [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>`, 'gi'))].map((match) => match[0])
}

test('专业管线把 Markdown 表格渲染成主题化语义表格', () => {
  const components = componentsFromMarkdown(TABLE)
  assert.deepEqual(components.map((component) => component.type), ['table'])

  for (const renderTarget of [renderProfessional, renderProfessionalPublish]) {
    const { html } = renderTarget(TABLE, { spec: { accent: '#123456', card_bg: '#f0f1f2' } })
    assert.equal(openingTags(html, 'table').length, 1)
    assert.equal(openingTags(html, 'thead').length, 1)
    assert.equal(openingTags(html, 'tbody').length, 1)
    assert.equal(openingTags(html, 'tr').length, 2)
    assert.equal(openingTags(html, 'th').length, 3)
    assert.equal(openingTags(html, 'td').length, 3)
    for (const [index, align] of ['left', 'center', 'right'].entries()) {
      for (const tag of ['th', 'td']) {
        const cell = openingTags(html, tag)[index]
        assert.equal((cell.match(/\sstyle=/g) || []).length, 1, cell)
        assert.match(cell, new RegExp(`text-align:${align}(?:;|")`), cell)
        assert.match(cell, /border:0;/, '专业表格单元格先清默认边框')
      }
    }
    assert.match(html, /#123456/)
    assert.match(html, /#f0f1f2/)
    assert.match(html, /<th[^>]*>(?:<span>)?左/)
    assert.match(html, /<td[^>]*>(?:<span>)?丙/)
  }
})

test('引用在自己的闭合 token 结束，后文保持独立块', () => {
  const components = componentsFromMarkdown('> 引用第一行\n>\n> 引用第二行\n\n后文 **保留**。')
  assert.deepEqual(components.map((component) => component.type), ['quote', 'paragraph'])
  assert.equal(components[1].html.includes('后文'), true)

  const { html } = renderProfessional('> 引用\n\n后文保留')
  const quoteEnd = html.indexOf('</section>')
  const after = html.indexOf('<p', quoteEnd)
  assert.ok(quoteEnd >= 0 && after > quoteEnd, html)
  assert.match(html.slice(after), /后文保留/)
})

test('raw URL 在实体解码后校验协议并拒绝 javascript', () => {
  for (const url of ['jav&#x61;script:alert(1)', 'jav&#97;script:alert(1)', 'jav&Tab;ascript:alert(1)']) {
    assert.throws(
      () => renderProfessional(`:::raw\n<a href="${url}">危险链接</a>\n:::`),
      /raw 不允许/,
      url,
    )
  }
  assert.throws(() => renderProfessional(':::raw\n<iframe srcdoc="x"></iframe>\n:::'), /raw 不允许/)
})

test('raw 保留安全链接、相对图片、SVG 引用与内嵌图片', () => {
  const source = '<a href="https://example.com/a">网页</a><a href="mailto:hi@example.com">邮件</a>'
    + '<img src="assets/pixel.png"><svg><use href="#shape"></use><image xlink:href="data:image/png;base64,AAAA"/></svg>'
  const { html } = renderProfessional(`:::raw\n${source}\n:::`)
  assert.ok(html.includes(source), html)
})

test('快速管线对齐单元格只有一个 style，主题样式与对齐共存', () => {
  const { html } = renderCore(TABLE, { theme: 'default', publish: false })
  for (const tag of [...openingTags(html, 'th'), ...openingTags(html, 'td')]) {
    assert.equal((tag.match(/\sstyle=/g) || []).length, 1, tag)
  }
  const firstHeader = openingTags(html, 'th')[0]
  const lastBodyCell = openingTags(html, 'td').at(-1)
  assert.match(firstHeader, /background:/)
  assert.match(firstHeader, /padding: 10px 12px/)
  assert.match(firstHeader, /text-align:left/)
  assert.match(lastBodyCell, /padding: 10px 12px/)
  assert.match(lastBodyCell, /text-align:right/)
})

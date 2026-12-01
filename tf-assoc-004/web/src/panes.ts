// HTML-string builders for the static parts of a sub-objective (port of build.py).
import type { Breakdown, Sub } from './data'
import { esc } from './highlight'

const table = (headers: string[], rows: string[][], caption?: string) =>
  `<div class="tablewrap"><table>${caption ? `<caption>${caption}</caption>` : ''}<thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>` +
  `<tbody>${rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('')}</tbody></table></div>`

const breakdown = (bd: Breakdown) =>
  `<details class="bd" open><summary>What each part does: ${esc(bd.title)}</summary><dl class="terms bdl">` +
  bd.items.map(i => `<dt><code>${esc(i.part)}</code></dt><dd>${i.does}</dd>`).join('') + '</dl></details>'

const block = (title: string, body: string) => (body ? `<h3>${title}</h3>${body}` : '')

/** syntax html with each breakdown placed after the code block it explains */
export function examplesHtml(s: Sub): string {
  const bds = s.ext.breakdowns || []
  const parts = s.syntax.split('</pre>')
  let out = ''
  const used = new Set<number>()
  parts.slice(0, -1).forEach((p, i) => {
    out += p + '</pre>'
    bds.forEach((bd, j) => { if ((bd.block ?? -1) === i && !bd.code) { out += breakdown(bd); used.add(j) } })
  })
  out += parts[parts.length - 1]
  bds.forEach((bd, j) => {
    if (used.has(j)) return
    if (bd.code) out += `<pre><code class="lang-${bd.lang || 'hcl'}">${esc(bd.code)}</code></pre>`
    out += breakdown(bd)
  })
  return out
}

/** gaps note + commands table: rendered after the option tables */
export function examplesTailHtml(s: Sub): string {
  let out = ''
  const gaps = s.ext.gaps
  if (gaps) out += `<div class="callout warn"><b>Source gap:</b> ${esc(gaps)}</div>`
  if (s.commands.length) {
    out += block('Commands and flags', table(['Command / flag', 'What it does'], s.commands.map(c => [`<code>${esc(c.cmd)}</code>`, c.desc])))
  }
  return out
}

export function visualsHtml(s: Sub): string {
  let out = ''
  s.diagrams.forEach((dg, i) => {
    const ex = (s.ext.diagrams || []).find(d => d.index === i)
    let extra = ''
    if (ex?.legend) extra += `<p class="legend"><b>Legend:</b> ${ex.legend}</p>`
    if (ex?.steps) extra += '<ol class="steps">' + ex.steps.map(t => `<li>${t}</li>`).join('') + '</ol>'
    out += `<figure class="diagram">${dg.svg}<figcaption>${dg.caption}</figcaption></figure>` +
      (extra ? `<div class="howto"><h4>How to read this diagram</h4>${extra}</div>` : '')
  })
  s.tables.forEach(t => { out += table(t.headers, t.rows, t.caption) })
  return out
}

export const trapsHtml = (s: Sub) => (s.tips.length ? '<ul class="tips">' + s.tips.map(t => `<li>${t}</li>`).join('') + '</ul>' : '')

// Syntax highlighting + HTML enhancement for content strings (port of app.js).

export const esc = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string))

const HCL_KW = new Set('resource data variable output locals module provider terraform moved removed import check lifecycle backend cloud dynamic content for in if else endif endfor required_providers required_version provisioner connection precondition postcondition'.split(' '))
const HCL_LIT = new Set(['true', 'false', 'null'])

function hlHCL(t: string) {
  const re = /(\/\*[\s\S]*?\*\/|#[^\n]*|\/\/[^\n]*)|(<<-?\s*([A-Z_]+)[\s\S]*?\n\s*\3)|("(?:\\.|[^"\\\n])*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w-]*)(\s*\()?|(=>|==|!=|<=|>=|&&|\|\||[=?:])/g
  let out = '', last = 0, m: RegExpExecArray | null
  while ((m = re.exec(t))) {
    out += esc(t.slice(last, m.index)); last = re.lastIndex
    if (m[1]) out += `<span class="tk-c">${esc(m[1])}</span>`
    else if (m[2]) out += `<span class="tk-s">${esc(m[2])}</span>`
    else if (m[4]) out += `<span class="tk-s">${esc(m[4])}</span>`
    else if (m[5]) out += `<span class="tk-n">${m[5]}</span>`
    else if (m[6]) {
      const w = m[6]
      if (m[7]) out += `<span class="tk-f">${w}</span>${esc(m[7])}`
      else if (HCL_LIT.has(w)) out += `<span class="tk-n">${w}</span>`
      else if (HCL_KW.has(w)) out += `<span class="tk-k">${w}</span>`
      else if (/^\s*=[^=]/.test(t.slice(re.lastIndex, re.lastIndex + 3)) && !/\./.test(t.slice(Math.max(0, m.index - 1), m.index))) out += `<span class="tk-a">${w}</span>`
      else if (/^(var|local|each|count|self|path|terraform|module|data)$/.test(w) && t[re.lastIndex] === '.') out += `<span class="tk-v">${w}</span>`
      else out += esc(w)
    } else out += `<span class="tk-o">${esc(m[8])}</span>`
  }
  return out + esc(t.slice(last))
}

function hlSh(t: string) {
  return t.split('\n').map(line => {
    const m = line.match(/^(\s*(?:\$\s*)?)(.*?)(\s+#.*)?$/) as RegExpMatchArray
    if (/^\s*#/.test(line)) return `<span class="tk-c">${esc(line)}</span>`
    let body = esc(m[2])
    body = body.replace(/(&quot;|")([^"]*)(")|'[^']*'/g, x => `<span class="tk-s">${x}</span>`)
      .replace(/(^|\s)(--?[A-Za-z][\w-]*)/g, '$1<span class="tk-a">$2</span>')
      .replace(/\b(TF_[A-Z_]+|\$\{?[A-Za-z_]+\}?)/g, '<span class="tk-v">$1</span>')
      .replace(/^(terraform|export|git|aws|vault|curl|cat|echo|ls)\b/, '<span class="tk-k">$1</span>')
      .replace(/^(<span class="tk-k">terraform<\/span>)\s+([a-z][\w-]*)/, '$1 <span class="tk-b">$2</span>')
    return esc(m[1]) + body + (m[3] ? `<span class="tk-c">${esc(m[3])}</span>` : '')
  }).join('\n')
}

function hlOut(t: string) {
  return t.split('\n').map(l => {
    const e = esc(l)
    if (/^\s*[+](?!\+)/.test(l) || /^\s*#.*will be created/.test(l) || /^Apply complete|^Success/.test(l)) return `<span class="o-add">${e}</span>`
    if (/^\s*~/.test(l) || /^\s*#.*(updated in-place|replaced)/.test(l) || /^Warning/.test(l)) return `<span class="o-chg">${e}</span>`
    if (/^\s*-(?!-)/.test(l) || /^\s*#.*destroyed/.test(l) || /^Error/.test(l)) return `<span class="o-del">${e}</span>`
    if (/^Plan:|^Destroy complete/.test(l)) return `<b>${e}</b>`
    return e
  }).join('\n')
}

const cache = new Map<string, string>()

/** highlight code blocks, add copy buttons, wrap tables for horizontal scroll */
export function enhance(html: string): string {
  if (!/<pre|<table/.test(html)) return html
  const hit = cache.get(html)
  if (hit !== undefined) return hit
  const doc = new DOMParser().parseFromString(`<body>${html}`, 'text/html')
  const body = doc.body
  body.querySelectorAll('table').forEach(t => {
    const p = t.parentElement as HTMLElement
    if (!p.classList.contains('tablewrap')) {
      const w = doc.createElement('div'); w.className = 'tablewrap'
      p.insertBefore(w, t); w.appendChild(t)
    }
    const cols = t.rows[0] ? t.rows[0].cells.length : 2
    t.style.setProperty('--tw', Math.max(480, cols * 200) + 'px')
  })
  body.querySelectorAll('pre code').forEach(c => {
    const raw = c.textContent || '', cls = c.className
    if (/lang-hcl|lang-tf/.test(cls)) c.innerHTML = hlHCL(raw)
    else if (/lang-sh|lang-bash|lang-shell/.test(cls)) c.innerHTML = hlSh(raw)
    else if (/lang-out/.test(cls)) c.innerHTML = hlOut(raw)
    const pre = c.parentElement as HTMLElement
    const w = doc.createElement('div'); w.className = 'codewrap'
    pre.parentElement!.insertBefore(w, pre); w.appendChild(pre)
    const b = doc.createElement('button')
    b.className = 'copy'; b.type = 'button'; b.textContent = 'Copy'
    b.setAttribute('aria-label', 'Copy code to clipboard')
    w.appendChild(b)
  })
  const out = body.innerHTML
  cache.set(html, out)
  return out
}

/** handles clicks on .copy buttons rendered by enhance() */
export async function copyFromClick(e: { target: EventTarget | null }) {
  const b = (e.target as HTMLElement).closest?.('button.copy') as HTMLButtonElement | null
  if (!b) return
  const code = b.parentElement?.querySelector('code')
  const txt = code?.textContent || ''
  try { await navigator.clipboard.writeText(txt) } catch {
    const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select()
    try { document.execCommand('copy') } catch { /* ignore */ }
    ta.remove()
  }
  b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy' }, 1200)
}

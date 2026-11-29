#!/usr/bin/env python3
"""Combine content/*.json + template/css/js into one offline HTML file."""
import glob, html, json, os, re

D = os.path.dirname(os.path.abspath(__file__))
esc = html.escape
rd = lambda p: open(os.path.join(D, p), encoding='utf-8').read()

objs = [json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(D, 'content/0[1-8]-*.json')))]
objs.sort(key=lambda o: o['objective'])
ref = json.load(open(os.path.join(D, 'content/09-reference.json'), encoding='utf-8'))
L = 'ABCDEFGH'
EXT = {}
for _f in sorted(glob.glob(os.path.join(D, 'content/ext/*.json'))):
    for _k, _v in json.load(open(_f, encoding='utf-8')).get('subs', {}).items():
        EXT[_k] = _v


def breakdown_html(bd):
    items = ''.join(f'<dt><code>{esc(i["part"])}</code></dt><dd>{i["does"]}</dd>' for i in bd['items'])
    return f'<details class="bd" open><summary>What each part does: {esc(bd["title"])}</summary><dl class="terms bdl">{items}</dl></details>'


def examples_html(syntax, x):
    """interleave breakdowns after the code block they explain; append the rest"""
    bds = x.get('breakdowns', [])
    parts = syntax.split('</pre>')
    out, used = '', set()
    for i, p in enumerate(parts[:-1]):
        out += p + '</pre>'
        for j, bd in enumerate(bds):
            if bd.get('block', -1) == i and not bd.get('code'):
                out += breakdown_html(bd)
                used.add(j)
    out += parts[-1]
    for j, bd in enumerate(bds):
        if j in used:
            continue
        if bd.get('code'):
            out += f'<pre><code class="lang-{bd.get("lang", "hcl")}">{esc(bd["code"])}</code></pre>'
        out += breakdown_html(bd)
    opts = ''
    for o in x.get('options', []):
        th = ''.join(f'<th>{h}</th>' for h in o['headers'])
        tr = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in o['rows'])
        opts += (f'<div class="optblock"><h4>{o["title"]}</h4><input class="optfilter" type="search" placeholder="Filter these options" aria-label="Filter {esc(o["title"])}">'
                 f'<div class="tablewrap"><table class="optt"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div></div>')
    if opts:
        out += '<h3>All options</h3>' + opts
    if x.get('gaps'):
        out += f'<div class="callout warn"><b>Source gap:</b> {esc(x["gaps"])}</div>'
    return out


def diagram_html(dg, idx, x):
    ex = next((d for d in x.get('diagrams', []) if d.get('index') == idx), None)
    extra = ''
    if ex:
        if ex.get('legend'):
            extra += f'<p class="legend"><b>Legend:</b> {ex["legend"]}</p>'
        if ex.get('steps'):
            extra += '<ol class="steps">' + ''.join(f'<li>{s}</li>' for s in ex['steps']) + '</ol>'
    return f'<figure class="diagram">{uniq_svg(dg["svg"])}<figcaption>{dg["caption"]}</figcaption></figure>' + (f'<div class="howto"><h4>How to read this diagram</h4>{extra}</div>' if extra else '')




_svg_n = [0]


def uniq_svg(svg):
    """prefix every id inside one inline svg so markers/defs don't collide across diagrams"""
    _svg_n[0] += 1
    pre = f'd{_svg_n[0]}-'
    ids = set(re.findall(r'\bid="([^"]+)"', svg))
    for i in ids:
        svg = svg.replace(f'id="{i}"', f'id="{pre}{i}"').replace(f'url(#{i})', f'url(#{pre}{i})').replace(f'href="#{i}"', f'href="#{pre}{i}"')
    return svg


def block(title, body):
    return f'<h3>{title}</h3>{body}' if body else ''


def pane(key, label, body, count=None):
    return (key, label, body, count)


def sub_html(s, n):
    sid = s['id']
    docs = ''.join(f'<li><a href="{esc(d["url"])}" target="_blank" rel="noopener">{esc(d["title"])}</a></li>' for d in s.get('docs', []))
    track = f'''<div class="track" data-sub="{sid}"><label><input type="checkbox" class="studied"> Studied</label>
<fieldset class="conf"><legend>Confidence</legend>
<label class="r"><input type="radio" name="c-{sid}" value="r"><span>Weak</span></label>
<label class="a"><input type="radio" name="c-{sid}" value="a"><span>Shaky</span></label>
<label class="g"><input type="radio" name="c-{sid}" value="g"><span>Solid</span></label></fieldset>
<button class="btn clr" type="button">Clear rating</button></div>'''
    learn = s.get('concept', '')
    if s.get('terms'):
        learn += block('Key terms', '<dl class="terms">' + ''.join(f'<dt>{esc(t["term"])}</dt><dd>{t["def"]}</dd>' for t in s['terms']) + '</dl>')
    learn += block('Official documentation', f'<ul class="docs">{docs}</ul>')
    if s.get('gaps'):
        learn += f'<div class="callout warn"><b>Source gap:</b> {esc(s["gaps"])}</div>'
    x = EXT.get(sid, {})
    ex = examples_html(s.get('syntax', ''), x)
    if s.get('commands'):
        rows = ''.join(f'<tr><td><code>{esc(c["cmd"])}</code></td><td>{c["desc"]}</td></tr>' for c in s['commands'])
        ex += block('Commands and flags', f'<div class="tablewrap"><table><thead><tr><th>Command / flag</th><th>What it does</th></tr></thead><tbody>{rows}</tbody></table></div>')
    vis = ''
    for di, dg in enumerate(s.get('diagrams', [])):
        vis += diagram_html(dg, di, x)
    for t in s.get('tables', []):
        th = ''.join(f'<th>{h}</th>' for h in t['headers'])
        tr = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in t['rows'])
        vis += f'<div class="tablewrap"><table><caption>{t["caption"]}</caption><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>'
    traps = '<ul class="tips">' + ''.join(f'<li>{t}</li>' for t in s.get('tips', [])) + '</ul>' if s.get('tips') else ''
    nq, nc = len(s.get('questions', [])), len(s.get('flashcards', []))
    panes = [pane('learn', 'Learn', learn), pane('ex', 'Examples', ex, len(x.get('breakdowns', [])) + len(x.get('options', [])) or None), pane('vis', 'Visuals', vis, len(s.get('diagrams', [])) + len(s.get('tables', []))),
             pane('traps', 'Traps', traps, len(s.get('tips', []))),
             pane('quiz', 'Quiz', f'<div class="qpane" data-sub="{sid}"></div>' if nq else '', nq),
             pane('cards', 'Cards', f'<div class="cpane" data-sub="{sid}"></div>' if nc else '', nc)]
    panes = [p for p in panes if p[2].strip()]
    tabs = ''.join(f'<button role="tab" id="t-{sid}-{k}" aria-controls="p-{sid}-{k}" aria-selected="{"true" if i == 0 else "false"}" data-tab="{k}" tabindex="{0 if i == 0 else -1}">{lab}{f" <i>{c}</i>" if c else ""}</button>' for i, (k, lab, body, c) in enumerate(panes))
    bodies = ''.join(f'<div class="pane{" on" if i == 0 else ""}" role="tabpanel" id="p-{sid}-{k}" aria-labelledby="t-{sid}-{k}" data-pane="{k}">{body}</div>' for i, (k, lab, body, c) in enumerate(panes))
    new = '<span class="new">NEW IN 004</span>' if s.get('new') else ''
    return (f'<article class="sub" id="s-{sid}"><header class="subhead"><button type="button" class="fold" aria-expanded="true"><span class="sid">{sid}</span><span class="tt">{esc(s["title"])}</span>{new}'
            f'<span class="sdot dot" aria-hidden="true"></span><span class="stick" aria-label="studied"></span></button></header>'
            f'<div class="body">{track}<div class="tablist" role="tablist" aria-label="Sections of {sid}">{tabs}</div>{bodies}'
            f'<div class="subnav"><button class="btn" data-go="prev">&larr; Previous</button><button class="btn" data-go="map">Map</button><button class="btn primary" data-go="next">Next &rarr;</button></div></div></article>')


main, side, prog = [], [], []
subs, questions, cards = [], [], []
objmeta = []
for o in objs:
    n = o['objective']
    objmeta.append({'n': n, 'title': o['title']})
    main.append(f'<h2 class="objhead" id="o-{n}"><span>{n}</span>{esc(o["title"])}</h2>')
    lis = []
    for s in o['subs']:
        sid = s['id']
        main.append(sub_html(s, n))
        subs.append({'id': sid, 'obj': n, 'title': s['title'], 'new': bool(s.get('new'))})
        newb = ' <span class="new" style="font-size:9px;padding:1px 5px">NEW</span>' if s.get('new') else ''
        lis.append(f'<li><a href="#s-{sid}" data-sub="{sid}"><span class="sid">{sid}</span><span>{esc(s["title"])}{newb}</span><span class="dot" aria-hidden="true"></span></a></li>')
        for i, q in enumerate(s.get('questions', []), 1):
            questions.append({'id': f'{sid}-{i}', 'sub': sid, 'obj': n, **{k: q[k] for k in ('type', 'q', 'options', 'answer', 'explain')}})
        for i, c in enumerate(s.get('flashcards', []), 1):
            cards.append({'id': f'{sid}-c{i}', 'sub': sid, 'obj': n, 'front': c['front'], 'back': c['back']})
    side.append(f'<details data-obj="{n}" open><summary><span>{n}. {esc(o["title"])}</span><span class="cnt">0/{len(o["subs"])}</span></summary><ul>{"".join(lis)}</ul></details>')
    tiles = ''.join(f'<a class="tile" href="#s-{s["id"]}" data-sub="{s["id"]}" title="{esc(s["title"])}"><b>{s["id"]}</b><span>{esc(s["title"])}</span>{"<em>NEW</em>" if s.get("new") else ""}<small></small></a>' for s in o['subs'])
    prog.append(f'<section class="ocard" id="op-{n}"><h3><span>{n}</span>{esc(o["title"])}<small>0/{len(o["subs"])}</small></h3><div class="pbar"><i></i></div><div class="tiles">{tiles}</div></section>')

refl = []
main.append('<h2 class="objhead" id="o-ref"><span>＋</span>Reference</h2>')
for sec in ref['sections']:
    main.append(f'<article class="sub ref" id="{sec["id"]}"><header class="subhead"><button type="button" class="fold" aria-expanded="true"><span class="tt">{esc(sec["title"])}</span></button></header><div class="body"><div class="pane on">{sec["html"]}</div><div class="subnav"><button class="btn" data-go="prev">&larr; Previous</button><button class="btn" data-go="map">Map</button><button class="btn primary" data-go="next">Next &rarr;</button></div></div></article>')
    refl.append(f'<li><a href="#{sec["id"]}"><span class="sid">·</span><span>{esc(sec["title"])}</span></a></li>')
for i, c in enumerate(ref.get('flashcards', []), 1):
    cards.append({'id': f'ref-c{i}', 'sub': 'ref', 'obj': 0, 'front': c['front'], 'back': c['back']})
side.append(f'<details open><summary><span>Reference</span></summary><ul>{"".join(refl)}</ul></details>')
side.append('<h5>Keys: / search · K known · U learning</h5>')

data = {'objs': objmeta, 'subs': subs, 'questions': questions, 'cards': cards}
page = rd('template.html')
for k, v in {'CSS': rd('style.css'), 'JS': rd('app.js'), 'SIDEBAR': ''.join(side), 'MAIN': ''.join(main), 'OBJPROG': ''.join(prog), 'N': str(len(subs)),
             'DATA': json.dumps(data, ensure_ascii=False).replace('</', '<\\/')}.items():
    page = page.replace('{{' + k + '}}', v)
open(os.path.join(D, 'terraform-associate-004-notes.html'), 'w', encoding='utf-8').write(page)
print(f'built: {len(subs)} subs, {len(questions)} questions, {len(cards)} cards, {len(page)//1024} KB')

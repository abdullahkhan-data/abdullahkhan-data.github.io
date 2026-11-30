"""Static build for the portfolio (stdlib only, idempotent).

Run from anywhere:
    uv run --python 3.12 tools/build.py          # regenerate pages, data, sitemap, llms.txt
    uv run --python 3.12 tools/build.py --pdf    # also re-print the capability statement PDF (needs Microsoft Edge)

Sources of truth:
    data/cases.json        case studies (homepage cards, modal data, /work/ pages, llms-full.txt)
    data/diagrams/<id>.svg architecture diagrams (inlined into index.html <template>s and work pages)
    data/projects.json     open source & demos (flip "live" to true when a repo/demo is public)
    data/faq.json          engagement FAQ (HTML + FAQPage JSON-LD)

Generated (do not edit by hand):
    assets/cases.js, work/index.html, work/<id>/index.html, sitemap.xml, llms.txt, llms-full.txt,
    and the regions of index.html between <!-- BUILD:name --> and <!-- /BUILD:name --> markers.
"""
from __future__ import annotations

import html
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://abdullahkhan-data.github.io/"
UPDATED = "2026-11-30"  # bump when content changes; kept fixed so builds are reproducible
CAP_PDF = "Abdullah_Khan_Capability_Statement.pdf"
CV_PDF = "Abdullah_Khan_AI_Engineer_CV.pdf"
CAT_NAMES = {"platform": "LLM platform", "agents": "Agents & RAG", "multimodal": "Multimodal", "data": "Data & ML"}

e = lambda s: html.escape(str(s), quote=True)  # noqa: E731


def load(name: str):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


def write(rel: str, text: str) -> None:
    p = ROOT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    old = p.read_text(encoding="utf-8") if p.exists() else None
    if old != text:
        p.write_text(text, encoding="utf-8", newline="\n")
        print("  wrote", rel)


def jsonld(obj) -> str:
    s = json.dumps(obj, ensure_ascii=False, indent=2)
    json.loads(s)  # sanity
    return '<script type="application/ld+json">\n' + s.replace("</", "<\\/") + "\n</script>"


def diagram(cid: str) -> str:
    p = ROOT / "data" / "diagrams" / f"{cid}.svg"
    return p.read_text(encoding="utf-8").strip() if p.exists() else ""


ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>'
MARKER_DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="d-arrow"/></marker></defs></svg>'


def card(c: dict, i: int, n: int, href: str, reveal: bool) -> str:
    cls = "wcard" + (" reveal" if reveal else "") + (" big" if c.get("big") else "") + (" wide" if c.get("wide") else "")
    cats = " · ".join(CAT_NAMES[k] for k in c["cat"])
    tags = "".join(f'<span class="tag">{e(s)}</span>' for s in c["stack"][:4])
    return (
        f'<a class="{cls}" href="{href}" data-id="{e(c["id"])}" data-cat="{e(" ".join(c["cat"]))}">\n'
        f'  <div class="wtop"><span>{i + 1:02d} / {n:02d}</span><span>{e(cats)}</span></div>\n'
        f'  <div class="wclient">{e(c["client"])}</div>\n'
        f'  <h3>{e(c["title"])}</h3>\n'
        f'  <p>{e(c["summary"])}</p>\n'
        f'  <div class="tags">{tags}</div>\n'
        f'  <div class="wmetric"><div><b>{e(c["metric"][0])}</b><span>{e(c["metric"][1])}</span></div><span class="wopen">{ARROW}</span></div>\n'
        f"</a>"
    )


# --------------------------------------------------------------------------- shared page chrome
def head(title: str, desc: str, path: str, base: str, extra: str = "") -> str:
    url = SITE + path
    return f"""<!doctype html>
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="author" content="Abdullah Khan">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#08090b">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Abdullah Khan · AI Engineer">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{SITE}og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{base}favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{base}assets/style.css">
<script>
  document.documentElement.classList.remove('no-js');
  try {{ var t = localStorage.getItem('theme'); if (t) document.documentElement.dataset.theme = t; }} catch (e) {{}}
</script>
{extra}
</head>
<body class="subpage">
<a class="skip" href="#main">Skip to content</a>
{MARKER_DEFS}
<header class="nav scrolled" id="nav">
  <div class="wrap">
    <a href="{base}" class="brand" aria-label="Abdullah Khan, home"><span class="mark" aria-hidden="true">AK</span><span>Abdullah Khan</span></a>
    <nav class="nav-links" aria-label="Site">
      <a href="{base}work/">Case studies</a><a href="{base}#engage">Work with me</a><a href="{base}#labs">Open source</a><a href="{base}#faq">FAQ</a><a href="{base}#contact">Contact</a>
    </nav>
    <div class="nav-actions">
      <a class="kbd-btn" href="{base}#contact">Available immediately</a>
      <button class="icon-btn" id="themeBtn" aria-label="Toggle light or dark theme">
        <svg class="moon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
        <svg class="sun" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      </button>
    </div>
  </div>
</header>
"""


def foot(base: str) -> str:
    return f"""
<footer>
  <div class="wrap">
    <span>© 2026 Abdullah Khan · Diagrams are simplified drawings; no client data is shown.</span>
    <span class="foot-links"><a href="{base}work/">Case studies</a><a href="{base}{CAP_PDF}">Capability statement</a><a href="{base}{CV_PDF}">CV</a><a href="{base}">Home</a></span>
  </div>
</footer>
<script src="{base}assets/page.js" defer></script>
</body>
</html>
"""


def cta(base: str) -> str:
    return f"""
<section class="cta-band" aria-labelledby="ctaH">
  <div class="wrap">
    <div class="cta-box">
      <div><div class="eyebrow">Available immediately</div><h2 id="ctaH">Working on something <em>similar?</em></h2>
      <p>Tell me the problem and I'll tell you honestly whether AI is the right answer. I reply within one business day.</p></div>
      <div class="ctas">
        <a class="btn primary" href="{base}#contact">Start a conversation</a>
        <a class="btn" href="{base}{CAP_PDF}">Capability statement (PDF)</a>
      </div>
    </div>
  </div>
</section>
"""


PERSON_REF = {"@type": "Person", "name": "Abdullah Khan", "url": SITE}


# --------------------------------------------------------------------------- pages
def case_page(c: dict, i: int, cases: list) -> str:
    n = len(cases)
    base = "../../"
    path = f"work/{c['id']}/"
    title = f"{c['title']} · Case study · Abdullah Khan"
    desc = c["summary"]
    prev_c, next_c = cases[(i - 1) % n], cases[(i + 1) % n]
    ld = [
        {
            "@context": "https://schema.org",
            "@type": "Article",
            "headline": c["title"],
            "description": desc,
            "url": SITE + path,
            "image": SITE + "og.png",
            "dateModified": UPDATED,
            "author": PERSON_REF,
            "keywords": ", ".join(c["stack"]),
            "isPartOf": {"@type": "CollectionPage", "name": "Case studies", "url": SITE + "work/"},
        },
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE},
                {"@type": "ListItem", "position": 2, "name": "Case studies", "item": SITE + "work/"},
                {"@type": "ListItem", "position": 3, "name": c["title"], "item": SITE + path},
            ],
        },
    ]
    li = lambda items: "<ul>" + "".join(f"<li>{e(x)}</li>" for x in items) + "</ul>"  # noqa: E731
    results = "".join(f'<div class="result"><b>{e(r[0])}</b><span>{e(r[1])}</span></div>' for r in c["results"])
    impact_notes = ""
    if c.get("measured"):
        impact_notes += f'<p class="note"><strong>How it was measured:</strong> {e(c["measured"])}</p>'
    if c.get("note"):
        impact_notes += f'<p class="note">{e(c["note"])}</p>'
    constraints = f"<h2 class=\"cs-h\">Constraints</h2>{li(c['constraints'])}" if c.get("constraints") else ""
    svg = diagram(c["id"])
    fig = (
        f'<h2 class="cs-h">Architecture</h2><figure class="diagram"><div class="diagram-head"><span>Architecture</span><span>simplified · no client data</span></div>{svg}</figure>'
        if svg else ""
    )
    tags = "".join(f'<span class="tag">{e(s)}</span>' for s in c["stack"])
    cats = " · ".join(CAT_NAMES[k] for k in c["cat"])
    return (
        head(title, desc, path, base, "\n".join(jsonld(x) for x in ld))
        + f"""<main id="main" class="page">
<div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="{base}">Home</a><span aria-hidden="true">/</span><a href="../">Case studies</a><span aria-hidden="true">/</span><span aria-current="page">{e(c['title'])}</span></nav>
  <header class="page-hero">
    <div class="eyebrow">Case study {i + 1:02d} / {n:02d} · {e(cats)}</div>
    <h1>{e(c['title'])}</h1>
    <p class="page-client">{e(c['client'])}</p>
    <p class="sum">{e(c['summary'])}</p>
    <div class="results hero-results">{results}</div>
  </header>
  <article class="cs-page">
    <h2 class="cs-h">Problem</h2><p>{e(c['context'])}</p>
    {constraints}
    <h2 class="cs-h">Approach</h2>{li(c['approach'])}
    {fig}
    <h2 class="cs-h">Impact</h2><div class="results">{results}</div>{impact_notes}
    <h2 class="cs-h">My role</h2><p>{e(c['role'])}</p>
    <h2 class="cs-h">Stack</h2><div class="tags">{tags}</div>
  </article>
  <nav class="case-nav" aria-label="More case studies">
    <a href="../{prev_c['id']}/"><small>← Previous</small><span>{e(prev_c['title'])}</span></a>
    <a href="../{next_c['id']}/" class="next"><small>Next →</small><span>{e(next_c['title'])}</span></a>
  </nav>
</div>
{cta(base)}
</main>"""
        + foot(base)
    )


def work_index(cases: list) -> str:
    base = "../"
    n = len(cases)
    cards = "\n".join(card(c, i, n, f"{c['id']}/", False) for i, c in enumerate(cases))
    ld = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "Case studies · Abdullah Khan",
        "url": SITE + "work/",
        "dateModified": UPDATED,
        "author": PERSON_REF,
        "hasPart": [{"@type": "Article", "headline": c["title"], "url": f"{SITE}work/{c['id']}/"} for c in cases],
    }
    desc = "Case studies by Abdullah Khan: self-hosted LLM platforms, Arabic RAG and agents, multimodal GenAI, document intelligence and customer analytics, each with problem, constraints, approach, architecture, impact and role."
    return (
        head("Case studies · Abdullah Khan · AI Engineer", desc, "work/", base, jsonld(ld))
        + f"""<main id="main" class="page">
<div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="{base}">Home</a><span aria-hidden="true">/</span><span aria-current="page">Case studies</span></nav>
  <header class="page-hero">
    <div class="eyebrow">Selected work</div>
    <h1>Case studies, <em>with the numbers.</em></h1>
    <p class="sum">Client systems are confidential, so some clients are anonymized and every diagram is my own simplified drawing. Each case covers the problem, constraints, approach, architecture, impact and my role.</p>
  </header>
  <div class="work-grid">
{cards}
  </div>
</div>
{cta(base)}
</main>"""
        + foot(base)
    )


# --------------------------------------------------------------------------- index.html regions
def replace_region(src: str, name: str, body: str) -> str:
    pat = re.compile(rf"(<!-- BUILD:{name} -->)(.*?)(<!-- /BUILD:{name} -->)", re.S)
    if not pat.search(src):
        sys.exit(f"index.html is missing the BUILD:{name} markers")
    return pat.sub(lambda m: m.group(1) + "\n" + body + "\n" + m.group(3), src, count=1)


def projects_html(projects: list) -> str:
    out = []
    for p in projects:
        live = p.get("live")
        tags = "".join(f'<span class="tag">{e(t)}</span>' for t in p.get("tags", []))
        status = '<span class="status live-s">Public</span>' if live else '<span class="status wip">In progress</span>'
        links = ""
        if live:
            if p.get("repo"):
                links += f'<a class="btn sm" href="{e(p["repo"])}" target="_blank" rel="noopener">{e(p.get("repoLabel", "Code on GitHub"))}</a>'
            if p.get("demo"):
                links += f'<a class="btn sm" href="{e(p["demo"])}" target="_blank" rel="noopener">{e(p.get("demoLabel", "Demo"))}</a>'
        else:
            links = '<span class="muted-s">Repository and demo will be linked here at release.</span>'
        cls = "proj reveal" + (" flagship" if p.get("flagship") else "")
        out.append(
            f'<article class="{cls}" data-live="{str(bool(live)).lower()}">\n'
            f'  <div class="proj-top"><span class="proj-kind">{"Flagship" if p.get("flagship") else "Project"}</span>{status}</div>\n'
            f'  <h3>{e(p["title"])}</h3>\n  <p class="proj-tag">{e(p["tagline"])}</p>\n  <p>{e(p["summary"])}</p>\n'
            f'  <div class="tags">{tags}</div>\n  <div class="proj-links">{links}</div>\n</article>'
        )
    return "\n".join(out)


def faq_html(faq: list) -> str:
    return "\n".join(
        f'<details class="qa reveal"><summary>{e(f["q"])}</summary><p>{e(f["a"])}</p></details>' for f in faq
    )


def faq_ld(faq: list) -> str:
    return jsonld({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [{"@type": "Question", "name": f["q"], "acceptedAnswer": {"@type": "Answer", "text": f["a"]}} for f in faq],
    })


# --------------------------------------------------------------------------- llms.txt / sitemap
def llms_txt(cases: list, projects: list) -> str:
    lines = [
        "# Abdullah Khan",
        "",
        "> AI engineer and consultant based in Riyadh. Builds self-hosted LLM platforms, guarded Arabic RAG and AI agents, and multimodal GenAI, taken from prototype to production, usually on-site with government, sovereign-investment and financial-services teams. Available immediately; works Saudi evenings for full US overlap.",
        "",
        "About 6 years of experience. Led AI engineering on a 400+ user national AI program for the Saudi Ministry of Commerce (via Infosys Consulting). Most recently a data scientist via StatusNeo on a McKinsey & Company engagement. Some clients are anonymized for confidentiality. Rates are not published.",
        "",
        "## Case studies",
        "",
    ]
    lines += [f"- [{c['title']}]({SITE}work/{c['id']}/): {c['summary']}" for c in cases]
    lines += [
        "",
        "## Engagement",
        "",
        f"- [Work with me]({SITE}#engage): embedded on a consulting or client team; fixed-scope build or PoC to production; architecture and LLM-platform review; advisory.",
        f"- [FAQ]({SITE}#faq): availability, time zones, NDA, on-site vs remote, data residency, measuring success.",
        f"- [Capability statement (PDF)]({SITE}{CAP_PDF})",
        f"- [CV (PDF)]({SITE}{CV_PDF})",
        "",
        "## Open source",
        "",
    ]
    lines += [f"- [{p['title']}]({p['repo']}): {p['tagline']}" for p in projects if p.get("live")]
    lines += [
        "",
        "## Contact",
        "",
        f"- [Contact section and project brief form]({SITE}#contact)",
        "- [LinkedIn](https://www.linkedin.com/in/ak901d)",
        "- [GitHub](https://github.com/abdullahkhan-data)",
        f"- [vCard]({SITE}abdullah-khan.vcf)",
        "",
        "## Optional",
        "",
        f"- [Full case-study text]({SITE}llms-full.txt)",
        "",
    ]
    return "\n".join(lines)


def llms_full(cases: list) -> str:
    out = [
        "# Abdullah Khan · case studies (full text)",
        "",
        "> AI engineer and consultant, Riyadh. Available immediately. Some clients are anonymized; diagrams on the site are simplified drawings with no client data.",
        "",
    ]
    for c in cases:
        out += [f"## {c['title']}", "", f"URL: {SITE}work/{c['id']}/", f"Client: {c['client']}", "", c["summary"], "", "### Problem", "", c["context"], ""]
        if c.get("constraints"):
            out += ["### Constraints", ""] + [f"- {x}" for x in c["constraints"]] + [""]
        out += ["### Approach", ""] + [f"- {x}" for x in c["approach"]] + [""]
        out += ["### Impact", ""] + [f"- {r[0]}: {r[1]}" for r in c["results"]] + [""]
        if c.get("measured"):
            out += [f"How it was measured: {c['measured']}", ""]
        if c.get("note"):
            out += [c["note"], ""]
        out += ["### My role", "", c["role"], "", "### Stack", "", ", ".join(c["stack"]), ""]
    return "\n".join(out)


def sitemap(cases: list) -> str:
    urls = [SITE, SITE + "work/"] + [f"{SITE}work/{c['id']}/" for c in cases]
    body = "\n".join(f"  <url><loc>{u}</loc><lastmod>{UPDATED}</lastmod></url>" for u in urls)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{body}\n</urlset>\n'


# --------------------------------------------------------------------------- capability PDF
def print_pdf() -> None:
    edge = next((p for p in [
        shutil.which("msedge"),
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ] if p and Path(p).exists()), None)
    if not edge:
        sys.exit("Microsoft Edge not found; cannot print the capability statement.")
    src = (ROOT / "tools" / "capability.html").as_uri()
    out = ROOT / CAP_PDF
    subprocess.run([edge, "--headless", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=4000",
                    f"--print-to-pdf={out}", src], check=True, capture_output=True, timeout=120)
    print("  printed", CAP_PDF)


# --------------------------------------------------------------------------- main
def main() -> None:
    cases = load("cases.json")["cases"]
    projects = load("projects.json")["projects"]
    faq = load("faq.json")["faq"]
    ids = [c["id"] for c in cases]
    assert len(ids) == len(set(ids)), "duplicate case ids"
    for c in cases:
        for k in ("id", "cat", "client", "title", "summary", "metric", "context", "approach", "results", "role", "stack"):
            assert k in c, f"case {c.get('id')} missing {k}"

    write("assets/cases.js", "/* GENERATED by tools/build.py from data/cases.json. Do not edit. */\nwindow.CASES = "
          + json.dumps(cases, ensure_ascii=False, indent=1) + ";\n")

    idx = (ROOT / "index.html").read_text(encoding="utf-8")
    n = len(cases)
    idx = replace_region(idx, "cards", "\n".join(card(c, i, n, f"work/{c['id']}/", True) for i, c in enumerate(cases)))
    idx = replace_region(idx, "diagrams", "\n".join(f'<template id="dg-{c["id"]}">\n{diagram(c["id"])}\n</template>' for c in cases if diagram(c["id"])))
    idx = replace_region(idx, "projects", projects_html(projects))
    idx = replace_region(idx, "faq", faq_html(faq))
    idx = replace_region(idx, "faq-jsonld", faq_ld(faq))
    write("index.html", idx)

    write("work/index.html", work_index(cases))
    for i, c in enumerate(cases):
        write(f"work/{c['id']}/index.html", case_page(c, i, cases))
    write("sitemap.xml", sitemap(cases))
    write("llms.txt", llms_txt(cases, projects))
    write("llms-full.txt", llms_full(cases))

    # validate every JSON-LD block in generated HTML
    for p in [ROOT / "index.html", ROOT / "work" / "index.html"] + [ROOT / "work" / c["id"] / "index.html" for c in cases]:
        for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', p.read_text(encoding="utf-8"), re.S):
            json.loads(block)

    if "--pdf" in sys.argv:
        print_pdf()
    print("build ok:", n, "case pages")


if __name__ == "__main__":
    main()

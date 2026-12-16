#!/usr/bin/env python3
"""Builds assets/data.js from the files in content/.

    python3 build.py           build the site data
    python3 build.py --check   only check the lesson files, don't write anything

Lesson files live in content/lessons/<module>/ and end in .md.
See content/lessons/LESSON-FORMAT.md for how to write one.
"""
import hashlib
import html
import json
import random
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CONTENT = ROOT / "content"
LESSONS_DIR = CONTENT / "lessons"
OUT = ROOT / "assets" / "data.js"
APP_JS = ROOT / "assets" / "app.js"
INDEX = ROOT / "index.html"

REQUIRED = ["id", "title", "day", "order", "module", "covers", "level", "added", "minutes", "summary"]
LEVELS = {"Beginner", "Intermediate", "Advanced"}
BOXES = {
    "example": "Worked example",
    "tip": "Tip",
    "note": "Note",
    "mistake": "Common mistakes",
    "exercise": "Try it yourself",
    "formula": "Formula",
    "takeaways": "Key takeaways",
    "think": "Think about it",
    "warning": "Be careful",
}
WIDGETS = {"diagram", "calc"}

UL = re.compile(r"^\s*-\s+(.*)$")
OL = re.compile(r"^\s*\d+[.)]\s+(.*)$")


class LessonError(Exception):
    pass


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def inline(text):
    text = html.escape(text, quote=False)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", text)
    text = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", r'<a href="\2" target="_blank" rel="noopener">\1</a>', text)
    text = re.sub(r"\[([^\]]+)\]\((#/[^)\s]*)\)", r'<a href="\2">\1</a>', text)
    return text


def is_block_start(line):
    s = line.strip()
    return (not s or s.startswith("#") or s.startswith(":::") or s.startswith("|")
            or s.startswith(">") or bool(UL.match(line)) or bool(OL.match(line)))


def table(rows):
    cells = [[c.strip() for c in r.strip().strip("|").split("|")] for r in rows]
    if len(cells) < 2 or not all(re.fullmatch(r":?-{3,}:?", c) for c in cells[1]):
        raise LessonError("a table needs a header row and a |---| row under it")
    head = "".join(f"<th>{inline(c)}</th>" for c in cells[0])
    body = "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in cells[2:])
    return f'<div class="table-wrap"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>'


def parse_quiz(lines):
    questions, cur = [], None
    for raw in lines:
        s = raw.strip()
        if not s:
            continue
        tag, text = s[0], s[1:].strip()
        if tag == "?":
            cur = {"q": inline(text), "options": [], "answer": None, "why": ""}
            questions.append(cur)
        elif cur is None:
            raise LessonError("a quiz must start with a '?' question line")
        elif tag in "-+":
            if tag == "+":
                if cur["answer"] is not None:
                    raise LessonError(f"two right answers marked near: {text}")
                cur["answer"] = len(cur["options"])
            cur["options"].append(inline(text))
        elif tag == "=":
            cur["why"] = inline(text)
        else:
            raise LessonError(f"quiz lines must start with ?, -, + or = : {s}")
    for q in questions:
        if q["answer"] is None:
            raise LessonError(f"no right answer (+) marked for: {q['q']}")
        if len(q["options"]) < 2:
            raise LessonError(f"a question needs at least two options: {q['q']}")
    # mix up the option order (same order every build) so the right answer isn't always in one spot
    for q in questions:
        rng = random.Random(hashlib.sha1(q["q"].encode("utf-8")).hexdigest())
        order = list(range(len(q["options"])))
        rng.shuffle(order)
        q["options"] = [q["options"][k] for k in order]
        q["answer"] = order.index(q["answer"])
    if not 5 <= len(questions) <= 10:
        raise LessonError(f"the quiz has {len(questions)} questions, keep it between 5 and 10")
    return questions


def parse_terms(lines):
    terms = []
    for raw in lines:
        s = raw.strip()
        if not s:
            continue
        if "::" not in s:
            raise LessonError(f"term lines look like 'Term :: meaning': {s}")
        term, meaning = (x.strip() for x in s.split("::", 1))
        terms.append((term, meaning))
    return terms


def render(lines, ctx, depth=0):
    out, i, n = [], 0, len(lines)
    while i < n:
        line = lines[i]
        s = line.strip()
        if not s:
            i += 1
            continue
        if s.startswith(":::"):
            kind, _, rest = s[3:].strip().partition(" ")
            kind, rest = kind.lower(), rest.strip()
            if kind in WIDGETS:
                if not rest:
                    raise LessonError(f"'::: {kind}' needs a name after it")
                ctx["widgets"].append((kind, rest))
                out.append(f'<div class="widget" data-widget="{kind}" data-name="{html.escape(rest)}"></div>')
                i += 1
                continue
            j, inner = i + 1, []
            while j < n and lines[j].strip() != ":::":
                inner.append(lines[j])
                j += 1
            if j >= n:
                raise LessonError(f"the block '{s}' is never closed with ':::'")
            i = j + 1
            if kind == "quiz":
                if depth or ctx["quiz"] is not None:
                    raise LessonError("only one quiz per lesson, and not inside another block")
                ctx["quiz"] = parse_quiz(inner)
                out.append('<div class="widget" data-widget="quiz" id="quiz"></div>')
            elif kind == "terms":
                terms = parse_terms(inner)
                ctx["terms"].extend(terms)
                rows = "".join(f"<div><dt>{inline(t)}</dt><dd>{inline(d)}</dd></div>" for t, d in terms)
                out.append(f'<dl class="terms">{rows}</dl>')
            elif kind in BOXES:
                body = render(inner, ctx, depth + 1)
                title = inline(rest or BOXES[kind])
                out.append(f'<div class="box box-{kind}"><div class="box-title">{title}</div><div class="box-body">{body}</div></div>')
            else:
                raise LessonError(f"unknown block type '{kind}'")
            continue
        if s.startswith("#"):
            m = re.match(r"^(#{2,4})\s+(.+)$", s)
            if not m:
                raise LessonError(f"headings start with ## (use ## or ###): {s}")
            level, title = len(m.group(1)), m.group(2).strip()
            if level == 2 and depth == 0:
                hid = "s-" + slugify(title)
                ctx["toc"].append({"id": hid, "title": title})
                out.append(f'<h2 id="{hid}">{inline(title)}</h2>')
            else:
                out.append(f"<h{level}>{inline(title)}</h{level}>")
            i += 1
            continue
        if s.startswith("|"):
            rows = []
            while i < n and lines[i].strip().startswith("|"):
                rows.append(lines[i])
                i += 1
            out.append(table(rows))
            continue
        if s.startswith(">"):
            buf = []
            while i < n and lines[i].strip().startswith(">"):
                buf.append(lines[i].strip()[1:].strip())
                i += 1
            out.append(f'<div class="callout">{render(buf, ctx, depth + 1)}</div>')
            continue
        if UL.match(line) or OL.match(line):
            ordered = bool(OL.match(line))
            pat = OL if ordered else UL
            items = []
            while i < n:
                m = pat.match(lines[i])
                if m:
                    items.append(m.group(1))
                    i += 1
                elif items and lines[i].startswith("  ") and lines[i].strip() and not UL.match(lines[i]) and not OL.match(lines[i]):
                    items[-1] += " " + lines[i].strip()
                    i += 1
                else:
                    break
            tag = "ol" if ordered else "ul"
            out.append(f"<{tag}>" + "".join(f"<li>{inline(x)}</li>" for x in items) + f"</{tag}>")
            continue
        buf = [s]
        i += 1
        while i < n and not is_block_start(lines[i]):
            buf.append(lines[i].strip())
            i += 1
        out.append(f"<p>{inline(' '.join(buf))}</p>")
    return "\n".join(out)


def parse_lesson(path):
    text = path.read_text(encoding="utf-8").replace("\r\n", "\n")
    if "\n---\n" not in text:
        raise LessonError("missing the '---' line between the details and the lesson text")
    head, body = text.split("\n---\n", 1)
    meta, objectives = {}, []
    for line in head.splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if ":" not in line:
            raise LessonError(f"detail lines look like 'key: value': {line}")
        key, val = line.split(":", 1)
        key, val = key.strip().lower(), val.strip()
        if key == "objective":
            objectives.append(val)
        else:
            meta[key] = val
    missing = [k for k in REQUIRED if not meta.get(k)]
    if missing:
        raise LessonError("missing details: " + ", ".join(missing))
    status = meta.get("status", "published")
    if status not in ("published", "draft"):
        raise LessonError("status must be 'published' or 'draft'")
    if meta["level"] not in LEVELS:
        raise LessonError("level must be Beginner, Intermediate or Advanced")
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", meta["id"]):
        raise LessonError("id should be lowercase words joined by dashes")
    try:
        day, order, minutes = int(meta["day"]), int(meta["order"]), int(meta["minutes"])
    except ValueError:
        raise LessonError("day, order and minutes must be whole numbers")
    try:
        date.fromisoformat(meta["added"])
    except ValueError:
        raise LessonError("added must be a date like 2026-12-16")
    ctx = {"toc": [], "quiz": None, "terms": [], "widgets": []}
    body_html = render(body.split("\n"), ctx)
    if ctx["quiz"] is None:
        raise LessonError("every lesson needs a ::: quiz block")
    plain = html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", body_html))).strip()
    return {
        "id": meta["id"], "title": meta["title"], "day": day, "order": order,
        "module": meta["module"], "covers": meta["covers"], "level": meta["level"],
        "minutes": minutes, "added": meta["added"], "summary": meta["summary"],
        "objectives": objectives, "status": status, "toc": ctx["toc"], "quiz": ctx["quiz"],
        "terms": [{"term": t, "meaning": inline(d)} for t, d in ctx["terms"]],
        "widgets": ctx["widgets"], "html": body_html, "text": plain,
    }


def load_updates():
    entries = []
    for block in (CONTENT / "updates.txt").read_text(encoding="utf-8").split("\n---"):
        entry = {}
        for line in block.strip().splitlines():
            if ":" in line and not line.startswith("#"):
                k, v = line.split(":", 1)
                entry[k.strip().lower()] = v.strip()
        if not entry:
            continue
        if not all(entry.get(k) for k in ("date", "title", "text")):
            raise SystemExit("updates.txt: every entry needs date, title and text")
        entries.append({"date": entry["date"], "title": entry["title"], "text": inline(entry["text"])})
    entries.sort(key=lambda e: e["date"], reverse=True)
    return entries


def main():
    check_only = "--check" in sys.argv
    curriculum = json.loads((CONTENT / "curriculum.json").read_text(encoding="utf-8"))
    topics = {m["id"]: [t for c in m["chapters"] for t in c["topics"]] for m in curriculum["modules"]}
    app_js = APP_JS.read_text(encoding="utf-8")

    lessons, errors = [], []
    for path in sorted(LESSONS_DIR.rglob("*.md")):
        if path.name.isupper() or path.name.startswith("LESSON-FORMAT"):
            continue
        rel = path.relative_to(ROOT)
        try:
            lesson = parse_lesson(path)
        except LessonError as err:
            errors.append(f"{rel}: {err}")
            continue
        if lesson["module"] not in topics:
            errors.append(f"{rel}: unknown module '{lesson['module']}'")
        elif lesson["covers"] not in topics[lesson["module"]]:
            errors.append(f"{rel}: covers '{lesson['covers']}' is not a topic in content/curriculum.json")
        for kind, name in lesson["widgets"]:
            if not re.search(r"['\"]%s['\"]\s*:" % re.escape(name), app_js):
                errors.append(f"{rel}: there is no {kind} called '{name}' in assets/app.js")
        lesson["file"] = str(rel)
        lessons.append(lesson)

    seen_ids, seen_slots, seen_topics = {}, {}, {}
    for l in lessons:
        for store, key, what in ((seen_ids, l["id"], "id"), (seen_slots, (l["day"], l["order"]), "day + order"),
                                 (seen_topics, (l["module"], l["covers"]), "covered topic")):
            if key in store:
                errors.append(f"{l['file']}: same {what} as {store[key]}")
            store[key] = l["file"]

    if errors:
        print("Found problems:")
        for e in errors:
            print("  -", e)
        sys.exit(1)

    published = sorted((l for l in lessons if l["status"] == "published"), key=lambda l: (l["day"], l["order"]))
    drafts = len(lessons) - len(published)
    glossary, seen = [], set()
    for l in published:
        for t in l["terms"]:
            if t["term"].lower() not in seen:
                seen.add(t["term"].lower())
                glossary.append({"term": t["term"], "meaning": t["meaning"], "lesson": l["id"]})
    glossary.sort(key=lambda g: g["term"].lower())
    for l in published:
        for k in ("file", "widgets", "status"):
            l.pop(k, None)

    questions = sum(len(l["quiz"]) for l in published)
    print(f"{len(published)} lessons ready, {drafts} drafts skipped, {questions} quiz questions, {len(glossary)} terms")
    if check_only:
        return

    data = {
        "site": curriculum["site"],
        "modules": curriculum["modules"],
        "lessons": published,
        "updates": load_updates(),
        "glossary": glossary,
        "built": date.today().isoformat(),
    }
    OUT.write_text("// Made from the files in content/ by build.py. Edit those files, not this one.\n"
                   "window.FU_DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n",
                   encoding="utf-8")

    # bump the ?v= numbers in index.html so browsers pick up new files
    page = INDEX.read_text(encoding="utf-8")
    for name in ("assets/style.css", "assets/app.js", "assets/data.js"):
        digest = hashlib.sha1((ROOT / name).read_bytes()).hexdigest()[:8]
        page = re.sub(re.escape(name) + r"\?v=[0-9a-f]+", f"{name}?v={digest}", page)
    INDEX.write_text(page, encoding="utf-8")
    print("wrote", OUT.relative_to(ROOT))


if __name__ == "__main__":
    main()

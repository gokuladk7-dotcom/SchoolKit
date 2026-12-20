from contextlib import closing
import base64
import datetime as dt
import io
import json
import re
import sqlite3
import zipfile
from xml.sax.saxutils import escape

GRADES = ["LKG", "UKG"] + [str(n) for n in range(1, 13)]


def check(ok):
    if not ok:
        raise ValueError("Check year, divisions, dates and counts / വിവരങ്ങൾ പരിശോധിക്കുക")


def counts(values, size, ceiling=9999):
    check(isinstance(values, list) and len(values) == size)
    check(all(type(n) is int and 0 <= n <= ceiling for n in values))


def validate(data):
    check(isinstance(data, dict) and 1 <= len(data) <= 100)
    for year, school in data.items():
        check(re.fullmatch(r"[0-9]{4}", year) and 1900 <= int(year) <= 2199)
        check(set(school) == {"classes", "days", "schedule"})
        check(isinstance(school["schedule"], list) and len(school["schedule"]) == 4)
        for days in school["schedule"]:
            counts(days, len(days), 6)
            check(len(set(days)) == len(days))
        def division(key):
            grade, name = key.split(" ", 1)
            check(grade in GRADES and re.fullmatch(r"[A-Za-z0-9ഀ-ൿ]+", name) and len(name) <= 12)
        for key, values in school["classes"].items():
            division(key)
            counts(values, 2)
        for day, rows in school["days"].items():
            date = dt.date.fromisoformat(day)
            check(day == str(date) and date.year - (date.month < 6) == int(year))
            check(bool(rows))
            for key, values in rows.items():
                division(key)
                counts(values, 8, 19998)
                b, g, pb, pg, *food = values
                check(pb <= b <= 9999 and pg <= g <= 9999 and max(food) <= pb + pg)
    check(len(json.dumps(data).encode()) < 5_000_000)


def report(school, prefix):
    totals = {}
    for date, rows in sorted(school["days"].items()):
        if not date.startswith(prefix):
            continue
        for key, (b, g, pb, pg, *food) in rows.items():
            row = totals.setdefault(key, [0] * 10)
            for i, n in enumerate([1, b+g, pb, pg, pb+pg, b+g-pb-pg, *food]):
                row[i] += n
    return [[key, *totals[key]] for key in sorted(totals, key=lambda k: (GRADES.index(k.split()[0]), k))]


def workbook(rows):
    main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    package = "http://schemas.openxmlformats.org/package/2006/relationships"
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", """<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
        <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
        <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
        <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>""")
        for path, kind, target in [("_rels/.rels", "officeDocument", "xl/workbook.xml"),
                                   ("xl/_rels/workbook.xml.rels", "worksheet", "worksheets/sheet1.xml")]:
            z.writestr(path, f'<Relationships xmlns="{package}"><Relationship Id="r1" Type="{rel}/{kind}" Target="{target}"/></Relationships>')
        z.writestr("xl/workbook.xml", f'<workbook xmlns="{main}" xmlns:r="{rel}"><sheets><sheet name="Report" sheetId="1" r:id="r1"/></sheets></workbook>')
        body = ""
        for row in rows:
            cells = "".join(f'<c><v>{v}</v></c>' if type(v) is int else
                            f'<c t="inlineStr"><is><t>{escape(str(v))}</t></is></c>' for v in row)
            body += "<row>" + cells + "</row>"
        z.writestr("xl/worksheets/sheet1.xml", f'<worksheet xmlns="{main}"><cols><col min="1" max="11" width="21" customWidth="1"/></cols><sheetData>{body}</sheetData></worksheet>')
    return base64.b64encode(buf.getvalue()).decode()


class Store:
    def __init__(self, folder):
        self.path = folder / "school.sqlite"
        today = dt.date.today()
        year = str(today.year - (today.month < 6))
        initial = {year: dict(classes={}, days={}, schedule=[list(range(5)), [0, 3], [2], [4]])}
        with closing(sqlite3.connect(self.path)) as db, db:
            db.execute("CREATE TABLE IF NOT EXISTS school(id INTEGER PRIMARY KEY, rev INTEGER, body TEXT)")
            db.execute("INSERT OR IGNORE INTO school VALUES(1,0,?)", (json.dumps(initial),))

    def call(self, req):
        with closing(sqlite3.connect(self.path)) as db, db:
            rev, raw = db.execute("SELECT rev,body FROM school WHERE id=1").fetchone()
            data = json.loads(raw)
            if req["op"] == "save":
                data = req["data"]
                validate(data)
                if not db.execute("UPDATE school SET rev=rev+1, body=? WHERE id=1 AND rev=?",
                                  (json.dumps(data), req["rev"])).rowcount:
                    raise ValueError("Reload before editing / പേജ് പുതുക്കുക")
                rev += 1
            elif req["op"] in ("report", "xlsx"):
                rows = report(data[req["year"]], req["prefix"])
                total = [sum(col) for col in zip(*(row[1:] for row in rows))] if rows else [0]*10
                if req["op"] == "xlsx":
                    return workbook([[req["title"]], req["head"], *rows, [req["total"], *total]])
                return dict(rows=rows, total=total)
            return dict(rev=rev, data=data)


import base64
import io
import json
import tempfile
import unittest
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

from core import Store, validate, report, workbook


class Register(unittest.TestCase):
    def setUp(self):
        self.school = dict(classes={"LKG A": [4, 6]}, schedule=[[], [], [], []],
                           days={"2025-06-02": {"LKG A": [4, 6, 3, 5, 7, 4, 2, 1]},
                                 "2026-01-03": {"LKG A": [5, 6, 4, 6, 9, 2, 3, 0]}})
        self.data = {"2025": self.school}

    def test_periods(self):
        validate(self.data)
        self.assertEqual(report(self.school, "")[0][1:], [2, 21, 7, 11, 18, 3, 16, 6, 5, 1])
        self.assertEqual(report(self.school, "2025-06"), report(self.school, "2025-06-02"))
        self.assertEqual(report(self.school, "2025-07"), [])

    def test_bad_counts(self):
        for n in (-1, 9, True, 3.5):
            self.school["days"]["2025-06-02"]["LKG A"][4] = n
            with self.assertRaises(ValueError):
                validate(self.data)

    def test_wrong_year(self):
        with self.assertRaises(ValueError):
            validate({"2026": self.school})

    def test_backup_recovery(self):
        with tempfile.TemporaryDirectory() as tmp:
            store = Store(Path(tmp))
            def save(data, rev):
                return store.call(dict(op="save", rev=rev, data=data))
            backup = json.dumps(save(self.data, 0)["data"])
            self.school["days"].clear()
            save(self.data, 1)
            with self.assertRaises(ValueError):
                save({}, 2)
            save(json.loads(backup), 2)
            with self.assertRaises(ValueError):
                save(self.data, 2)
            self.assertEqual(Store(Path(tmp)).call(dict(op="load"))["data"], json.loads(backup))

    def test_excel_unicode(self):
        buf = io.BytesIO(base64.b64decode(workbook([["പാൽ", 4]])))
        with zipfile.ZipFile(buf) as book:
            for name in book.namelist():
                ET.fromstring(book.read(name))
            self.assertIn("പാൽ", book.read("xl/worksheets/sheet1.xml").decode())

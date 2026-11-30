"""Lead import (CSV): dry run, row errors, duplicates against leads and customers, and who may use it."""

import unittest

from tests.support import API, World, reset_limits, run, skip_unless_db


@skip_unless_db
class LeadImportTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from app.modules.lookups.service import LookupService

        cls.w = World()
        reset_limits()
        run(lambda s: LookupService(s).seed())
        cls.sales, cls.sales_h = cls.w.user_with_token("sales")
        cls.reader, cls.reader_h = cls.w.user_with_token("read_only")

    def setUp(self):
        reset_limits()

    def upload(self, text, *, dry_run=True, headers=None):
        return self.w.client.post(f"{API}/leads/import", headers=headers or self.sales_h,
                                  files={"file": ("prospects.csv", text.encode())}, data={"dry_run": str(dry_run).lower()})

    def leads(self, q):
        return self.w.client.get(f"{API}/leads", headers=self.sales_h, params={"q": q}).json()["items"]

    def test_template_and_permissions(self):
        template = self.w.client.get(f"{API}/leads/import/template", headers=self.sales_h)
        self.assertEqual(template.status_code, 200)
        self.assertIn("company", template.text)
        self.assertEqual(self.upload("email\nx@example.com", headers=self.reader_h).status_code, 403)

    def test_dry_run_then_real_import_with_errors(self):
        a, b = self.w.email("lead-a"), self.w.email("lead-b")
        text = (
            "Funeral home,Contact name,Email,Phone,Source,Notes\n"
            f"Oak Funeral Home {self.w.sfx},Pat Oak,{a},312-555-0101,,Met at expo\n"
            f"Bad Source Home,Sam Bad,{b},,Not a source,\n"
            ",,not-an-email,,,\n"
            f"Oak Again,Pat Twice,{a.upper()},,,\n"
        )
        d = self.upload(text).json()
        self.assertEqual((d["dry_run"], d["rows"], d["created"], d["skipped"]), (True, 4, 1, 3))
        self.assertEqual([e["row"] for e in d["errors"]], [3, 4, 5])
        self.assertIn("Unknown source", d["errors"][0]["error"])
        self.assertEqual(d["columns"]["Funeral home"], "company")
        self.assertEqual(self.leads(a), [])  # a dry run saves nothing

        real = self.upload(text, dry_run=False).json()
        self.assertEqual((real["created"], real["skipped"]), (1, 3))
        found = self.leads(a)
        self.assertEqual(len(found), 1)
        self.assertEqual(found[0]["company"], f"Oak Funeral Home {self.w.sfx}")
        self.assertEqual(found[0]["status"], "new")
        self.assertEqual(found[0]["owner_id"], self.sales["id"])

    def test_existing_lead_and_customer_are_skipped(self):
        lead_email, cust_email = self.w.email("dupe-lead"), self.w.email("dupe-cust")
        self.assertEqual(self.w.client.post(f"{API}/leads", headers=self.sales_h,
                                            json={"first_name": "Old", "email": lead_email}).status_code, 201)
        self.assertEqual(self.w.client.post(f"{API}/customers", headers=self.sales_h,
                                            json={"first_name": "Cust", "email": cust_email}).status_code, 201)
        out = self.upload(f"email,company\n{lead_email},A\n{cust_email},B\n", dry_run=False).json()
        self.assertEqual((out["created"], out["skipped"]), (0, 2))
        self.assertEqual({e["error"] for e in out["errors"]}, {"Already a lead", "Already a customer"})

    def test_unusable_file(self):
        r = self.upload("colour,size\nred,big\n")
        self.assertEqual(r.status_code, 422)


if __name__ == "__main__":
    unittest.main()

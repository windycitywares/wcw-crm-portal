"""Quotes: made from a deal's lines (snapshot), draft-only edits, status moves, discount rules, own-vs-any."""

import unittest

from tests.support import API, World, reset_limits, run, skip_unless_db


@skip_unless_db
class QuoteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from app.modules.lookups.service import LookupService

        cls.w = World()
        reset_limits()
        run(lambda s: LookupService(s).seed())
        cls.manager, cls.manager_h = cls.w.user_with_token("manager")
        cls.sales, cls.sales_h = cls.w.user_with_token("sales")
        cls.sales2, cls.sales2_h = cls.w.user_with_token("sales")
        cls.ro, cls.ro_h = cls.w.user_with_token("read_only")
        cls.w.client.post(f"{API}/sales/pipelines", headers=cls.manager_h,
                          json={"name": cls.w.email("qp"), "is_default": True})

    def setUp(self):
        reset_limits()

    def deal(self, lines=True):
        res = self.w.client.post(f"{API}/sales/deals", headers=self.sales_h, json={"title": f"Q {self.w.email('d')}"})
        self.assertEqual(res.status_code, 201, res.text)
        deal = res.json()
        if lines:
            for name, qty, price in (("Urn A", 2, "50.00"), ("Engraving", 1, "15.50")):
                r = self.w.client.post(f"{API}/sales/deals/{deal['id']}/items", headers=self.sales_h,
                                       json={"name": name, "quantity": qty, "unit_price": price})
                self.assertEqual(r.status_code, 201, r.text)
        return deal

    def quote(self, deal_id, headers=None, **data):
        return self.w.client.post(f"{API}/quotes", headers=headers or self.sales_h, json={"deal_id": deal_id, **data})

    def test_made_from_lines_with_discount(self):
        d = self.deal()
        res = self.quote(d["id"], discount="10.00", terms="Net 14")
        self.assertEqual(res.status_code, 201, res.text)
        q = res.json()
        self.assertEqual(q["status"], "draft")
        self.assertEqual(q["number"], f"Q-{q['id']:06d}")
        self.assertEqual((q["subtotal"], q["discount"], q["total"]), ("115.50", "10.00", "105.50"))
        self.assertEqual([i["name"] for i in q["items"]], ["Urn A", "Engraving"])
        listed = self.w.client.get(f"{API}/quotes", headers=self.sales_h, params={"deal_id": d["id"]}).json()
        self.assertEqual(listed["count"], 1)

    def test_needs_lines_and_sane_discount(self):
        self.assertEqual(self.quote(self.deal(lines=False)["id"]).status_code, 422)
        self.assertEqual(self.quote(self.deal()["id"], discount="999").status_code, 422)

    def test_snapshot_survives_deal_changes_until_refreshed(self):
        d = self.deal()
        q = self.quote(d["id"]).json()
        self.w.client.post(f"{API}/sales/deals/{d['id']}/items", headers=self.sales_h,
                           json={"name": "Extra", "quantity": 1, "unit_price": "4.00"})
        got = self.w.client.get(f"{API}/quotes/{q['id']}", headers=self.sales_h).json()
        self.assertEqual(got["total"], "115.50")
        up = self.w.client.patch(f"{API}/quotes/{q['id']}", headers=self.sales_h, json={"refresh_lines": True})
        self.assertEqual(up.status_code, 200, up.text)
        self.assertEqual(up.json()["total"], "119.50")

    def test_status_moves_and_locking(self):
        q = self.quote(self.deal()["id"]).json()
        url = f"{API}/quotes/{q['id']}"
        move = lambda s: self.w.client.post(f"{url}/status", headers=self.sales_h, json={"status": s})
        self.assertEqual(move("accepted").status_code, 422)  # a draft can't be accepted
        sent = move("sent")
        self.assertEqual(sent.status_code, 200)
        self.assertIsNotNone(sent.json()["sent_at"])
        self.assertEqual(self.w.client.patch(url, headers=self.sales_h, json={"terms": "x"}).status_code, 422)
        self.assertEqual(self.w.client.delete(url, headers=self.sales_h).status_code, 422)
        done = move("accepted")
        self.assertEqual(done.status_code, 200)
        self.assertIsNotNone(done.json()["decided_at"])
        self.assertEqual(move("declined").status_code, 422)  # accepted is final

    def test_draft_can_be_deleted(self):
        d = self.deal()
        q = self.quote(d["id"]).json()
        self.assertEqual(self.w.client.delete(f"{API}/quotes/{q['id']}", headers=self.sales_h).status_code, 204)
        self.assertEqual(self.w.client.get(f"{API}/quotes/{q['id']}", headers=self.sales_h).status_code, 404)

    def test_permissions(self):
        d = self.deal()
        self.assertEqual(self.quote(d["id"], headers=self.ro_h).status_code, 403)
        self.assertEqual(self.quote(d["id"], headers=self.sales2_h).status_code, 403)  # not their deal
        q = self.quote(d["id"]).json()
        self.assertEqual(self.w.client.get(f"{API}/quotes/{q['id']}", headers=self.ro_h).status_code, 200)
        self.assertEqual(self.w.client.post(f"{API}/quotes/{q['id']}/status", headers=self.ro_h,
                                            json={"status": "sent"}).status_code, 403)
        self.assertEqual(self.quote(d["id"], headers=self.manager_h).status_code, 201)


if __name__ == "__main__":
    unittest.main()

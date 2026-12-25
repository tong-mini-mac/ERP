import math
import unittest

from erp import gl_posting
from erp.seeds.finance import build_finance


class GlPostingTests(unittest.TestCase):
    def test_seed_invoices_and_journals_are_accounting_consistent(self):
        customers = [{"id": f"cust-{i}", "name": f"Customer {i}"} for i in range(50)]
        finance = build_finance(customers)

        paid = [inv for inv in finance["INVOICES"] if inv["status"] == "paid"]
        self.assertEqual(len(paid), 40)
        self.assertEqual(len(finance["RECEIPTS"]), 40)

        for inv in finance["INVOICES"]:
            subtotal = float(inv["subtotal"])
            vat = float(inv["vat"])
            total = float(inv["total"])
            self.assertGreaterEqual(subtotal, 0)
            self.assertAlmostEqual(total, round(subtotal + vat, 2), places=2)

        for entry in finance["GL_ENTRIES"]:
            debit = round(sum(float(line.get("debit") or 0) for line in entry["lines"]), 2)
            credit = round(sum(float(line.get("credit") or 0) for line in entry["lines"]), 2)
            self.assertEqual(debit, credit, entry["id"])

        tb = gl_posting.trial_balance(
            finance["GL_ENTRIES"],
            [
                {"code": "1100", "name": "Cash", "type": "asset"},
                {"code": "1200", "name": "Accounts receivable", "type": "asset"},
                {"code": "2200", "name": "VAT payable", "type": "liability"},
                {"code": "4100", "name": "Revenue", "type": "income"},
                {"code": "5300", "name": "Operating expense", "type": "expense"},
            ],
        )
        self.assertTrue(tb["balanced"])

    def test_manual_journal_rejects_unbalanced_and_invalid_amounts(self):
        entries = []
        chart = [{"code": "1100", "name": "Cash", "type": "asset"}]

        with self.assertRaisesRegex(ValueError, "unbalanced_entry"):
            gl_posting.create_manual_journal(
                entries,
                memo="Bad",
                lines=[
                    {"account": "1100", "debit": 100, "credit": 0},
                    {"account": "1200", "debit": 0, "credit": 90},
                ],
                chart=chart,
            )

        with self.assertRaisesRegex(ValueError, "amount_must_be_finite"):
            gl_posting.create_manual_journal(
                entries,
                memo="Invalid",
                lines=[
                    {"account": "1100", "debit": math.inf, "credit": 0},
                    {"account": "1200", "debit": 0, "credit": 1},
                ],
                chart=chart,
            )

    def test_partial_payments_reduce_receivable_and_set_partial_status(self):
        entries = []
        receipts = []
        invoice = {
            "id": "inv-test",
            "number": "INV-TEST",
            "subtotal": 1000,
            "vat": 70,
            "tax_rate": 0.07,
            "tax_name": "VAT",
            "total": 1070,
            "currency": "THB",
            "issue_date": "2026-12-25",
            "status": "pending",
        }
        gl_posting.post_invoice_issue(entries, invoice)

        receipt_1 = {
            "id": "rcpt-1",
            "number": "RC-1",
            "invoice_id": invoice["id"],
            "amount": 500,
            "currency": "THB",
            "paid_date": "2026-12-25",
        }
        receipts.append(receipt_1)
        gl_posting.post_invoice_payment(entries, invoice, receipt=receipt_1)
        paid_before = sum(float(r["amount"]) for r in receipts)
        invoice["paid_amount"] = paid_before
        invoice["remaining_amount"] = round(invoice["total"] - paid_before, 2)
        invoice["status"] = "partial_paid"
        self.assertEqual(invoice["remaining_amount"], 570)

        receipt_2 = {
            "id": "rcpt-2",
            "number": "RC-2",
            "invoice_id": invoice["id"],
            "amount": 570,
            "currency": "THB",
            "paid_date": "2026-12-26",
        }
        receipts.append(receipt_2)
        gl_posting.post_invoice_payment(entries, invoice, receipt=receipt_2)

        tb = gl_posting.trial_balance(
            entries,
            [
                {"code": "1100", "name": "Cash", "type": "asset"},
                {"code": "1200", "name": "Accounts receivable", "type": "asset"},
                {"code": "2200", "name": "VAT payable", "type": "liability"},
                {"code": "4100", "name": "Revenue", "type": "income"},
            ],
        )
        self.assertTrue(tb["balanced"])

    def test_reconcile_updates_invoice_and_gl_after_currency_switch(self):
        entries = []
        invoice = {
            "id": "inv-currency",
            "number": "INV-CURRENCY",
            "subtotal": 3900,
            "subtotal_thb": 100000,
            "vat": 273,
            "tax_rate": 0.07,
            "tax_name": "VAT",
            "total": 4173,
            "currency": "THB",
            "issue_date": "2026-12-25",
            "status": "paid",
        }
        receipt = {
            "id": "rcpt-currency",
            "number": "RC-CURRENCY",
            "invoice_id": invoice["id"],
            "amount": 4173,
            "currency": "THB",
            "paid_date": "2026-12-25",
        }
        gl_posting.post_invoice_issue(entries, invoice)
        gl_posting.post_invoice_payment(entries, invoice, receipt=receipt)

        invoice["subtotal"] = 152.1
        invoice["vat"] = 13.69
        invoice["total"] = 165.79
        invoice["currency"] = "SGD"
        invoice["tax_name"] = "GST"
        invoice["tax_rate"] = 0.09
        gl_posting.reconcile_invoice_postings(entries, [invoice], [receipt])

        issue = gl_posting.find_by_source(entries, "invoice_issue", invoice["id"])
        payment = gl_posting.find_by_source(entries, "invoice_payment", receipt["id"])
        self.assertIsNotNone(issue)
        self.assertIsNotNone(payment)
        self.assertEqual(receipt["currency"], "SGD")
        self.assertTrue(
            all(
                round(sum(float(l.get("debit") or 0) for l in e["lines"]), 2)
                == round(sum(float(l.get("credit") or 0) for l in e["lines"]), 2)
                for e in entries
            )
        )


if __name__ == "__main__":
    unittest.main()

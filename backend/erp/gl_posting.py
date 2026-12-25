"""Demo GL helpers: journal entries, trial balance, invoice/payment auto-post.

In-memory only (ERP-Demo sandbox). Idempotent via source + source_id.
"""

from __future__ import annotations

import math
from datetime import date
from typing import Any

# Slim COA codes from seeds/master.py
ACCT_CASH = "1100"
ACCT_AR = "1200"
ACCT_VAT = "2200"
ACCT_REVENUE = "4100"


def _coa_map(chart: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    return {str(a.get("code")): a for a in chart}


def _next_id(entries: list[dict[str, Any]], prefix: str = "gl") -> str:
    n = len(entries) + 1
    existing = {e.get("id") for e in entries}
    while f"{prefix}-{n:03d}" in existing:
        n += 1
    return f"{prefix}-{n:03d}"


def find_by_source(
    entries: list[dict[str, Any]], source: str, source_id: str
) -> dict[str, Any] | None:
    for e in entries:
        if e.get("source") == source and e.get("source_id") == source_id:
            return e
    return None


def create_manual_journal(
    entries: list[dict[str, Any]],
    *,
    memo: str,
    lines: list[dict[str, Any]],
    chart: list[dict[str, Any]] | None = None,
    posted_date: str | None = None,
    ref: str | None = None,
) -> dict[str, Any]:
    """Create a balanced manual journal entry (Dr must equal Cr)."""
    if not memo or not str(memo).strip():
        raise ValueError("memo_required")
    if not isinstance(lines, list) or len(lines) < 2:
        raise ValueError("need_at_least_two_lines")

    coa = _coa_map(chart or [])
    cleaned: list[dict[str, Any]] = []
    sum_dr = 0.0
    sum_cr = 0.0
    for raw in lines:
        if not isinstance(raw, dict):
            continue
        code = str(raw.get("account") or raw.get("code") or "").strip()
        if not code:
            raise ValueError("account_required")
        try:
            debit = float(raw.get("debit") or 0)
            credit = float(raw.get("credit") or 0)
        except (TypeError, ValueError) as exc:
            raise ValueError("amount_must_be_a_number") from exc
        if not math.isfinite(debit) or not math.isfinite(credit):
            raise ValueError("amount_must_be_finite")
        if debit < 0 or credit < 0:
            raise ValueError("amounts_must_be_non_negative")
        if debit > 0 and credit > 0:
            raise ValueError("line_cannot_have_both_debit_and_credit")
        if debit == 0 and credit == 0:
            continue
        acct = coa.get(code) or {}
        cleaned.append(
            {
                "account": code,
                "debit": round(debit, 2),
                "credit": round(credit, 2),
                "name": acct.get("name") or raw.get("name") or code,
            }
        )
        sum_dr += debit
        sum_cr += credit

    if len(cleaned) < 2:
        raise ValueError("need_at_least_two_lines")
    if abs(sum_dr - sum_cr) > 0.02:
        raise ValueError(f"unbalanced_entry:debit={round(sum_dr,2)}_credit={round(sum_cr,2)}")

    entry_id = _next_id(entries)
    day = posted_date or date.today().isoformat()
    entry = {
        "id": entry_id,
        "date": day,
        "memo": str(memo).strip(),
        "source": "manual",
        "source_id": entry_id,
        "ref": (ref or f"MJ-{entry_id}").strip(),
        "lines": cleaned,
    }
    entries.append(entry)
    return entry


def post_invoice_issue(
    entries: list[dict[str, Any]],
    invoice: dict[str, Any],
    *,
    posted_date: str | None = None,
) -> dict[str, Any]:
    """Dr AR / Cr Revenue (+ VAT). No-op if already posted for this invoice."""
    inv_id = str(invoice.get("id") or "")
    existing = find_by_source(entries, "invoice_issue", inv_id)
    if existing:
        return existing

    try:
        subtotal = float(invoice.get("subtotal") or 0)
    except (TypeError, ValueError) as exc:
        raise ValueError("subtotal_must_be_a_number") from exc
    if not math.isfinite(subtotal) or subtotal < 0:
        raise ValueError("subtotal_must_be_non_negative")
    tax_rate = float(invoice.get("tax_rate") if invoice.get("tax_rate") is not None else 0.07)
    if not math.isfinite(tax_rate) or tax_rate < 0:
        raise ValueError("tax_rate_must_be_non_negative")
    tax_name = str(invoice.get("tax_name") or "VAT")
    vat = round(subtotal * tax_rate, 2)
    total = round(subtotal + vat, 2)
    invoice["subtotal"] = round(subtotal, 2)
    invoice["vat"] = vat
    invoice["tax_rate"] = tax_rate
    invoice["tax_name"] = tax_name
    invoice["total"] = total

    day = posted_date or invoice.get("issue_date") or date.today().isoformat()
    number = invoice.get("number") or inv_id
    entry = {
        "id": _next_id(entries),
        "date": day,
        "memo": f"Issue invoice {number}",
        "source": "invoice_issue",
        "source_id": inv_id,
        "ref": number,
        "lines": [
            {"account": ACCT_AR, "debit": total, "credit": 0, "name": "Accounts receivable"},
            {"account": ACCT_REVENUE, "debit": 0, "credit": subtotal, "name": "Sales revenue"},
            {"account": ACCT_VAT, "debit": 0, "credit": vat, "name": f"{tax_name} payable"},
        ],
    }
    entries.append(entry)
    invoice["gl_issue_id"] = entry["id"]
    invoice["posted"] = True
    return entry


def post_invoice_payment(
    entries: list[dict[str, Any]],
    invoice: dict[str, Any],
    *,
    receipt: dict[str, Any] | None = None,
    paid_date: str | None = None,
) -> dict[str, Any]:
    """Dr Cash / Cr AR. No-op if already posted for this invoice payment."""
    inv_id = str(invoice.get("id") or "")
    rcpt_no = (receipt or {}).get("number") or ""
    source_id = str((receipt or {}).get("id") or inv_id)
    existing = find_by_source(entries, "invoice_payment", source_id)
    if existing is None and source_id == inv_id:
        existing = find_by_source(entries, "invoice_payment", inv_id)
    if existing:
        return existing
    try:
        total = float((receipt or {}).get("amount") or invoice.get("total") or 0)
    except (TypeError, ValueError) as exc:
        raise ValueError("payment_amount_must_be_a_number") from exc
    if not math.isfinite(total) or total <= 0:
        raise ValueError("payment_amount_must_be_positive")
    invoice_total = float(invoice.get("total") or 0)
    if total > invoice_total + 0.02:
        raise ValueError("payment_amount_exceeds_invoice_total")
    day = (
        paid_date
        or (receipt or {}).get("paid_date")
        or invoice.get("issue_date")
        or date.today().isoformat()
    )
    number = invoice.get("number") or inv_id
    memo = f"Payment {rcpt_no} for {number}".strip() if rcpt_no else f"Payment for {number}"
    entry = {
        "id": _next_id(entries),
        "date": day,
        "memo": memo,
        "source": "invoice_payment",
        "source_id": source_id,
        "ref": rcpt_no or number,
        "lines": [
            {"account": ACCT_CASH, "debit": total, "credit": 0, "name": "Cash"},
            {"account": ACCT_AR, "debit": 0, "credit": total, "name": "Accounts receivable"},
        ],
    }
    entries.append(entry)
    invoice["gl_payment_id"] = entry["id"]
    if receipt is not None:
        receipt["gl_id"] = entry["id"]
    return entry


def ensure_invoice_trail(
    entries: list[dict[str, Any]],
    invoice: dict[str, Any],
    receipt: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    """Post issue (+ payment if paid/receipt) and return created/found entries."""
    out = [post_invoice_issue(entries, invoice)]
    status = (invoice.get("status") or "").lower()
    if status == "paid" or receipt is not None:
        out.append(post_invoice_payment(entries, invoice, receipt=receipt))
    return out


def available_months(entries: list[dict[str, Any]]) -> list[str]:
    months = sorted(
        {
            str(e.get("date") or "")[:7]
            for e in entries
            if str(e.get("date") or "")[:7]
        },
        reverse=True,
    )
    return months


def filter_entries(
    entries: list[dict[str, Any]],
    *,
    month: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    source: str | None = None,
    q: str | None = None,
    account: str | None = None,
) -> list[dict[str, Any]]:
    """Filter journal entries by month / date range / source / text / account."""
    month = (month or "").strip() or None
    date_from = (date_from or "").strip() or None
    date_to = (date_to or "").strip() or None
    source = (source or "").strip() or None
    q = (q or "").strip().lower() or None
    account = (account or "").strip() or None

    out: list[dict[str, Any]] = []
    for e in entries:
        day = str(e.get("date") or "")
        if month and not day.startswith(month):
            continue
        if date_from and day < date_from:
            continue
        if date_to and day > date_to:
            continue
        if source and str(e.get("source") or "") != source:
            continue
        if account:
            lines = e.get("lines") or []
            if not any(str(ln.get("account") or "") == account for ln in lines):
                continue
        if q:
            blob = " ".join(
                [
                    str(e.get("id") or ""),
                    str(e.get("memo") or ""),
                    str(e.get("ref") or ""),
                    str(e.get("source") or ""),
                    " ".join(str(ln.get("account") or "") for ln in (e.get("lines") or [])),
                    " ".join(str(ln.get("name") or "") for ln in (e.get("lines") or [])),
                ]
            ).lower()
            if q not in blob:
                continue
        out.append(e)
    return out


def trial_balance(
    entries: list[dict[str, Any]], chart: list[dict[str, Any]]
) -> dict[str, Any]:
    totals: dict[str, dict[str, float]] = {}
    for e in entries:
        for line in e.get("lines") or []:
            code = str(line.get("account") or "")
            row = totals.setdefault(code, {"debit": 0.0, "credit": 0.0})
            row["debit"] += float(line.get("debit") or 0)
            row["credit"] += float(line.get("credit") or 0)

    coa = _coa_map(chart)
    items = []
    for code in sorted(totals.keys()):
        d = round(totals[code]["debit"], 2)
        c = round(totals[code]["credit"], 2)
        acct = coa.get(code) or {}
        items.append(
            {
                "account": code,
                "name": acct.get("name") or code,
                "name_th": acct.get("name_th") or "",
                "type": acct.get("type") or "",
                "debit": d,
                "credit": c,
                "balance": round(d - c, 2),
            }
        )
    sum_d = round(sum(i["debit"] for i in items), 2)
    sum_c = round(sum(i["credit"] for i in items), 2)
    return {
        "items": items,
        "total_debit": sum_d,
        "total_credit": sum_c,
        "balanced": abs(sum_d - sum_c) < 0.02,
        "entry_count": len(entries),
    }


def general_ledger(
    entries: list[dict[str, Any]], chart: list[dict[str, Any]]
) -> dict[str, Any]:
    coa = _coa_map(chart)
    by_acct: dict[str, list[dict[str, Any]]] = {}
    for e in sorted(entries, key=lambda x: (x.get("date") or "", x.get("id") or "")):
        for line in e.get("lines") or []:
            code = str(line.get("account") or "")
            by_acct.setdefault(code, []).append(
                {
                    "date": e.get("date"),
                    "journal_id": e.get("id"),
                    "memo": e.get("memo"),
                    "source": e.get("source"),
                    "ref": e.get("ref"),
                    "debit": float(line.get("debit") or 0),
                    "credit": float(line.get("credit") or 0),
                }
            )

    accounts = []
    for code in sorted(by_acct.keys()):
        lines = by_acct[code]
        acct = coa.get(code) or {}
        running = 0.0
        enriched = []
        for ln in lines:
            running = round(running + ln["debit"] - ln["credit"], 2)
            enriched.append({**ln, "balance": running})
        accounts.append(
            {
                "account": code,
                "name": acct.get("name") or code,
                "name_th": acct.get("name_th") or "",
                "type": acct.get("type") or "",
                "lines": enriched,
                "debit": round(sum(x["debit"] for x in enriched), 2),
                "credit": round(sum(x["credit"] for x in enriched), 2),
                "balance": running,
            }
        )
    return {"accounts": accounts, "entry_count": len(entries)}


def reconcile_invoice_postings(
    entries: list[dict[str, Any]],
    invoices: list[dict[str, Any]],
    receipts: list[dict[str, Any]],
) -> None:
    """Keep invoice, receipt, and GL values consistent after country/currency changes."""
    invoice_by_id = {str(inv.get("id") or ""): inv for inv in invoices}

    for inv in invoices:
        inv_id = str(inv.get("id") or "")
        try:
            total = float(inv.get("total") or 0)
        except (TypeError, ValueError) as exc:
            raise ValueError("invoice_total_must_be_a_number") from exc
        if not math.isfinite(total) or total < 0:
            raise ValueError("invoice_total_must_be_non_negative")

        inv_receipts = [r for r in receipts if r.get("invoice_id") == inv_id]
        if inv.get("status") == "paid" and not inv_receipts:
            r_n = len(receipts) + 1
            rcpt_id = f"rcpt-{r_n:02d}"
            while any(r.get("id") == rcpt_id for r in receipts):
                r_n += 1
                rcpt_id = f"rcpt-{r_n:02d}"
            inv_receipts = [{
                "id": rcpt_id,
                "number": f"RC-{inv_id.upper()}",
                "invoice_id": inv_id,
                "amount": round(total, 2),
                "currency": inv.get("currency") or "THB",
                "paid_date": inv.get("issue_date") or date.today().isoformat(),
            }]
            receipts.append(inv_receipts[0])

        if inv.get("status") == "paid" and len(inv_receipts) == 1:
            inv_receipts[0]["amount"] = round(total, 2)

        paid_amount = round(
            sum(float(r.get("amount") or 0) for r in inv_receipts),
            2,
        )
        inv["paid_amount"] = paid_amount
        inv["remaining_amount"] = round(max(total - paid_amount, 0), 2)
        if paid_amount >= total - 0.02 and total > 0:
            inv["status"] = "paid"
        elif paid_amount > 0:
            inv["status"] = "partial_paid"

        for receipt in inv_receipts:
            receipt["currency"] = inv.get("currency") or "THB"

    for entry in entries:
        source = entry.get("source")
        source_id = str(entry.get("source_id") or "")
        inv = invoice_by_id.get(source_id)
        if source == "invoice_issue" and inv:
            try:
                subtotal = float(inv.get("subtotal") or 0)
                tax_rate = float(inv.get("tax_rate") or 0)
                total = float(inv.get("total") or 0)
            except (TypeError, ValueError) as exc:
                raise ValueError("invoice_values_must_be_numbers") from exc
            vat = round(subtotal * tax_rate, 2)
            entry["date"] = inv.get("issue_date") or entry.get("date")
            entry["ref"] = inv.get("number") or source_id
            entry["memo"] = f"Issue invoice {entry['ref']}"
            entry["lines"] = [
                {"account": ACCT_AR, "debit": total, "credit": 0, "name": "Accounts receivable"},
                {"account": ACCT_REVENUE, "debit": 0, "credit": subtotal, "name": "Sales revenue"},
                {"account": ACCT_VAT, "debit": 0, "credit": vat, "name": f"{inv.get('tax_name') or 'VAT'} payable"},
            ]
        elif source == "invoice_payment" and inv:
            receipt = next((r for r in receipts if r.get("id") == source_id), None)
            if receipt is None:
                amount = float(inv.get("paid_amount") or inv.get("total") or 0)
            else:
                amount = float(receipt.get("amount") or 0)
            entry["date"] = (
                (receipt or {}).get("paid_date")
                or inv.get("issue_date")
                or entry.get("date")
            )
            entry["ref"] = (receipt or {}).get("number") or inv.get("number") or source_id
            entry["memo"] = f"Payment {entry['ref']} for {inv.get('number') or source_id}"
            entry["lines"] = [
                {"account": ACCT_CASH, "debit": round(amount, 2), "credit": 0, "name": "Cash"},
                {"account": ACCT_AR, "debit": 0, "credit": round(amount, 2), "name": "Accounts receivable"},
            ]

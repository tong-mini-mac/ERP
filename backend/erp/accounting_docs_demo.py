"""Accounting-docs demo API helpers matching the Vite SPA contract.

Frontend expects wrapped payloads:
  GET /types -> { types: [{ id, label_th, ... }] }
  GET /templates -> { items: [{ id, name, version, doc_type, ... }] }
  GET /documents -> { items: [...] }
  POST /templates/{id}/preview -> HTML text
  POST /templates/{id}/bot/chat -> { reply, preview_html? }
"""

from __future__ import annotations

import copy
import uuid
from typing import Any

from erp import country_rules as cr
from erp import demo_seed as seed
from erp import workspace_ctx

_DOC_TYPE_META = [
    {"id": "invoice", "label_th": "ใบแจ้งหนี้ / Tax Invoice", "label_en": "Tax Invoice"},
    {"id": "billing_note", "label_th": "ใบวางบิล", "label_en": "Billing Note"},
    {"id": "receipt", "label_th": "ใบเสร็จรับเงิน", "label_en": "Receipt"},
    {"id": "credit_note", "label_th": "ใบลดหนี้", "label_en": "Credit Note"},
    {"id": "debit_note", "label_th": "ใบเพิ่มหนี้", "label_en": "Debit Note"},
    {"id": "delivery_note", "label_th": "ใบส่งของ", "label_en": "Delivery Note"},
    {"id": "po", "label_th": "ใบสั่งซื้อ (PO)", "label_en": "Purchase Order"},
]

# Mutable runtime templates (seed + user-created in this process).
_TEMPLATES: list[dict[str, Any]] | None = None
_DOCUMENTS: list[dict[str, Any]] | None = None


def _normalize_templates(raw_list: list[dict[str, Any]]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for row in raw_list:
        out.append(
            {
                "id": row["id"],
                "name": row["name"],
                "doc_type": row.get("doc_type") or row.get("type") or "invoice",
                "version": int(row.get("version") or 1),
                "theme_color": row.get("theme_color") or "#0f766e",
                "show_vat": bool(row.get("show_vat", True)),
                "logo_url": row.get("logo_url") or "",
                "footer": row.get("footer") or "ThaiTrade Solutions Co., Ltd. — Demo Template",
            }
        )
    have = {t["doc_type"] for t in out}
    for meta in _DOC_TYPE_META:
        if meta["id"] in have:
            continue
        out.append(
            {
                "id": f"tpl-{meta['id']}-th",
                "name": f"{meta['label_th']} (มาตรฐาน)",
                "doc_type": meta["id"],
                "version": 1,
                "theme_color": "#0f766e",
                "show_vat": True,
                "logo_url": "",
                "footer": "ThaiTrade Solutions Co., Ltd. — Demo Template",
            }
        )
    return out


def _normalize_documents(raw_list: list[dict[str, Any]]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for row in raw_list:
        doc_no = row.get("doc_number") or row.get("number") or row.get("title") or row["id"]
        out.append(
            {
                "id": row["id"],
                "doc_number": doc_no,
                "title": doc_no,
                "status": row.get("status") or "draft",
                "doc_type": row.get("doc_type") or row.get("type") or "invoice",
                "template_id": row.get("template_id"),
                "company_name": row.get("company_name"),
                "customer_name": row.get("customer_name"),
                "total": row.get("total"),
                "due_date": row.get("due_date"),
                "html_ready": True,
                "pdf_ready": bool(row.get("pdf_ready", True)),
                "payload": row.get("payload"),
            }
        )
    return out


def _ensure_templates() -> list[dict[str, Any]]:
    ws = workspace_ctx.current_workspace()
    if ws is not None:
        if not ws.get("_ac_templates_normalized"):
            ws["ACCOUNTING_TEMPLATES"] = _normalize_templates(ws.get("ACCOUNTING_TEMPLATES") or [])
            ws["_ac_templates_normalized"] = True
        return ws["ACCOUNTING_TEMPLATES"]
    global _TEMPLATES
    if _TEMPLATES is None:
        _TEMPLATES = _normalize_templates(getattr(seed, "ACCOUNTING_TEMPLATES", []))
    return _TEMPLATES


def _ensure_documents() -> list[dict[str, Any]]:
    ws = workspace_ctx.current_workspace()
    if ws is not None:
        if not ws.get("_ac_documents_normalized"):
            ws["ACCOUNTING_DOCUMENTS"] = _normalize_documents(ws.get("ACCOUNTING_DOCUMENTS") or [])
            ws["_ac_documents_normalized"] = True
        return ws["ACCOUNTING_DOCUMENTS"]
    global _DOCUMENTS
    if _DOCUMENTS is None:
        _DOCUMENTS = _normalize_documents(getattr(seed, "ACCOUNTING_DOCUMENTS", []))
    return _DOCUMENTS


def reset_runtime() -> None:
    global _TEMPLATES, _DOCUMENTS
    _TEMPLATES = None
    _DOCUMENTS = None


def list_types() -> dict[str, Any]:
    return {"types": list(_DOC_TYPE_META)}


def list_templates(doc_type: str | None = None) -> dict[str, Any]:
    items = _ensure_templates()
    if doc_type:
        items = [t for t in items if t["doc_type"] == doc_type]
    return {"items": copy.deepcopy(items)}


def get_template(template_id: str) -> dict[str, Any]:
    for t in _ensure_templates():
        if t["id"] == template_id:
            return copy.deepcopy(t)
    raise KeyError(template_id)


def create_template(body: dict[str, Any]) -> dict[str, Any]:
    doc_type = str(body.get("doc_type") or body.get("type") or "invoice")
    name = str(body.get("name") or f"เทมเพลตใหม่ ({doc_type})")
    item = {
        "id": f"tpl-{uuid.uuid4().hex[:8]}",
        "name": name,
        "doc_type": doc_type,
        "version": 1,
        "theme_color": "#0f766e",
        "show_vat": True,
        "logo_url": "",
        "footer": "ThaiTrade Solutions Co., Ltd. — Demo Template",
    }
    _ensure_templates().append(item)
    return copy.deepcopy(item)


def list_documents(doc_type: str | None = None) -> dict[str, Any]:
    items = _ensure_documents()
    # Self-heal legacy SQL snapshots that were saved before `doc_number` was added
    for d in items:
        if not d.get("doc_number"):
            d["doc_number"] = d.get("number") or d.get("title") or d.get("id")
    if doc_type:
        items = [d for d in items if d.get("doc_type") == doc_type]
    return {"items": copy.deepcopy(items)}


_DOC_PREFIX = {
    "invoice": "INV",
    "billing_note": "BN",
    "receipt": "RC",
    "credit_note": "CN",
    "debit_note": "DN",
    "delivery_note": "DO",
    "po": "PO",
}


def issue_document(body: dict[str, Any]) -> dict[str, Any]:
    payload = body.get("payload") or {}
    company = (payload.get("company") or {}).get("name") or seed.COMPANY.get("legal_name")
    party = (payload.get("party_to") or {}).get("name") or "ลูกค้า Demo"
    totals = payload.get("totals") or {}
    dtype = str(body.get("doc_type") or "invoice")
    prefix = _DOC_PREFIX.get(dtype, "DOC")
    doc_no = str(body.get("doc_number") or f"{prefix}-2026-{uuid.uuid4().hex[:6].upper()}")
    doc = {
        "id": f"doc-{uuid.uuid4().hex[:8]}",
        "doc_number": doc_no,
        "title": doc_no,
        "status": "issued",
        "doc_type": dtype,
        "template_id": body.get("template_id"),
        "company_name": company,
        "customer_name": party,
        "total": totals.get("grand_total"),
        "html_ready": True,
        "pdf_ready": bool(body.get("generate_pdf", True)),
        "payload": payload,
    }
    _ensure_documents().insert(0, doc)
    return copy.deepcopy(doc)


def render_document_html(
    doc: dict[str, Any],
    lang: str = "th",
    printable: bool = False,
) -> str:
    """Render an issued accounting document using its real doc_number, customer, and total."""
    doc_type = doc.get("doc_type") or "invoice"
    tpl_id = doc.get("template_id")
    if not tpl_id:
        matches = list_templates(doc_type)["items"] or list_templates()["items"]
        tpl_id = matches[0]["id"]
    is_en = str(lang or "th").lower().startswith("en")
    ws = workspace_ctx.current_workspace()
    company = (ws or {}).get("COMPANY") or seed.COMPANY
    cc = (ws or {}).get("COUNTRY_CODE") or company.get("country_code") or "TH"
    c_info = cr.get_country(cc)
    tax_rate = float(c_info["accounting"]["tax_rate"])
    doc_no = doc.get("doc_number") or doc.get("title") or doc.get("id") or ""

    payload = copy.deepcopy(doc.get("payload") or {})
    if not payload.get("company"):
        payload["company"] = {"name": doc.get("company_name") or company.get("legal_name")}
    if not payload.get("party_to") and doc.get("customer_name"):
        payload["party_to"] = {"name": doc["customer_name"]}
    payload.setdefault("doc_number", doc_no)
    if doc.get("due_date"):
        payload.setdefault("due_date", doc["due_date"])
    if doc.get("status"):
        payload.setdefault("status", doc["status"])

    if not payload.get("lines") and doc.get("total") is not None:
        grand = float(doc["total"])
        tpl = get_template(tpl_id)
        if tpl.get("show_vat") and tax_rate > 0:
            subtotal = round(grand / (1.0 + tax_rate), 2)
            tax = round(grand - subtotal, 2)
        else:
            subtotal = round(grand, 2)
            tax = 0.0
        desc = (
            f"Goods / Services per {doc_no}"
            if is_en
            else f"ค่าสินค้า/บริการ ตามเอกสารเลขที่ {doc_no}"
        )
        payload["lines"] = [
            {"description": desc, "qty": 1, "unit_price": subtotal, "amount": subtotal}
        ]
        payload["totals"] = {"subtotal": subtotal, "tax": tax, "grand_total": grand}

    return render_preview_html(tpl_id, payload, lang=lang, printable=printable)


def render_preview_html(
    template_id: str,
    payload: dict[str, Any] | None = None,
    lang: str = "th",
    printable: bool = False,
) -> str:
    tpl = get_template(template_id)
    is_en = str(lang or "th").lower().startswith("en")
    ws = workspace_ctx.current_workspace()
    company = (ws or {}).get("COMPANY") or seed.COMPANY
    cc = (ws or {}).get("COUNTRY_CODE") or company.get("country_code") or "TH"
    c_info = cr.get_country(cc)
    acct_cfg = c_info["accounting"]
    currency = c_info["currency"]
    tax_rate = float(acct_cfg["tax_rate"])
    tax_pct_str = f"{tax_rate * 100:g}%"
    tax_label = acct_cfg["tax_name"] if is_en else acct_cfg["tax_name_th"]

    payload = payload or {}
    company_name = (payload.get("company") or {}).get("name") or company.get("legal_name")
    party_name = (payload.get("party_to") or {}).get("name") or (
        "Sample Customer" if is_en else "ลูกค้าตัวอย่าง"
    )
    lines = payload.get("lines") or [
        {
            "description": "Sample Goods / Services" if is_en else "สินค้า/บริการตัวอย่าง",
            "qty": 1,
            "unit_price": 1000,
            "amount": 1000,
        }
    ]
    totals = payload.get("totals") or {}
    subtotal = totals.get("subtotal")
    if subtotal is None:
        subtotal = sum(float(x.get("amount") or 0) for x in lines)
    tax = totals.get("tax")
    if tax is None:
        tax = round(float(subtotal) * tax_rate, 2) if tpl.get("show_vat") else 0
    grand = totals.get("grand_total")
    if grand is None:
        grand = float(subtotal) + float(tax)
    color = tpl.get("theme_color") or "#0f766e"
    rows = "".join(
        f"<tr><td>{x.get('description','')}</td><td style='text-align:right'>{x.get('qty',1)}</td>"
        f"<td style='text-align:right'>{float(x.get('unit_price') or 0):,.2f}</td>"
        f"<td style='text-align:right'>{float(x.get('amount') or 0):,.2f}</td></tr>"
        for x in lines
    )
    logo = (
        f"<img src='{tpl['logo_url']}' alt='logo' style='max-height:48px;margin-bottom:8px'/>"
        if tpl.get("logo_url")
        else ""
    )
    vat_block = (
        f"<div>{tax_label} {tax_pct_str}: {float(tax):,.2f} {currency}</div>" if tpl.get("show_vat") else ""
    )
    doc_meta = next((m for m in _DOC_TYPE_META if m["id"] == tpl.get("doc_type")), None)
    tpl_title = (
        f"{doc_meta['label_en']} (Standard)"
        if is_en and doc_meta and str(tpl.get("name") or "").endswith("(มาตรฐาน)")
        else (
            "Tax Invoice"
            if is_en and tpl.get("id") == "tpl-inv-th"
            else ("Receipt" if is_en and tpl.get("id") == "tpl-rc-th" else tpl["name"])
        )
    )
    lbl_type = "Type" if is_en else "ประเภท"
    lbl_from = "From" if is_en else "จาก"
    lbl_to = "To" if is_en else "ถึง"
    lbl_item = "Description" if is_en else "รายการ"
    lbl_qty = "Qty" if is_en else "จำนวน"
    lbl_unit = "Unit Price" if is_en else "ราคา/หน่วย"
    lbl_amt = "Amount" if is_en else "รวม"
    lbl_sub = "Subtotal" if is_en else "ยอดก่อนภาษี"
    lbl_grand = "Grand Total" if is_en else "รวมทั้งสิ้น"
    lbl_no = "Document No." if is_en else "เลขที่เอกสาร"
    lbl_due = "Due Date" if is_en else "ครบกำหนด"
    lbl_status = "Status" if is_en else "สถานะ"
    html_lang = "en" if is_en else "th"
    doc_no = payload.get("doc_number") or ""
    due_date = payload.get("due_date") or ""
    doc_status = payload.get("status") or ""
    meta_bits = []
    if doc_no:
        meta_bits.append(f"<strong>{lbl_no}:</strong> {doc_no}")
    if due_date:
        meta_bits.append(f"<strong>{lbl_due}:</strong> {due_date}")
    if doc_status:
        meta_bits.append(f"<strong>{lbl_status}:</strong> {doc_status.upper()}")
    meta_line = (
        f"<div style='margin-top:4px;font-size:13px'>{' · '.join(meta_bits)}</div>"
        if meta_bits
        else ""
    )
    print_bar = (
        "<div class='no-print' style='margin-bottom:16px;padding:10px 14px;background:#f4f4f2;"
        "border:1px solid #d4d4d0;display:flex;justify-content:space-between;align-items:center'>"
        f"<span style='font-size:13px'>{('Ready to print / Save as PDF' if is_en else 'พร้อมพิมพ์ หรือบันทึกเป็น PDF')}</span>"
        f"<button onclick='window.print()' style='background:#0a0a0a;color:#fff;border:0;padding:6px 14px;cursor:pointer;font-size:13px'>"
        f"{('Print / Save PDF' if is_en else 'พิมพ์ / บันทึก PDF')}</button></div>"
        if printable
        else ""
    )
    page_title = f"{doc_no} — {tpl_title}" if doc_no else tpl_title
    return f"""<!doctype html>
<html lang="{html_lang}"><head><meta charset="utf-8"/>
<title>{page_title}</title>
<style>
body{{font-family:Sarabun,Segoe UI,sans-serif;color:#111;margin:24px}}
.hdr{{border-bottom:3px solid {color};padding-bottom:12px;margin-bottom:16px}}
h1{{color:{color};margin:0 0 4px;font-size:22px}}
table{{width:100%;border-collapse:collapse;margin-top:16px}}
th,td{{border:1px solid #ddd;padding:8px;font-size:13px}}
th{{background:{color};color:#fff;text-align:left}}
.tot{{margin-top:12px;text-align:right}}
.foot{{margin-top:28px;color:#666;font-size:12px;border-top:1px dashed #ccc;padding-top:8px}}
@media print{{.no-print{{display:none !important}}}}
</style></head><body>
{print_bar}
<div class="hdr">{logo}
<h1>{tpl_title}</h1>
<div>{lbl_type}: {tpl['doc_type']} · {c_info['code']} ({acct_cfg['standard']}) · v{tpl['version']}</div>
{meta_line}
</div>
<p><strong>{lbl_from}:</strong> {company_name}<br/>
Tax ID: {company.get('tax_id') or '-'}<br/>
{company.get('address') or ''}</p>
<p><strong>{lbl_to}:</strong> {party_name}</p>
<table>
<thead><tr><th>{lbl_item}</th><th>{lbl_qty}</th><th>{lbl_unit}</th><th>{lbl_amt}</th></tr></thead>
<tbody>{rows}</tbody>
</table>
<div class="tot">
<div>{lbl_sub}: {float(subtotal):,.2f} {currency}</div>
{vat_block}
<div><strong>{lbl_grand}: {float(grand):,.2f} {currency}</strong></div>
</div>
<div class="foot">{company_name} — {acct_cfg['tax_filing_form']}</div>
</body></html>"""


def bot_chat(template_id: str, message: str, lang: str = "th") -> dict[str, Any]:
    tpl = get_template(template_id)
    is_en = str(lang or "th").lower().startswith("en")
    msg = (message or "").strip().lower()
    reply_bits = []
    if "#" in message:
        # crude color extract
        for part in message.replace(",", " ").split():
            if part.startswith("#") and len(part) >= 4:
                tpl["theme_color"] = part[:7]
                reply_bits.append(
                    f"Primary color set to {tpl['theme_color']}"
                    if is_en
                    else f"ตั้งสีหลักเป็น {tpl['theme_color']}"
                )
                break
    if "ซ่อนภาษี" in message or "hide vat" in msg or "no vat" in msg:
        tpl["show_vat"] = False
        reply_bits.append("VAT row hidden" if is_en else "ซ่อนแถว VAT แล้ว")
    if "แสดงภาษี" in message or "show vat" in msg:
        tpl["show_vat"] = True
        reply_bits.append("VAT row shown" if is_en else "แสดง VAT แล้ว")
    if "logo" in msg or "โลโก้" in message:
        for part in message.split():
            if part.startswith("http"):
                tpl["logo_url"] = part
                reply_bits.append("Logo added" if is_en else "ใส่โลโก้แล้ว")
                break
        else:
            reply_bits.append(
                "Please include a logo URL, e.g. https://..."
                if is_en
                else "ส่ง URL โลโก้มาด้วย เช่น https://..."
            )
    if not reply_bits:
        reply_bits.append(
            "Template updated (demo) — try 'change color to #16a34a' or 'hide vat'"
            if is_en
            else "ปรับเทมเพลตจำลองแล้ว — ลองสั่งเช่น 'เปลี่ยนสีเป็น #16a34a' หรือ 'ซ่อนภาษี'"
        )
    tpl["version"] = int(tpl.get("version") or 1) + 1
    # persist mutation
    for i, row in enumerate(_ensure_templates()):
        if row["id"] == template_id:
            _ensure_templates()[i] = tpl
            break
    html = render_preview_html(template_id, lang=lang)
    return {"reply": " · ".join(reply_bits), "preview_html": html, "template": copy.deepcopy(tpl)}

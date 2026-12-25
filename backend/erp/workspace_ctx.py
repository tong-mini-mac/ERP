"""Per-email SQL-backed workspace manager with ContextVar request scoping.

Each signed-in email gets its own isolated copy of ERP state stored in SQL
(`trial_workspaces`). Mutations inside any FastAPI request automatically persist
back to SQL so returning with the same email restores all user edits & country rules.
"""

from __future__ import annotations

import contextvars
import threading
from copy import deepcopy
from typing import Any

from erp import country_rules as cr
from erp import payroll_th
from erp.seeds import build_all
from erp.sql_store import STORE

_CACHE_LOCK = threading.RLock()
_WS_CACHE: dict[str, dict[str, Any]] = {}
_CURRENT_EMAIL: contextvars.ContextVar[str] = contextvars.ContextVar("erp_current_email", default="")
_CURRENT_WS: contextvars.ContextVar[dict[str, Any] | None] = contextvars.ContextVar("erp_current_ws", default=None)

# Keys persisted per email in SQL
_PERSISTED_KEYS = (
    "COUNTRY_CODE",
    "CURRENCY",
    "TENANT",
    "COMPANY",
    "BRANCHES",
    "DEPARTMENTS",
    "CHART_OF_ACCOUNTS",
    "MEMBERS",
    "EMPLOYEES",
    "CUSTOMERS",
    "VENDORS",
    "SKUS",
    "WAREHOUSES",
    "LOTS",
    "STOCK_MOVEMENTS",
    "STOCK_ALERTS",
    "INVOICES",
    "BILLING_NOTES",
    "RECEIPTS",
    "CREDIT_NOTES",
    "DEBIT_NOTES",
    "GL_ENTRIES",
    "INCOME_STATEMENTS",
    "BALANCE_SHEET",
    "ACCOUNTING_DOCUMENTS",
    "ACCOUNTING_TYPES",
    "ACCOUNTING_TEMPLATES",
    "PROCUREMENT_PRS",
    "PURCHASE_ORDERS",
    "WORKFLOW_INBOX",
    "ATTENDANCE",
    "LEAVE_REQUESTS",
    "LEAVE_PENDING",
    "LEAVE_BALANCES",
    "PAYROLL_RUNS",
    "HR_DASHBOARD",
    "DEMO_SCENARIOS",
    "FINANCE_COUNTRIES",
    "CAMPAIGNS_PRE",
    "CAMPAIGNS_PRESENT",
    "CAMPAIGNS_POST",
    "ONBOARDING",
    "DOCUMENT_SCANS",
    "ENTERPRISE_RULES",
    "CUSTOM_FIELD_DEFS",
    "CUSTOM_FIELD_VALUES",
    "AUDIT_EVENTS",
    "WORKFLOW_DEFINITIONS",
    "ROLES",
    "SSO_CONFIG",
)


def _default_enterprise_rules() -> list[dict[str, Any]]:
    return [
        {
            "id": "rule-po-100k",
            "name": "High-Value PO / Tender Approval (> 100,000)",
            "event_type": "procurement.tender.award",
            "active": True,
            "conditions": {"budget_gt": 100000},
            "actions": ["require_public_board", "require_manager_approval"],
        },
        {
            "id": "rule-petty-10k",
            "name": "Petty Cash Single-Receipt Cap (<= 10,000)",
            "event_type": "procurement.petty_cash.purchase",
            "active": True,
            "conditions": {"amount_lte": 10000, "float_thb": 50000},
            "actions": ["scan_receipt_first", "reconcile_month_end"],
        },
        {
            "id": "rule-stock-reorder",
            "name": "Auto-PR Alert on Low Stock",
            "event_type": "stock.sku.below_reorder",
            "active": True,
            "conditions": {"qty_lte_reorder_point": True},
            "actions": ["notify_purchasing", "suggest_pr"],
        },
        {
            "id": "rule-ar-overdue",
            "name": "Overdue Tax Invoice Escalation (> 10 days)",
            "event_type": "finance.invoice.overdue",
            "active": True,
            "conditions": {"days_overdue_gt": 10},
            "actions": ["flag_cfo_brief", "notify_accounting"],
        },
    ]


def _default_custom_field_defs() -> list[dict[str, Any]]:
    return [
        {
            "id": "cf-cost-center",
            "entity_type": "purchase_requisition",
            "key": "cost_center",
            "label": "Cost Center",
            "field_type": "text",
            "required": True,
        },
        {
            "id": "cf-project-code",
            "entity_type": "purchase_requisition",
            "key": "project_code",
            "label": "Project Code",
            "field_type": "text",
            "required": False,
        },
        {
            "id": "cf-branch-code",
            "entity_type": "invoice",
            "key": "branch_code",
            "label": "Branch Code (HQ / ASK)",
            "field_type": "select",
            "options": ["HQ", "ASK"],
            "required": True,
        },
        {
            "id": "cf-tor-ref",
            "entity_type": "tender",
            "key": "tor_reference",
            "label": "TOR Reference No.",
            "field_type": "text",
            "required": True,
        },
    ]


def _default_audit_events(email: str) -> list[dict[str, Any]]:
    return [
        {
            "id": "aud-108",
            "action": "procurement.tender.evaluated",
            "actor": "procurement_manager@thaitrade.demo",
            "resource": "tender-hv-001",
            "detail": "AI TOR-fit + lowest-price evaluation completed (3 bids)",
            "at": "2026-09-07T09:42:00Z",
        },
        {
            "id": "aud-107",
            "action": "finance.invoice.posted_gl",
            "actor": "finance@thaitrade.demo",
            "resource": "INV-TT-2026-001",
            "detail": "Auto-posted AR/Revenue + Tax journal entry",
            "at": "2026-09-07T09:15:00Z",
        },
        {
            "id": "aud-106",
            "action": "hr.payroll.calculated",
            "actor": "hr@thaitrade.demo",
            "resource": "payroll-2026-09",
            "detail": "Calculated statutory payroll run for 50 employees",
            "at": "2026-09-07T08:50:00Z",
        },
        {
            "id": "aud-103",
            "action": "sandbox.session.open",
            "actor": email,
            "resource": "erp-demo",
            "detail": "Trial workspace initialized with SQL persistence",
            "at": "2026-09-06T10:00:00Z",
        },
    ]


def _default_workflow_definitions() -> list[dict[str, Any]]:
    return [
        {
            "id": "wf-def-pr",
            "name": "PR Approval (Band B: 10,001 – 100,000)",
            "document_type": "purchase_requisition",
            "active": True,
            "steps": [
                {"step": 1, "role": "department_head", "label": "Department Head Review"},
                {"step": 2, "role": "procurement_manager", "label": "Procurement Manager Approval"},
            ],
        },
        {
            "id": "wf-def-tender",
            "name": "High-Value Tender Award (> 100,000)",
            "document_type": "tender_award",
            "active": True,
            "steps": [
                {"step": 1, "role": "ai_evaluator", "label": "AI TOR-Fit & Lowest Bid Check"},
                {"step": 2, "role": "procurement_manager", "label": "Procurement Manager Sign-off"},
                {"step": 3, "role": "cfo", "label": "CFO / Owner Final Award"},
            ],
        },
        {
            "id": "wf-def-payroll",
            "name": "Monthly Payroll Release (Statutory Tax + SS)",
            "document_type": "payroll_run",
            "active": True,
            "steps": [
                {"step": 1, "role": "hr_manager", "label": "HR Verification"},
                {"step": 2, "role": "finance_manager", "label": "Finance & Bank File Release"},
            ],
        },
        {
            "id": "wf-def-leave",
            "name": "Employee Leave Approval",
            "document_type": "leave_request",
            "active": True,
            "steps": [
                {"step": 1, "role": "manager", "label": "Line Manager Approval"},
                {"step": 2, "role": "hr", "label": "HR Balance Sync"},
            ],
        },
    ]


def apply_country_and_profile(
    ws: dict[str, Any],
    *,
    country_code: str,
    account: dict[str, Any] | None = None,
) -> None:
    """Adapt workspace accounting/tax, currency, payroll/labor law, and company profile."""
    cc = cr.normalize_country(country_code)
    c = cr.get_country(cc)
    acct = c["accounting"]
    labor = c["labor"]
    currency = c["currency"]
    tax_rate = float(acct["tax_rate"])
    fx = float(c.get("fx_from_thb") or 1.0)

    ws["COUNTRY_CODE"] = cc
    ws["CURRENCY"] = currency
    ws["FINANCE_COUNTRIES"] = cr.list_countries()

    # Sync Tenant & Company profile
    if isinstance(ws.get("TENANT"), dict):
        ws["TENANT"]["country_code"] = cc
        ws["TENANT"]["currency"] = currency
        ws["TENANT"]["tax_name"] = acct["tax_name"]
        ws["TENANT"]["tax_rate"] = tax_rate
        ws["TENANT"]["accounting_standard"] = acct["standard"]
        ws["TENANT"]["labor_law"] = labor["law_name"]

    if isinstance(ws.get("COMPANY"), dict):
        ws["COMPANY"]["country_code"] = cc
        ws["COMPANY"]["currency"] = currency
        ws["COMPANY"]["tax_name"] = acct["tax_name"]
        ws["COMPANY"]["tax_rate"] = tax_rate

    if account:
        comp_name = (account.get("company_name") or "").strip()
        if comp_name:
            ws["COMPANY"]["legal_name"] = comp_name
            ws["TENANT"]["name"] = comp_name
        if account.get("tax_id"):
            ws["COMPANY"]["tax_id"] = account["tax_id"]
            ws["TENANT"]["tax_id"] = account["tax_id"]
        if account.get("address"):
            ws["COMPANY"]["address"] = account["address"]
            ws["TENANT"]["address"] = account["address"]
        if account.get("phone"):
            ws["COMPANY"]["phone"] = account["phone"]
            ws["TENANT"]["phone"] = account["phone"]

    # Update Chart of Accounts VAT/Tax label dynamically
    for coa_row in ws.get("CHART_OF_ACCOUNTS") or []:
        if coa_row.get("code") == "2200":
            coa_row["name"] = f"{acct['tax_name']} payable ({int(round(tax_rate*1000))/10:g}%)"
            coa_row["name_th"] = f"{acct['tax_name_th']} ค้างจ่าย"

    # Update employee base salaries (preserve salary_thb so switching countries is lossless!)
    employees = ws.get("EMPLOYEES") or []
    for emp in employees:
        if "salary_thb" not in emp:
            emp["salary_thb"] = float(emp.get("salary") or 30000.0)
        emp["salary"] = round(float(emp["salary_thb"]) * fx, 2)
        emp["currency"] = currency

    # Recalculate Payroll runs & Leave balances with the active country's labor law!
    attendance = ws.get("ATTENDANCE") or []
    leave_reqs = ws.get("LEAVE_REQUESTS") or []
    ws["LEAVE_BALANCES"] = payroll_th.leave_balances(
        employees, leave_reqs, year=2026, country_code=cc
    )
    existing_runs = ws.get("PAYROLL_RUNS") or []
    periods = [
        (r.get("period") or "2026-08", r.get("status") or "paid", r.get("id"))
        for r in existing_runs
    ] or [("2026-08", "paid", "pay-2026-08"), ("2026-09", "draft", "pay-2026-09")]
    new_runs = [
        payroll_th.build_payroll_run(
            employees,
            period=p,
            status=st,
            attendance=attendance,
            run_id=rid,
            country_code=cc,
        )
        for p, st, rid in periods
    ]
    ws["PAYROLL_RUNS"] = new_runs
    if isinstance(ws.get("HR_DASHBOARD"), dict) and new_runs:
        latest = new_runs[0]
        ws["HR_DASHBOARD"]["country"] = cc
        ws["HR_DASHBOARD"]["currency"] = currency
        ws["HR_DASHBOARD"]["labor_law"] = labor["law_name"]
        ws["HR_DASHBOARD"]["payroll_total_net"] = latest["total_net"]
        ws["HR_DASHBOARD"]["payroll_total_sso"] = latest["total_sso_employee"]

    # Update invoice currency & tax rate cleanly (preserve base_subtotal_thb for lossless switching)
    for inv in ws.get("INVOICES") or []:
        if "subtotal_thb" not in inv:
            inv["subtotal_thb"] = float(inv.get("subtotal") or 0)
        sub = round(float(inv["subtotal_thb"]) * fx, 2)
        tax_amt = round(sub * tax_rate, 2)
        inv["subtotal"] = sub
        inv["vat"] = tax_amt
        inv["tax_name"] = acct["tax_name"]
        inv["tax_rate"] = tax_rate
        inv["total"] = round(sub + tax_amt, 2)
        inv["currency"] = currency

    # Reconcile receipts and existing journal entries after currency/tax changes.
    from erp.gl_posting import reconcile_invoice_postings
    reconcile_invoice_postings(
        ws.get("GL_ENTRIES") or [],
        ws.get("INVOICES") or [],
        ws.get("RECEIPTS") or [],
    )

    if isinstance(ws.get("BALANCE_SHEET"), dict):
        ws["BALANCE_SHEET"]["currency"] = currency


def build_fresh_workspace(
    email: str,
    *,
    country_code: str = "TH",
    account: dict[str, Any] | None = None,
) -> dict[str, Any]:
    raw = build_all()
    ws: dict[str, Any] = {k: raw[k] for k in _PERSISTED_KEYS if k in raw}
    ws["ENTERPRISE_RULES"] = _default_enterprise_rules()
    ws["CUSTOM_FIELD_DEFS"] = _default_custom_field_defs()
    ws["CUSTOM_FIELD_VALUES"] = {}
    ws["AUDIT_EVENTS"] = _default_audit_events(email)
    ws["WORKFLOW_DEFINITIONS"] = _default_workflow_definitions()
    ws["ROLES"] = [
        {"id": "owner", "name": "Owner", "slug": "owner", "permissions": ["read", "write", "approve", "admin"]},
        {"id": "finance", "name": "Finance", "slug": "finance", "permissions": ["read", "write", "approve"]},
        {"id": "hr", "name": "HR", "slug": "hr", "permissions": ["read", "write"]},
    ]
    ws["SSO_CONFIG"] = {
        "enabled": False,
        "provider": "oidc",
        "issuer_url": "",
        "client_id": "",
        "domain": "",
        "demo": True,
        "isolated_from_atlas": True,
        "synth_data_only": True,
    }
    apply_country_and_profile(ws, country_code=country_code, account=account)
    return ws


def get_or_create_workspace(
    email: str,
    *,
    country_code: str | None = None,
    account: dict[str, Any] | None = None,
) -> dict[str, Any]:
    em = email.strip().lower()
    with _CACHE_LOCK:
        cached = _WS_CACHE.get(em)
        if cached is not None:
            return cached

        # Try loading persisted workspace from SQL
        loaded = STORE.load_workspace(em)
        if loaded is not None:
            # Backfill any newly added keys if schema evolved
            if "ENTERPRISE_RULES" not in loaded:
                loaded["ENTERPRISE_RULES"] = _default_enterprise_rules()
            if "CUSTOM_FIELD_DEFS" not in loaded:
                loaded["CUSTOM_FIELD_DEFS"] = _default_custom_field_defs()
            if "CUSTOM_FIELD_VALUES" not in loaded:
                loaded["CUSTOM_FIELD_VALUES"] = {}
            if "AUDIT_EVENTS" not in loaded:
                loaded["AUDIT_EVENTS"] = _default_audit_events(em)
            if "WORKFLOW_DEFINITIONS" not in loaded:
                loaded["WORKFLOW_DEFINITIONS"] = _default_workflow_definitions()
            if "ROLES" not in loaded:
                loaded["ROLES"] = [
                    {"id": "owner", "name": "Owner", "slug": "owner", "permissions": ["read", "write", "approve", "admin"]},
                    {"id": "finance", "name": "Finance", "slug": "finance", "permissions": ["read", "write", "approve"]},
                    {"id": "hr", "name": "HR", "slug": "hr", "permissions": ["read", "write"]},
                ]
            if "SSO_CONFIG" not in loaded:
                loaded["SSO_CONFIG"] = {
                    "enabled": False,
                    "provider": "oidc",
                    "issuer_url": "",
                    "client_id": "",
                    "domain": "",
                    "demo": True,
                    "isolated_from_atlas": True,
                    "synth_data_only": True,
                }
            if "FINANCE_COUNTRIES" not in loaded or len(loaded.get("FINANCE_COUNTRIES") or []) < 2:
                loaded["FINANCE_COUNTRIES"] = cr.list_countries()
            _WS_CACHE[em] = loaded
            return loaded

        acct = account or STORE.get_account(em)
        cc = cr.normalize_country(country_code or (acct or {}).get("country_code") or "TH")
        ws = build_fresh_workspace(em, country_code=cc, account=acct)
        saved_at = STORE.save_workspace(em, cc, ws)
        ws["_saved_at"] = saved_at
        _WS_CACHE[em] = ws
        return ws


def persist_workspace(email: str) -> str | None:
    em = email.strip().lower()
    with _CACHE_LOCK:
        ws = _WS_CACHE.get(em)
        if ws is None:
            return None
        cc = cr.normalize_country(ws.get("COUNTRY_CODE") or "TH")
        saved_at = STORE.save_workspace(em, cc, ws)
        ws["_saved_at"] = saved_at
        return saved_at


def reset_user_workspace(email: str, *, country_code: str | None = None) -> dict[str, Any]:
    em = email.strip().lower()
    acct = STORE.get_account(em)
    cc = cr.normalize_country(country_code or (acct or {}).get("country_code") or "TH")
    with _CACHE_LOCK:
        STORE.delete_workspace(em)
        ws = build_fresh_workspace(em, country_code=cc, account=acct)
        saved_at = STORE.save_workspace(em, cc, ws)
        ws["_saved_at"] = saved_at
        _WS_CACHE[em] = ws
        return ws


def bind_request_workspace(email: str) -> tuple[contextvars.Token, contextvars.Token]:
    em = email.strip().lower()
    ws = get_or_create_workspace(em)
    t1 = _CURRENT_EMAIL.set(em)
    t2 = _CURRENT_WS.set(ws)
    return t1, t2


def unbind_request_workspace(tokens: tuple[contextvars.Token, contextvars.Token]) -> None:
    _CURRENT_EMAIL.reset(tokens[0])
    _CURRENT_WS.reset(tokens[1])


def current_workspace() -> dict[str, Any] | None:
    return _CURRENT_WS.get()


def current_email() -> str:
    return _CURRENT_EMAIL.get()


class SeedProxy:
    """Transparent proxy over `erp.demo_seed` that serves per-email SQL workspace data
    when a request workspace is bound, falling back to base demo_seed otherwise."""

    def __init__(self, base_module: Any) -> None:
        object.__setattr__(self, "_base", base_module)

    def __getattr__(self, name: str) -> Any:
        ws = _CURRENT_WS.get()
        if ws is not None and name in ws:
            return ws[name]
        return getattr(object.__getattribute__(self, "_base"), name)

    def __setattr__(self, name: str, value: Any) -> None:
        ws = _CURRENT_WS.get()
        if ws is not None and name in _PERSISTED_KEYS:
            ws[name] = value
            return
        setattr(object.__getattribute__(self, "_base"), name, value)

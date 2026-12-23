"""Multi-country payroll & leave engine (default TH, supports 9 countries via country_rules).

Rules are intentionally simplified for ERP-Demo (sandbox walkthrough), not a full
statutory tax / social security filing engine.
"""

from __future__ import annotations

from typing import Any

from erp import country_rules as cr

# Legacy TH constants (preserved for backwards compatibility)
SSO_WAGE_CAP = 15_000.0
SSO_RATE = 0.05
PERSONAL_ALLOWANCE_YEAR = 60_000.0
WORKING_DAYS_PER_MONTH = 30.0
LATE_PENALTY_THB = 100.0
LATES_AS_HALF_DAY = 3

LEAVE_ENTITLEMENTS = {
    "annual": 6.0,
    "sick": 30.0,
    "personal": 3.0,
}

_PIT_BRACKETS: list[tuple[float, float]] = [
    (150_000, 0.00),
    (300_000, 0.05),
    (500_000, 0.10),
    (750_000, 0.15),
    (1_000_000, 0.20),
    (2_000_000, 0.25),
    (5_000_000, 0.30),
    (float("inf"), 0.35),
]


def _r2(n: float) -> float:
    return round(float(n) + 1e-9, 2)


def _progressive_tax(taxable_annual: float, brackets: list[tuple[float, float]]) -> float:
    remaining = max(taxable_annual, 0.0)
    prev_cap = 0.0
    tax = 0.0
    for cap, rate in brackets:
        slice_amt = min(remaining, cap - prev_cap)
        if slice_amt <= 0:
            break
        tax += slice_amt * rate
        remaining -= slice_amt
        prev_cap = cap
        if remaining <= 0:
            break
    return _r2(tax)


def sso_employee(gross: float, country_code: str = "TH") -> float:
    c = cr.get_country(country_code)
    ss = c["labor"]["social_security"]
    threshold = float(ss.get("threshold") or 0.0)
    cap = float(ss.get("wage_cap") or 0.0)
    rate = float(ss.get("employee_rate") or 0.0)
    if rate <= 0 or gross <= threshold:
        return 0.0
    taxable = max(0.0, gross - threshold)
    if cap > 0:
        taxable = min(taxable, max(0.0, cap - threshold))
    return _r2(taxable * rate)


def sso_employer(gross: float, country_code: str = "TH") -> float:
    c = cr.get_country(country_code)
    ss = c["labor"]["social_security"]
    threshold = float(ss.get("threshold") or 0.0)
    cap = float(ss.get("wage_cap") or 0.0)
    rate = float(ss.get("employer_rate") or 0.0)
    if rate <= 0 or gross <= threshold:
        return 0.0
    taxable = max(0.0, gross - threshold)
    if cap > 0:
        taxable = min(taxable, max(0.0, cap - threshold))
    return _r2(taxable * rate)


def annual_pit(taxable_annual: float, country_code: str = "TH") -> float:
    c = cr.get_country(country_code)
    brackets = c["labor"]["withholding_tax"]["brackets"]
    return _progressive_tax(taxable_annual, brackets)


def withholding_tax_monthly(gross: float, sso_emp: float, country_code: str = "TH") -> float:
    c = cr.get_country(country_code)
    wht = c["labor"]["withholding_tax"]
    allowance = float(wht.get("personal_allowance_annual") or 0.0)
    annual_gross = gross * 12.0
    annual_sso = sso_emp * 12.0
    taxable = max(0.0, annual_gross - annual_sso - allowance)
    return _r2(_progressive_tax(taxable, wht["brackets"]) / 12.0)


def attendance_counts(
    attendance: list[dict[str, Any]],
    employee_id: str,
    period: str,
) -> dict[str, Any]:
    """Count present/late/absent for YYYY-MM period."""
    present = late = absent = 0
    for row in attendance:
        if row.get("employee_id") != employee_id:
            continue
        day = str(row.get("date") or "")
        if not day.startswith(period):
            continue
        st = (row.get("status") or "").lower()
        if st == "late":
            late += 1
        elif st == "absent":
            absent += 1
        elif st == "present":
            present += 1
    return {
        "present_days": present,
        "late_days": late,
        "absent_days": absent,
    }


def attendance_deduction(
    gross: float, counts: dict[str, Any], country_code: str = "TH"
) -> dict[str, Any]:
    c = cr.get_country(country_code)
    work_days = float(c["labor"].get("working_days_per_month") or WORKING_DAYS_PER_MONTH)
    fx = float(c.get("fx_from_thb") or 1.0)
    late_pen = _r2(LATE_PENALTY_THB * fx)
    daily = _r2(gross / work_days) if gross else 0.0
    absent = int(counts.get("absent_days") or 0)
    late = int(counts.get("late_days") or 0)
    absent_amt = _r2(absent * daily)
    late_flat = _r2(late * late_pen)
    half_days = (late // LATES_AS_HALF_DAY) * 0.5
    late_day_amt = _r2(half_days * daily)
    total = _r2(absent_amt + late_flat + late_day_amt)
    return {
        "daily_rate": daily,
        "absent_days": absent,
        "late_days": late,
        "absent_deduction": absent_amt,
        "late_penalty": late_flat,
        "late_half_day_deduction": late_day_amt,
        "attendance_deduction": total,
        "notes": [
            f"Absent {absent} day(s) × {daily:.2f}",
            f"Late {late} × {late_pen:.2f} {c['currency']}"
            + (f" + {half_days:g} unpaid half-day" if half_days else ""),
        ],
    }


def _employee_salary_local(employee: dict[str, Any], country_code: str) -> float:
    base_thb = float(employee.get("salary_thb") or employee.get("salary") or 0)
    if employee.get("currency") == cr.get_country(country_code)["currency"] and employee.get("salary"):
        return _r2(float(employee["salary"]))
    fx = float(cr.get_country(country_code).get("fx_from_thb") or 1.0)
    return _r2(base_thb * fx)


def calculate_payslip(
    employee: dict[str, Any],
    *,
    period: str,
    attendance: list[dict[str, Any]] | None = None,
    status: str = "calculated",
    country_code: str = "TH",
) -> dict[str, Any]:
    """Country-aware payslip: gross → statutory social security → WHT → attendance → net."""
    cc = cr.normalize_country(country_code)
    c = cr.get_country(cc)
    ss = c["labor"]["social_security"]
    wht_cfg = c["labor"]["withholding_tax"]
    currency = c["currency"]

    gross = _employee_salary_local(employee, cc)
    counts = attendance_counts(attendance or [], str(employee.get("id") or ""), period)
    attn = attendance_deduction(gross, counts, country_code=cc)

    sso_emp = sso_employee(gross, country_code=cc)
    sso_er = sso_employer(gross, country_code=cc)
    wht = withholding_tax_monthly(gross, sso_emp, country_code=cc)
    attendance_ded = float(attn["attendance_deduction"])

    total_deductions = _r2(sso_emp + wht + attendance_ded)
    net = _r2(max(0.0, gross - total_deductions))

    return {
        "employee_id": employee.get("id"),
        "employee": employee.get("full_name") or employee.get("name"),
        "code": employee.get("code"),
        "department": employee.get("department"),
        "period": period,
        "country": cc,
        "currency": currency,
        "status": status,
        "gross": _r2(gross),
        "earnings": [
            {
                "code": "BASIC",
                "name": "เงินเดือน / Basic salary",
                "name_en": "Basic salary",
                "amount": _r2(gross),
            },
        ],
        "deductions": [
            {
                "code": ss["code"],
                "name": ss["name_th"],
                "name_en": ss["name_en"],
                "amount": sso_emp,
                "meta": {
                    "rate": ss["employee_rate"],
                    "wage_cap": ss["wage_cap"],
                    "threshold": ss["threshold"],
                },
            },
            {
                "code": wht_cfg["code"],
                "name": wht_cfg["name_th"],
                "name_en": wht_cfg["name_en"],
                "amount": wht,
                "meta": {"method": f"annualise_progressive_{cc.lower()}"},
            },
            {
                "code": "ATTN",
                "name": "หักขาดงาน / สาย",
                "name_en": "Absent / Late Deduction",
                "amount": attendance_ded,
                "meta": attn,
            },
        ],
        "employer_contributions": [
            {
                "code": ss["employer_code"],
                "name": ss["employer_name_th"],
                "name_en": ss["employer_name_en"],
                "amount": sso_er,
            }
        ],
        "sso_employee": sso_emp,
        "sso_employer": sso_er,
        "withholding_tax": wht,
        "attendance": attn,
        "total_deductions": total_deductions,
        "net": net,
        "net_pay": net,
        "salary": _r2(gross),
    }


def build_payroll_run(
    employees: list[dict[str, Any]],
    *,
    period: str,
    status: str,
    attendance: list[dict[str, Any]] | None = None,
    run_id: str | None = None,
    country_code: str = "TH",
) -> dict[str, Any]:
    cc = cr.normalize_country(country_code)
    c = cr.get_country(cc)
    lines = [
        calculate_payslip(
            e,
            period=period,
            attendance=attendance,
            status=status,
            country_code=cc,
        )
        for e in employees
    ]
    total_gross = _r2(sum(float(x["gross"]) for x in lines))
    total_net = _r2(sum(float(x["net"]) for x in lines))
    total_sso = _r2(sum(float(x["sso_employee"]) for x in lines))
    total_sso_er = _r2(sum(float(x["sso_employer"]) for x in lines))
    total_wht = _r2(sum(float(x["withholding_tax"]) for x in lines))
    total_attn = _r2(sum(float(x["attendance"]["attendance_deduction"]) for x in lines))
    return {
        "id": run_id or f"pay-{period}",
        "period": period,
        "status": status,
        "currency": c["currency"],
        "total": total_net,
        "total_net": total_net,
        "total_gross": total_gross,
        "total_sso_employee": total_sso,
        "total_sso_employer": total_sso_er,
        "total_withholding_tax": total_wht,
        "total_attendance_deduction": total_attn,
        "employee_count": len(lines),
        "lines": lines,
        "country": cc,
        "labor_law": c["labor"]["law_name"],
        "labor_law_th": c["labor"]["law_name_th"],
        "standard_hours_per_week": c["labor"]["standard_hours_per_week"],
        "overtime_multiplier": c["labor"]["overtime_multiplier"],
        "social_security_label": c["labor"]["social_security"]["name_en"],
        "social_security_label_th": c["labor"]["social_security"]["name_th"],
        "calc_version": f"{cc.lower()}-demo-v2",
    }


def leave_entitlements_for(country_code: str = "TH") -> dict[str, float]:
    c = cr.get_country(country_code)
    return dict(c["labor"]["leave_entitlements"])


def leave_balances(
    employees: list[dict[str, Any]],
    leave_requests: list[dict[str, Any]],
    *,
    year: int = 2026,
    country_code: str = "TH",
) -> list[dict[str, Any]]:
    """Per-employee leave balances using the active country's labor law entitlements."""
    entitlements = leave_entitlements_for(country_code)
    used: dict[str, dict[str, float]] = {}
    for req in leave_requests:
        if (req.get("status") or "").lower() != "approved":
            continue
        emp_id = str(req.get("employee_id") or "")
        typ = str(req.get("type") or req.get("leave_type") or "annual").lower()
        if typ not in entitlements:
            typ = "annual"
        days = float(req.get("days") or 0)
        bucket = used.setdefault(emp_id, {k: 0.0 for k in entitlements})
        bucket[typ] = _r2(bucket.get(typ, 0.0) + days)

    out: list[dict[str, Any]] = []
    for emp in employees:
        emp_id = str(emp.get("id") or "")
        u = used.get(emp_id, {})
        types = []
        for typ, entitled in entitlements.items():
            used_days = _r2(float(u.get(typ, 0.0)))
            remaining = _r2(max(0.0, entitled - used_days))
            types.append(
                {
                    "type": typ,
                    "name": {
                        "annual": "ลาพักร้อน",
                        "sick": "ลาป่วย",
                        "personal": "ลากิจ",
                    }.get(typ, typ),
                    "name_en": {
                        "annual": "Annual Leave",
                        "sick": "Sick Leave",
                        "personal": "Personal Leave",
                    }.get(typ, typ),
                    "entitled": entitled,
                    "used": used_days,
                    "remaining": remaining,
                    "pending": 0.0,
                }
            )
        pending_by_type = {k: 0.0 for k in entitlements}
        for req in leave_requests:
            if req.get("employee_id") != emp_id:
                continue
            if (req.get("status") or "").lower() != "pending":
                continue
            typ = str(req.get("type") or "annual").lower()
            if typ not in pending_by_type:
                typ = "annual"
            pending_by_type[typ] = _r2(pending_by_type[typ] + float(req.get("days") or 0))
        for row in types:
            row["pending"] = pending_by_type.get(row["type"], 0.0)

        out.append(
            {
                "employee_id": emp_id,
                "employee": emp.get("full_name") or emp.get("name"),
                "code": emp.get("code"),
                "year": year,
                "country": cr.normalize_country(country_code),
                "balances": types,
                "total_remaining": _r2(sum(t["remaining"] for t in types)),
            }
        )
    return out

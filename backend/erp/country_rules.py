"""Country detection and localized Accounting + Labor Law rules (9 countries).

Supported countries:
  TH (Thailand), SG (Singapore), MY (Malaysia), VN (Vietnam),
  JP (Japan), US (United States), GB (United Kingdom), AU (Australia), DE (Germany).

Rules are structured for ERP-Demo walkthroughs (sandbox calculations, not a legal filing engine).
"""

from __future__ import annotations

import ipaddress
import json
import urllib.request
from copy import deepcopy
from typing import Any

COUNTRIES: dict[str, dict[str, Any]] = {
    "TH": {
        "code": "TH",
        "flag": "🇹🇭",
        "name": "Thailand",
        "name_th": "ประเทศไทย",
        "currency": "THB",
        "currency_symbol": "฿",
        "fx_from_thb": 1.0,
        "default_lang": "th",
        "accounting": {
            "standard": "TFRS (Thai Financial Reporting Standards)",
            "tax_name": "VAT",
            "tax_name_th": "ภาษีมูลค่าเพิ่ม (VAT)",
            "tax_rate": 0.07,
            "tax_filing_form": "PP30 (ภ.พ.30)",
            "tax_authority": "Revenue Department (กรมสรรพากร)",
            "wht_note": "Withholding tax 1–5% on services/rent (PND 3/53)",
            "wht_note_th": "หัก ณ ที่จ่าย 1–5% สำหรับค่าบริการ/ค่าเช่า (ภ.ง.ด.3/53)",
        },
        "labor": {
            "law_name": "Labor Protection Act B.E. 2541",
            "law_name_th": "พ.ร.บ.คุ้มครองแรงงาน พ.ศ. 2541",
            "standard_hours_per_week": 48,
            "overtime_multiplier": 1.5,
            "working_days_per_month": 30.0,
            "leave_entitlements": {"annual": 6.0, "sick": 30.0, "personal": 3.0},
            "social_security": {
                "code": "SSO",
                "name_en": "Social Security (Employee 5%)",
                "name_th": "ประกันสังคม (ลูกจ้าง 5%)",
                "employer_code": "SSO_ER",
                "employer_name_en": "Social Security (Employer 5%)",
                "employer_name_th": "ประกันสังคม (นายจ้าง 5%)",
                "employee_rate": 0.05,
                "employer_rate": 0.05,
                "wage_cap": 15000.0,
                "threshold": 0.0,
            },
            "withholding_tax": {
                "code": "WHT",
                "name_en": "Withholding Tax (PIT Est.)",
                "name_th": "ภาษีหัก ณ ที่จ่าย (ภ.ง.ด.1 ประมาณการ)",
                "personal_allowance_annual": 60000.0,
                "brackets": [
                    (150000, 0.00),
                    (300000, 0.05),
                    (500000, 0.10),
                    (750000, 0.15),
                    (1000000, 0.20),
                    (2000000, 0.25),
                    (5000000, 0.30),
                    (float("inf"), 0.35),
                ],
            },
        },
    },
    "SG": {
        "code": "SG",
        "flag": "🇸🇬",
        "name": "Singapore",
        "name_th": "สิงคโปร์",
        "currency": "SGD",
        "currency_symbol": "S$",
        "fx_from_thb": 0.039,
        "default_lang": "en",
        "accounting": {
            "standard": "SFRS(I) (Singapore FRS)",
            "tax_name": "GST",
            "tax_name_th": "ภาษีสินค้าและบริการ (GST)",
            "tax_rate": 0.09,
            "tax_filing_form": "GST F5 (Quarterly)",
            "tax_authority": "IRAS",
            "wht_note": "S45 Withholding Tax on non-resident payments",
            "wht_note_th": "ภาษีหัก ณ ที่จ่ายมาตรา 45 สำหรับผู้รับต่างประเทศ",
        },
        "labor": {
            "law_name": "Employment Act (Cap. 91)",
            "law_name_th": "กฎหมายแรงงานสิงคโปร์ (Employment Act)",
            "standard_hours_per_week": 44,
            "overtime_multiplier": 1.5,
            "working_days_per_month": 26.0,
            "leave_entitlements": {"annual": 7.0, "sick": 14.0, "personal": 3.0},
            "social_security": {
                "code": "CPF",
                "name_en": "CPF Contribution (Employee 20%)",
                "name_th": "กองทุน CPF (ลูกจ้าง 20%)",
                "employer_code": "CPF_ER",
                "employer_name_en": "CPF Contribution (Employer 17%)",
                "employer_name_th": "กองทุน CPF (นายจ้าง 17%)",
                "employee_rate": 0.20,
                "employer_rate": 0.17,
                "wage_cap": 7400.0,
                "threshold": 0.0,
            },
            "withholding_tax": {
                "code": "TAX",
                "name_en": "Income Tax Provision (IRAS Est.)",
                "name_th": "ประมาณการภาษีเงินได้ (IRAS)",
                "personal_allowance_annual": 20000.0,
                "brackets": [
                    (20000, 0.00),
                    (30000, 0.02),
                    (40000, 0.035),
                    (80000, 0.07),
                    (120000, 0.115),
                    (160000, 0.15),
                    (200000, 0.18),
                    (float("inf"), 0.22),
                ],
            },
        },
    },
    "MY": {
        "code": "MY",
        "flag": "🇲🇾",
        "name": "Malaysia",
        "name_th": "มาเลเซีย",
        "currency": "MYR",
        "currency_symbol": "RM",
        "fx_from_thb": 0.13,
        "default_lang": "en",
        "accounting": {
            "standard": "MFRS / MPERS",
            "tax_name": "SST",
            "tax_name_th": "ภาษีขายและบริการ (SST)",
            "tax_rate": 0.08,
            "tax_filing_form": "SST-02 (Bi-monthly)",
            "tax_authority": "RMCD (Royal Malaysian Customs)",
            "wht_note": "LHDN PCB monthly tax deduction & e-Invoice",
            "wht_note_th": "หักภาษี PCB รายเดือนและระบบ e-Invoice (LHDN)",
        },
        "labor": {
            "law_name": "Employment Act 1955 (2022 Amendment)",
            "law_name_th": "พ.ร.บ.การจ้างงานมาเลเซีย 1955",
            "standard_hours_per_week": 45,
            "overtime_multiplier": 1.5,
            "working_days_per_month": 26.0,
            "leave_entitlements": {"annual": 8.0, "sick": 14.0, "personal": 3.0},
            "social_security": {
                "code": "EPF",
                "name_en": "EPF / KWSP (Employee 11%)",
                "name_th": "กองทุน EPF / KWSP (ลูกจ้าง 11%)",
                "employer_code": "EPF_ER",
                "employer_name_en": "EPF / KWSP (Employer 12%)",
                "employer_name_th": "กองทุน EPF / KWSP (นายจ้าง 12%)",
                "employee_rate": 0.11,
                "employer_rate": 0.12,
                "wage_cap": 50000.0,
                "threshold": 0.0,
            },
            "withholding_tax": {
                "code": "PCB",
                "name_en": "MTD / PCB Tax (LHDN Est.)",
                "name_th": "ภาษีหัก ณ ที่จ่าย PCB (LHDN)",
                "personal_allowance_annual": 9000.0,
                "brackets": [
                    (5000, 0.00),
                    (20000, 0.01),
                    (35000, 0.03),
                    (50000, 0.06),
                    (70000, 0.11),
                    (100000, 0.19),
                    (float("inf"), 0.25),
                ],
            },
        },
    },
    "VN": {
        "code": "VN",
        "flag": "🇻🇳",
        "name": "Vietnam",
        "name_th": "เวียดนาม",
        "currency": "VND",
        "currency_symbol": "₫",
        "fx_from_thb": 740.0,
        "default_lang": "en",
        "accounting": {
            "standard": "VAS (Vietnamese Accounting Standards)",
            "tax_name": "VAT",
            "tax_name_th": "ภาษีมูลค่าเพิ่ม (VAT เวียดนาม)",
            "tax_rate": 0.10,
            "tax_filing_form": "Form 01/GTGT",
            "tax_authority": "General Department of Taxation (GDT)",
            "wht_note": "Foreign Contractor Tax (FCT) & mandatory e-Invoice",
            "wht_note_th": "ภาษีผู้รับเหมาต่างประเทศ (FCT) และ e-Invoice",
        },
        "labor": {
            "law_name": "Vietnam Labor Code 2019",
            "law_name_th": "ประมวลกฎหมายแรงงานเวียดนาม 2019",
            "standard_hours_per_week": 48,
            "overtime_multiplier": 1.5,
            "working_days_per_month": 26.0,
            "leave_entitlements": {"annual": 12.0, "sick": 30.0, "personal": 3.0},
            "social_security": {
                "code": "SHUI",
                "name_en": "SI + HI + UI (Employee 10.5%)",
                "name_th": "ประกันสังคม/สุขภาพ/ว่างงาน (ลูกจ้าง 10.5%)",
                "employer_code": "SHUI_ER",
                "employer_name_en": "SI + HI + UI (Employer 21.5%)",
                "employer_name_th": "ประกันสังคม/สุขภาพ/ว่างงาน (นายจ้าง 21.5%)",
                "employee_rate": 0.105,
                "employer_rate": 0.215,
                "wage_cap": 46800000.0,
                "threshold": 0.0,
            },
            "withholding_tax": {
                "code": "PIT",
                "name_en": "Personal Income Tax (VN PIT)",
                "name_th": "ภาษีเงินได้บุคคลธรรมดาเวียดนาม (PIT)",
                "personal_allowance_annual": 132000000.0,
                "brackets": [
                    (60000000, 0.05),
                    (120000000, 0.10),
                    (216000000, 0.15),
                    (384000000, 0.20),
                    (624000000, 0.25),
                    (960000000, 0.30),
                    (float("inf"), 0.35),
                ],
            },
        },
    },
    "JP": {
        "code": "JP",
        "flag": "🇯🇵",
        "name": "Japan",
        "name_th": "ญี่ปุ่น",
        "currency": "JPY",
        "currency_symbol": "¥",
        "fx_from_thb": 4.4,
        "default_lang": "en",
        "accounting": {
            "standard": "J-GAAP / Qualified Invoice System",
            "tax_name": "JCT",
            "tax_name_th": "ภาษีบริโภคญี่ปุ่น (JCT)",
            "tax_rate": 0.10,
            "tax_filing_form": "Consumption Tax Return (NTA)",
            "tax_authority": "National Tax Agency (国税庁)",
            "wht_note": "Qualified Invoice (Tekikaku Seikyusho) registration required",
            "wht_note_th": "ระบบใบกำกับภาษีรับรอง (Qualified Invoice System)",
        },
        "labor": {
            "law_name": "Labor Standards Act (労働基準法)",
            "law_name_th": "กฎหมายมาตรฐานแรงงานญี่ปุ่น",
            "standard_hours_per_week": 40,
            "overtime_multiplier": 1.25,
            "working_days_per_month": 22.0,
            "leave_entitlements": {"annual": 10.0, "sick": 10.0, "personal": 3.0},
            "social_security": {
                "code": "SHAKAI",
                "name_en": "Social Insurance (Health + Pension ~14.5%)",
                "name_th": "ประกันสังคมและบำนาญญี่ปุ่น (~14.5%)",
                "employer_code": "SHAKAI_ER",
                "employer_name_en": "Social Insurance (Employer ~14.5%)",
                "employer_name_th": "ประกันสังคมญี่ปุ่น (นายจ้าง ~14.5%)",
                "employee_rate": 0.145,
                "employer_rate": 0.145,
                "wage_cap": 650000.0,
                "threshold": 0.0,
            },
            "withholding_tax": {
                "code": "WHT",
                "name_en": "Income Tax Withholding (源泉徴収)",
                "name_th": "ภาษีหัก ณ ที่จ่ายญี่ปุ่น",
                "personal_allowance_annual": 480000.0,
                "brackets": [
                    (1950000, 0.05),
                    (3300000, 0.10),
                    (6950000, 0.20),
                    (9000000, 0.23),
                    (18000000, 0.33),
                    (float("inf"), 0.40),
                ],
            },
        },
    },
    "US": {
        "code": "US",
        "flag": "🇺🇸",
        "name": "United States",
        "name_th": "สหรัฐอเมริกา",
        "currency": "USD",
        "currency_symbol": "$",
        "fx_from_thb": 0.029,
        "default_lang": "en",
        "accounting": {
            "standard": "US GAAP (ASC)",
            "tax_name": "Sales Tax",
            "tax_name_th": "ภาษีขายสหรัฐฯ (Sales Tax)",
            "tax_rate": 0.0825,
            "tax_filing_form": "State Sales Tax / Form 941",
            "tax_authority": "IRS & State Revenue",
            "wht_note": "1099-NEC contractor reporting & W-2 annual filing",
            "wht_note_th": "รายงาน W-2 พนักงาน และ 1099-NEC ผู้รับจ้าง",
        },
        "labor": {
            "law_name": "FLSA (Fair Labor Standards Act)",
            "law_name_th": "กฎหมายแรงงานสหรัฐฯ (FLSA)",
            "standard_hours_per_week": 40,
            "overtime_multiplier": 1.5,
            "working_days_per_month": 22.0,
            "leave_entitlements": {"annual": 10.0, "sick": 5.0, "personal": 2.0},
            "social_security": {
                "code": "FICA",
                "name_en": "FICA (SS 6.2% + Medicare 1.45%)",
                "name_th": "FICA ประกันสังคม + Medicare (7.65%)",
                "employer_code": "FICA_ER",
                "employer_name_en": "Employer FICA (7.65%)",
                "employer_name_th": "FICA ฝั่งนายจ้าง (7.65%)",
                "employee_rate": 0.0765,
                "employer_rate": 0.0765,
                "wage_cap": 14050.0,
                "threshold": 0.0,
            },
            "withholding_tax": {
                "code": "FED_TAX",
                "name_en": "Federal Income Tax Withholding (Est.)",
                "name_th": "ภาษีเงินได้รัฐบาลกลางสหรัฐฯ (ประมาณการ)",
                "personal_allowance_annual": 14600.0,
                "brackets": [
                    (11600, 0.10),
                    (47150, 0.12),
                    (100525, 0.22),
                    (191950, 0.24),
                    (243725, 0.32),
                    (float("inf"), 0.35),
                ],
            },
        },
    },
    "GB": {
        "code": "GB",
        "flag": "🇬🇧",
        "name": "United Kingdom",
        "name_th": "สหราชอาณาจักร",
        "currency": "GBP",
        "currency_symbol": "£",
        "fx_from_thb": 0.023,
        "default_lang": "en",
        "accounting": {
            "standard": "UK GAAP (FRS 102)",
            "tax_name": "VAT",
            "tax_name_th": "ภาษีมูลค่าเพิ่มสหราชอาณาจักร (UK VAT)",
            "tax_rate": 0.20,
            "tax_filing_form": "MTD VAT Return",
            "tax_authority": "HMRC",
            "wht_note": "Making Tax Digital (MTD) & RTI PAYE submissions",
            "wht_note_th": "ระบบ Making Tax Digital (MTD) และ PAYE RTI",
        },
        "labor": {
            "law_name": "Employment Rights Act 1996 / WTR",
            "law_name_th": "กฎหมายแรงงานสหราชอาณาจักร (ERA 1996)",
            "standard_hours_per_week": 40,
            "overtime_multiplier": 1.5,
            "working_days_per_month": 22.0,
            "leave_entitlements": {"annual": 28.0, "sick": 20.0, "personal": 3.0},
            "social_security": {
                "code": "NIC",
                "name_en": "National Insurance (Employee 8%)",
                "name_th": "ประกันสังคมอังกฤษ NIC (ลูกจ้าง 8%)",
                "employer_code": "NIC_ER",
                "employer_name_en": "National Insurance (Employer 13.8%)",
                "employer_name_th": "ประกันสังคมอังกฤษ NIC (นายจ้าง 13.8%)",
                "employee_rate": 0.08,
                "employer_rate": 0.138,
                "wage_cap": 4189.0,
                "threshold": 1048.0,
            },
            "withholding_tax": {
                "code": "PAYE",
                "name_en": "PAYE Income Tax (HMRC Est.)",
                "name_th": "ภาษีหัก ณ ที่จ่าย PAYE (HMRC)",
                "personal_allowance_annual": 12570.0,
                "brackets": [
                    (37700, 0.20),
                    (125140, 0.40),
                    (float("inf"), 0.45),
                ],
            },
        },
    },
    "AU": {
        "code": "AU",
        "flag": "🇦🇺",
        "name": "Australia",
        "name_th": "ออสเตรเลีย",
        "currency": "AUD",
        "currency_symbol": "A$",
        "fx_from_thb": 0.044,
        "default_lang": "en",
        "accounting": {
            "standard": "AASB (Australian Accounting Standards)",
            "tax_name": "GST",
            "tax_name_th": "ภาษีสินค้าและบริการออสเตรเลีย (GST)",
            "tax_rate": 0.10,
            "tax_filing_form": "BAS (Business Activity Statement)",
            "tax_authority": "ATO",
            "wht_note": "Single Touch Payroll (STP) & BAS quarterly reporting",
            "wht_note_th": "ระบบ Single Touch Payroll (STP) และรายงาน BAS",
        },
        "labor": {
            "law_name": "Fair Work Act 2009 (NES)",
            "law_name_th": "กฎหมายแรงงานออสเตรเลีย (Fair Work Act)",
            "standard_hours_per_week": 38,
            "overtime_multiplier": 1.5,
            "working_days_per_month": 22.0,
            "leave_entitlements": {"annual": 20.0, "sick": 10.0, "personal": 2.0},
            "social_security": {
                "code": "SUPER",
                "name_en": "Superannuation (Employee 0%)",
                "name_th": "กองทุนบำเหน็จ Superannuation (ลูกจ้าง 0%)",
                "employer_code": "SUPER_ER",
                "employer_name_en": "Superannuation Guarantee (Employer 11.5%)",
                "employer_name_th": "กองทุน Superannuation (นายจ้าง 11.5%)",
                "employee_rate": 0.0,
                "employer_rate": 0.115,
                "wage_cap": 20800.0,
                "threshold": 0.0,
            },
            "withholding_tax": {
                "code": "PAYG",
                "name_en": "PAYG Withholding (ATO Est.)",
                "name_th": "ภาษีหัก ณ ที่จ่าย PAYG (ATO)",
                "personal_allowance_annual": 18200.0,
                "brackets": [
                    (26800, 0.16),
                    (116800, 0.30),
                    (171800, 0.37),
                    (float("inf"), 0.45),
                ],
            },
        },
    },
    "DE": {
        "code": "DE",
        "flag": "🇩🇪",
        "name": "Germany",
        "name_th": "เยอรมนี",
        "currency": "EUR",
        "currency_symbol": "€",
        "fx_from_thb": 0.027,
        "default_lang": "en",
        "accounting": {
            "standard": "HGB / EU-IFRS",
            "tax_name": "MwSt / VAT",
            "tax_name_th": "ภาษีมูลค่าเพิ่มเยอรมนี (MwSt)",
            "tax_rate": 0.19,
            "tax_filing_form": "UStVA (ELSTER)",
            "tax_authority": "Finanzamt",
            "wht_note": "GoBD compliant digital bookkeeping & ELSTER filings",
            "wht_note_th": "มาตรฐานบัญชีดิจิทัล GoBD และยื่นภาษีผ่าน ELSTER",
        },
        "labor": {
            "law_name": "Arbeitszeitgesetz / BUrlG",
            "law_name_th": "กฎหมายแรงงานเยอรมนี (ArbZG / BUrlG)",
            "standard_hours_per_week": 40,
            "overtime_multiplier": 1.25,
            "working_days_per_month": 22.0,
            "leave_entitlements": {"annual": 20.0, "sick": 30.0, "personal": 3.0},
            "social_security": {
                "code": "SV",
                "name_en": "Social Security (RV+KV+AV+PV ~20%)",
                "name_th": "ประกันสังคมเยอรมนี (ลูกจ้าง ~20%)",
                "employer_code": "SV_ER",
                "employer_name_en": "Social Security (Employer ~20%)",
                "employer_name_th": "ประกันสังคมเยอรมนี (นายจ้าง ~20%)",
                "employee_rate": 0.20,
                "employer_rate": 0.20,
                "wage_cap": 7550.0,
                "threshold": 0.0,
            },
            "withholding_tax": {
                "code": "LSt",
                "name_en": "Lohnsteuer Wage Tax (Est.)",
                "name_th": "ภาษีเงินได้หัก ณ ที่จ่าย Lohnsteuer",
                "personal_allowance_annual": 11604.0,
                "brackets": [
                    (17005, 0.14),
                    (66760, 0.28),
                    (277825, 0.42),
                    (float("inf"), 0.45),
                ],
            },
        },
    },
}

DEFAULT_COUNTRY = "TH"

_TZ_EXACT: dict[str, str] = {
    "asia/bangkok": "TH",
    "asia/singapore": "SG",
    "asia/kuala_lumpur": "MY",
    "asia/kuching": "MY",
    "asia/ho_chi_minh": "VN",
    "asia/saigon": "VN",
    "asia/tokyo": "JP",
    "europe/london": "GB",
    "europe/berlin": "DE",
    "europe/busingen": "DE",
}

_IP_GEO_CACHE: dict[str, str] = {}


def normalize_country(code: str | None) -> str:
    c = str(code or "").strip().upper()
    if c == "UK":
        c = "GB"
    return c if c in COUNTRIES else DEFAULT_COUNTRY


def get_country(code: str | None) -> dict[str, Any]:
    return deepcopy(COUNTRIES[normalize_country(code)])


def list_countries() -> list[dict[str, Any]]:
    out = []
    for c in COUNTRIES.values():
        acct = c["accounting"]
        labor = c["labor"]
        ss = labor["social_security"]
        out.append(
            {
                "code": c["code"],
                "flag": c["flag"],
                "name": c["name"],
                "name_th": c["name_th"],
                "currency": c["currency"],
                "currency_symbol": c["currency_symbol"],
                "vat_rate": acct["tax_rate"],
                "tax_name": acct["tax_name"],
                "tax_name_th": acct["tax_name_th"],
                "tax_filing_form": acct["tax_filing_form"],
                "accounting_standard": acct["standard"],
                "labor_law_name": labor["law_name"],
                "labor_law_name_th": labor["law_name_th"],
                "standard_hours_per_week": labor["standard_hours_per_week"],
                "overtime_multiplier": labor["overtime_multiplier"],
                "leave_entitlements": dict(labor["leave_entitlements"]),
                "social_security_label": ss["name_en"],
                "social_security_label_th": ss["name_th"],
                "social_security_employee_rate": ss["employee_rate"],
                "social_security_employer_rate": ss["employer_rate"],
            }
        )
    return out


def _country_from_tz(tz: str | None) -> str | None:
    if not tz:
        return None
    t = tz.strip().lower()
    if t in _TZ_EXACT:
        return _TZ_EXACT[t]
    if t.startswith("america/") or t.startswith("us/") or t.startswith("pacific/honolulu"):
        return "US"
    if t.startswith("australia/"):
        return "AU"
    return None


def _country_from_accept_lang(header: str | None) -> str | None:
    if not header:
        return None
    h = header.lower()
    for token in h.split(","):
        part = token.split(";")[0].strip()
        if "-" in part:
            region = part.split("-", 1)[1].upper()
            if region in COUNTRIES:
                return region
        if part == "th":
            return "TH"
        if part == "ja":
            return "JP"
        if part == "de":
            return "DE"
        if part == "vi":
            return "VN"
        if part == "ms":
            return "MY"
    return None


def _is_public_ip(ip_str: str | None) -> bool:
    if not ip_str:
        return False
    try:
        ip = ipaddress.ip_address(ip_str.strip())
        return not (ip.is_private or ip.is_loopback or ip.is_reserved or ip.is_multicast)
    except ValueError:
        return False


def _lookup_ip_country(ip_str: str) -> str | None:
    if ip_str in _IP_GEO_CACHE:
        return _IP_GEO_CACHE[ip_str] or None
    try:
        req = urllib.request.Request(
            f"https://api.country.is/{ip_str}",
            headers={"User-Agent": "Universal-ERP-Demo/1.0"},
        )
        with urllib.request.urlopen(req, timeout=2.0) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        cc = str(data.get("country") or "").strip().upper()
        _IP_GEO_CACHE[ip_str] = cc if cc in COUNTRIES else ""
        return _IP_GEO_CACHE[ip_str] or None
    except Exception:
        _IP_GEO_CACHE[ip_str] = ""
        return None


def detect_country(
    *,
    headers: dict[str, str] | Any,
    client_ip: str | None = None,
    tz_hint: str | None = None,
    allow_ip_lookup: bool = True,
) -> tuple[str, str]:
    """Detect user's country using multi-layer signals.

    Returns (country_code, detected_source).
    """
    hdr = {str(k).lower(): str(v) for k, v in dict(headers or {}).items()}

    # 1. Edge / CDN geo headers (Cloudflare, Vercel, Fly, Railway/Fastly)
    for key in ("cf-ipcountry", "x-vercel-ip-country", "fly-client-country", "x-country-code", "x-appengine-country"):
        val = (hdr.get(key) or "").strip().upper()
        if val in COUNTRIES:
            return val, f"header:{key}"

    # 2. Browser IANA Timezone hint (works reliably even behind localhost/VPN)
    tz_cc = _country_from_tz(tz_hint)
    if tz_cc:
        return tz_cc, f"timezone:{tz_hint}"

    # 3. Client public IP lookup (forwarded IP or direct peer)
    fwd = (hdr.get("x-forwarded-for") or "").split(",")[0].strip()
    ip_candidate = fwd or (client_ip or "").strip()
    if allow_ip_lookup and _is_public_ip(ip_candidate):
        ip_cc = _lookup_ip_country(ip_candidate)
        if ip_cc:
            return ip_cc, "ip_geo"

    # 4. Accept-Language header hint
    al_cc = _country_from_accept_lang(hdr.get("accept-language"))
    if al_cc:
        return al_cc, "accept_language"

    return DEFAULT_COUNTRY, "default"


def payroll_journal_template(country_code: str) -> dict[str, Any]:
    c = get_country(country_code)
    ss = c["labor"]["social_security"]
    wht = c["labor"]["withholding_tax"]
    return {
        "country": c["code"],
        "currency": c["currency"],
        "accounting_standard": c["accounting"]["standard"],
        "labor_law": c["labor"]["law_name"],
        "lines": [
            {"account": "5200", "name": "Salary expense", "side": "debit"},
            {"account": "5210", "name": ss["employer_name_en"], "side": "debit"},
            {"account": "2100", "name": "Net payroll payable", "side": "credit"},
            {"account": "2150", "name": f"{ss['code']} payable (Employee + Employer)", "side": "credit"},
            {"account": "2160", "name": f"{wht['name_en']} payable", "side": "credit"},
        ],
    }

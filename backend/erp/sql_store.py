"""SQL persistence for ERP-Demo trial accounts, PDPA/ToS consents, and per-email workspaces.

- Uses PostgreSQL automatically when DATABASE_URL is configured (e.g. Railway Postgres)
  and `psycopg` is installed.
- Falls back cleanly to SQLite (`ERP_SQL_DB_PATH`, default `data/erp_demo.db`) so local
  development and zero-config deploys work immediately.
"""

from __future__ import annotations

import json
import os
import sqlite3
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

POLICY_VERSION = os.getenv("PRIVACY_POLICY_VERSION", "2026-12-23")
TERMS_VERSION = os.getenv("TERMS_VERSION", "2026-12-23")

_DEFAULT_SQLITE_PATH = str(Path(__file__).resolve().parents[2] / "data" / "erp_demo.db")
_LOCK = threading.RLock()


def _now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _detect_backend() -> tuple[str, str]:
    db_url = (os.getenv("DATABASE_URL") or "").strip()
    if db_url.startswith(("postgres://", "postgresql://", "postgresql+psycopg://")):
        # Normalize SQLAlchemy-style URL for psycopg3
        pg_url = db_url.replace("postgresql+psycopg://", "postgresql://", 1)
        try:
            import psycopg  # noqa: F401
            # Test connectivity lazily? Verify once at init so broken local default URL falls back to SQLite.
            return "postgresql", pg_url
        except ImportError:
            pass
    sqlite_path = (os.getenv("ERP_SQL_DB_PATH") or _DEFAULT_SQLITE_PATH).strip()
    return "sqlite", sqlite_path


class SqlStore:
    def __init__(self) -> None:
        self.engine = "sqlite"
        self.dsn = _DEFAULT_SQLITE_PATH
        self._init_backend()

    def _init_backend(self) -> None:
        engine, dsn = _detect_backend()
        if engine == "postgresql":
            try:
                import psycopg

                with psycopg.connect(dsn, connect_timeout=4) as conn:
                    self._ensure_schema_pg(conn)
                self.engine = "postgresql"
                self.dsn = dsn
                return
            except Exception:
                # Fallback gracefully to SQLite if Postgres is unreachable in dev/demo
                pass

        self.engine = "sqlite"
        self.dsn = (os.getenv("ERP_SQL_DB_PATH") or _DEFAULT_SQLITE_PATH).strip()
        Path(self.dsn).parent.mkdir(parents=True, exist_ok=True)
        with self._sqlite_conn() as conn:
            self._ensure_schema_sqlite(conn)

    def _sqlite_conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.dsn, timeout=15, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        return conn

    def _ensure_schema_sqlite(self, conn: sqlite3.Connection) -> None:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS trial_accounts (
                email TEXT PRIMARY KEY,
                full_name TEXT NOT NULL DEFAULT '',
                company_name TEXT NOT NULL DEFAULT '',
                tax_id TEXT NOT NULL DEFAULT '',
                address TEXT NOT NULL DEFAULT '',
                phone TEXT NOT NULL DEFAULT '',
                country_code TEXT NOT NULL DEFAULT 'TH',
                country_source TEXT NOT NULL DEFAULT 'default',
                language TEXT NOT NULL DEFAULT 'th',
                pdpa_accepted INTEGER NOT NULL DEFAULT 0,
                pdpa_accepted_at TEXT,
                tos_accepted INTEGER NOT NULL DEFAULT 0,
                tos_accepted_at TEXT,
                policy_version TEXT NOT NULL DEFAULT '2026-12-23',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                last_login_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS trial_consent_logs (
                id TEXT PRIMARY KEY,
                email TEXT NOT NULL,
                policy_version TEXT NOT NULL,
                pdpa_accepted INTEGER NOT NULL,
                tos_accepted INTEGER NOT NULL,
                country_code TEXT NOT NULL,
                user_agent TEXT NOT NULL DEFAULT '',
                accepted_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS trial_workspaces (
                email TEXT PRIMARY KEY,
                country_code TEXT NOT NULL DEFAULT 'TH',
                state_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS trial_procurement_state (
                email TEXT PRIMARY KEY,
                state_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )
        conn.commit()

    def _ensure_schema_pg(self, conn: Any) -> None:
        with conn.cursor() as cur:
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS trial_accounts (
                    email TEXT PRIMARY KEY,
                    full_name TEXT NOT NULL DEFAULT '',
                    company_name TEXT NOT NULL DEFAULT '',
                    tax_id TEXT NOT NULL DEFAULT '',
                    address TEXT NOT NULL DEFAULT '',
                    phone TEXT NOT NULL DEFAULT '',
                    country_code TEXT NOT NULL DEFAULT 'TH',
                    country_source TEXT NOT NULL DEFAULT 'default',
                    language TEXT NOT NULL DEFAULT 'th',
                    pdpa_accepted INTEGER NOT NULL DEFAULT 0,
                    pdpa_accepted_at TEXT,
                    tos_accepted INTEGER NOT NULL DEFAULT 0,
                    tos_accepted_at TEXT,
                    policy_version TEXT NOT NULL DEFAULT '2026-12-23',
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    last_login_at TEXT NOT NULL
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS trial_consent_logs (
                    id TEXT PRIMARY KEY,
                    email TEXT NOT NULL,
                    policy_version TEXT NOT NULL,
                    pdpa_accepted INTEGER NOT NULL,
                    tos_accepted INTEGER NOT NULL,
                    country_code TEXT NOT NULL,
                    user_agent TEXT NOT NULL DEFAULT '',
                    accepted_at TEXT NOT NULL
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS trial_workspaces (
                    email TEXT PRIMARY KEY,
                    country_code TEXT NOT NULL DEFAULT 'TH',
                    state_json TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS trial_procurement_state (
                    email TEXT PRIMARY KEY,
                    state_json TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )
        conn.commit()

    def _exec(
        self,
        sql_sqlite: str,
        params: tuple[Any, ...] = (),
        *,
        fetchone: bool = False,
        fetchall: bool = False,
    ) -> Any:
        with _LOCK:
            if self.engine == "postgresql":
                import psycopg
                from psycopg.rows import dict_row

                sql_pg = sql_sqlite.replace("?", "%s")
                with psycopg.connect(self.dsn, row_factory=dict_row) as conn:
                    with conn.cursor() as cur:
                        cur.execute(sql_pg, params)
                        res = None
                        if fetchone:
                            row = cur.fetchone()
                            res = dict(row) if row else None
                        elif fetchall:
                            res = [dict(r) for r in cur.fetchall()]
                    conn.commit()
                    return res

            with self._sqlite_conn() as conn:
                cur = conn.execute(sql_sqlite, params)
                res = None
                if fetchone:
                    row = cur.fetchone()
                    res = dict(row) if row else None
                elif fetchall:
                    res = [dict(r) for r in cur.fetchall()]
                conn.commit()
                return res

    def get_account(self, email: str) -> dict[str, Any] | None:
        row = self._exec(
            "SELECT * FROM trial_accounts WHERE email = ?",
            (email.strip().lower(),),
            fetchone=True,
        )
        if not row:
            return None
        row["pdpa_accepted"] = bool(row.get("pdpa_accepted"))
        row["tos_accepted"] = bool(row.get("tos_accepted"))
        return row

    def upsert_account(
        self,
        *,
        email: str,
        full_name: str = "",
        company_name: str = "",
        tax_id: str = "",
        address: str = "",
        phone: str = "",
        country_code: str = "TH",
        country_source: str = "default",
        language: str = "th",
        pdpa_accepted: bool = False,
        tos_accepted: bool = False,
        user_agent: str = "",
        record_consent: bool = False,
    ) -> tuple[dict[str, Any], bool]:
        """Insert or update trial account. Returns (account_dict, is_returning_user)."""
        em = email.strip().lower()
        now = _now_iso()
        existing = self.get_account(em)
        returning = existing is not None

        if existing:
            new_full = full_name.strip() or existing["full_name"]
            new_comp = company_name.strip() or existing["company_name"]
            new_tax = tax_id.strip() if tax_id != "" else existing["tax_id"]
            new_addr = address.strip() if address != "" else existing["address"]
            new_phone = phone.strip() if phone != "" else existing["phone"]
            new_cc = (country_code or existing["country_code"] or "TH").upper()
            new_src = country_source or existing["country_source"]
            new_lang = language or existing["language"]
            new_pdpa = 1 if (pdpa_accepted or existing["pdpa_accepted"]) else 0
            new_tos = 1 if (tos_accepted or existing["tos_accepted"]) else 0
            pdpa_at = now if (pdpa_accepted and not existing.get("pdpa_accepted_at")) else existing.get("pdpa_accepted_at")
            tos_at = now if (tos_accepted and not existing.get("tos_accepted_at")) else existing.get("tos_accepted_at")

            self._exec(
                """
                UPDATE trial_accounts
                SET full_name = ?, company_name = ?, tax_id = ?, address = ?, phone = ?,
                    country_code = ?, country_source = ?, language = ?,
                    pdpa_accepted = ?, pdpa_accepted_at = ?,
                    tos_accepted = ?, tos_accepted_at = ?,
                    policy_version = ?, updated_at = ?, last_login_at = ?
                WHERE email = ?
                """,
                (
                    new_full,
                    new_comp,
                    new_tax,
                    new_addr,
                    new_phone,
                    new_cc,
                    new_src,
                    new_lang,
                    new_pdpa,
                    pdpa_at,
                    new_tos,
                    tos_at,
                    POLICY_VERSION,
                    now,
                    now,
                    em,
                ),
            )
        else:
            default_name = full_name.strip() or em.split("@")[0]
            default_comp = company_name.strip() or f"{default_name} Co., Ltd."
            self._exec(
                """
                INSERT INTO trial_accounts (
                    email, full_name, company_name, tax_id, address, phone,
                    country_code, country_source, language,
                    pdpa_accepted, pdpa_accepted_at, tos_accepted, tos_accepted_at,
                    policy_version, created_at, updated_at, last_login_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    em,
                    default_name,
                    default_comp,
                    tax_id.strip(),
                    address.strip(),
                    phone.strip(),
                    (country_code or "TH").upper(),
                    country_source or "default",
                    language or "th",
                    1 if pdpa_accepted else 0,
                    now if pdpa_accepted else None,
                    1 if tos_accepted else 0,
                    now if tos_accepted else None,
                    POLICY_VERSION,
                    now,
                    now,
                    now,
                ),
            )

        if record_consent and pdpa_accepted and tos_accepted:
            self._exec(
                """
                INSERT INTO trial_consent_logs (
                    id, email, policy_version, pdpa_accepted, tos_accepted,
                    country_code, user_agent, accepted_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    f"cns-{uuid.uuid4().hex[:12]}",
                    em,
                    POLICY_VERSION,
                    1,
                    1,
                    (country_code or "TH").upper(),
                    (user_agent or "")[:250],
                    now,
                ),
            )

        acct = self.get_account(em)
        assert acct is not None
        return acct, returning

    def update_profile(self, email: str, updates: dict[str, Any]) -> dict[str, Any] | None:
        em = email.strip().lower()
        existing = self.get_account(em)
        if not existing:
            return None
        now = _now_iso()
        fields = {
            "full_name": str(updates.get("full_name") if updates.get("full_name") is not None else existing["full_name"]).strip(),
            "company_name": str(updates.get("company_name") if updates.get("company_name") is not None else existing["company_name"]).strip(),
            "tax_id": str(updates.get("tax_id") if updates.get("tax_id") is not None else existing["tax_id"]).strip(),
            "address": str(updates.get("address") if updates.get("address") is not None else existing["address"]).strip(),
            "phone": str(updates.get("phone") if updates.get("phone") is not None else existing["phone"]).strip(),
            "country_code": str(updates.get("country_code") or existing["country_code"] or "TH").strip().upper(),
            "country_source": str(updates.get("country_source") or existing["country_source"] or "manual").strip(),
            "language": str(updates.get("language") or existing["language"] or "th").strip().lower(),
        }
        self._exec(
            """
            UPDATE trial_accounts
            SET full_name = ?, company_name = ?, tax_id = ?, address = ?, phone = ?,
                country_code = ?, country_source = ?, language = ?, updated_at = ?
            WHERE email = ?
            """,
            (
                fields["full_name"],
                fields["company_name"],
                fields["tax_id"],
                fields["address"],
                fields["phone"],
                fields["country_code"],
                fields["country_source"],
                fields["language"],
                now,
                em,
            ),
        )
        return self.get_account(em)

    def load_workspace(self, email: str) -> dict[str, Any] | None:
        row = self._exec(
            "SELECT country_code, state_json, updated_at FROM trial_workspaces WHERE email = ?",
            (email.strip().lower(),),
            fetchone=True,
        )
        if not row:
            return None
        try:
            state = json.loads(row["state_json"])
            state["_saved_at"] = row["updated_at"]
            return state
        except Exception:
            return None

    def save_workspace(self, email: str, country_code: str, state: dict[str, Any]) -> str:
        em = email.strip().lower()
        now = _now_iso()
        payload = json.dumps(state, ensure_ascii=False, default=str)
        existing = self._exec(
            "SELECT email FROM trial_workspaces WHERE email = ?",
            (em,),
            fetchone=True,
        )
        if existing:
            self._exec(
                "UPDATE trial_workspaces SET country_code = ?, state_json = ?, updated_at = ? WHERE email = ?",
                (country_code.upper(), payload, now, em),
            )
        else:
            self._exec(
                "INSERT INTO trial_workspaces (email, country_code, state_json, updated_at) VALUES (?, ?, ?, ?)",
                (em, country_code.upper(), payload, now),
            )
        return now

    def delete_workspace(self, email: str) -> None:
        em = email.strip().lower()
        self._exec("DELETE FROM trial_workspaces WHERE email = ?", (em,))
        self._exec("DELETE FROM trial_procurement_state WHERE email = ?", (em,))

    def load_proc_state(self, email: str) -> dict[str, Any] | None:
        row = self._exec(
            "SELECT state_json FROM trial_procurement_state WHERE email = ?",
            (email.strip().lower(),),
            fetchone=True,
        )
        if not row:
            return None
        try:
            return json.loads(row["state_json"])
        except Exception:
            return None

    def save_proc_state(self, email: str, state: dict[str, Any]) -> str:
        em = email.strip().lower()
        now = _now_iso()
        payload = json.dumps(state, ensure_ascii=False, default=str)
        existing = self._exec(
            "SELECT email FROM trial_procurement_state WHERE email = ?",
            (em,),
            fetchone=True,
        )
        if existing:
            self._exec(
                "UPDATE trial_procurement_state SET state_json = ?, updated_at = ? WHERE email = ?",
                (payload, now, em),
            )
        else:
            self._exec(
                "INSERT INTO trial_procurement_state (email, state_json, updated_at) VALUES (?, ?, ?)",
                (em, payload, now),
            )
        return now

    def stats(self) -> dict[str, Any]:
        accts = self._exec("SELECT COUNT(*) AS c FROM trial_accounts", fetchone=True) or {"c": 0}
        ws = self._exec("SELECT COUNT(*) AS c FROM trial_workspaces", fetchone=True) or {"c": 0}
        return {
            "engine": self.engine,
            "accounts": int(accts.get("c") or 0),
            "workspaces": int(ws.get("c") or 0),
        }


STORE = SqlStore()

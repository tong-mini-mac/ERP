/**
 * ERP-Demo UX layer (no React source in-repo):
 * - TH/EN language toggle (top-right) for the whole UI
 * - Home → https://www.inz.lol
 * - Hide raw JSON payload fields / pretty-print result cards
 * - Manual document entry when OCR/scanner unavailable (failover)
 * - Present-campaign mock tab
 * - CFO Scope/Role/Department dropdowns + visible answer
 * - Stock manual barcode hint (scanner failover)
 * - Finance: Journal Entry / GL / Trial Balance + invoice auto-post demo
 */
(function () {
  var HOME = "https://www.inz.lol";
  var LANG_KEY = "erp_ui_lang";
  var applyingLang = false;

  // Longer keys first when applying (sorted at runtime).
  var TH_TO_EN = {
    "เมนู & ต้นทุนอาหาร": "Menu & Food Cost",
    "เมนู & ต้นทุน": "Menu & Cost",
    "เอกสารบัญชี": "Accounting Docs",
    "ส่งคำขออนุมัติ": "Submit approval request",
    "ส่งเข้าคิวอนุมัติทันที": "Submit to approval queue now",
    "ทดสอบ / พิมพ์ Barcode แล้ว Enter": "Failover: type barcode + Enter if scanner is broken",
    "โหมด (Context-aware)": "Mode (context-aware)",
    "ยอดขาย (คั่นด้วย comma)": "Sales (comma-separated)",
    "สแกนและดึงข้อมูล": "Scan & extract",
    "รายชื่อพนักงาน": "Employees",
    "เพิ่มพนักงาน": "Add employee",
    "ประวัติการสแกน": "Scan history",
    "อัปโหลด Invoice": "Upload Invoice",
    "ประเภทเอกสาร": "Document type",
    "คลังสินค้า": "Warehouse",
    "ข้อมูลร้าน": "Shop Info",
    "สแกน Barcode": "Scan Barcode",
    "ค้นหา SKU": "Lookup SKU",
    "รับเข้า (+1)": "Stock in (+1)",
    "จ่ายออก (-1)": "Stock out (-1)",
    "นับสต็อก (-1)": "Stocktake (-1)",
    "— ยังไม่มีคลัง —": "— No warehouse yet —",
    "คำถาม CFO": "CFO question",
    "คำตอบ CFO": "CFO answer",
    "ถาม CFO": "Ask CFO",
    "ถาม Athena": "Ask Athena",
    "สร้าง Brief": "Create brief",
    "รัน Pre-campaign": "Run Pre-campaign",
    "Payload (JSON)": "Details (plain text — no JSON required)",
    "ยังไม่ตั้งค่า": "Not configured",
    "เติมสต็อก": "Restock",
    "วัตถุดิบ": "Ingredients",
    "สมาชิก": "Members",
    "เงินเดือน": "Salary",
    "ร้านอาหาร": "Restaurant",
    "โมดูล": "Modules",
    "คำถาม": "Question",
    "แผนก": "Department",
    "หัวข้อ": "Title",
    "ส่งคำขอ": "Submit request",
    "ชื่อ": "Name",
    "ลา": "Leave",
    "เวลางาน": "Attendance",
    "พนักงาน": "Employees",
    "เมนู & สูตร": "Menu & Recipe",
    "บันทึกวัตถุดิบ": "Save ingredient",
    "เพิ่มวัตถุดิบ": "Add ingredient",
    "ดูตัวอย่าง": "Preview",
    "ออกเอกสาร": "Issue document",
    "ประวัติ": "History",
    "เทมเพลต + BOT": "Template + BOT",
    "เลือกเทมเพลต": "Select template",
    "สร้างเทมเพลตใหม่": "Create new template",
    "ตัวอย่างเอกสาร": "Document preview",
    "อนุมัติ": "Approve",
    "ปฏิเสธ": "Reject",
    "บันทึก": "Save",
    "ยกเลิก": "Cancel",
    "ค้นหา": "Search",
    "ตั้งค่า": "Settings",
    "องค์กร": "Organization",
    "องค์กร (Organization)": "Organization",
    "สมุดรายวัน": "Journal Entry",
    "บัญชีแยกประเภท": "General Ledger",
    "งบทดลอง": "Trial Balance",
    "ลงบัญชีอัตโนมัติ": "Auto-post to GL",
    "สร้างใบแจ้งหนี้ + ลงบัญชี": "Create invoice + post JE",
    "รับชำระ + ลงบัญชี": "Receive payment + post JE",
    "บันทึก JE": "Enter JE",
    "บันทึกสมุดรายวัน (Manual Journal)": "Enter journal entry",
    "บันทึก Journal Entry": "Save journal entry",
    "สลิปเงินเดือน": "Payslip",
    "วันลาคงเหลือ": "Leave balance",
    "ประกันสังคม": "Social Security (SSO)",
    "ภาษีหัก ณ ที่จ่าย": "Withholding tax",
    "หักขาด / สาย": "Absent / late deduction",
    "รันเงินเดือน (TH)": "Run payroll (TH)",
    "จัดซื้อตามช่วงงบประมาณ": "Procurement by budget band",
    "จัดซื้อมูลค่าสูง (>100,000)": "High-value procurement (>100,000)",
    "ลงทะเบียนผู้ประกอบการ": "Register vendor",
    "บอร์ดประกาศสาธารณะ": "Public tender board",
    "AI พิจารณา": "AI evaluate",
    "ผู้จัดการอนุมัติผู้ชนะ": "Manager approve winner",
    "ออก PO / สัญญา": "Issue PO / contract",
    "ตรวจรับส่งมอบ": "Accept delivery",
    "แจ้งบัญชี": "Notify accounting",
    "ใบแจ้งหนี้ผู้ขาย": "Vendor invoice",
    "ตั้งเจ้าหนี้": "Post AP",
  };

  var EN_TO_TH = {};
  Object.keys(TH_TO_EN).forEach(function (th) {
    EN_TO_TH[TH_TO_EN[th]] = th;
  });

  var TH_KEYS = Object.keys(TH_TO_EN).sort(function (a, b) {
    return b.length - a.length;
  });
  var EN_KEYS = Object.keys(EN_TO_TH).sort(function (a, b) {
    return b.length - a.length;
  });

  function getLang() {
    try {
      var v = localStorage.getItem(LANG_KEY);
      if (v === "en" || v === "th") return v;
    } catch (e) {}
    return "th";
  }

  function setLang(lang) {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (e) {}
  }

  function token() {
    try {
      return localStorage.getItem("erp_access_token") || "open-demo-sandbox";
    } catch (e) {
      return "open-demo-sandbox";
    }
  }

  function ensureDemoToken() {
    return token();
  }

  function authHeaders() {
    ensureDemoToken();
    return { Authorization: "Bearer " + token(), "Content-Type": "application/json" };
  }

  function tPair(th, en) {
    return getLang() === "en" ? en : th;
  }

  function mapString(str, toEn) {
    if (!str) return str;
    var out = str;
    var keys = toEn ? TH_KEYS : EN_KEYS;
    var dict = toEn ? TH_TO_EN : EN_TO_TH;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (out.indexOf(k) >= 0) out = out.split(k).join(dict[k]);
    }
    return out;
  }

  function translateTextNode(node, toEn) {
    if (!node || node.nodeType !== 3) return;
    var p = node.parentElement;
    if (p && (p.id === "erp-demo-lang-toggle" || (p.closest && p.closest("#erp-demo-lang-toggle")))) return;
    if (p && (p.tagName === "SCRIPT" || p.tagName === "STYLE" || p.tagName === "CODE" || p.tagName === "PRE")) return;

    var raw = node.nodeValue;
    if (!raw || !raw.trim()) return;

    // Thai chars mean SPA refreshed the label — keep original in sync.
    if (/[\u0E00-\u0E7F]/.test(raw)) node.__erpOrig = raw;
    if (node.__erpOrig == null) node.__erpOrig = raw;

    if (toEn) {
      var en = mapString(node.__erpOrig, true);
      if (en !== node.nodeValue) node.nodeValue = en;
    } else if (node.nodeValue !== node.__erpOrig) {
      node.nodeValue = node.__erpOrig;
    }
  }

  function translateAttr(el, attr, toEn) {
    var cur = el.getAttribute(attr);
    if (cur == null) return;
    var key = "__erpOrig_" + attr;
    if (el[key] == null) el[key] = cur;
    if (toEn) el.setAttribute(attr, mapString(el[key], true));
    else el.setAttribute(attr, el[key]);
  }

  function translateTree(root, toEn, onlyNew) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) {
      if (onlyNew && n.__erpOrig != null && !/[\u0E00-\u0E7F]/.test(n.nodeValue || "")) continue;
      translateTextNode(n, toEn);
    }
    if (root.querySelectorAll) {
      root.querySelectorAll("input[placeholder], textarea[placeholder], [title]").forEach(function (el) {
        if (el.closest && el.closest("#erp-demo-lang-toggle")) return;
        if (onlyNew && el.__erpOrig_placeholder != null) return;
        translateAttr(el, "placeholder", toEn);
        translateAttr(el, "title", toEn);
      });
    }
  }

  function injectLangToggle() {
    var box = document.getElementById("erp-demo-lang-toggle");
    if (!box) {
      box = document.createElement("div");
      box.id = "erp-demo-lang-toggle";
      box.setAttribute("role", "group");
      box.setAttribute("aria-label", "Language");
      box.style.cssText =
        "position:fixed;top:12px;right:12px;z-index:2147483647;display:flex;gap:0;border:1px solid rgba(10,10,10,.14);border-radius:0;overflow:hidden;background:#ffffff;box-shadow:0 4px 16px rgba(10,10,10,.08);font-family:Manrope,system-ui,sans-serif;pointer-events:auto";
      ["th", "en"].forEach(function (code) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("data-lang", code);
        btn.textContent = code.toUpperCase();
        btn.style.cssText =
          "border:0;padding:0.45rem 0.85rem;cursor:pointer;font-weight:700;font-size:0.85rem;pointer-events:auto";
        box.appendChild(btn);
      });
      document.body.appendChild(box);

      function onPick(lang) {
        if (lang !== "th" && lang !== "en") return;
        setLang(lang);
        lastAppliedLang = null;
        applyLanguage(true);
      }

      box.addEventListener(
        "click",
        function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          var el = ev.target;
          if (el && el.nodeType === 3) el = el.parentElement;
          while (el && el !== box && !(el.getAttribute && el.getAttribute("data-lang"))) {
            el = el.parentElement;
          }
          if (!el || el === box) return;
          onPick(el.getAttribute("data-lang"));
        },
        true
      );

      window.__erpSetLang = onPick;
    }
    var lang = getLang();
    box.querySelectorAll("[data-lang]").forEach(function (btn) {
      var on = btn.getAttribute("data-lang") === lang;
      btn.style.background = on ? "#0a0a0a" : "transparent";
      btn.style.color = on ? "#f4f4f2" : "rgba(10,10,10,.62)";
    });
  }

  function injectHome() {
    // Guard: never stay on /login or /register in open portfolio sandbox.
    var p = (location.pathname || "/").replace(/\/+$/, "") || "/";
    if (p === "/login" || p === "/register") {
      try {
        window.history.replaceState(null, "", "/");
        window.dispatchEvent(new PopStateEvent("popstate"));
      } catch (e) {
        window.location.replace("/");
      }
      return;
    }

    // Hide logout buttons cleanly so reviewers never accidentally sign out.
    document.querySelectorAll(".logout-btn").forEach(function (btn) {
      btn.style.display = "none";
    });

    var side = document.querySelector("aside, nav, .sidebar");
    if (!side) return;
    var a = document.getElementById("erp-demo-home-link");
    if (!a) {
      a = document.createElement("a");
      a.id = "erp-demo-home-link";
      a.href = HOME;
      a.target = "_top";
      a.rel = "noopener";
      a.style.cssText =
        "display:block;margin:0.5rem 0.75rem 0.4rem;padding:0.45rem 0.65rem;border-radius:6px;background:#0a0a0a;color:#f4f4f2;text-decoration:none;font-weight:600;font-size:0.9rem;text-align:center";
      side.insertBefore(a, side.firstChild);
    }
    a.textContent = tPair("หน้าแรก · inz.lol", "Home · inz.lol");

    var badge = document.getElementById("erp-demo-open-badge");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "erp-demo-open-badge";
      badge.style.cssText =
        "margin:0 0.75rem 0.75rem;padding:0.35rem 0.55rem;border:1px solid rgba(10,10,10,.16);background:rgba(10,10,10,.03);color:rgba(10,10,10,.72);font-size:0.74rem;text-align:center;line-height:1.35;border-radius:4px";
      a.insertAdjacentElement("afterend", badge);
    }
    badge.textContent = tPair(
      "โหมดทดลองใช้ · ไม่ต้องล็อกอิน",
      "Open Sandbox · No Login"
    );
  }

  function hideJsonPayloadFields() {
    document.querySelectorAll("label").forEach(function (lab) {
      var t = (lab.textContent || "").trim();
      if (t === "Payload (JSON)" || t.indexOf("Payload") === 0 || t.indexOf("Details (plain text") === 0) {
        if (lab.__erpOrig == null) lab.__erpOrig = "Payload (JSON)";
        lab.textContent = tPair(
          "รายละเอียด (ข้อความธรรมดา ไม่ต้องใช้ JSON)",
          "Details (plain text — no JSON required)"
        );
        var area = lab.nextElementSibling;
        if (area && area.tagName === "TEXTAREA") {
          area.placeholder = tPair(
            "หมายเหตุสำหรับผู้อนุมัติ (ภาษาปกติ)",
            "Optional notes for approvers (plain language)"
          );
          if ((area.value || "").trim() === "{}") area.value = "";
        }
      }
    });
    document.querySelectorAll(".result-panel pre, pre").forEach(function (pre) {
      if (pre.getAttribute("data-erp-pretty")) return;
      var txt = (pre.textContent || "").trim();
      if (!txt || txt[0] !== "{") return;
      try {
        var obj = JSON.parse(txt);
        var answer = obj.answer || obj.summary || obj.message || obj.reply;
        if (answer) {
          pre.textContent = String(answer);
          pre.style.whiteSpace = "pre-wrap";
          pre.style.fontFamily = "inherit";
          pre.setAttribute("data-erp-pretty", "1");
          return;
        }
        var lines = Object.keys(obj)
          .filter(function (k) {
            return typeof obj[k] !== "object";
          })
          .map(function (k) {
            return k + ": " + obj[k];
          });
        if (lines.length) {
          pre.textContent = lines.join("\n");
          pre.style.whiteSpace = "pre-wrap";
          pre.style.fontFamily = "inherit";
          pre.setAttribute("data-erp-pretty", "1");
        }
      } catch (e) {}
    });
  }

  function enhanceStockManualHint() {
    if (!/\/stock/.test(location.pathname)) return;
    var hint = document.getElementById("erp-demo-barcode-hint");
    if (!hint) {
      var labels = document.querySelectorAll("label");
      for (var i = 0; i < labels.length; i++) {
        var t = labels[i].textContent || "";
        if (t.indexOf("Barcode") >= 0 || t.indexOf("barcode") >= 0 || t.indexOf("พิมพ์") >= 0) {
          hint = document.createElement("p");
          hint.id = "erp-demo-barcode-hint";
          hint.style.cssText = "font-size:0.85rem;color:rgba(10,10,10,.62);margin:0.35rem 0 0.75rem";
          labels[i].parentElement.insertBefore(hint, labels[i].nextSibling);
          break;
        }
      }
    }
    if (!hint) return;
    hint.textContent = tPair(
      "หลัก: สแกนด้วยเครื่อง USB/Bluetooth (HID) · สำรอง: ถ้าเครื่องเสีย ให้พิมพ์บาร์โค้ดด้านล่างแล้วกด Enter — งานต้องเดินต่อได้",
      "Primary: USB/Bluetooth scanner (HID). Failover: if the scanner is broken or offline, type the barcode below and press Enter — operations must not stop."
    );
  }

  function enhanceCfoDropdowns() {
    if (!/\/cfo/.test(location.pathname)) return;
    function upgrade(labelText, options) {
      var labels = document.querySelectorAll("label");
      for (var i = 0; i < labels.length; i++) {
        var t = (labels[i].textContent || "").trim();
        var en = TH_TO_EN[labelText] || labelText;
        if (t !== labelText && t !== en) continue;
        var input = labels[i].nextElementSibling;
        if (!input || input.tagName !== "INPUT" || input.getAttribute("data-erp-select")) continue;
        var sel = document.createElement("select");
        sel.className = input.className || "";
        options.forEach(function (opt) {
          var o = document.createElement("option");
          o.value = opt;
          o.textContent = opt;
          if (String(input.value || "").toUpperCase() === opt.toUpperCase()) o.selected = true;
          sel.appendChild(o);
        });
        sel.addEventListener("change", function () {
          input.value = sel.value;
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.dispatchEvent(new Event("change", { bubbles: true }));
        });
        input.type = "hidden";
        input.setAttribute("data-erp-select", "1");
        input.value = sel.value;
        labels[i].parentElement.insertBefore(sel, input.nextSibling);
      }
    }
    upgrade("Scope", ["ALL", "HQ", "BRANCH", "RESTO", "FINANCE"]);
    upgrade("Role", ["CFO", "Owner", "Finance Manager", "Store Manager", "Analyst"]);
    upgrade("Department", ["Finance", "HR", "Warehouse", "Purchasing", "Marketing", "Operations"]);
    upgrade("แผนก", ["Finance", "HR", "Warehouse", "Purchasing", "Marketing", "Operations"]);

    // Add 1-click executive prompt chips so HR/reviewers can test AI CFO immediately.
    var form = document.querySelector("form.card");
    var ta = form && form.querySelector("textarea");
    if (form && ta) {
      var chips = document.getElementById("erp-cfo-quick-prompts");
      var lang = getLang();
      if (chips && chips.getAttribute("data-lang") !== lang) {
        chips.remove();
        chips = null;
      }
      if (!chips) {
        chips = document.createElement("div");
        chips.id = "erp-cfo-quick-prompts";
        chips.setAttribute("data-lang", lang);
        chips.style.cssText =
          "display:flex;flex-wrap:wrap;gap:0.4rem;margin:0.5rem 0 0.75rem";
        var prompts =
          lang === "en"
            ? [
                "Executive summary of cashflow and overdue invoices",
                "Which SKUs are low on stock and need PRs?",
                "Procurement tenders and petty cash status",
                "HR headcount, absences, and latest payroll",
              ]
            : [
                "สรุปภาพรวมการเงินและใบแจ้งหนี้ค้างชำระ",
                "สินค้าไหนใกล้หมดสต็อกและต้องเปิด PR?",
                "สถานะจัดซื้อ 3 ช่วงงบและเงินสดย่อย",
                "สรุป HR พนักงานขาดงาน และเงินเดือนรอบล่าสุด",
              ];
        prompts.forEach(function (text) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = text;
          b.style.cssText =
            "border:1px solid rgba(10,10,10,.18);background:#ffffff;color:#0a0a0a;padding:0.3rem 0.6rem;font-size:0.78rem;cursor:pointer;border-radius:4px;text-align:left";
          b.addEventListener("click", function () {
            var setter = Object.getOwnPropertyDescriptor(
              window.HTMLTextAreaElement.prototype,
              "value"
            ).set;
            if (setter) setter.call(ta, text);
            else ta.value = text;
            ta.dispatchEvent(new Event("input", { bubbles: true }));
            ta.dispatchEvent(new Event("change", { bubbles: true }));
            var submitBtn = form.querySelector("button[type='submit']");
            if (submitBtn) submitBtn.click();
          });
          chips.appendChild(b);
        });
        ta.insertAdjacentElement("afterend", chips);
      }
    }
  }

  function isDocumentsPage() {
    var path = (location.pathname || "").replace(/\/+$/, "") || "/";
    // Exact OCR Documents page only — NOT /accounting-docs
    return path === "/documents";
  }

  function isRestoMenuPage() {
    var path = (location.pathname || "").replace(/\/+$/, "") || "/";
    return path === "/resto-menu";
  }

  function enhanceDocumentsManual(rebuild) {
    rebuild = !!rebuild;
    var existing = document.getElementById("erp-demo-manual-doc");
    if (!isDocumentsPage()) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    var main = document.querySelector("main") || document.querySelector("#root");
    if (!main) return;
    var card = document.createElement("div");
    card.id = "erp-demo-manual-doc";
    card.className = "card";
    card.style.cssText = "margin:1rem 0;padding:1rem;border:1px dashed rgba(10,10,10,.28);border-radius:8px";
    card.innerHTML =
      "<h3 style='margin-top:0'>Documents — scan upload + manual failover</h3>" +
      "<p style='color:rgba(10,10,10,.62);font-size:0.85rem;margin-top:0'>Primary: upload a scan file. Failover: if the scanner/OCR is broken, fill the manual form below.</p>" +
      "<div style='padding:0.75rem;margin-bottom:1rem;border:1px solid rgba(10,10,10,.14);border-radius:0;background:rgba(10,10,10,.04)'>" +
      "<div style='font-weight:600;margin-bottom:0.35rem'>1) Upload file scan</div>" +
      "<label>Scan file (PNG, JPEG, WebP, PDF)</label>" +
      "<input type='file' accept='image/png,image/jpeg,image/webp,application/pdf' data-scan-file />" +
      "<div style='margin-top:0.5rem'><button type='button' class='btn btn-primary' data-scan-upload>Upload &amp; extract</button>" +
      "<span data-scan-status style='margin-left:0.75rem;font-size:0.85rem;color:rgba(10,10,10,.62)'></span></div>" +
      "</div>" +
      "<div style='font-weight:600;margin-bottom:0.35rem'>2) Manual entry (scanner / OCR failover)</div>" +
      "<label>Document type</label>" +
      "<select data-f='doc_type'><option value='invoice'>Invoice</option><option value='tor'>TOR</option><option value='contract'>Contract</option></select>" +
      "<label>Vendor</label><input data-f='vendor' required placeholder='Vendor name' />" +
      "<label>Invoice / ref no.</label><input data-f='invoice_number' placeholder='INV-2026-0001' />" +
      "<label>Total (THB)</label><input data-f='total' type='number' step='0.01' placeholder='0' />" +
      "<label>Line description</label><input data-f='line_desc' placeholder='What was purchased' />" +
      "<label>Notes</label><textarea data-f='notes' rows='2' placeholder='Optional notes'></textarea>" +
      "<div style='margin-top:0.75rem'><button type='button' class='btn btn-primary' data-manual-save>Save manual entry</button>" +
      "<span data-manual-status style='margin-left:0.75rem;font-size:0.85rem;color:rgba(10,10,10,.62)'></span></div>";

    // Prefer placing under Document Intelligence header; avoid leaking into other modules.
    var host = main.querySelector(".page") || main;
    var title = null;
    host.querySelectorAll("h1,h2").forEach(function (h) {
      var t = (h.textContent || "").trim();
      if (!title && (t.indexOf("Document") >= 0 || t.indexOf("เอกสาร") >= 0)) title = h;
    });
    if (title && title.parentElement) title.insertAdjacentElement("afterend", card);
    else host.insertBefore(card, host.firstChild);

    card.querySelector("[data-scan-upload]").addEventListener("click", function () {
      var input = card.querySelector("[data-scan-file]");
      var st = card.querySelector("[data-scan-status]");
      var file = input && input.files && input.files[0];
      if (!file) {
        st.textContent = "Choose a scan file first";
        st.style.color = "#b91c1c";
        return;
      }
      var fd = new FormData();
      fd.append("file", file);
      st.textContent = "Uploading scan…";
      st.style.color = "rgba(10,10,10,.62)";
      fetch("/api/documents/scan", {
        method: "POST",
        headers: { Authorization: "Bearer " + token() },
        body: fd,
      })
        .then(function (r) {
          return r.json().then(function (d) {
            return { ok: r.ok, d: d };
          });
        })
        .then(function (res) {
          if (!res.ok) {
            st.textContent = res.d.detail || "Upload failed";
            st.style.color = "#b91c1c";
            return;
          }
          st.textContent = "Scan saved " + (res.d.id || "") + " (" + (res.d.status || "parsed") + ")";
          st.style.color = "#15803d";
        })
        .catch(function (err) {
          st.textContent = String(err);
          st.style.color = "#b91c1c";
        });
    });

    card.querySelector("[data-manual-save]").addEventListener("click", function () {
      var body = {};
      card.querySelectorAll("[data-f]").forEach(function (el) {
        body[el.getAttribute("data-f")] = el.value;
      });
      var st = card.querySelector("[data-manual-status]");
      st.textContent = "Saving…";
      fetch("/api/documents/manual", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(body),
      })
        .then(function (r) {
          return r.json().then(function (d) {
            return { ok: r.ok, d: d };
          });
        })
        .then(function (res) {
          if (!res.ok) {
            st.textContent = res.d.detail || "Save failed";
            st.style.color = "#b91c1c";
            return;
          }
          st.textContent = "Saved " + (res.d.id || "") + " — refresh history if needed";
          st.style.color = "#15803d";
        })
        .catch(function (err) {
          st.textContent = String(err);
          st.style.color = "#b91c1c";
        });
    });
  }

  function enhanceAddIngredientToDb() {
    var existing = document.getElementById("erp-demo-add-ingredient");
    if (!isRestoMenuPage()) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    var main = document.querySelector("main") || document.querySelector("#root");
    if (!main) return;
    var card = document.createElement("div");
    card.id = "erp-demo-add-ingredient";
    card.className = "card";
    card.style.cssText =
      "margin:1rem 0;padding:1rem;border:1px dashed rgba(10,10,10,.35);border-radius:0;background:rgba(10,10,10,.04)";
    card.innerHTML =
      "<h3 style='margin-top:0'>Add ingredient to database</h3>" +
      "<p style='color:rgba(10,10,10,.62);font-size:0.85rem;margin-top:0'>Not the same as “+ add line” in a recipe. Use this when the ingredient is missing from the dropdown / database.</p>" +
      "<label>Ingredient name</label><input data-ing='name' required placeholder='e.g. Holy basil' />" +
      "<label>Unit</label><select data-ing='unit'><option>g</option><option>kg</option><option>ml</option><option>l</option><option>pcs</option></select>" +
      "<label>Yield % (usable after prep)</label><input data-ing='yield_pct' type='number' min='1' max='100' step='0.1' value='100' />" +
      "<label>Purchase price / unit (THB)</label><input data-ing='purchase_price' type='number' min='0' step='0.01' value='0' />" +
      "<label>Notes</label><input data-ing='notes' placeholder='Optional' />" +
      "<div style='margin-top:0.75rem'><button type='button' class='btn btn-primary' data-ing-save>+ Add ingredient to database</button>" +
      "<span data-ing-status style='margin-left:0.75rem;font-size:0.85rem;color:rgba(10,10,10,.62)'></span></div>";

    var anchor =
      Array.prototype.find.call(document.querySelectorAll("h3,h2,label,button"), function (el) {
        var t = (el.textContent || "").trim();
        return (
          t.indexOf("Ingredients") >= 0 ||
          t.indexOf("วัตถุดิบ") >= 0 ||
          t.indexOf("เพิ่มบรรทัด") >= 0 ||
          t.indexOf("เมนู") >= 0
        );
      }) || main.querySelector(".card") || main;
    var host = anchor.closest(".card") || anchor.parentElement || main;
    host.appendChild(card);

    card.querySelector("[data-ing-save]").addEventListener("click", function () {
      var body = {};
      card.querySelectorAll("[data-ing]").forEach(function (el) {
        body[el.getAttribute("data-ing")] = el.value;
      });
      var st = card.querySelector("[data-ing-status]");
      if (!body.name) {
        st.textContent = "Name required";
        st.style.color = "#b91c1c";
        return;
      }
      st.textContent = "Saving ingredient…";
      st.style.color = "rgba(10,10,10,.62)";
      fetch("/api/resto/ingredients", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(body),
      })
        .then(function (r) {
          return r.json().then(function (d) {
            return { ok: r.ok, d: d };
          });
        })
        .then(function (res) {
          if (!res.ok) {
            st.textContent = res.d.detail || "Save failed";
            st.style.color = "#b91c1c";
            return;
          }
          st.textContent =
            "Added to database: " +
            (res.d.name || body.name) +
            " (" +
            (res.d.id || "") +
            ") — reload / reopen Ingredients to see it in dropdowns";
          st.style.color = "#15803d";
        })
        .catch(function (err) {
          st.textContent = String(err);
          st.style.color = "#b91c1c";
        });
    });
  }

    function enhancePresentCampaign(rebuild) {
    if (!/\/marketing/.test(location.pathname)) return;
    var tabs = document.querySelector(".tabs");
    if (!tabs) return;
    var btn = document.getElementById("erp-demo-present-tab");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = "erp-demo-present-tab";
      btn.className = "tab";
      if (tabs.children.length >= 1) tabs.insertBefore(btn, tabs.children[1] || null);
      else tabs.appendChild(btn);

      var panel = document.createElement("div");
      panel.id = "erp-demo-present-panel";
      panel.style.display = "none";
      panel.className = "card";
      panel.style.cssText += ";margin-top:1rem;padding:1rem";
      var host = tabs.parentElement || document.querySelector("main");
      host.appendChild(panel);

      btn.addEventListener("click", function () {
        Array.prototype.forEach.call(tabs.querySelectorAll(".tab"), function (t) {
          t.classList.remove("tab-active");
        });
        btn.classList.add("tab-active");
        host.querySelectorAll("form.card").forEach(function (f) {
          f.style.display = "none";
        });
        panel.style.display = "block";
      });

      panel.addEventListener("click", function (ev) {
        if (!ev.target.matches("[data-present-run]")) return;
        var out = panel.querySelector("[data-present-out]");
        out.textContent = tPair("กำลังโหลด…", "Loading…");
        fetch("/api/marketing/campaigns/present", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            channel: panel.querySelector("[data-present-channel]").value,
            note: panel.querySelector("[data-present-note]").value,
          }),
        })
          .then(function (r) {
            return r.json();
          })
          .then(function (d) {
            var lines = [d.summary || "Present campaign pulse"];
            (d.alerts || []).forEach(function (a) {
              lines.push("• " + a);
            });
            (d.live_campaigns || []).slice(0, 5).forEach(function (c) {
              lines.push("- " + c.name + " | " + c.channel + " | CTR " + c.ctr + " | spend " + c.spend);
            });
            out.textContent = lines.join("\n");
          })
          .catch(function (err) {
            out.textContent = String(err);
          });
      });
    }

    btn.textContent = tPair("Present-campaign", "Present-campaign");
    var panel = document.getElementById("erp-demo-present-panel");
    if (panel && panel.style.display !== "none") {
      // keep content if open; rebuild labels lightly only when empty structure
    }
    if (panel && !panel.querySelector("[data-present-run]")) {
      panel.innerHTML =
        "<h3 style='margin-top:0'>" +
        tPair("Present-campaign (สถานะแคมเปญสด)", "Present-campaign (live pulse)") +
        "</h3>" +
        "<p style='color:rgba(10,10,10,.62);font-size:0.85rem'>" +
        tPair("ม็อคติดตามแคมเปญขณะกำลังรัน", "Mock live monitoring while a campaign is running.") +
        "</p>" +
        "<label>" +
        tPair("ช่องทาง", "Focus channel") +
        "</label>" +
        "<select data-present-channel><option>facebook</option><option>line</option><option>instagram</option><option>tiktok</option></select>" +
        "<label>" +
        tPair("หมายเหตุ", "Note") +
        "</label><textarea data-present-note rows='2' placeholder='" +
        tPair("สัปดาห์นี้ควรจับตาอะไร?", "What should we watch this week?") +
        "'></textarea>" +
        "<div style='margin-top:0.75rem'><button type='button' class='btn btn-primary' data-present-run>" +
        tPair("รัน Present pulse", "Run present pulse") +
        "</button></div>" +
        "<pre data-present-out style='white-space:pre-wrap;font-family:inherit;margin-top:1rem'></pre>";
    } else if (panel && panel.querySelector("h3")) {
      panel.querySelector("h3").textContent = tPair(
        "Present-campaign (สถานะแคมเปญสด)",
        "Present-campaign (live pulse)"
      );
    }
  }

  function isFinancePage() {
    return location.pathname === "/finance" || location.pathname === "/finance/";
  }

  function fmtMoney(n) {
    var x = Number(n) || 0;
    return x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function enhanceFinanceJournal(rebuild) {
    var wrap = document.getElementById("erp-demo-finance-gl");
    if (!isFinancePage()) {
      if (wrap) wrap.remove();
      return;
    }
    var main = document.querySelector("main") || document.querySelector("#root");
    if (!main) return;

    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "erp-demo-finance-gl";
      wrap.style.cssText = "margin:1rem 0";
      var host = main.querySelector(".page") || main;
      var title = host.querySelector("h1,h2");
      if (title && title.parentElement) title.insertAdjacentElement("afterend", wrap);
      else host.insertBefore(wrap, host.firstChild);
    }

    // Migrate old <select> UI → buttons (select change was unreliable / felt frozen).
    var existingCtl = wrap.querySelector("[data-fin-select]");
    if (existingCtl && existingCtl.tagName === "SELECT") {
      wrap.innerHTML = "";
    }
    // Ensure Manual JE button exists on older 4-button markup.
    if (
      existingCtl &&
      existingCtl.tagName !== "SELECT" &&
      !wrap.querySelector("[data-fin-tab='manual']")
    ) {
      var bManual = document.createElement("button");
      bManual.type = "button";
      bManual.className = "btn";
      bManual.setAttribute("data-fin-tab", "manual");
      existingCtl.appendChild(bManual);
      var ready = wrap.querySelector("[data-fin-panel]");
      if (ready) ready.removeAttribute("data-fin-ready");
    }

    if (!wrap.querySelector("[data-fin-select]")) {
      wrap.innerHTML =
        "<div class='card' style='padding:1rem;margin-bottom:1rem;border:1px solid rgba(10,10,10,.14);background:#ffffff'>" +
        "<h3 data-fin-title style='margin-top:0'></h3>" +
        "<p data-fin-desc style='color:rgba(10,10,10,.62);font-size:0.85rem;margin-top:0'></p>" +
        "<label data-fin-label style='display:block;margin-bottom:0.35rem'></label>" +
        "<div data-fin-select style='display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.75rem'>" +
        "<button type='button' class='btn btn-primary' data-fin-tab='journal'></button>" +
        "<button type='button' class='btn' data-fin-tab='gl'></button>" +
        "<button type='button' class='btn' data-fin-tab='tb'></button>" +
        "<button type='button' class='btn' data-fin-tab='autopost'></button>" +
        "<button type='button' class='btn' data-fin-tab='manual'></button>" +
        "</div>" +
        "<div data-fin-panel></div>" +
        "</div>";
      wrap._finTab = wrap._finTab || "journal";
    }

    wrap._loadFinPanel = loadFinPanel;
    function syncFinTabButtons() {
      var w = document.getElementById("erp-demo-finance-gl");
      if (!w) return;
      var tab = w._finTab || "journal";
      w.querySelectorAll("[data-fin-tab]").forEach(function (b) {
        var on = b.getAttribute("data-fin-tab") === tab;
        b.className = on ? "btn btn-primary" : "btn";
      });
    }
    wrap.querySelectorAll("[data-fin-tab]").forEach(function (btn) {
      btn.onclick = function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var w = document.getElementById("erp-demo-finance-gl");
        if (!w) return;
        w._finTab = btn.getAttribute("data-fin-tab") || "journal";
        syncFinTabButtons();
        if (typeof w._loadFinPanel === "function") w._loadFinPanel();
      };
    });
    window.__erpFinShow = function (tab) {
      var w = document.getElementById("erp-demo-finance-gl");
      if (!w) return;
      w._finTab = tab || "journal";
      syncFinTabButtons();
      if (typeof w._loadFinPanel === "function") w._loadFinPanel();
    };
    applyFinLabels();
    syncFinTabButtons();
    if (rebuild || !wrap.querySelector("[data-fin-panel]").getAttribute("data-fin-ready")) {
      loadFinPanel();
      var p = wrap.querySelector("[data-fin-panel]");
      if (p) p.setAttribute("data-fin-ready", "1");
    }

    function applyFinLabels() {
      var title = wrap.querySelector("[data-fin-title]");
      var desc = wrap.querySelector("[data-fin-desc]");
      var label = wrap.querySelector("[data-fin-label]");
      if (title)
        title.textContent = tPair(
          "ตารางบันทึกบัญชี (Journal / GL)",
          "Accounting trail (Journal / GL)"
        );
      if (desc)
        desc.textContent = tPair(
          "Invoice/Payment จะ Post เข้าสมุดรายวันอัตโนมัติ (Dr/Cr) — กดปุ่มมุมมองด้านล่าง",
          "Invoices and payments auto-post to the journal (Dr/Cr). Tap a view below."
        );
      if (label) label.textContent = tPair("มุมมองบัญชี", "Accounting view");
      var map = {
        journal: tPair("สมุดรายวัน", "Journal Entry"),
        gl: tPair("บัญชีแยกประเภท", "General Ledger"),
        tb: tPair("งบทดลอง", "Trial Balance"),
        autopost: tPair("ลงบัญชีอัตโนมัติ", "Auto-post"),
        manual: tPair("บันทึก JE", "Enter JE"),
      };
      wrap.querySelectorAll("[data-fin-tab]").forEach(function (b) {
        var id = b.getAttribute("data-fin-tab");
        if (map[id]) b.textContent = map[id];
      });
    }

    function finQuery() {
      var f = wrap._finFilters || {};
      var parts = [];
      ["month", "date_from", "date_to", "source", "q", "account"].forEach(function (k) {
        if (f[k]) parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(f[k]));
      });
      // Explicit empty filters → ask API for all rows (bypass default latest-month).
      if (f.all) parts.push("date_from=1970-01-01");
      return parts.length ? "?" + parts.join("&") : "";
    }

    function ensureFinFilters(data) {
      if (!wrap._finFilters) wrap._finFilters = {};
      var f = wrap._finFilters;
      var months = (data && data.available_months) || f._months || [];
      f._months = months;
      if (!f._init) {
        f._init = true;
        if (data && data.filters && data.filters.month) f.month = data.filters.month;
        else if (months.length) f.month = months[0];
      }
      return f;
    }

    function renderFilterBar(panel, data, mode) {
      var f = ensureFinFilters(data);
      var months = f._months || [];
      var html =
        "<div data-fin-filters style='display:grid;gap:0.5rem;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));margin-bottom:0.75rem;padding:0.75rem;border:1px solid rgba(10,10,10,.14);border-radius:8px'>" +
        "<div><label style='font-size:0.8rem'>" +
        tPair("เดือน", "Month") +
        "</label><select data-ff-month style='width:100%'><option value=''>" +
        tPair("ทั้งหมด", "All") +
        "</option>";
      months.forEach(function (m) {
        html +=
          "<option value='" +
          m +
          "'" +
          (f.month === m ? " selected" : "") +
          ">" +
          m +
          "</option>";
      });
      html +=
        "</select></div>" +
        "<div><label style='font-size:0.8rem'>" +
        tPair("จากวันที่", "From") +
        "</label><input data-ff-from type='date' value='" +
        (f.date_from || "") +
        "' style='width:100%' /></div>" +
        "<div><label style='font-size:0.8rem'>" +
        tPair("ถึงวันที่", "To") +
        "</label><input data-ff-to type='date' value='" +
        (f.date_to || "") +
        "' style='width:100%' /></div>" +
        "<div><label style='font-size:0.8rem'>" +
        tPair("แหล่งที่มา", "Source") +
        "</label><select data-ff-source style='width:100%'>" +
        "<option value=''>" +
        tPair("ทั้งหมด", "All") +
        "</option>" +
        ["invoice_issue", "invoice_payment", "manual"]
          .map(function (src) {
            return (
              "<option value='" +
              src +
              "'" +
              (f.source === src ? " selected" : "") +
              ">" +
              src +
              "</option>"
            );
          })
          .join("") +
        "</select></div>";
      if (mode !== "tb") {
        html +=
          "<div><label style='font-size:0.8rem'>" +
          tPair("ค้นหา", "Search") +
          "</label><input data-ff-q value='" +
          (f.q || "") +
          "' placeholder='memo / ref / id' style='width:100%' /></div>";
      }
      if (mode === "gl") {
        html +=
          "<div><label style='font-size:0.8rem'>" +
          tPair("บัญชี", "Account") +
          "</label><select data-ff-account style='width:100%'><option value=''>" +
          tPair("ทุกบัญชี", "All accounts") +
          "</option></select></div>";
      }
      html +=
        "<div style='display:flex;align-items:end;gap:0.5rem;flex-wrap:wrap'>" +
        "<button type='button' class='btn btn-primary' data-ff-apply>" +
        tPair("ดูตามเงื่อนไข", "Apply filter") +
        "</button>" +
        "<button type='button' class='btn' data-ff-reset>" +
        tPair("เดือนล่าสุด", "Latest month") +
        "</button></div></div>";
      return html;
    }

    function bindFilterBar(panel, mode) {
      var apply = function () {
        var f = wrap._finFilters || (wrap._finFilters = {});
        f.month = (panel.querySelector("[data-ff-month]") || {}).value || "";
        f.date_from = (panel.querySelector("[data-ff-from]") || {}).value || "";
        f.date_to = (panel.querySelector("[data-ff-to]") || {}).value || "";
        f.source = (panel.querySelector("[data-ff-source]") || {}).value || "";
        f.q = (panel.querySelector("[data-ff-q]") || {}).value || "";
        f.account = (panel.querySelector("[data-ff-account]") || {}).value || "";
        f.all = !f.month && !f.date_from && !f.date_to && !f.source && !f.q && !f.account;
        loadFinPanel();
      };
      var applyBtn = panel.querySelector("[data-ff-apply]");
      if (applyBtn) applyBtn.onclick = apply;
      var resetBtn = panel.querySelector("[data-ff-reset]");
      if (resetBtn)
        resetBtn.onclick = function () {
          var f = wrap._finFilters || (wrap._finFilters = {});
          var months = f._months || [];
          f.month = months[0] || "";
          f.date_from = "";
          f.date_to = "";
          f.source = "";
          f.q = "";
          f.account = "";
          f.all = false;
          loadFinPanel();
        };
      var monthSel = panel.querySelector("[data-ff-month]");
      if (monthSel)
        monthSel.onchange = function () {
          var f = wrap._finFilters || (wrap._finFilters = {});
          f.month = monthSel.value || "";
          f.date_from = "";
          f.date_to = "";
          f.all = !f.month;
          loadFinPanel();
        };
      if (mode === "gl") {
        fetch("/api/finance/accounts", { headers: authHeaders() })
          .then(function (r) {
            return r.json();
          })
          .then(function (d) {
            var sel = panel.querySelector("[data-ff-account]");
            if (!sel) return;
            var cur = (wrap._finFilters || {}).account || "";
            (d.items || []).forEach(function (a) {
              var o = document.createElement("option");
              o.value = a.code;
              o.textContent =
                a.code +
                " — " +
                (getLang() === "th" && a.name_th ? a.name_th : a.name || "");
              if (a.code === cur) o.selected = true;
              sel.appendChild(o);
            });
          })
          .catch(function () {});
      }
    }

    function loadFinPanel() {
      var panel = wrap.querySelector("[data-fin-panel]");
      if (!panel) return;
      var tab = wrap._finTab || "journal";
      panel.innerHTML =
        "<p style='color:rgba(10,10,10,.62)'>" + tPair("กำลังโหลด…", "Loading…") + "</p>";

      if (tab === "autopost") {
        renderAutopost(panel);
        return;
      }
      if (tab === "manual") {
        renderManualJournal(panel);
        return;
      }

      var url =
        tab === "journal"
          ? "/api/finance/journal" + finQuery()
          : tab === "gl"
            ? "/api/finance/gl" + finQuery()
            : "/api/finance/trial-balance" + finQuery();
      fetch(url, { headers: authHeaders() })
        .then(function (r) {
          return r.json().then(function (d) {
            return { ok: r.ok, d: d };
          });
        })
        .then(function (res) {
          if (!res.ok) {
            panel.innerHTML =
              "<p style='color:#b91c1c'>" +
              (res.d.detail || "Failed") +
              "</p>";
            return;
          }
          if (tab === "journal") renderJournal(panel, res.d);
          else if (tab === "gl") renderGl(panel, res.d);
          else renderTb(panel, res.d);
        })
        .catch(function (err) {
          panel.innerHTML = "<p style='color:#b91c1c'>" + String(err) + "</p>";
        });
    }

    function filterSummary(data) {
      var f = (data && data.filters) || {};
      var bits = [];
      if (f.month) bits.push(tPair("เดือน", "Month") + " " + f.month);
      if (f.date_from || f.date_to)
        bits.push((f.date_from || "…") + " → " + (f.date_to || "…"));
      if (f.source) bits.push(f.source);
      if (f.account) bits.push(tPair("บัญชี", "Acct") + " " + f.account);
      if (f.q) bits.push('"' + f.q + '"');
      if (!bits.length) bits.push(tPair("ทั้งหมด", "All"));
      return bits.join(" · ");
    }

    function renderJournal(panel, data) {
      var items = data.items || [];
      var html = renderFilterBar(panel, data, "journal");
      html +=
        "<p style='font-size:0.85rem;color:rgba(10,10,10,.62)'>" +
        tPair("แสดง", "Showing") +
        " <b>" +
        (data.count != null ? data.count : items.length) +
        "</b>" +
        (data.total_unfiltered != null
          ? " / " + data.total_unfiltered + " " + tPair("ทั้งหมด", "total")
          : "") +
        " · " +
        filterSummary(data) +
        "</p>";
      if (!items.length) {
        html +=
          "<p style='color:rgba(10,10,10,.62)'>" +
          tPair(
            "ไม่พบรายการในช่วงนี้ — ลองเปลี่ยนเดือนหรือช่วงวันที่",
            "No rows for this filter — try another month or range"
          ) +
          "</p>";
        panel.innerHTML = html;
        bindFilterBar(panel, "journal");
        return;
      }
      html +=
        "<div style='overflow:auto;max-height:28rem'><table style='width:100%;border-collapse:collapse;font-size:0.9rem'>" +
        "<thead><tr>" +
        "<th style='text-align:left;padding:0.35rem;border-bottom:1px solid rgba(10,10,10,.14)'>Date</th>" +
        "<th style='text-align:left;padding:0.35rem;border-bottom:1px solid rgba(10,10,10,.14)'>ID / Source</th>" +
        "<th style='text-align:left;padding:0.35rem;border-bottom:1px solid rgba(10,10,10,.14)'>Memo</th>" +
        "<th style='text-align:right;padding:0.35rem;border-bottom:1px solid rgba(10,10,10,.14)'>Dr</th>" +
        "<th style='text-align:right;padding:0.35rem;border-bottom:1px solid rgba(10,10,10,.14)'>Cr</th>" +
        "</tr></thead><tbody>";
      items.forEach(function (e) {
        (e.lines || []).forEach(function (ln, i) {
          html +=
            "<tr>" +
            "<td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12)'>" +
            (i === 0 ? e.date || "" : "") +
            "</td>" +
            "<td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12)'>" +
            (i === 0
              ? (e.id || "") +
                (e.source ? " · " + e.source : "") +
                (e.ref ? " · " + e.ref : "")
              : "↳ " + (ln.account || "")) +
            "</td>" +
            "<td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12)'>" +
            (i === 0 ? e.memo || "" : ln.name || ln.account || "") +
            "</td>" +
            "<td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12);text-align:right'>" +
            (ln.debit ? fmtMoney(ln.debit) : "") +
            "</td>" +
            "<td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12);text-align:right'>" +
            (ln.credit ? fmtMoney(ln.credit) : "") +
            "</td>" +
            "</tr>";
        });
      });
      html += "</tbody></table></div>";
      panel.innerHTML = html;
      bindFilterBar(panel, "journal");
    }

    function renderGl(panel, data) {
      var accounts = data.accounts || [];
      var html = renderFilterBar(panel, data, "gl");
      html +=
        "<p style='font-size:0.85rem;color:rgba(10,10,10,.62)'>" +
        tPair("บัญชีที่มีรายการ", "Accounts with activity") +
        ": <b>" +
        accounts.length +
        "</b> · " +
        filterSummary(data) +
        "</p>";
      if (!accounts.length) {
        html +=
          "<p style='color:rgba(10,10,10,.62)'>" +
          tPair("ไม่พบรายการในช่วงนี้", "No rows for this filter") +
          "</p>";
        panel.innerHTML = html;
        bindFilterBar(panel, "gl");
        return;
      }
      accounts.forEach(function (a) {
        html +=
          "<div style='margin:0.75rem 0;padding:0.5rem 0;border-top:1px solid rgba(10,10,10,.14)'>" +
          "<strong>" +
          a.account +
          " — " +
          (getLang() === "th" && a.name_th ? a.name_th : a.name) +
          "</strong>" +
          "<span style='float:right;font-size:0.85rem;color:rgba(10,10,10,.62)'>bal " +
          fmtMoney(a.balance) +
          "</span>" +
          "<div style='overflow:auto;max-height:16rem;margin-top:0.35rem'><table style='width:100%;border-collapse:collapse;font-size:0.85rem'>" +
          "<thead><tr><th style='text-align:left'>Date</th><th style='text-align:left'>Memo</th>" +
          "<th style='text-align:right'>Dr</th><th style='text-align:right'>Cr</th>" +
          "<th style='text-align:right'>Bal</th></tr></thead><tbody>";
        (a.lines || []).forEach(function (ln) {
          html +=
            "<tr><td style='padding:0.2rem'>" +
            (ln.date || "") +
            "</td><td style='padding:0.2rem'>" +
            (ln.memo || "") +
            "</td><td style='padding:0.2rem;text-align:right'>" +
            (ln.debit ? fmtMoney(ln.debit) : "") +
            "</td><td style='padding:0.2rem;text-align:right'>" +
            (ln.credit ? fmtMoney(ln.credit) : "") +
            "</td><td style='padding:0.2rem;text-align:right'>" +
            fmtMoney(ln.balance) +
            "</td></tr>";
        });
        html += "</tbody></table></div></div>";
      });
      panel.innerHTML = html;
      bindFilterBar(panel, "gl");
    }

    function renderTb(panel, data) {
      var items = data.items || [];
      var html = renderFilterBar(panel, data, "tb");
      html +=
        "<p style='font-size:0.85rem;color:rgba(10,10,10,.62)'>" +
        tPair("งบทดลองสมดุล", "Trial balance OK") +
        ": <b style='color:" +
        (data.balanced ? "#15803d" : "#b42318") +
        "'>" +
        (data.balanced ? "YES" : "NO") +
        "</b> · Dr " +
        fmtMoney(data.total_debit) +
        " / Cr " +
        fmtMoney(data.total_credit) +
        " · " +
        filterSummary(data) +
        "</p>";
      html +=
        "<div style='overflow:auto;max-height:28rem'><table style='width:100%;border-collapse:collapse;font-size:0.9rem'>" +
        "<thead><tr><th style='text-align:left;padding:0.35rem'>Acct</th>" +
        "<th style='text-align:left;padding:0.35rem'>Name</th>" +
        "<th style='text-align:right;padding:0.35rem'>Debit</th>" +
        "<th style='text-align:right;padding:0.35rem'>Credit</th></tr></thead><tbody>";
      items.forEach(function (r) {
        html +=
          "<tr><td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12)'>" +
          r.account +
          "</td><td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12)'>" +
          (getLang() === "th" && r.name_th ? r.name_th : r.name) +
          "</td><td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12);text-align:right'>" +
          (r.debit ? fmtMoney(r.debit) : "") +
          "</td><td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12);text-align:right'>" +
          (r.credit ? fmtMoney(r.credit) : "") +
          "</td></tr>";
      });
      html +=
        "<tr><td></td><td style='padding:0.35rem;font-weight:600'>Total</td>" +
        "<td style='padding:0.35rem;text-align:right;font-weight:600'>" +
        fmtMoney(data.total_debit) +
        "</td><td style='padding:0.35rem;text-align:right;font-weight:600'>" +
        fmtMoney(data.total_credit) +
        "</td></tr></tbody></table></div>";
      panel.innerHTML = html;
      bindFilterBar(panel, "tb");
    }

    function renderManualJournal(panel) {
      panel.innerHTML =
        "<div style='padding:0.75rem;border:1px dashed rgba(10,10,10,.35);border-radius:8px'>" +
        "<h4 style='margin:0 0 0.5rem'>" +
        tPair("บันทึกสมุดรายวัน (Manual Journal)", "Enter journal entry") +
        "</h4>" +
        "<p style='font-size:0.8rem;color:rgba(10,10,10,.62);margin:0 0 0.75rem'>" +
        tPair("กรอก Dr/Cr ให้ยอดเท่ากัน อย่างน้อย 2 บรรทัด", "Enter balanced Dr/Cr — at least 2 lines") +
        "</p>" +
        "<label>" +
        tPair("วันที่", "Date") +
        "</label><input data-mj-date type='date' />" +
        "<label>Memo</label><input data-mj-memo placeholder='e.g. Office supplies' value='Manual journal entry' />" +
        "<label>Ref</label><input data-mj-ref placeholder='MJ-2026-xxx' />" +
        "<div style='margin-top:0.75rem;overflow:auto'>" +
        "<table style='width:100%;border-collapse:collapse;font-size:0.9rem'>" +
        "<thead><tr>" +
        "<th style='text-align:left;padding:0.3rem'>Account</th>" +
        "<th style='text-align:right;padding:0.3rem'>Debit</th>" +
        "<th style='text-align:right;padding:0.3rem'>Credit</th>" +
        "</tr></thead><tbody data-mj-lines></tbody></table></div>" +
        "<div style='margin-top:0.5rem;display:flex;gap:0.5rem;flex-wrap:wrap'>" +
        "<button type='button' class='btn' data-mj-add>+ " +
        tPair("เพิ่มบรรทัด", "Add line") +
        "</button>" +
        "<button type='button' class='btn btn-primary' data-mj-save>" +
        tPair("บันทึก Journal Entry", "Save journal entry") +
        "</button></div>" +
        "<pre data-mj-out style='white-space:pre-wrap;font-family:inherit;margin-top:1rem;font-size:0.85rem;color:rgba(10,10,10,.62)'></pre>" +
        "</div>";

      var dateEl = panel.querySelector("[data-mj-date]");
      try {
        dateEl.value = new Date().toISOString().slice(0, 10);
      } catch (e) {}
      var tbody = panel.querySelector("[data-mj-lines]");
      var acctOpts = "";

      function addLine(account, debit, credit) {
        var tr = document.createElement("tr");
        tr.innerHTML =
          "<td style='padding:0.25rem'><select data-mj-acct style='min-width:10rem'></select></td>" +
          "<td style='padding:0.25rem'><input data-mj-dr type='number' min='0' step='0.01' value='" +
          (debit || "") +
          "' style='width:7rem;text-align:right' /></td>" +
          "<td style='padding:0.25rem'><input data-mj-cr type='number' min='0' step='0.01' value='" +
          (credit || "") +
          "' style='width:7rem;text-align:right' /></td>";
        tbody.appendChild(tr);
        var sel = tr.querySelector("[data-mj-acct]");
        sel.innerHTML = acctOpts || "<option value='1100'>1100 Cash</option>";
        if (account) sel.value = account;
      }

      fetch("/api/finance/accounts", { headers: authHeaders() })
        .then(function (r) {
          return r.json();
        })
        .then(function (d) {
          var items = (d && d.items) || [];
          acctOpts = items
            .map(function (a) {
              var label =
                a.code +
                " — " +
                (getLang() === "th" && a.name_th ? a.name_th : a.name || "");
              return "<option value='" + a.code + "'>" + label + "</option>";
            })
            .join("");
          if (!acctOpts) {
            acctOpts =
              "<option value='1100'>1100 Cash</option><option value='5300'>5300 Opex</option>";
          }
          // refresh existing selects
          tbody.querySelectorAll("[data-mj-acct]").forEach(function (sel) {
            var v = sel.value;
            sel.innerHTML = acctOpts;
            if (v) sel.value = v;
          });
        })
        .catch(function () {});

      addLine("5300", "1000", "");
      addLine("1100", "", "1000");

      panel.querySelector("[data-mj-add]").addEventListener("click", function () {
        addLine("1100", "", "");
      });

      panel.querySelector("[data-mj-save]").addEventListener("click", function () {
        var out = panel.querySelector("[data-mj-out]");
        var lines = [];
        tbody.querySelectorAll("tr").forEach(function (tr) {
          lines.push({
            account: tr.querySelector("[data-mj-acct]").value,
            debit: Number(tr.querySelector("[data-mj-dr]").value) || 0,
            credit: Number(tr.querySelector("[data-mj-cr]").value) || 0,
          });
        });
        out.textContent = tPair("กำลังบันทึก…", "Saving…");
        fetch("/api/finance/journal", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            date: panel.querySelector("[data-mj-date]").value,
            memo: panel.querySelector("[data-mj-memo]").value,
            ref: panel.querySelector("[data-mj-ref]").value,
            lines: lines,
          }),
        })
          .then(function (r) {
            return r.json().then(function (d) {
              return { ok: r.ok, d: d };
            });
          })
          .then(function (res) {
            if (!res.ok) {
              out.textContent = res.d.detail || "Failed";
              return;
            }
            var je = res.d.journal_entry || {};
            out.textContent =
              "OK " +
              (je.id || "") +
              " · " +
              (je.memo || "") +
              "\n" +
              JSON.stringify(je.lines || [], null, 2);
            wrap._finTab = "journal";
            syncFinTabButtons();
            if (typeof wrap._loadFinPanel === "function") wrap._loadFinPanel();
          })
          .catch(function (err) {
            out.textContent = String(err);
          });
      });
    }

    function renderAutopost(panel) {
      panel.innerHTML =
        "<div style='display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))'>" +
        "<div style='padding:0.75rem;border:1px dashed rgba(10,10,10,.35);border-radius:8px'>" +
        "<h4 style='margin:0 0 0.5rem'>" +
        tPair("สร้างใบแจ้งหนี้ + ลงบัญชี", "Create invoice + post JE") +
        "</h4>" +
        "<p style='font-size:0.8rem;color:rgba(10,10,10,.62);margin:0 0 0.5rem'>Dr AR / Cr Revenue + VAT</p>" +
        "<label>Customer</label><input data-ap-cust value='Demo Customer' />" +
        "<label>Subtotal (THB)</label><input data-ap-amt type='number' value='10000' step='0.01' />" +
        "<div style='margin-top:0.5rem'><button type='button' class='btn btn-primary' data-ap-create>" +
        tPair("สร้าง + Post", "Create + Post") +
        "</button></div>" +
        "</div>" +
        "<div style='padding:0.75rem;border:1px dashed rgba(10,10,10,.35);border-radius:8px'>" +
        "<h4 style='margin:0 0 0.5rem'>" +
        tPair("รับชำระ + ลงบัญชี", "Receive payment + post JE") +
        "</h4>" +
        "<p style='font-size:0.8rem;color:rgba(10,10,10,.62);margin:0 0 0.5rem'>Dr Cash / Cr AR — pick a pending invoice</p>" +
        "<label>Invoice</label><select data-ap-inv></select>" +
        "<div style='margin-top:0.5rem'><button type='button' class='btn btn-primary' data-ap-pay>" +
        tPair("รับชำระ + Post", "Pay + Post") +
        "</button></div>" +
        "</div></div>" +
        "<pre data-ap-out style='white-space:pre-wrap;font-family:inherit;margin-top:1rem;font-size:0.85rem;color:rgba(10,10,10,.62)'></pre>";

      var invSel = panel.querySelector("[data-ap-inv]");
      fetch("/api/finance/invoices", { headers: authHeaders() })
        .then(function (r) {
          return r.json();
        })
        .then(function (list) {
          var pending = (list || []).filter(function (i) {
            return i.status === "pending" || i.status === "overdue";
          });
          invSel.innerHTML = "";
          if (!pending.length) {
            var o = document.createElement("option");
            o.value = "";
            o.textContent = "(no pending invoices)";
            invSel.appendChild(o);
            return;
          }
          pending.slice(0, 30).forEach(function (inv) {
            var o = document.createElement("option");
            o.value = inv.id;
            o.textContent =
              inv.number + " · " + inv.customer_name + " · " + fmtMoney(inv.total) + " (" + inv.status + ")";
            invSel.appendChild(o);
          });
        })
        .catch(function () {
          invSel.innerHTML = "<option value=''>(failed to load)</option>";
        });

      panel.querySelector("[data-ap-create]").addEventListener("click", function () {
        var out = panel.querySelector("[data-ap-out]");
        var subtotal = Number(panel.querySelector("[data-ap-amt]").value) || 0;
        out.textContent = tPair("กำลังสร้าง…", "Creating…");
        fetch("/api/finance/invoices", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            customer_name: panel.querySelector("[data-ap-cust]").value || "Demo Customer",
            subtotal: subtotal,
          }),
        })
          .then(function (r) {
            return r.json().then(function (d) {
              return { ok: r.ok, d: d };
            });
          })
          .then(function (res) {
            if (!res.ok) {
              out.textContent = res.d.detail || "Failed";
              return;
            }
            var je = res.d.journal_entry || {};
            out.textContent =
              "OK invoice " +
              (res.d.invoice && res.d.invoice.number) +
              " → journal " +
              (je.id || "") +
              "\n" +
              (je.memo || "") +
              "\n" +
              JSON.stringify(je.lines || [], null, 2);
          })
          .catch(function (err) {
            out.textContent = String(err);
          });
      });

      panel.querySelector("[data-ap-pay]").addEventListener("click", function () {
        var out = panel.querySelector("[data-ap-out]");
        var id = panel.querySelector("[data-ap-inv]").value;
        if (!id) {
          out.textContent = "Pick an invoice";
          return;
        }
        out.textContent = tPair("กำลังรับชำระ…", "Posting payment…");
        fetch("/api/finance/invoices/" + encodeURIComponent(id) + "/pay", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({}),
        })
          .then(function (r) {
            return r.json().then(function (d) {
              return { ok: r.ok, d: d };
            });
          })
          .then(function (res) {
            if (!res.ok) {
              out.textContent = res.d.detail || "Failed";
              return;
            }
            var je = res.d.journal_payment || {};
            out.textContent =
              "OK paid " +
              (res.d.invoice && res.d.invoice.number) +
              " receipt " +
              ((res.d.receipt && res.d.receipt.number) || "") +
              " → journal " +
              (je.id || "") +
              "\n" +
              (je.memo || "") +
              "\n" +
              JSON.stringify(je.lines || [], null, 2);
          })
          .catch(function (err) {
            out.textContent = String(err);
          });
      });
    }
  }

  function isHrPage() {
    return location.pathname === "/hr" || location.pathname === "/hr/";
  }

  function enhanceHrPayroll(rebuild) {
    var wrap = document.getElementById("erp-demo-hr-th");
    if (!isHrPage()) {
      if (wrap) wrap.remove();
      return;
    }
    var main = document.querySelector("main") || document.querySelector("#root");
    if (!main) return;

    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "erp-demo-hr-th";
      wrap.style.cssText = "margin:1rem 0";
      var host = main.querySelector(".page") || main;
      var title = host.querySelector("h1,h2");
      if (title && title.parentElement) title.insertAdjacentElement("afterend", wrap);
      else host.insertBefore(wrap, host.firstChild);
    }

    if (!wrap.querySelector("[data-hr-select]")) {
      wrap.innerHTML =
        "<div class='card' style='padding:1rem;margin-bottom:1rem;border:1px solid rgba(10,10,10,.14);background:#ffffff'>" +
        "<h3 data-hr-title style='margin-top:0'></h3>" +
        "<p data-hr-desc style='color:rgba(10,10,10,.62);font-size:0.85rem;margin-top:0'></p>" +
        "<label data-hr-label style='display:block;margin-bottom:0.35rem'></label>" +
        "<div data-hr-select style='display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.75rem'>" +
        "<button type='button' class='btn btn-primary' data-hr-tab='payslip'></button>" +
        "<button type='button' class='btn' data-hr-tab='balances'></button>" +
        "<button type='button' class='btn' data-hr-tab='run'></button>" +
        "</div>" +
        "<div data-hr-panel></div>" +
        "</div>";
      wrap._hrTab = "payslip";
      wrap.querySelector("[data-hr-select]").value = "payslip";
    }

    // Always (re)bind so MutationObserver / SPA remounts cannot leave stale handlers.
    wrap._loadHrPanel = loadHrPanel;
    function syncHrTabButtons() {
      var w = document.getElementById("erp-demo-hr-th");
      if (!w) return;
      var tab = w._hrTab || "payslip";
      w.querySelectorAll("[data-hr-tab]").forEach(function (b) {
        var on = b.getAttribute("data-hr-tab") === tab;
        b.className = on ? "btn btn-primary" : "btn";
      });
    }
    wrap.querySelectorAll("[data-hr-tab]").forEach(function (btn) {
      btn.onclick = function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var w = document.getElementById("erp-demo-hr-th");
        if (!w) return;
        w._hrTab = btn.getAttribute("data-hr-tab") || "payslip";
        syncHrTabButtons();
        if (typeof w._loadHrPanel === "function") w._loadHrPanel();
      };
    });
    window.__erpHrShow = function (tab) {
      var w = document.getElementById("erp-demo-hr-th");
      if (!w) return;
      w._hrTab = tab || "payslip";
      syncHrTabButtons();
      if (typeof w._loadHrPanel === "function") w._loadHrPanel();
    };
    applyHrLabels();
    syncHrTabButtons();
    if (rebuild || !wrap.querySelector("[data-hr-panel]").getAttribute("data-hr-ready")) {
      loadHrPanel();
      var p = wrap.querySelector("[data-hr-panel]");
      if (p) p.setAttribute("data-hr-ready", "1");
    }

    function applyHrLabels() {
      var title = wrap.querySelector("[data-hr-title]");
      var desc = wrap.querySelector("[data-hr-desc]");
      var label = wrap.querySelector("[data-hr-label]");
      if (title)
        title.textContent = tPair(
          "Payroll TH + Leave Balance",
          "Payroll TH + Leave Balance"
        );
      if (desc)
        desc.textContent = tPair(
          "gross → SSO 5% → WHT → หักขาด/สาย → net · วันลาคงเหลือต่อคน",
          "gross → SSO 5% → WHT → absent/late → net · leave balance per employee"
        );
      if (label) label.textContent = tPair("มุมมอง HR", "HR view");
      var map = {
        payslip: tPair("สลิปเงินเดือน", "Payslip"),
        balances: tPair("วันลาคงเหลือ", "Leave balance"),
        run: tPair("รันเงินเดือน (TH)", "Run payroll (TH)"),
      };
      wrap.querySelectorAll("[data-hr-tab]").forEach(function (b) {
        var id = b.getAttribute("data-hr-tab");
        if (map[id]) b.textContent = map[id];
      });
    }

    function loadHrPanel() {
      var panel = wrap.querySelector("[data-hr-panel]");
      if (!panel) return;
      var tab = wrap._hrTab || "payslip";
      panel.innerHTML =
        "<p style='color:rgba(10,10,10,.62)'>" + tPair("กำลังโหลด…", "Loading…") + "</p>";
      if (tab === "payslip") renderPayslip(panel);
      else if (tab === "balances") renderBalances(panel);
      else renderRun(panel);
    }

    function renderPayslip(panel) {
      Promise.all([
        fetch("/api/hr-platform/payroll", { headers: authHeaders() }).then(function (r) {
          return r.json();
        }),
      ]).then(function (arr) {
        var runs = (arr[0] && arr[0].items) || [];
        var runId = (runs[0] && runs[0].id) || "pay-2026-08";
        return fetch("/api/hr-platform/payroll/" + encodeURIComponent(runId), {
          headers: authHeaders(),
        }).then(function (r) {
          return r.json().then(function (d) {
            return { ok: r.ok, d: d, runs: runs };
          });
        });
      }).then(function (res) {
        if (!res.ok) {
          panel.innerHTML = "<p style='color:#b91c1c'>" + (res.d.detail || "Failed") + "</p>";
          return;
        }
        var lines = res.d.lines || [];
        var html =
          "<p style='font-size:0.85rem;color:rgba(10,10,10,.62)'>" +
          tPair("รอบ", "Period") +
          " <b>" +
          (res.d.period || "") +
          "</b> · gross " +
          fmtMoney(res.d.total_gross) +
          " → net " +
          fmtMoney(res.d.total_net) +
          " · SSO " +
          fmtMoney(res.d.total_sso_employee) +
          " · WHT " +
          fmtMoney(res.d.total_withholding_tax) +
          " · " +
          tPair("หักขาด/สาย", "Absent/late") +
          " " +
          fmtMoney(res.d.total_attendance_deduction) +
          "</p>";
        html +=
          "<label>" +
          tPair("เลือกพนักงานดูสลิป", "Employee payslip") +
          "</label><select data-hr-emp style='max-width:28rem;display:block;margin-bottom:0.75rem'></select>";
        html += "<div data-hr-slip></div>";
        panel.innerHTML = html;
        var sel = panel.querySelector("[data-hr-emp]");
        lines.slice(0, 50).forEach(function (ln, i) {
          var o = document.createElement("option");
          o.value = String(i);
          o.textContent =
            (ln.code || "") +
            " · " +
            (ln.employee || "") +
            " · net " +
            fmtMoney(ln.net);
          sel.appendChild(o);
        });
        function showSlip() {
          var ln = lines[Number(sel.value) || 0];
          var box = panel.querySelector("[data-hr-slip]");
          if (!ln || !box) return;
          var ded = ln.deductions || [];
          var attn = ln.attendance || {};
          box.innerHTML =
            "<div style='padding:0.75rem;border:1px dashed rgba(10,10,10,.35);border-radius:8px'>" +
            "<h4 style='margin:0 0 0.5rem'>" +
            tPair("สลิปเงินเดือน", "Payslip") +
            " — " +
            (ln.employee || "") +
            "</h4>" +
            "<table style='width:100%;border-collapse:collapse;font-size:0.9rem'>" +
            "<tr><td style='padding:0.25rem'>" +
            tPair("เงินได้ (Gross)", "Gross") +
            "</td><td style='text-align:right;padding:0.25rem'><b>" +
            fmtMoney(ln.gross) +
            "</b></td></tr>" +
            ded
              .map(function (d) {
                return (
                  "<tr><td style='padding:0.25rem;color:rgba(10,10,10,.62)'>— " +
                  (d.name || d.code) +
                  "</td><td style='text-align:right;padding:0.25rem;color:#f87171'>-" +
                  fmtMoney(d.amount) +
                  "</td></tr>"
                );
              })
              .join("") +
            "<tr><td style='padding:0.35rem;border-top:1px solid rgba(10,10,10,.14)'><b>" +
            tPair("รับสุทธิ / Net", "Net pay") +
            "</b></td><td style='text-align:right;padding:0.35rem;border-top:1px solid rgba(10,10,10,.14)'><b>" +
            fmtMoney(ln.net) +
            "</b></td></tr></table>" +
            "<p style='font-size:0.8rem;color:rgba(10,10,10,.62);margin:0.5rem 0 0'>SSO ER " +
            fmtMoney(ln.sso_employer) +
            " · absent " +
            (attn.absent_days || 0) +
            " · late " +
            (attn.late_days || 0) +
            "</p></div>";
        }
        sel.addEventListener("change", showSlip);
        showSlip();
      }).catch(function (err) {
        panel.innerHTML = "<p style='color:#b91c1c'>" + String(err) + "</p>";
      });
    }

    function renderBalances(panel) {
      fetch("/api/hr-platform/leave/balances", { headers: authHeaders() })
        .then(function (r) {
          return r.json().then(function (d) {
            return { ok: r.ok, d: d };
          });
        })
        .then(function (res) {
          if (!res.ok) {
            panel.innerHTML = "<p style='color:#b91c1c'>" + (res.d.detail || "Failed") + "</p>";
            return;
          }
          var items = res.d.items || [];
          var html =
            "<p style='font-size:0.85rem;color:rgba(10,10,10,.62)'>" +
            tPair("สิทธิ์ปี", "Year entitlements") +
            " " +
            (res.d.year || "") +
            " — annual/sick/personal</p>";
          html +=
            "<div style='overflow:auto'><table style='width:100%;border-collapse:collapse;font-size:0.85rem'>" +
            "<thead><tr>" +
            "<th style='text-align:left;padding:0.3rem'>Emp</th>" +
            "<th style='text-align:right;padding:0.3rem'>" +
            tPair("พักร้อน", "Annual") +
            "</th>" +
            "<th style='text-align:right;padding:0.3rem'>" +
            tPair("ป่วย", "Sick") +
            "</th>" +
            "<th style='text-align:right;padding:0.3rem'>" +
            tPair("กิจ", "Personal") +
            "</th>" +
            "</tr></thead><tbody>";
          items.slice(0, 40).forEach(function (row) {
            var by = {};
            (row.balances || []).forEach(function (b) {
              by[b.type] = b;
            });
            function cell(t) {
              var b = by[t] || {};
              return (
                (b.remaining != null ? b.remaining : "-") +
                "<span style='color:#64748b'>/" +
                (b.entitled != null ? b.entitled : "-") +
                "</span>"
              );
            }
            html +=
              "<tr><td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12)'>" +
              (row.code || "") +
              " " +
              (row.employee || "") +
              "</td><td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12);text-align:right'>" +
              cell("annual") +
              "</td><td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12);text-align:right'>" +
              cell("sick") +
              "</td><td style='padding:0.3rem;border-bottom:1px solid rgba(10,10,10,.12);text-align:right'>" +
              cell("personal") +
              "</td></tr>";
          });
          html += "</tbody></table></div>";
          panel.innerHTML = html;
        })
        .catch(function (err) {
          panel.innerHTML = "<p style='color:#b91c1c'>" + String(err) + "</p>";
        });
    }

    function renderRun(panel) {
      panel.innerHTML =
        "<p style='font-size:0.85rem;color:rgba(10,10,10,.62)'>" +
        tPair(
          "คำนวณใหม่: gross → SSO → WHT → หักขาด/สาย → net",
          "Recalculate: gross → SSO → WHT → absent/late → net"
        ) +
        "</p>" +
        "<label>Period</label><input data-hr-period value='2026-09' style='max-width:12rem;display:block' />" +
        "<div style='margin-top:0.75rem'><button type='button' class='btn btn-primary' data-hr-run>" +
        tPair("รันเงินเดือน (TH)", "Run payroll (TH)") +
        "</button></div>" +
        "<pre data-hr-out style='white-space:pre-wrap;font-family:inherit;margin-top:1rem;font-size:0.85rem;color:rgba(10,10,10,.62)'></pre>";
      panel.querySelector("[data-hr-run]").addEventListener("click", function () {
        var out = panel.querySelector("[data-hr-out]");
        var period = panel.querySelector("[data-hr-period]").value || "2026-09";
        out.textContent = tPair("กำลังคำนวณ…", "Calculating…");
        fetch("/api/hr-platform/payroll/run", {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ period: period }),
        })
          .then(function (r) {
            return r.json().then(function (d) {
              return { ok: r.ok, d: d };
            });
          })
          .then(function (res) {
            if (!res.ok) {
              out.textContent = res.d.detail || "Failed";
              return;
            }
            out.textContent = JSON.stringify(res.d, null, 2);
          })
          .catch(function (err) {
            out.textContent = String(err);
          });
      });
    }
  }

  var lastAppliedLang = null;
  var debounceTimer = null;

  function isProcurementPage() {
    return location.pathname === "/procurement" || location.pathname === "/procurement/";
  }

  function enhanceProcurementHighValue(rebuild) {
    if (!isProcurementPage()) return;
    if (document.getElementById("erp-hv-proc") && !rebuild) return;
    var old = document.getElementById("erp-hv-proc");
    if (old) old.remove();

    var host =
      document.querySelector("main") ||
      document.querySelector("#root") ||
      document.body;
    var box = document.createElement("div");
    box.id = "erp-hv-proc";
    box.style.cssText =
      "margin:16px;padding:16px;border:1px solid rgba(10,10,10,.14);border-radius:0;background:#ffffff;color:#0a0a0a;font-family:Manrope,system-ui,sans-serif";
    box.innerHTML =
      "<h2 style='margin:0 0 8px;font-size:1.15rem'>จัดซื้อตามช่วงงบประมาณ</h2>" +
      "<p style='margin:0 0 12px;color:rgba(10,10,10,.62);font-size:.9rem'><b style='color:#0a0a0a'>สแกนเอกสารเข้าระบบก่อนทุกกรณี</b> · ใบเสร็จ/ใบกำกับภาษี/เอกสารสำคัญ ส่งตัวจริงให้บัญชีตามหลังเพื่อยื่นภาษี · ≤10k เงินสดยืม · 10k–100k ราคาตลาด+≥3 ราย · &gt;100k บอร์ด/PO/สัญญา</p>" +
      "<div style='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px'>" +
      "<button type='button' data-band='petty' class='btn btn-primary'>A) ≤10,000 เงินสดยืม</button>" +
      "<button type='button' data-band='mid' class='btn'>B) 10k–100k</button>" +
      "<button type='button' data-band='high' class='btn'>C) &gt;100k</button>" +
      "<button type='button' data-hv='refresh' class='btn'>รีเฟรช</button>" +
      "<button type='button' data-hv='sendPhys' class='btn'>ส่งตัวจริง → บัญชี</button>" +
      "<button type='button' data-hv='recvPhys' class='btn'>บัญชีรับตัวจริง</button>" +
      "</div>" +
      "<div id='erp-hv-meta' style='font-size:.8rem;color:#64748b;margin-bottom:10px'></div>" +
      "<div id='erp-hv-actions' style='display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px'></div>" +
      "<div id='erp-hv-msg' style='min-height:1.2em;margin-bottom:8px;color:#0a0a0a;font-size:.9rem'></div>" +
      "<pre id='erp-hv-out' style='white-space:pre-wrap;background:#f4f4f2;border:1px solid rgba(10,10,10,.14);border-radius:0;padding:12px;max-height:420px;overflow:auto;font-size:.8rem;color:rgba(10,10,10,.62)'></pre>";

    var anchor = host.querySelector("h1, h2, .card, form") || host.firstChild;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor);
    else host.appendChild(box);

    var band = "petty";
    var tenderId = null;
    var lastInvoiceId = null;
    var msg = box.querySelector("#erp-hv-msg");
    var out = box.querySelector("#erp-hv-out");
    var meta = box.querySelector("#erp-hv-meta");
    var actions = box.querySelector("#erp-hv-actions");

    function show(obj) {
      out.textContent = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
    }
    function setMsg(t) {
      msg.textContent = t || "";
    }
    function j(url, opt) {
      opt = opt || {};
      opt.headers = Object.assign({}, authHeaders(), opt.headers || {});
      if (opt.body && typeof opt.body !== "string") {
        opt.headers["Content-Type"] = "application/json";
        opt.body = JSON.stringify(opt.body);
      }
      return fetch(url, opt).then(function (r) {
        return r.json().then(function (d) {
          if (!r.ok) throw new Error(d.detail || d.error || r.statusText);
          return d;
        });
      });
    }

    function renderActions() {
      var html = "";
      if (band === "petty") {
        html =
          "<button type='button' data-hv='scanPetty' class='btn btn-primary'>0) สแกน PR+TOR+ใบเสร็จ</button>" +
          "<button type='button' data-hv='pettyBuy' class='btn btn-primary'>1–2) PR+TOR ซื้อเงินสด</button>" +
          "<button type='button' data-hv='pettyClear' class='btn btn-primary'>3) ส่งบิลเคลียร์บัญชี</button>" +
          "<button type='button' data-hv='pettyRecon' class='btn'>4) กระทบยอดสิ้นเดือน</button>" +
          "<button type='button' data-hv='pettyRefill' class='btn'>เติมเงินสดยืม → 50,000</button>";
      } else if (band === "mid") {
        html =
          "<button type='button' data-hv='scanTender' class='btn btn-primary'>0) สแกน PR+TOR</button>" +
          "<button type='button' data-hv='prMid' class='btn'>1) สร้าง PR+TOR (งบกลาง)</button>" +
          "<button type='button' data-hv='market' class='btn btn-primary'>2) ค้นหาราคาตลาดออนไลน์</button>" +
          "<button type='button' data-hv='invite' class='btn btn-primary'>3) เชิญ ≥3 ราย</button>" +
          "<button type='button' data-hv='publish' class='btn'>3) เปิด bidding สาธารณะ (ถ้ามีเวลา)</button>" +
          "<button type='button' data-hv='bid' class='btn'>เสนอราคา (บอร์ด)</button>" +
          "<button type='button' data-hv='evaluate' class='btn btn-primary'>4) AI พิจารณา</button>" +
          "<button type='button' data-hv='award' class='btn btn-primary'>ผู้จัดการอนุมัติ</button>" +
          "<button type='button' data-hv='issue' class='btn btn-primary'>ออก PO</button>" +
          "<button type='button' data-hv='recv' class='btn'>ตรวจรับ</button>" +
          "<button type='button' data-hv='recvOk' class='btn'>ผู้จัดการอนุมัติรับ</button>" +
          "<button type='button' data-hv='vinv' class='btn'>สแกนใบแจ้งหนี้/ใบกำกับ</button>" +
          "<button type='button' data-hv='ap' class='btn'>ส่งบัญชี</button>";
      } else {
        html =
          "<button type='button' data-hv='scanTender' class='btn btn-primary'>0) สแกน PR+TOR</button>" +
          "<button type='button' data-hv='register' class='btn'>0) ลงทะเบียนผู้ขาย</button>" +
          "<button type='button' data-hv='pr' class='btn'>1) สร้าง PR + TOR</button>" +
          "<button type='button' data-hv='invite' class='btn'>2) เชิญเสนอราคา</button>" +
          "<button type='button' data-hv='publish' class='btn'>3) ประกาศบอร์ด</button>" +
          "<button type='button' data-hv='bid' class='btn'>เสนอราคา (บอร์ด)</button>" +
          "<button type='button' data-hv='evaluate' class='btn btn-primary'>4) AI พิจารณา</button>" +
          "<button type='button' data-hv='award' class='btn btn-primary'>4) ผู้จัดการอนุมัติผู้ชนะ</button>" +
          "<button type='button' data-hv='issue' class='btn btn-primary'>5) ออก PO/สัญญา</button>" +
          "<button type='button' data-hv='doc' class='btn'>5) อนุมัติสัญญา (≥1ล.)</button>" +
          "<button type='button' data-hv='recv' class='btn'>6) เจ้าหน้าที่ตรวจรับ</button>" +
          "<button type='button' data-hv='recvOk' class='btn btn-primary'>6) ผู้จัดการอนุมัติรับ</button>" +
          "<button type='button' data-hv='vinv' class='btn'>8) สแกนใบแจ้งหนี้/ใบกำกับ</button>" +
          "<button type='button' data-hv='ap' class='btn btn-primary'>8) ตรวจแล้วส่งบัญชี</button>";
      }
      actions.innerHTML = html;
      box.querySelectorAll("[data-band]").forEach(function (b) {
        var on = b.getAttribute("data-band") === band;
        b.className = on ? "btn btn-primary" : "btn";
      });
    }

    function pickTender(tenders) {
      var want = band === "mid" ? "mid_value" : band === "high" ? "high_value" : null;
      if (!want) return null;
      var match = tenders.find(function (x) {
        return x.threshold === want;
      });
      if (tenderId) {
        var cur = tenders.find(function (x) {
          return x.id === tenderId;
        });
        if (cur && (!want || cur.threshold === want)) return cur;
      }
      return match || tenders[0] || null;
    }

    function refresh() {
      return Promise.all([
        j("/api/procurement/flow/meta"),
        j("/api/procurement/tenders"),
        j("/api/procurement/board"),
        j("/api/procurement/accounting-alerts"),
        j("/api/procurement/vendor-invoices"),
        j("/api/procurement/petty-cash"),
        j("/api/procurement/documents"),
        j("/api/procurement/mock-stats"),
      ]).then(function (arr) {
        var m = arr[0];
        var tenders = arr[1].items || [];
        var petty = arr[5];
        var docs = arr[6];
        var stats = arr[7] || {};
        var t = pickTender(tenders);
        if (t) tenderId = t.id;
        else if (band !== "petty") tenderId = null;
        var c = (stats.counts || {});
        meta.textContent =
          "mock≥" +
          (stats.mock_set_size || 50) +
          " · vendors " +
          (c.vendors || 0) +
          " · tenders " +
          (c.tenders || 0) +
          " · docs " +
          (c.proc_documents || 0) +
          " · scans " +
          (c.seed_document_scans || 0) +
          " · " +
          (m.scan_policy_th || "สแกนก่อนทุกกรณี") +
          " · รอส่งตัวจริง " +
          (docs.pending_physical_send || 0) +
          " · แท็บ: " +
          band +
          (tenderId ? " · tender: " + tenderId : "") +
          (band === "petty"
            ? " · คงเหลือ " + Number(petty.balance_thb || 0).toLocaleString() + " THB"
            : "");
        show({
          band: band,
          mock_stats: stats,
          selected_tender: t,
          petty_cash: petty,
          documents: {
            total_scanned: docs.total_scanned,
            counts_by_type: docs.counts_by_type,
            pending_physical_send: docs.pending_physical_send,
            in_transit_to_accounting: docs.in_transit_to_accounting,
            pending_physical_items: (docs.pending_physical_items || []).slice(0, 5),
          },
          board_count: (arr[2].items || []).length,
          accounting_alerts_count: (arr[3].items || []).length,
          vendor_invoices_count: (arr[4].items || []).length,
        });
        var invs = arr[4].items || [];
        if (invs[0]) lastInvoiceId = invs[0].id;
      });
    }

    renderActions();

    box.addEventListener("click", function (ev) {
      var bandBtn = ev.target.closest("[data-band]");
      if (bandBtn) {
        band = bandBtn.getAttribute("data-band");
        tenderId = null;
        renderActions();
        setMsg("สลับแท็บ: " + band);
        refresh().catch(function (e) {
          setMsg("ผิดพลาด: " + (e.message || e));
        });
        return;
      }
      var btn = ev.target.closest("[data-hv]");
      if (!btn) return;
      var act = btn.getAttribute("data-hv");
      setMsg("กำลังทำ: " + act + "…");
      var p = Promise.resolve();
      if (act === "refresh")
        p = refresh().then(function () {
          setMsg("อัปเดตแล้ว");
        });
      else if (act === "scanPetty") {
        var caseId =
          prompt("รหัสรายการเงินสด (เช่น petty-101) หรือเว้นว่างให้สร้างใหม่ตอนซื้อ", "petty-101") ||
          "petty-101";
        p = Promise.all(
          ["pr", "tor", "receipt"].map(function (dt) {
            return j("/api/procurement/documents/scan", {
              method: "POST",
              body: {
                case_kind: "petty",
                case_id: caseId,
                doc_type: dt,
                filename: dt.toUpperCase() + "-" + caseId + ".pdf",
                source: "upload",
              },
            });
          })
        ).then(function () {
          setMsg("สแกน PR+TOR+ใบเสร็จของ " + caseId + " เข้าระบบแล้ว");
          return refresh();
        });
      } else if (act === "scanTender") {
        if (!tenderId) return setMsg("ยังไม่มี tender");
        p = Promise.all(
          ["pr", "tor"].map(function (dt) {
            return j("/api/procurement/documents/scan", {
              method: "POST",
              body: {
                case_kind: "tender",
                case_id: tenderId,
                doc_type: dt,
                filename: dt.toUpperCase() + "-" + tenderId + ".pdf",
                source: "upload",
              },
            });
          })
        ).then(function () {
          setMsg("สแกน PR+TOR ของ " + tenderId + " เข้าระบบแล้ว");
          return refresh();
        });
      } else if (act === "sendPhys") {
        p = j("/api/procurement/documents").then(function (docs) {
          var pending = docs.pending_physical_items || [];
          if (!pending.length) throw new Error("ไม่มีเอกสารรอส่งตัวจริง");
          return j(
            "/api/procurement/documents/" + encodeURIComponent(pending[0].id) + "/send-original",
            { method: "POST", body: { note: "ส่งตัวจริงตามหลังเพื่อยื่นภาษี" } }
          ).then(function (d) {
            setMsg("ส่งตัวจริง " + d.doc_type_th + " (" + d.filename + ") ให้บัญชีแล้ว");
            return refresh();
          });
        });
      } else if (act === "recvPhys") {
        p = j("/api/procurement/documents").then(function (docs) {
          var transit = docs.in_transit_items || [];
          if (!transit.length) throw new Error("ไม่มีเอกสารระหว่างส่ง");
          return j(
            "/api/procurement/documents/" +
              encodeURIComponent(transit[0].id) +
              "/receive-original",
            { method: "POST", body: { received_by: "accounting" } }
          ).then(function (d) {
            setMsg("บัญชีรับตัวจริง " + d.doc_type_th + " แล้ว");
            return refresh();
          });
        });
      } else if (act === "pettyBuy") {
        var title = prompt("เรื่อง PR + TOR (ซื้อเงินสด)", "ซื้อวัสดุสิ้นเปลืองด่วน");
        if (!title) return setMsg("ยกเลิก");
        var amt = prompt("จำนวนเงิน (ไม่เกิน 10,000)", "4500");
        if (!amt) return setMsg("ยกเลิก");
        p = j("/api/procurement/petty-cash/purchase", {
          method: "POST",
          body: {
            title: title,
            tor_summary: title + " ตาม TOR หน่วยงาน",
            amount: Number(amt),
            department: "Admin",
            vendor_name: "ร้านค้าเงินสด",
            receipt_no: "RC-" + Date.now().toString().slice(-6),
          },
        }).then(function (d) {
          setMsg("ซื้อเงินสดแล้ว " + d.id + " / " + d.amount + " THB — คงเหลือรอเคลียร์");
          return refresh();
        });
      } else if (act === "pettyClear") {
        p = j("/api/procurement/petty-cash/clearance", {
          method: "POST",
          body: {},
        }).then(function (d) {
          setMsg("ส่งบัญชีเคลียร์ยอดยืม " + d.amount + " THB (" + d.accounting_ref + ")");
          return refresh();
        });
      } else if (act === "pettyRecon") {
        p = j("/api/procurement/petty-cash/reconcile", {
          method: "POST",
          body: { month: new Date().toISOString().slice(0, 7) },
        }).then(function (d) {
          setMsg(
            (d.balanced ? "กระทบยอดครบ: " : "ยอดคลาดเคลื่อน: ") +
              d.note_th +
              " (ใช้ไป " +
              d.spent_thb +
              ")"
          );
          return refresh();
        });
      } else if (act === "pettyRefill") {
        p = j("/api/procurement/petty-cash/refill", {
          method: "POST",
          body: { float_thb: 50000 },
        }).then(function (d) {
          setMsg("เติมเงินสดยืมแล้ว คงเหลือ " + d.after_thb + " THB");
          return refresh();
        });
      } else if (act === "prMid") {
        var titleM = prompt("เรื่อง PR + TOR (งบกลาง)", "จัดซื้อวัสดุช่วงงบกลาง");
        if (!titleM) return setMsg("ยกเลิก");
        p = j("/api/procurement/pr", {
          method: "POST",
          body: {
            subject: titleM,
            budget: 45000,
            qty: 20,
            kind: "goods",
            create_tender: true,
            tor_summary: titleM + " ตามสเปกหน่วยงาน",
            tor_text: "คุณภาพมาตรฐาน\nส่งมอบ 7 วัน",
            department: "Admin",
          },
        }).then(function (d) {
          if (d.tender_id) tenderId = d.tender_id;
          setMsg("สร้าง PR " + d.id + (d.tender_id ? " + tender " + d.tender_id : ""));
          return refresh();
        });
      } else if (act === "market") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/market-research", {
          method: "POST",
          body: {},
        }).then(function (d) {
          setMsg(
            "ราคากลางออนไลน์ " +
              Number(d.market_median || 0).toLocaleString() +
              " THB (min " +
              d.market_min +
              " / max " +
              d.market_max +
              ")"
          );
          return refresh();
        });
      } else if (act === "register") {
        var name = prompt("ชื่อผู้ประกอบการ", "Demo Vendor Co., Ltd.");
        if (!name) return setMsg("ยกเลิก");
        p = j("/api/procurement/vendors", {
          method: "POST",
          body: { name: name, tax_id: "0105559999999", email: "v@demo.local", categories: ["goods"] },
        }).then(function (d) {
          setMsg("ลงทะเบียนแล้ว: " + d.id);
          return refresh();
        });
      } else if (act === "pr") {
        var titleH = prompt("เรื่อง PR + TOR", "จัดซื้ออุปกรณ์คลัง (งบสูง)");
        if (!titleH) return setMsg("ยกเลิก");
        p = j("/api/procurement/pr", {
          method: "POST",
          body: {
            subject: titleH,
            budget: 250000,
            qty: 100,
            kind: "goods",
            create_tender: true,
            tor_summary: titleH + " ตามสเปกหน่วยงาน",
            tor_text: "รับประกัน 12 เดือน\nส่งมอบ 14 วัน\nมีเอกสารรับรองคุณภาพ",
            department: "Operations",
          },
        }).then(function (d) {
          if (d.tender_id) tenderId = d.tender_id;
          setMsg("สร้าง PR " + d.id + (d.tender_id ? " + tender " + d.tender_id : ""));
          return refresh();
        });
      } else if (act === "invite") {
        p = j("/api/procurement/vendors")
          .then(function (v) {
            var ids = (v.items || []).slice(0, 3).map(function (x) {
              return x.id;
            });
            return j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/invite", {
              method: "POST",
              body: { vendor_ids: ids },
            });
          })
          .then(function () {
            setMsg("เชิญผู้ขายอย่างน้อย 3 รายแล้ว");
            return refresh();
          });
      } else if (act === "publish") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/publish", {
          method: "POST",
          body: {
            opens_at: new Date().toISOString(),
            closes_at: new Date(Date.now() + 86400000 * 7).toISOString(),
          },
        }).then(function () {
          setMsg("ประกาศบนบอร์ดสาธารณะแล้ว");
          return refresh();
        });
      } else if (act === "bid") {
        p = j("/api/procurement/vendors")
          .then(function (v) {
            var ven = (v.items || [])[3] || (v.items || [])[0];
            if (!ven) throw new Error("no_vendor");
            return j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/bids", {
              method: "POST",
              body: {
                vendor_id: ven.id,
                amount: band === "mid" ? 37500 : 168000,
                tor_compliant: true,
                channel: "board",
                notes: "เสนอผ่านบอร์ดสาธารณะ",
              },
            });
          })
          .then(function () {
            setMsg("รับใบเสนอราคาจากบอร์ดแล้ว");
            return refresh();
          });
      } else if (act === "evaluate") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/evaluate", {
          method: "POST",
          body: {},
        }).then(function (d) {
          setMsg(d.rationale_th || "AI ประเมินแล้ว");
          return refresh();
        });
      } else if (act === "award") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/award/approve", {
          method: "POST",
          body: { approve: true, manager: "procurement_manager" },
        }).then(function () {
          setMsg("ผู้จัดการอนุมัติผู้ชนะแล้ว");
          return refresh();
        });
      } else if (act === "issue") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/issue-doc", {
          method: "POST",
          body: {},
        }).then(function (d) {
          var doc = d.document || {};
          setMsg("ออกเอกสาร: " + (doc.type || "") + " " + (doc.number || "") + " — " + (doc.note_th || ""));
          return refresh();
        });
      } else if (act === "doc") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/document/approve", {
          method: "POST",
          body: { approve: true },
        }).then(function () {
          setMsg("ผู้จัดการอนุมัติสัญญาแล้ว");
          return refresh();
        });
      } else if (act === "recv") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/delivery", {
          method: "POST",
          body: { officer: "receiving_officer", note: "ตรวจรับตาม TOR" },
        }).then(function () {
          setMsg("เจ้าหน้าที่กดรับแล้ว รอผู้จัดการ");
          return refresh();
        });
      } else if (act === "recvOk") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/delivery/approve", {
          method: "POST",
          body: { approve: true, manager: "procurement_manager" },
        }).then(function () {
          setMsg("ผู้จัดการอนุมัติรับ — สต็อก/แจ้งบัญชีอัปเดตแล้ว");
          return refresh();
        });
      } else if (act === "vinv") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/vendor-invoice", {
          method: "POST",
          body: {},
        }).then(function (d) {
          lastInvoiceId = d.id;
          setMsg("รับใบแจ้งหนี้ " + d.number);
          return refresh();
        });
      } else if (act === "ap") {
        if (!lastInvoiceId) return setMsg("ยังไม่มีใบแจ้งหนี้");
        p = j("/api/procurement/vendor-invoices/" + encodeURIComponent(lastInvoiceId) + "/verify", {
          method: "POST",
          body: { approve: true },
        }).then(function (d) {
          setMsg("ส่งบัญชีตั้งเจ้าหนี้แล้ว: " + (d.ap_ref || ""));
          return refresh();
        });
      }
      p.catch(function (e) {
        setMsg("ผิดพลาด: " + (e.message || e));
      });
    });

    refresh().catch(function (e) {
      setMsg("โหลดไม่สำเร็จ: " + (e.message || e));
    });
  }

  function applyLanguage(force) {
    if (applyingLang) return;
    applyingLang = true;
    try {
      var lang = getLang();
      var toEn = lang === "en";
      var langChanged = lastAppliedLang !== lang;
      document.documentElement.lang = lang;
      injectLangToggle();
      injectHome();
      // Full-tree translate only on lang change or forced navigation refresh.
      if (force || langChanged) {
        translateTree(document.body, toEn, false);
        lastAppliedLang = lang;
      } else {
        // Light pass: only unmarked text nodes (new SPA mounts).
        translateTree(document.body, toEn, true);
      }
      hideJsonPayloadFields();
      enhanceStockManualHint();
      enhanceCfoDropdowns();
      // Rebuild injected forms only when language changes (avoid Mutation loops).
      if (force || langChanged) {
        enhanceDocumentsManual(true);
        enhanceAddIngredientToDb();
        enhancePresentCampaign(true);
        enhanceFinanceJournal(true);
        enhanceHrPayroll(true);
        enhanceProcurementHighValue(true);
      } else {
        enhanceDocumentsManual(false);
        enhanceAddIngredientToDb();
        enhancePresentCampaign(false);
        enhanceFinanceJournal(false);
        enhanceHrPayroll(false);
        enhanceProcurementHighValue(false);
      }
    } finally {
      applyingLang = false;
    }
  }

  function scheduleApply() {
    if (applyingLang) return;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      applyLanguage(false);
    }, 250);
  }

  var obs = new MutationObserver(function () {
    if (applyingLang) return;
    scheduleApply();
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () {
    applyLanguage(true);
  });
  else applyLanguage(true);
  window.addEventListener("popstate", function () {
    setTimeout(function () {
      applyLanguage(true);
    }, 80);
  });
})();

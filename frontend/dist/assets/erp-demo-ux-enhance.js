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

  // 1) Exact trimmed-string dictionary (short/ambiguous Thai terms that must NEVER
  //    match as substrings inside longer words, e.g. "ชื่อ" inside "เชื่อม", "ลา" inside "เวลา"/"ตลาด"/"กลาง").
  var EXACT_TH_TO_EN = {
    "ชื่อ": "Name",
    "ลา": "Leave",
    "เวลา": "Time",
    "บันทึก": "Save",
    "ค้นหา": "Search",
    "แผนก": "Department",
    "หัวข้อ": "Title",
    "คำถาม": "Question",
    "โมดูล": "Modules",
    "ร้านอาหาร": "Restaurant",
    "เงินเดือน": "Salary",
    "สมาชิก": "Members",
    "วัตถุดิบ": "Ingredients",
    "เติมสต็อก": "Restock",
    "เวลางาน": "Attendance",
    "พนักงาน": "Employees",
    "อนุมัติ": "Approve",
    "ปฏิเสธ": "Reject",
    "ยกเลิก": "Cancel",
    "ตั้งค่า": "Settings",
    "องค์กร": "Organization",
    "ประวัติ": "History",
    "ดูตัวอย่าง": "Preview",
    "ออกเอกสาร": "Issue document",
    "ส่งคำขอ": "Submit request",
    "คลังสินค้า": "Warehouse",
    "ข้อมูลร้าน": "Shop Info",
    "ประเภทเอกสาร": "Document type",
    "คุณ": "You",
    "ปี": "Year",
    "เดือน": "Month",
    "รหัส": "Code",
    "ลบ": "Delete",
    "ราคา": "Price",
    "จำนวน": "Qty",
    "จำนวนวัน": "Days",
    "ปริมาณ": "Quantity",
    "ประเภท": "Type",
    "ประเภทจ้าง": "Employment type",
    "สถานะ": "Status",
    "สถานะใหม่": "New status",
    "รายละเอียด": "Details",
    "หมายเหตุ": "Notes",
    "เหตุผล": "Reason",
    "ตำแหน่ง": "Position",
    "ต้นทุน": "Cost",
    "บัญชี": "Account",
    "ธนาคาร": "Bank",
    "บทบาท": "Role",
    "บริบท": "Context",
    "สาขา": "Branch",
    "ลูกค้า": "Customer",
    "ผู้ขอ": "Requester",
    "ผู้ใช้": "User",
    "รายการ": "Items",
    "สัญญา": "Contract",
    "คำสั่ง": "Command",
    "คำอธิบาย": "Description",
    "ช่องทาง": "Channel",
    "งบประมาณ": "Budget",
    "เมนู": "Menu",
    "สูตร": "Recipe",
    "หมวด": "Category",
    "หมวดงาน": "Work category",
    "แผนงาน": "Plan",
    "แพลตฟอร์ม": "Platform",
    "แพ็กเกจ": "Plan tier",
    "เทมเพลต": "Template",
    "เลขที่": "No.",
    "เลขบัญชี": "Account No.",
    "ผลลัพธ์": "Result",
    "สำเร็จ": "Succeeded",
    "ล้มเหลว": "Failed",
    "รีเฟรช": "Refresh",
    "อัปเดต": "Update",
    "ดาวน์โหลด": "Download",
    "อื่นๆ": "Other",
    "ของหวาน": "Dessert",
    "เครื่องดื่ม": "Drinks",
    "อาหารจานหลัก": "Main dish",
    "อาหารทานเล่น": "Appetizer",
    "แพ้อาหาร": "Food allergy",
    "ตอบลูกค้า": "Reply to guest",
    "ตัดสต๊อก": "Stock deduct",
    "หน่วยซื้อ": "Purchase unit",
    "ราคาต่อหน่วย": "Unit price",
    "วันเริ่ม": "Start date",
    "วันสิ้นสุด": "End date",
    "วันเริ่มงาน": "Start date",
    "จากบทบาท": "From role",
    "นิยามฟิลด์": "Field definitions",
    "สร้างฟิลด์": "Create field",
    "สร้างบทบาท": "Create role",
    "เพิ่มสาขา": "Add branch",
    "เพิ่มแผนก": "Add department",
    "สร้าง Rule": "Create Rule",
    "สร้าง PR": "Create PR",
    "สร้างคำตอบ": "Generate reply",
    "สร้างเมนูใหม่": "Create new menu",
    "แก้ไขเมนู": "Edit menu",
    "พร้อมใช้งาน": "Ready",
    "รอผู้จัดการ": "Awaiting manager",
    "ส่งต่อผู้จัดการ": "Escalate to manager",
    "ส่งอนุมัติ": "Submit for approval",
    "รัน Flow": "Run Flow",
    "รัน Payroll": "Run Payroll",
    "คำนวณ Payroll": "Calculate Payroll",
    "รายการ Payroll": "Payroll Runs",
    "รายการ PR": "PR List",
    "ยื่นใบลา": "Submit Leave",
    "ประเภทลา": "Leave Type",
    "รหัสพนักงาน": "Employee Code",
    "ชื่อ-นามสกุล": "Full Name",
    "ชื่อร้าน": "Shop Name",
    "ชื่อลูกค้า": "Customer Name",
    "ชื่อสาขา": "Branch Name",
    "ชื่อเมนู": "Menu Name",
    "ชื่อวัตถุดิบ": "Ingredient Name",
    "ชื่อองค์กร": "Organization Name",
    "ชื่อสินค้า/บริการ": "Product / Service Name",
    "ที่อยู่บริษัท": "Company Address",
    "เข้าสู่ระบบ": "Sign in",
    "สมัครใช้งาน": "Register",
    "สมัครและเข้าใช้": "Register & Sign in",
    "ขาย": "Sale",
    "รับเงิน": "Collect Payment",
    "ลงบัญชี": "Post to GL",
    "฿": "THB",
    "และ": "and",
    "คุณมี": "You have",
    "Peers มี": "Peers have",
    "LINE ร้าน": "Shop LINE",
    "Segment ร้าน": "Store Segment",
    "SLA ตอบรีวิว": "Review Reply SLA",
    "บริบทตลาด": "Market Context",
    "บริบทแคมเปญ": "Campaign Context",
    "กลุ่มเป้าหมาย": "Target Audience",
    "เป้าหมายแคมเปญ": "Campaign Goal",
    "ข้อความจากลูกค้า": "Customer Message",
    "ข้อความลูกค้า:": "Customer message:",
    "ข้อความที่แนะนำส่งลูกค้า": "Suggested reply to customer",
    "นโยบายร้าน": "Store Policy",
    "นโยบายคืนเงิน": "Refund Policy",
    "นโยบายทำใหม่": "Remake Policy",
    "ชดเชยความล่าช้า": "Delay Compensation",
    "ความปลอดภัยอาหาร": "Food Safety",
    "รูป vs ของจริง": "Photo vs Actual",
    "บันทึกนโยบาย": "Save Policy",
    "บันทึกนโยบายแล้ว": "Policy saved",
    "บันทึกค่า": "Save Value",
    "บันทึกการตั้งค่า": "Save Settings",
    "บันทึกการเชื่อมต่อ": "Save Connection",
    "บันทึก SSO": "Save SSO",
    "บันทึกเวลาออกงาน": "Clock Out",
    "บันทึกพนักงาน": "Save Employee",
    "บันทึกเงินเดือน": "Save Salary",
    "บันทึกเติมสต็อก": "Save Restock",
    "บันทึกวัตถุดิบ": "Save Ingredient",
    "เพิ่มวัตถุดิบ": "Add Ingredient",
    "เพิ่มพนักงาน": "Add Employee",
    "เลือกวัตถุดิบ": "Select Ingredient",
    "มอบหมายสมาชิก": "Assign Member",
    "ประวัติรัน": "Run History",
    "ผลลัพธ์ AI": "AI Result",
    "ผลลัพธ์ล่าสุด": "Latest Result",
    "กลยุทธ์ & Insights": "Strategy & Insights",
    "แคมเปญ AI": "AI Campaigns",
    "รัน Post-campaign": "Run Post-campaign",
    "รัน Pre-campaign": "Run Pre-campaign",
    "รัน Train ก่อน": "Run Train first",
    "กำลัง train…": "Training…",
    "กำลังดำเนินการ…": "Processing…",
    "กำลังรัน AI…": "Running AI…",
    "กำลังอ่านเอกสาร…": "Reading document…",
    "กำลังโหลด…": "Loading…",
    "ยังไม่มี model": "No models yet",
    "เลือกไฟล์ก่อน": "Choose a file first",
    "เปิดใช้ SSO": "Enable SSO",
    "เปิด opt-in ก่อน": "Enable opt-in first",
    "เปิด opt-in ด้านซ้าย": "Enable opt-in on the left",
    "โหลด Audit Events": "Load Audit Events",
    "ออกเอกสารใหม่": "Issue New Document",
    "เอกสารที่ออกแล้ว": "Issued Documents",
    "ส่งให้ BOT": "Send to BOT",
    "สร้าง PR จาก TOR": "Create PR from TOR",
    "สร้าง Purchase Request": "Create Purchase Request",
    "อัปเดตสถานะ PR": "Update PR Status",
    "ใบขอซื้อ PR": "Purchase Request (PR)",
    "ผู้ขาย / องค์กร": "Vendor / Organization",
    "ลูกค้า / คู่ค้า": "Customer / Partner",
    "รายการสินค้า/บริการ": "Line Items (Goods / Services)",
    "อ้างอิงภายนอก": "External Reference",
    "คงเหลือหลังรับ": "On-hand After Receipt",
    "ต้นทุนรวม/จาน": "Total Cost / Dish",
    "เมนูที่บันทึกแล้ว": "Saved Menus",
    "เติมสต็อกแบบ Manual": "Manual Restock",
    "ดู Journal Template": "View Journal Template",
    "ดูแผนงาน Finance": "View Finance Plan",
    "ดู default ของระบบ": "View system defaults",
    "แผนงานบัญชี / GL": "Accounting Plan / GL",
    "ตั้งค่าร้าน / ทีม": "Shop / Team Settings",
    "ข้อมูลร้าน / องค์กร": "Shop Info / Organization",
    "แผนก / RBAC": "Departments / RBAC",
    "แพลตฟอร์มเดลิเวอรี่": "Delivery Platforms",
    "หลักการ:": "Principle:",
    "Athena วิเคราะห์": "Athena Analysis",
    "Models ที่ active": "Active Models",
    "ERP qty เพิ่ม": "ERP qty added",
    "เทรนอาหาร / เมนูขายดี": "Food Trends / Top Menus",
    "แนวโน้มรายได้ออเดอร์:": "Order revenue trend:",
    "ออเดอร์ (ตัดสต๊อก + บัญชี):": "Orders (stock deduction + accounting):",
    "เข้าร่วมเปรียบเทียบกับ peers": "Opt in to peer benchmarking",
    "เปรียบเทียบข้ามร้าน (anonymized)": "Cross-store Benchmark (anonymized)",
    "วิเคราะห์ข้ามบริบท (ร้านคุณ)": "Cross-context Analysis (your store)",
    "ตอบลูกค้า (Post-guest)": "Guest Reply (Post-guest)",
    "นโยบายร้าน (tenant)": "Store Policy (tenant)",
    "บริบทออเดอร์ (ไม่บังคับ)": "Order context (optional)",
    "ประเทศ (Country code)": "Country (Country code)",
    "ราคา (THB)": "Price (THB)",
    "ราคาขาย (บาท)": "Selling Price (THB)",
    "ราคาซื้อ / หน่วย (บาท)": "Purchase Price / Unit (THB)",
    "ยอด (บาท)": "Amount (THB)",
    "คลัง (Warehouse)": "Warehouse",
    "ชื่อร้าน (ถ้ามี)": "Shop Name (optional)",
    "ชื่อร้านบนแพลตฟอร์ม": "Store Name on Platform",
    "ชื่อบริษัท (ผู้ออกเอกสาร)": "Company Name (Issuer)",
    "บริษัทของคุณ จำกัด": "Your Company Co., Ltd.",
    "Manager ID (ถ้ามี)": "Manager ID (optional)",
    "Tenant / สาขา": "Tenant / Branches",
    "Contract / ข้อตกลง": "Contract / Agreement",
    "OCR Invoice/TOR/สัญญา": "OCR Invoice / TOR / Contract",
    "PO / Invoice / ใบเสร็จ + BOT": "PO / Invoice / Receipt + BOT",
    "Terms of Reference — หา supplier": "Terms of Reference — find suppliers",
    "Yield % (ใช้ได้จริงหลังเตรียม)": "Yield % (usable after prep)",
    "ต้นทุน & สต๊อก (Yield-aware)": "Cost & Stock (Yield-aware)",
    "ปริมาณรับเข้า (หน่วยซื้อ / gross)": "Received Qty (purchase unit / gross)",
    "วัตถุดิบในสูตร (usable qty)": "Recipe Ingredients (usable qty)",
    "ผลลัพธ์เต็ม (JSON)": "Full Result (JSON)",
    "ผลลัพธ์เต็ม (workflow state)": "Full Result (workflow state)",
    "เทมเพลต (ไม่เลือก = default)": "Template (blank = default)",
    "แพลตฟอร์ม (คั่นด้วย comma)": "Platforms (comma-separated)",
    "ไฟล์ (PNG, JPEG, WebP, PDF)": "File (PNG, JPEG, WebP, PDF)",
    "เชื่อม SKU (ERP Stock)": "Link SKU (ERP Stock)",
    "บันทึกเมนู & คำนวณต้นทุน": "Save Menu & Calculate Cost",
    "บันทึกการตั้งค่า benchmark แล้ว": "Benchmark settings saved",
    "เปิด workflow อนุมัติอัตโนมัติ": "Auto-start approval workflow",
    "ไม่แสดงชื่อร้านอื่นเป็น reference": "Other store names are never shown as references",
    "อัปเดตราคาแล้ว — คำนวณต้นทุนเมนู": "Price updated — recalculating menu cost",
    "ต้องการออเดอร์แพลตฟอร์ม ≥ 5 รายการ": "Requires ≥ 5 platform orders",
    "วันทำงาน (ถ้าไม่ระบุใช้จาก clock in)": "Work date (defaults to clock-in date)",
    "Webhook secret (ใหม่ — ว่างถ้าไม่เปลี่ยน)": "Webhook secret (new — leave blank to keep)",
    "Merchant / Store ID (จากแพลตฟอร์ม)": "Merchant / Store ID (from platform)",
    "เช่น Shopee store id": "e.g. Shopee store id",
    "เช่น กะเพราหมูกรอบ": "e.g. Crispy Pork Basil",
    "เช่น ใบกระเพรา": "e.g. Holy basil",
    "เช่น รับของจากตลาด": "e.g. Market purchase receipt",
    "บอก BOT ว่าต้องการปรับรูปแบบอย่างไร...": "Tell the BOT how to customize the template...",
    "+ เพิ่มบรรทัด": "+ Add line",
    "+ เมนูใหม่": "+ New menu",
    "+ สร้างเทมเพลตใหม่": "+ Create new template",
    "— ค่าเริ่มต้น —": "— Default —",
    "— เลือก —": "— Select —",
    "— เลือกคลัง —": "— Select warehouse —",
    "— เลือกวัตถุดิบ —": "— Select ingredient —",
    "— ยังไม่เชื่อม —": "— Not linked —",
    "— ยังไม่มีคลัง —": "— No warehouse yet —",
    "พนักงาน ลา Payroll": "Employees · Leave · Payroll",
    "ชื่อ (EN)": "Name (EN)",
    "ดูใน models": "see in models",
    "กด \"ดูตัวอย่าง\" หรือคุยกับ BOT": "Click \"Preview\" or chat with BOT",
    "เพิ่มวัตถุดิบในแท็บ \"วัตถุดิบ\" ก่อน": "Add ingredients in the \"Ingredients\" tab first",
    "เพิ่มวัตถุดิบในสูตรอย่างน้อย 1 รายการ": "Add at least 1 ingredient to the recipe",
    "ขายเมนู → ตัดสต๊อกตามคอลัมน์ \"ตัดสต๊อก\"": "Sell menu → deduct stock per the \"Stock deduct\" column",
    "สั่งปรับรูปแบบ เช่น \"เปลี่ยนสีเป็น #16a34a\", \"ซ่อนภาษี\", \"เพิ่ม logo https://...\"": "Style commands e.g. \"change color to #16a34a\", \"hide vat\", \"add logo https://...\"",
    "Train จากข้อมูลร้านนี้": "Train from this store's data",
    "ยังไม่มีประวัติ — ลองรันแท็บตอบลูกค้า": "No history yet — try running the Guest Reply tab",
    "ยังไม่มีวัตถุดิบ — เพิ่มก่อนสร้างเมนู": "No ingredients yet — add one before creating a menu",
    "ยังไม่มีรายการ — กรอกฟอร์มด้านซ้าย": "No items yet — fill out the form on the left",
    "ยังไม่มี — กด Train หลังมีข้อมูลปิดวันหรือออเดอร์": "None yet — click Train after daily close or order data exists",
    "ยังไม่ตั้งค่า (ดู docs/DOCUMENT_VISION.md)": "Not configured (see docs/DOCUMENT_VISION.md)",
    "เชื่อม SKU + คลังที่แท็บวัตถุดิบก่อน": "Link SKU + Warehouse in the Ingredients tab first",
    "Manual ที่นี่ → เติมสต็อก ERP ทันที": "Manual entry here → immediately restocks ERP inventory",
    "สแกนใบเสร็จใน RestoChain → ส่งตรวจก่อนเติมสต็อก": "Scan receipt in RestoChain → submit for verification before restocking",
    "รับของ / สแกนใบเสร็จ → เพิ่มสต๊อก ERP (ตาม SKU ที่เชื่อม)": "Receive goods / scan receipt → increase ERP stock (by linked SKU)",
    "บันทึกรับของด้วยมือ — เติม ERP Stock ทันที (ไม่ผ่านขั้นตอนตรวจใบเสร็จ)": "Manual stock receipt — immediately restocks ERP (skips receipt verification)",
    "กำหนดสูตรอาหาร + yield — เชื่อม ERP Stock สำหรับรับของเข้าและตัดสต๊อกตอนขาย": "Define recipes + yield — linked to ERP Stock for receiving and sales deduction",
    "เปลี่ยนราคาซื้อ → อัปเดตวัตถุดิบ แล้วบันทึกเมนูใหม่เพื่อดู food cost ล่าสุด": "Change purchase price → update ingredient, then re-save menu to see latest food cost",
    "ถ้าเปลี่ยนราคา ระบบจะคำนวณต้นทุนเมนูที่ใช้วัตถุดิบนี้ใหม่": "Changing price recalculates the cost of all menus using this ingredient",
    "ตัวอย่างใบกระเพรา: yield 60% = ซื้อมาทั้งก้าน ใช้ได้แค่ 60% เป็นต้นทุนจริง": "Example (holy basil): 60% yield = bought with stems, only 60% usable for true cost",
    "เตรียมเชื่อม Grab / LINE MAN / Shopee Food — webhook เข้า ERP": "Ready to connect Grab / LINE MAN / Shopee Food — webhooks into ERP",
    "Marketing กลาง (Pre/Post) + ขาเชื่อม vertical — deploy รวม ERP ไม่แยก service": "Central Marketing (Pre/Post) + vertical legs — deployed inside ERP monolith",
    "ขาเชื่อม Marketing ร้านอาหาร (leg `resto`) — อยู่ใน ERP เดียวกับ Marketing กลาง ไม่รวมเป็นเนื้อเดียว": "Restaurant Marketing leg (`resto`) — runs alongside Central Marketing in ERP",
    "ค่าที่บันทึกจะ override default ของระบบ — ใช้ตอน AI ตอบลูกค้า": "Saved values override system defaults — used when AI replies to guests",
    "Workflow แนะนำให้ผู้จัดการตรวจก่อนส่งข้อความ (HITL)": "Workflow recommends manager review before sending (HITL)",
    "⚠ แนะนำส่งต่อผู้จัดการ / escalation": "⚠ Escalation to manager recommended",
    "เปรียบเทียบกับร้านใน segment เดียวกัน — ส่งเฉพาะช่วง KPI แบบ anonymized ไม่เปิดรายได้จริง": "Benchmark against same-segment peers — shares anonymized KPI ranges only, never raw revenue",
    "ใช้ข้อมูลของร้านคุณเท่านั้น — ปิดวัน, ออเดอร์แพลตฟอร์ม, food cost, sentiment ข้อมูล ≥30 วันใช้ sklearn · ≥90 วันใช้ Prophet (ถ้าติดตั้ง)": "Uses only your store's data — daily close, platform orders, food cost, sentiment (≥30d sklearn · ≥90d Prophet)",
    "Audit, custom fields, business rules และ SSO": "Audit log, custom fields, business rules, and SSO",
    "ข้อมูล tenant สาขา และแพ็กเกจ": "Tenant info, branches, and subscription tiers",
    "บันทึกพนักงาน ใบลา เวลางาน และเงินเดือน": "Manage employees, leave requests, attendance, and payroll",
    "บันทึกแผนก บทบาท และมอบหมายสมาชิก": "Manage departments, roles, and member assignments",
    "บันทึกใบขอซื้อ (PR) และอัปเดตสถานะ": "Create purchase requests (PR) and update approval status",
    "บันทึกคำขอ workflow ทั่วไป (generic, expense ฯลฯ)": "Submit general workflow requests (generic, expense, etc.)",
    "บันทึกคำถามและข้อมูลยอดขายเพื่อวิเคราะห์ทางการเงิน": "Enter questions and sales figures for AI financial analysis",
    "แผนงานบัญชี ภาษี และ GL ตามประเทศ — บันทึก flow การเงินที่สำคัญ": "Country-specific accounting, tax, and GL plan — record key finance flows",
    "สร้าง PO, Invoice, ใบเสร็จ, ใบส่งของ — ปรับรูปแบบด้วย Template BOT": "Generate PO, Invoice, Receipt, Delivery Note — customize with Template BOT",
    "อ่านเอกสารด้วย Google Cloud Vision — Invoice, TOR, สัญญา": "Extract documents via Google Cloud Vision — Invoice, TOR, Contract",
    "สแกน Barcode (USB/Bluetooth HID), รับ-จ่ายสต็อก, ตั้งค่าร้าน": "Scan Barcode (USB/Bluetooth HID), stock in/out, shop settings",
    "ไม่พบในระบบ — สร้าง SKU ใหม่และผูก barcode": "Not found — create a new SKU and bind this barcode",
    "ERP Demo — ข้อมูลจำลองสำหรับทดลองใช้ (เข้าสู่ระบบที่ inz.lol ครั้งเดียว)": "ERP Demo — synthetic data trial sandbox (single sign-in at inz.lol)",
    "ประวัติการรัน (30 รายการล่าสุด)": "Run history (last 30)",
    "ขอบคุณสำหรับความคิดเห็น (ข้อความจำลอง)": "Thank you for your feedback (simulated draft)"
  };

  // 2) Safe multi-word phrases & prefixes/suffixes (sorted longest-first at runtime).
  //    Never put ambiguous 2-3 char Thai words here!
  var TH_TO_EN = {
    "เสียบเครื่องสแกน USB หรือจับคู่ Bluetooth — ระบบตรวจจับ input เร็ว < 50ms อัตโนมัติ (Keyboard Emulation) · ดูหลักการใน ": "Plug in a USB scanner or pair Bluetooth — auto-detects fast input (<50ms Keyboard Emulation) · See details in ",
    " = ปริมาณที่ตัดจากสต๊อกจริง (gross) เมื่อขาย 1 จาน": " = actual gross stock deducted per dish sold",
    " เปรียบเทียบข้ามร้านใช้เฉพาะสถิติรวม —": " Cross-store comparison uses aggregated stats only —",
    "แท็บร้านอาหารต้องการแพ็ก Micro+ พร้อม features ": "Restaurant tab requires Micro+ plan with features ",
    "ใบแจ้งหนี้ค้างชำระ 3 รายการ — ทดสอบ aging / follow-up": "3 overdue invoices — test aging / follow-up",
    "สินค้าใกล้จุดสั่งซื้อ 5 รายการ — ทดสอบสร้าง PR": "5 SKUs near reorder point — test PR creation",
    "PR รออนุมัติหลายรายการ — ทดสอบ workflow": "Pending PR approvals — test workflow",
    "มีพนักงานขาดโดยไม่มีใบลา — ทดสอบ HR alert": "Unexcused employee absence — test HR alert",
    "PO รับของบางส่วน — ทดสอบ partial receive": "Partial PO receipt — test partial receive",
    "จัดซื้อ 3 ช่วงงบ (≤10k / 10k–100k / >100k) — เปิด /procurement": "3-tier budget procurement (≤10k / 10k–100k / >100k) — open /procurement",
    "สแกนเอกสารก่อนทุกกรณี — ใบเสร็จ/ใบกำกับส่งตัวจริงให้บัญชีตามหลัง": "Scan-first policy — send original tax docs to accounting later",
    "ทดสอบ / พิมพ์ Barcode แล้ว Enter": "Failover: type barcode + Enter if scanner is broken",
    "บันทึกสมุดรายวัน (Manual Journal)": "Enter journal entry",
    "จัดซื้อมูลค่าสูง (>100,000)": "High-value procurement (>100,000)",
    "จัดซื้อตามช่วงงบประมาณ": "Procurement by budget band",
    "สร้างใบแจ้งหนี้ + ลงบัญชี": "Create invoice + post JE",
    "รับชำระ + ลงบัญชี": "Receive payment + post JE",
    "ผู้จัดการอนุมัติผู้ชนะ": "Manager approve winner",
    "ลงทะเบียนผู้ประกอบการ": "Register vendor",
    "บอร์ดประกาศสาธารณะ": "Public tender board",
    "บันทึก Journal Entry": "Save journal entry",
    "ส่งเข้าคิวอนุมัติทันที": "Submit to approval queue now",
    "ยอดขาย (คั่นด้วย comma)": "Sales (comma-separated)",
    "โหมด (Context-aware)": "Mode (context-aware)",
    "ประกันสังคม (ลูกจ้าง 5%)": "Social Security (Employee 5%)",
    "ประกันสังคม (นายจ้าง 5%)": "Social Security (Employer 5%)",
    "ภาษีหัก ณ ที่จ่าย (ประมาณการ)": "Withholding Tax (Estimated)",
    "เงินเดือน / Basic salary": "Basic salary",
    "หักขาดงาน / สาย": "Absent / Late Deduction",
    "ใบแจ้งหนี้ / Tax Invoice": "Tax Invoice",
    "เจ้าของกิจการ / Owner": "Business Owner",
    "ผู้จัดการฝ่ายบัญชี": "Accounting Manager",
    "ผู้จัดการจัดซื้อ": "Procurement Manager",
    "เจ้าหน้าที่จัดซื้อ": "Procurement Officer",
    "เจ้าหน้าที่บัญชี": "Accounting Officer",
    "สำนักงานใหญ่ สีลม": "Head Office (Silom)",
    "บริษัท ไทยเทรด โซลูชันส์ จำกัด": "ThaiTrade Solutions Co., Ltd.",
    "หัวหน้าคลัง": "Warehouse Supervisor",
    "พนักงานคลัง": "Warehouse Staff",
    "สาขาอโศก": "Asok Branch",
    "ใบกำกับภาษี TH": "Thai Tax Invoice",
    "ใบเสร็จรับเงิน TH": "Thai Receipt",
    "ใบเสร็จรับเงิน": "Receipt",
    "ใบสั่งซื้อ (PO)": "Purchase Order (PO)",
    "ใบวางบิล": "Billing Note",
    "ใบลดหนี้": "Credit Note",
    "ใบเพิ่มหนี้": "Debit Note",
    "ใบส่งของ": "Delivery Note",
    "หนังสือรับรองหัก ณ ที่จ่าย": "Withholding Tax Certificate",
    "ใบส่งมอบ/ตรวจรับ": "Delivery / Inspection Note",
    "ใบสั่งซื้อ/สั่งจ้าง": "Purchase / Service Order",
    "ใบกำกับภาษี": "Tax Invoice",
    "ใบเสนอราคา": "Quotation",
    "เอกสารสำคัญ": "Important Document",
    "เอกสารอื่น": "Other Document",
    "เมนู & ต้นทุนอาหาร": "Menu & Food Cost",
    "เมนู & ต้นทุน": "Menu & Cost",
    "เมนู & สูตร": "Menu & Recipe",
    "องค์กร (Organization)": "Organization",
    "ประวัติการสแกน (": "Scan history (",
    "รายชื่อพนักงาน (": "Employees (",
    "วัตถุดิบในระบบ (": "Ingredients in DB (",
    "รายการรออนุมัติ — ": "pending approvals — ",
    "บริบทที่มีข้อมูล ": "Contexts with data ",
    "คำแนะนำ supplier: ": "Supplier recommendation: ",
    " — กำลังประมวลผล…": " — processing…",
    "สแกนและดึงข้อมูล": "Scan & extract",
    "ลงบัญชีอัตโนมัติ": "Auto-post to GL",
    "สร้างเทมเพลตใหม่": "Create new template",
    "ภาษีหัก ณ ที่จ่าย": "Withholding tax",
    "ออกเอกสาร + PDF": "Issue document + PDF",
    "ส่งคำขออนุมัติ": "Submit approval request",
    "ประวัติการสแกน": "Scan history",
    "อัปโหลด Invoice": "Upload Invoice",
    "ออก PO / สัญญา": "Issue PO / contract",
    "ตรวจรับส่งมอบ": "Accept delivery",
    "ใบแจ้งหนี้ผู้ขาย": "Vendor invoice",
    "รันเงินเดือน (TH)": "Run payroll (TH)",
    "บัญชีแยกประเภท": "General Ledger",
    "สลิปเงินเดือน": "Payslip",
    "วันลาคงเหลือ": "Leave balance",
    "รายชื่อพนักงาน": "Employees",
    "ตัวอย่างเอกสาร": "Document preview",
    "เทมเพลต + BOT": "Template + BOT",
    "เลือกเทมเพลต": "Select template",
    "สแกน Barcode": "Scan Barcode",
    "รับเข้า (+1)": "Stock in (+1)",
    "จ่ายออก (-1)": "Stock out (-1)",
    "นับสต็อก (-1)": "Stocktake (-1)",
    "ยังไม่ตั้งค่า": "Not configured",
    "Payload (JSON)": "Details (plain text — no JSON required)",
    "เอกสารบัญชี": "Accounting Docs",
    "ประกันสังคม": "Social Security (SSO)",
    "หักขาด / สาย": "Absent / late deduction",
    "รัน Pre-campaign": "Run Pre-campaign",
    "รัน Post-campaign": "Run Post-campaign",
    "PR เงินสดยืม mock ": "Petty cash PR mock ",
    "PR งบกลาง mock ": "Mid-budget PR mock ",
    "PR งบสูง mock ": "High-budget PR mock ",
    "PR เงินสดยืม — ": "Petty cash PR — ",
    "PR งบกลาง — ": "Mid-budget PR — ",
    "PR งบสูง — ": "High-budget PR — ",
    "PR สูงบ — ": "High-budget PR — ",
    "ร้านอุปกรณ์ใกล้เคียง": "Local Hardware & Supplies",
    "วัสดุสำนักงานด่วน": "Urgent office supplies",
    "ร้านเงินสด": "Cash Vendor",
    "น้ำยาทำความสะอาด": "Cleaning Solution",
    "สายชาร์จ USB-C": "USB-C Charging Cable",
    "กล่องพัสดุ": "Shipping Box",
    "ข้าวสาร 5kg": "Jasmine Rice 5kg",
    "กระดาษ A4": "A4 Paper",
    "ผ้าเช็ดตัว": "Bath Towel",
    "ครีมบำรุง": "Moisturizer Cream",
    "ขนมถุง": "Packaged Snacks",
    "น้ำดื่ม": "Drinking Water",
    "เทปใส": "Clear Tape",
    "(TOR แนบ)": "(TOR attached)",
    "(มาตรฐาน)": "(Standard)",
    "รออนุมัติ (": "Pending approval (",
    "รายการ PR (": "PR List (",
    "สมาชิก (": "Members (",
    "แผนก (": "Departments (",
    "บทบาท (": "Roles (",
    "สาขา (": "Branches (",
    "สมุดรายวัน": "Journal Entry",
    "งบทดลอง": "Trial Balance",
    "บันทึก JE": "Enter JE",
    "AI พิจารณา": "AI evaluate",
    "แจ้งบัญชี": "Notify accounting",
    "ตั้งเจ้าหนี้": "Post AP",
    "ค้นหา SKU": "Lookup SKU",
    "คำถาม CFO": "CFO question",
    "คำตอบ CFO": "CFO answer",
    "สร้าง Brief": "Create brief",
    "ถาม Athena": "Ask Athena",
    "ถาม CFO": "Ask CFO",
    "ลาพักร้อน": "Annual Leave",
    "ลาป่วย": "Sick Leave",
    "ลากิจ": "Personal Leave",
    " THB/เดือน": " THB/month",
    " ร้าน · segment": " stores · segment",
    " ร้าน ·": " stores ·",
    " รายการ": " items",
    " — สุทธิ ": " — Net ",
    "เลขสัญญา: ": "Contract No.: ",
    "ลงทะเบียน: ": "Registered: ",
    "งบประมาณ: ": "Budget: ",
    "กำหนดส่ง: ": "Due date: ",
    "ยอดรวม: ": "Total: ",
    "มูลค่า: ": "Value: ",
    "ผู้ขาย: ": "Vendor: ",
    "วันที่: ": "Date: ",
    "สิ้นสุด: ": "End: ",
    "เริ่ม: ": "Start: ",
    "เลขที่: ": "No.: ",
    "ล่าสุด: ": "Latest: ",
    "หัวข้อ: ": "Title: ",
    "เชื่อมกับ ": "Linked to ",
    "อัปโหลด ": "Upload ",
    "พบจาก ": "Found from ",
    "ซ่อนแถว VAT แล้ว": "VAT row hidden",
    "แสดง VAT แล้ว": "VAT row shown",
    "ใส่โลโก้แล้ว": "Logo added",
    "ห้างหุ้นส่วนจำกัด": "Ltd., Part.",
    "จำกัด (มหาชน)": "PCL",
    " จำกัด": " Co., Ltd.",
    "พระรามเก้า ดิสทริบิวชัน": "Rama IX Distribution",
    "เจริญกรุง คอมเมิร์ซ": "Charoenkrung Commerce",
    "คลองเตย โลจิสติกส์": "Khlong Toei Logistics",
    "บางคอแหลม ค้าปลีก": "Bang Kho Laem Retail",
    "หัวลำโพง อิมปอร์ต": "Hua Lamphong Import",
    "ดินแดง พาร์ทเนอร์": "Din Daeng Partners",
    "บางกะปิ เซอร์วิส": "Bangkapi Service",
    "อ่อนนุช เซ็นเตอร์": "On Nut Center",
    "บางนา เทรดดิ้ง": "Bangna Trading",
    "ลาดพร้าว สโตร์": "Lat Phrao Store",
    "ยานนาวา ซัพพลาย": "Yan Nawa Supply",
    "สาทร ซัพพลาย": "Sathorn Supply",
    "รัชดา โฮลเซล": "Ratchada Wholesale",
    "ซิโลม รีเทล": "Silom Retail",
    "อโศก มาร์ท": "Asok Mart",
    "ประเสริฐ": "Prasert",
    "ชัยวัฒน์": "Chaiwat",
    "วราภรณ์": "Waraporn",
    "พิมพ์ใจ": "Pimjai",
    "ศิริพร": "Siriporn",
    "สุรชัย": "Surachai",
    "สมหญิง": "Somying",
    "สมชาย": "Somchai",
    "อนุชา": "Anucha",
    "อารีย์": "Aree",
    "วิชัย": "Wichai",
    "กมล": "Kamon",
    "ปิยะ": "Piya",
    "นภา": "Napa",
    "ธนา": "Thana",
    "มณี": "Manee",
    "วงศ์ใหญ่": "Wongyai",
    "สุขสันต์": "Suksan",
    "ตั้งตรง": "Tangtrong",
    "แสงทอง": "Saengthong",
    "ศรีสุข": "Srisuk",
    "ทองดี": "Thongdee",
    "แซ่ลี้": "Sae-Lee",
    "บุญมา": "Boonma",
    "พานิช": "Panich",
    "วัฒนา": "Wattana",
    "เจริญ": "Charoen",
    "อรุณ": "Arun",
    "มีสุข": "Meesuk",
    "ใจดี": "Jaidee",
    "รักดี": "Rakdee",
    "ซื้อวัสดุสำนักงานด่วน": "Urgent office supplies",
    "ซื้อวัสดุสิ้นเปลืองด่วน": "Urgent office consumables",
    "ซื้อแบตเตอรี่สำรอง": "Backup battery purchase",
    "ซื้อวัสดุด่วน": "Urgent supplies",
    "ร้านค้าเงินสด": "Cash Vendor",
    "ร้านเงินสด": "Cash Shop",
    "สำหรับคลังกลาง (งบสูง)": "for Central Warehouse (High)",
    "(งบกลาง 10k–100k)": "(Mid 10k–100k)",
    "(งบสูง)": "(High)",
    "ครบตาม TOR + ส่งเร็วกว่า": "Meets TOR + faster delivery",
    "ครบตาม TOR": "Meets TOR",
    "ขาดเอกสารรับรองคุณภาพ": "Missing quality certificate",
    "ขาดเอกสารรับรอง": "Missing certification",
    "หนังสือรับรองหัก ณ ที่จ่าย": "WHT Certificate",
    "ใบส่งมอบ/ตรวจรับ": "Delivery / GRN",
    "ใบสั่งซื้อ/สั่งจ้าง": "PO / Work Order",
    "ใบกำกับภาษี": "Tax Invoice",
    "ใบเสนอราคา": "Quotation",
    "เอกสารสำคัญ": "Key Tax Document",
    "เอกสารอื่น": "Other Document",
    "ใบเสร็จ": "Receipt",
    "ใบ PR": "PR",
    "เสนอผ่านบอร์ดสาธารณะ": "Submitted via public board",
    "ตรวจรับตาม TOR": "Inspected per TOR",
    " (ภ.พ.30)": "",
    " (กรมสรรพากร)": ""
  };

  // 3) Dynamic regex rules for interpolated Thai templates from SPA/API.
  var REGEX_TH_TO_EN = [
    [/^จัดซื้อ\s*(.+)$/, "Purchase $1"],
    [/^(\s*·\s*.+?)\s+สำเร็จ(\s*)$/, "$1 succeeded$2"],
    [/^(\s*\d+)\s*วัน(\s*)$/, "$1 days$2"],
    [/^บันทึกการเชื่อมต่อ\s+(.+?)\s+แล้ว$/, "Saved connection for $1"],
    [/^Train สำเร็จ — (\d+) models \(engine: (.+?)\)$/, "Training succeeded — $1 models (engine: $2)"],
    [/^สถานะ:\s*(.+?)\s*—\s*ต้องการข้อมูลมากขึ้น \(ปิดวัน \/ ออเดอร์ \/ แชทลูกค้า\)$/, "Status: $1 — needs more data (daily close / orders / guest chats)"],
    [/^เทมเพลตใหม่ \((.+?)\)$/, "New template ($1)"],
    [/^ตั้งสีหลักเป็น\s+(.+)$/, "Primary color set to $1"],
    [/^ส่ง URL โลโก้มาด้วย เช่น (.+)$/, "Please include a logo URL, e.g. $1"],
    [/^ปรับเทมเพลตจำลองแล้ว — ลองสั่งเช่น 'เปลี่ยนสีเป็น #16a34a' หรือ 'ซ่อนภาษี'$/, "Template updated (demo) — try 'change color to #16a34a' or 'hide vat'"]
  ];

  var TH_KEYS = Object.keys(TH_TO_EN).sort(function (a, b) {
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

  // Forward active UI language to backend APIs via X-ERP-Lang header.
  (function installFetchLangHeader() {
    if (!window.fetch || window.fetch.__erpLangWrapped) return;
    var origFetch = window.fetch.bind(window);
    var wrapped = function (input, init) {
      try {
        var url = typeof input === "string" ? input : input && input.url ? input.url : "";
        if (url && (url.indexOf("/api/") === 0 || url.indexOf(location.origin + "/api/") === 0)) {
          init = init ? Object.assign({}, init) : {};
          var hdrs = new Headers(init.headers || (typeof input !== "string" && input && input.headers) || undefined);
          if (!hdrs.has("X-ERP-Lang")) hdrs.set("X-ERP-Lang", getLang());
          init.headers = hdrs;
        }
      } catch (e) {}
      return origFetch(input, init);
    };
    wrapped.__erpLangWrapped = true;
    window.fetch = wrapped;
  })();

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
    return {
      Authorization: "Bearer " + token(),
      "Content-Type": "application/json",
      "X-ERP-Lang": getLang()
    };
  }

  function tPair(th, en) {
    return getLang() === "en" ? en : th;
  }

  function mapString(str, toEn) {
    if (!str || !toEn) return str;
    if (!/[\u0E00-\u0E7F]/.test(str)) return str;

    // Preserve surrounding whitespace while checking exact match.
    var lead = (str.match(/^\s*/) || [""])[0];
    var trail = (str.match(/\s*$/) || [""])[0];
    var core = str.slice(lead.length, str.length - trail.length);

    if (Object.prototype.hasOwnProperty.call(EXACT_TH_TO_EN, str)) {
      return EXACT_TH_TO_EN[str];
    }
    if (core && Object.prototype.hasOwnProperty.call(EXACT_TH_TO_EN, core)) {
      return lead + EXACT_TH_TO_EN[core] + trail;
    }

    var out = str;
    // Dynamic regex templates first.
    for (var r = 0; r < REGEX_TH_TO_EN.length; r++) {
      var rule = REGEX_TH_TO_EN[r];
      if (rule[0].test(out)) {
        out = out.replace(rule[0], rule[1]);
      }
    }

    // Safe multi-word / prefix / suffix phrases (longest first).
    for (var i = 0; i < TH_KEYS.length; i++) {
      var k = TH_KEYS[i];
      if (out.indexOf(k) >= 0) out = out.split(k).join(TH_TO_EN[k]);
    }

    // Re-check exact map if phrase replacement reduced remaining core to an exact key.
    var outLead = (out.match(/^\s*/) || [""])[0];
    var outTrail = (out.match(/\s*$/) || [""])[0];
    var outCore = out.slice(outLead.length, out.length - outTrail.length);
    if (outCore && Object.prototype.hasOwnProperty.call(EXACT_TH_TO_EN, outCore)) {
      return outLead + EXACT_TH_TO_EN[outCore] + outTrail;
    }

    // Final cleanup: if "ดูใน models" appeared inside dynamic Train output.
    if (out.indexOf("ดูใน models") >= 0) {
      out = out.split("ดูใน models").join("see in models");
    }
    return out;
  }

  function translateTextNode(node, toEn) {
    if (!node || node.nodeType !== 3) return;
    var p = node.parentElement;
    if (p && (p.id === "erp-demo-lang-toggle" || (p.closest && p.closest("#erp-demo-lang-toggle")))) return;
    if (p && (p.tagName === "SCRIPT" || p.tagName === "STYLE")) return;

    var raw = node.nodeValue;
    if (!raw || !raw.trim()) return;

    // Skip raw JSON dumps in PRE/CODE, but still translate human-readable Thai messages.
    if (p && (p.tagName === "CODE" || p.tagName === "PRE")) {
      var trimmed = raw.trim();
      if (trimmed[0] === "{" || trimmed[0] === "[") return;
    }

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
    // Always sync original if SPA updated the attribute to a new Thai string.
    if (/[\u0E00-\u0E7F]/.test(cur)) el[key] = cur;
    if (el[key] == null) el[key] = cur;
    var nextVal = toEn ? mapString(el[key], true) : el[key];
    if (nextVal !== cur) el.setAttribute(attr, nextVal);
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
      root
        .querySelectorAll(
          "input[placeholder], textarea[placeholder], [title], [aria-label], input[type='submit'], input[type='button']"
        )
        .forEach(function (el) {
          if (el.closest && el.closest("#erp-demo-lang-toggle")) return;
          if (el.hasAttribute("placeholder")) translateAttr(el, "placeholder", toEn);
          if (el.hasAttribute("title")) translateAttr(el, "title", toEn);
          if (el.hasAttribute("aria-label")) translateAttr(el, "aria-label", toEn);
          if (
            el.tagName === "INPUT" &&
            (el.type === "submit" || el.type === "button") &&
            el.hasAttribute("value")
          ) {
            translateAttr(el, "value", toEn);
          }
        });

      // Localize known Thai default values in controlled inputs (e.g. Guest Reply "ลูกค้า").
      root.querySelectorAll("input:not([type]), input[type='text']").forEach(function (inp) {
        if (inp.closest && inp.closest("#erp-demo-lang-toggle")) return;
        if (document.activeElement === inp) return;
        var setter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          "value"
        );
        var setVal = setter && setter.set;
        if (toEn && inp.value === "ลูกค้า") {
          inp.__erpDefaultVal = "ลูกค้า";
          if (setVal) setVal.call(inp, "Customer");
          else inp.value = "Customer";
          inp.dispatchEvent(new Event("input", { bubbles: true }));
        } else if (!toEn && inp.__erpDefaultVal === "ลูกค้า" && inp.value === "Customer") {
          if (setVal) setVal.call(inp, "ลูกค้า");
          else inp.value = "ลูกค้า";
          inp.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });

      // Also translate same-origin preview iframes (e.g. Accounting Docs HTML preview).
      root.querySelectorAll("iframe").forEach(function (fr) {
        try {
          if (fr.contentDocument && fr.contentDocument.body) {
            translateTree(fr.contentDocument.body, toEn, onlyNew);
          }
        } catch (e) {}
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

  var EMAIL_KEY = "erp_trial_email";
  var COUNTRY_KEY = "erp_country_code";
  var PROFILE_CACHE_KEY = "erp_trial_profile_v1";
  var profileState = null;

  function getTrialEmail() {
    try {
      return (localStorage.getItem(EMAIL_KEY) || "").trim();
    } catch (e) {
      return "";
    }
  }

  function isTrialSignedIn() {
    var em = getTrialEmail();
    var tk = token();
    return !!(em && em.indexOf("@") > 0 && tk && tk !== "open-demo-sandbox");
  }

  function readProfileCache() {
    if (profileState) return profileState;
    try {
      var raw = localStorage.getItem(PROFILE_CACHE_KEY);
      if (raw) {
        profileState = JSON.parse(raw);
        return profileState;
      }
    } catch (e) {}
    return null;
  }

  function writeProfileCache(data) {
    profileState = data;
    try {
      if (data) {
        localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(data));
        if (data.account && data.account.email) localStorage.setItem(EMAIL_KEY, data.account.email);
        if (data.country && data.country.code) localStorage.setItem(COUNTRY_KEY, data.country.code);
      } else {
        localStorage.removeItem(PROFILE_CACHE_KEY);
      }
    } catch (e) {}
  }

  function activeCountrySummary() {
    var p = readProfileCache();
    if (p && p.country) return p.country;
    return {
      code: (function () {
        try {
          return localStorage.getItem(COUNTRY_KEY) || "TH";
        } catch (e) {
          return "TH";
        }
      })(),
      flag: "🇹🇭",
      name: "Thailand",
      name_th: "ประเทศไทย",
      currency: "THB",
      accounting: {
        standard: "TFRS",
        tax_name: "VAT",
        tax_name_th: "ภาษีมูลค่าเพิ่ม (VAT)",
        tax_rate: 0.07,
        tax_filing_form: "PP30 (ภ.พ.30)",
      },
      labor: {
        law_name: "Labor Protection Act B.E. 2541",
        law_name_th: "พ.ร.บ.คุ้มครองแรงงาน พ.ศ. 2541",
        standard_hours_per_week: 48,
        overtime_multiplier: 1.5,
        leave_entitlements: { annual: 6, sick: 30, personal: 3 },
        social_security: {
          code: "SSO",
          name_en: "Social Security (Employee 5%)",
          name_th: "ประกันสังคม (ลูกจ้าง 5%)",
          employee_rate: 0.05,
          employer_rate: 0.05,
        },
      },
    };
  }

  function syncProfileFromServer() {
    if (!isTrialSignedIn()) return;
    if (syncProfileFromServer._busy) return;
    syncProfileFromServer._busy = true;
    fetch("/api/account/profile", { headers: authHeaders() })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (d) {
        if (d && d.account) {
          writeProfileCache(d);
          injectHome();
          enhanceFinanceJournal(false);
          enhanceHrPayroll(false);
        }
      })
      .catch(function () {})
      .finally(function () {
        syncProfileFromServer._busy = false;
      });
  }

  function signOutTrialUser() {
    try {
      localStorage.removeItem(EMAIL_KEY);
      localStorage.removeItem(PROFILE_CACHE_KEY);
      localStorage.setItem("erp_access_token", "open-demo-sandbox");
    } catch (e) {}
    profileState = null;
    var accModal = document.getElementById("erp-account-modal");
    if (accModal) accModal.remove();
    ensureEmailLoginGate(true);
  }

  function formatCountryRuleLine(c) {
    if (!c) return "";
    var acct = c.accounting || {};
    var lab = c.labor || {};
    var ss = lab.social_security || {};
    var taxRate = acct.tax_rate != null ? acct.tax_rate : c.vat_rate || 0;
    var taxName = getLang() === "th" ? acct.tax_name_th || c.tax_name_th || acct.tax_name : acct.tax_name || c.tax_name;
    var std = acct.standard || c.accounting_standard || "";
    var law = getLang() === "th" ? lab.law_name_th || c.labor_law_name_th || lab.law_name : lab.law_name || c.labor_law_name;
    var ssLbl = getLang() === "th" ? ss.name_th || c.social_security_label_th : ss.name_en || c.social_security_label;
    var lv = lab.leave_entitlements || c.leave_entitlements || {};
    var hrs = lab.standard_hours_per_week || c.standard_hours_per_week || 40;
    var ot = lab.overtime_multiplier || c.overtime_multiplier || 1.5;
    return (
      "<b>" +
      (c.flag || "") +
      " " +
      (getLang() === "th" ? c.name_th || c.name : c.name) +
      " (" +
      c.code +
      " · " +
      (c.currency || "") +
      ")</b><br/>" +
      tPair("• บัญชี & ภาษี: ", "• Accounting & Tax: ") +
      std +
      " · " +
      taxName +
      " " +
      (Math.round(taxRate * 10000) / 100) +
      "%<br/>" +
      tPair("• กฎหมายแรงงาน: ", "• Labor Law: ") +
      law +
      " (" +
      hrs +
      tPair(" ชม./สัปดาห์ · OT ", "h/wk · OT ") +
      ot +
      "x)<br/>" +
      tPair("• ประกันสังคม/กองทุน: ", "• Statutory SS: ") +
      (ssLbl || "-") +
      " · " +
      tPair("ลาพักร้อน/ป่วย/กิจ: ", "Leave (Annual/Sick/Personal): ") +
      (lv.annual || 0) +
      "/" +
      (lv.sick || 0) +
      "/" +
      (lv.personal || 0) +
      tPair(" วัน", " days")
    );
  }

  function ensureEmailLoginGate(rebuild) {
    var existing = document.getElementById("erp-email-login-gate");
    if (isTrialSignedIn()) {
      if (existing) existing.remove();
      return;
    }
    if (existing && !rebuild) return;

    var prevEmail = existing && existing.querySelector("[data-lg-email]") ? existing.querySelector("[data-lg-email]").value : "";
    var prevName = existing && existing.querySelector("[data-lg-name]") ? existing.querySelector("[data-lg-name]").value : "";
    var prevComp = existing && existing.querySelector("[data-lg-comp]") ? existing.querySelector("[data-lg-comp]").value : "";
    var prevCc = existing && existing.querySelector("[data-lg-cc]") ? existing.querySelector("[data-lg-cc]").value : "";
    var prevPdpa = existing && existing.querySelector("[data-lg-pdpa]") ? existing.querySelector("[data-lg-pdpa]").checked : false;
    var prevTos = existing && existing.querySelector("[data-lg-tos]") ? existing.querySelector("[data-lg-tos]").checked : false;
    if (existing) existing.remove();

    var gate = document.createElement("div");
    gate.id = "erp-email-login-gate";
    gate.style.cssText =
      "position:fixed;inset:0;z-index:2147483640;background:rgba(244,244,242,.96);backdrop-filter:blur(4px);overflow:auto;display:flex;align-items:center;justify-content:center;padding:1.25rem;font-family:Manrope,system-ui,sans-serif;color:#0a0a0a";

    gate.innerHTML =
      "<div style='width:100%;max-width:520px;background:#ffffff;border:1px solid rgba(10,10,10,.16);padding:1.5rem 1.75rem;box-shadow:0 16px 48px rgba(10,10,10,.1)'>" +
      "<div style='font-family:Syne,system-ui,sans-serif;font-size:0.75rem;letter-spacing:.18em;text-transform:uppercase;color:rgba(10,10,10,.55);margin-bottom:0.35rem'>UNIVERSAL ERP · SANDBOX</div>" +
      "<h2 style='margin:0 0 0.4rem;font-family:Syne,system-ui,sans-serif;font-size:1.35rem'>" +
      tPair("เข้าสู่ระบบทดลองใช้งานด้วยอีเมล", "Sign in to ERP Sandbox with Email") +
      "</h2>" +
      "<p style='margin:0 0 1rem;font-size:0.86rem;color:rgba(10,10,10,.65);line-height:1.45'>" +
      tPair(
        "กรอกอีเมลของคุณเพื่อสร้างหรือโหลดข้อมูลบริษัทของคุณจากฐานข้อมูล SQL — กลับมาใช้อีเมลเดิม ข้อมูลเดิมจะยังอยู่ครบ",
        "Enter your email to create or resume your own SQL-persisted workspace — returning with the same email restores all your saved data."
      ) +
      "</p>" +
      "<form data-lg-form>" +
      "<label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:0.2rem'>" +
      tPair("อีเมล (จำเป็น) *", "Email (required) *") +
      "</label>" +
      "<input data-lg-email type='email' required placeholder='you@company.com' style='width:100%;padding:0.55rem 0.7rem;border:1px solid rgba(10,10,10,.22);margin-bottom:0.65rem;font-size:0.92rem' />" +
      "<div style='display:grid;grid-template-columns:1fr 1fr;gap:0.65rem'>" +
      "<div><label style='display:block;font-size:0.8rem;color:rgba(10,10,10,.7);margin-bottom:0.2rem'>" +
      tPair("ชื่อผู้ใช้งาน (ไม่บังคับ)", "Your Name (optional)") +
      "</label><input data-lg-name type='text' placeholder='" +
      tPair("เช่น สมชาย ใจดี", "e.g. Alex Chen") +
      "' style='width:100%;padding:0.5rem 0.65rem;border:1px solid rgba(10,10,10,.18);margin-bottom:0.65rem;font-size:0.88rem' /></div>" +
      "<div><label style='display:block;font-size:0.8rem;color:rgba(10,10,10,.7);margin-bottom:0.2rem'>" +
      tPair("ชื่อบริษัท/ร้านของคุณ (ไม่บังคับ)", "Company / Shop Name (optional)") +
      "</label><input data-lg-comp type='text' placeholder='" +
      tPair("เช่น บจก. เอ บี ซี", "e.g. Acme Trading Ltd.") +
      "' style='width:100%;padding:0.5rem 0.65rem;border:1px solid rgba(10,10,10,.18);margin-bottom:0.65rem;font-size:0.88rem' /></div>" +
      "</div>" +
      "<label style='display:flex;justify-content:space-between;align-items:center;font-size:0.82rem;font-weight:600;margin-bottom:0.2rem'>" +
      "<span>" +
      tPair("ประเทศ (ปรับกฎหมายแรงงาน & บัญชีอัตโนมัติ)", "Country (auto-adapts Labor Law & Accounting)") +
      "</span>" +
      "<span data-lg-geo-badge style='font-size:0.74rem;font-weight:500;color:#15803d'></span>" +
      "</label>" +
      "<select data-lg-cc style='width:100%;padding:0.5rem 0.65rem;border:1px solid rgba(10,10,10,.22);margin-bottom:0.5rem;font-size:0.88rem;background:#fff'></select>" +
      "<div data-lg-cc-preview style='font-size:0.77rem;line-height:1.45;background:#f7f7f5;border:1px solid rgba(10,10,10,.12);padding:0.55rem 0.7rem;margin-bottom:0.85rem;color:rgba(10,10,10,.78)'></div>" +
      "<div style='border-top:1px solid rgba(10,10,10,.12);padding-top:0.75rem;margin-bottom:0.85rem'>" +
      "<label style='display:flex;align-items:flex-start;gap:0.5rem;font-size:0.83rem;cursor:pointer;margin-bottom:0.45rem;color:#0a0a0a'>" +
      "<input data-lg-pdpa type='checkbox' style='width:auto;margin:0.2rem 0 0;cursor:pointer' />" +
      "<span>" +
      tPair(
        "ข้าพเจ้ายอมรับ <b>นโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA)</b> ",
        "I accept the <b>Personal Data Protection Policy (PDPA)</b> "
      ) +
      "<button type='button' data-lg-toggle='pdpa' style='background:none;border:0;padding:0;text-decoration:underline;cursor:pointer;font-size:0.8rem;color:#0a0a0a'>" +
      tPair("อ่านรายละเอียด", "Read policy") +
      "</button></span></label>" +
      "<div data-lg-box='pdpa' style='display:none;font-size:0.78rem;line-height:1.45;background:#f7f7f5;border:1px solid rgba(10,10,10,.14);padding:0.6rem;margin:0 0 0.55rem 1.35rem;color:rgba(10,10,10,.78)'></div>" +
      "<label style='display:flex;align-items:flex-start;gap:0.5rem;font-size:0.83rem;cursor:pointer;color:#0a0a0a'>" +
      "<input data-lg-tos type='checkbox' style='width:auto;margin:0.2rem 0 0;cursor:pointer' />" +
      "<span>" +
      tPair(
        "ข้าพเจ้ายอมรับ <b>ข้อกำหนดและเงื่อนไขการใช้งาน (Terms of Service)</b> ",
        "I accept the <b>Terms of Service</b> "
      ) +
      "<button type='button' data-lg-toggle='tos' style='background:none;border:0;padding:0;text-decoration:underline;cursor:pointer;font-size:0.8rem;color:#0a0a0a'>" +
      tPair("อ่านรายละเอียด", "Read terms") +
      "</button></span></label>" +
      "<div data-lg-box='tos' style='display:none;font-size:0.78rem;line-height:1.45;background:#f7f7f5;border:1px solid rgba(10,10,10,.14);padding:0.6rem;margin:0.35rem 0 0 1.35rem;color:rgba(10,10,10,.78)'></div>" +
      "</div>" +
      "<div data-lg-err style='color:#b42318;font-size:0.83rem;margin-bottom:0.6rem;min-height:1.1em'></div>" +
      "<button type='submit' data-lg-submit class='btn btn-primary' style='width:100%;padding:0.7rem;font-size:0.95rem'>" +
      tPair("เข้าสู่ระบบทดลองใช้ ERP", "Enter ERP Sandbox") +
      "</button>" +
      "</form>" +
      "</div>";

    document.body.appendChild(gate);

    var emailInp = gate.querySelector("[data-lg-email]");
    var nameInp = gate.querySelector("[data-lg-name]");
    var compInp = gate.querySelector("[data-lg-comp]");
    var ccSel = gate.querySelector("[data-lg-cc]");
    var ccPreview = gate.querySelector("[data-lg-cc-preview]");
    var geoBadge = gate.querySelector("[data-lg-geo-badge]");
    var pdpaChk = gate.querySelector("[data-lg-pdpa]");
    var tosChk = gate.querySelector("[data-lg-tos]");
    var errEl = gate.querySelector("[data-lg-err]");
    var submitBtn = gate.querySelector("[data-lg-submit]");

    if (prevEmail) emailInp.value = prevEmail;
    if (prevName) nameInp.value = prevName;
    if (prevComp) compInp.value = prevComp;
    pdpaChk.checked = prevPdpa;
    tosChk.checked = prevTos;

    var countriesMap = {};
    var tz = "";
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (e) {}

    function updatePreview() {
      var c = countriesMap[ccSel.value];
      ccPreview.innerHTML = c ? formatCountryRuleLine(c) : "";
    }

    fetch("/api/geo/detect?tz=" + encodeURIComponent(tz))
      .then(function (r) {
        return r.json();
      })
      .then(function (d) {
        var list = d.supported_countries || [];
        ccSel.innerHTML = "";
        list.forEach(function (c) {
          countriesMap[c.code] = c;
          var o = document.createElement("option");
          o.value = c.code;
          o.textContent =
            (c.flag || "") +
            " " +
            (getLang() === "th" ? c.name_th + " (" + c.name + ")" : c.name) +
            " · " +
            c.currency +
            " · " +
            c.tax_name +
            " " +
            Math.round((c.vat_rate || 0) * 10000) / 100 +
            "%";
          ccSel.appendChild(o);
        });
        var chosen = prevCc || d.country_code || "TH";
        ccSel.value = chosen;
        geoBadge.textContent =
          tPair("ตรวจพบอัตโนมัติ: ", "Auto-detected: ") + (d.country_code || "TH");
        updatePreview();
      })
      .catch(function () {});

    ccSel.addEventListener("change", updatePreview);

    fetch("/api/legal/policies")
      .then(function (r) {
        return r.json();
      })
      .then(function (d) {
        var pBox = gate.querySelector("[data-lg-box='pdpa']");
        var tBox = gate.querySelector("[data-lg-box='tos']");
        if (pBox && d.pdpa) {
          pBox.innerHTML =
            "<strong>" +
            (getLang() === "th" ? d.pdpa.title_th : d.pdpa.title_en) +
            " (v" +
            (d.policy_version || "") +
            ")</strong><br/>" +
            (getLang() === "th" ? d.pdpa.summary_th : d.pdpa.summary_en);
        }
        if (tBox && d.terms) {
          tBox.innerHTML =
            "<strong>" +
            (getLang() === "th" ? d.terms.title_th : d.terms.title_en) +
            " (v" +
            (d.terms_version || "") +
            ")</strong><br/>" +
            (getLang() === "th" ? d.terms.summary_th : d.terms.summary_en);
        }
      })
      .catch(function () {});

    gate.querySelectorAll("[data-lg-toggle]").forEach(function (tbtn) {
      tbtn.addEventListener("click", function () {
        var k = tbtn.getAttribute("data-lg-toggle");
        var box = gate.querySelector("[data-lg-box='" + k + "']");
        if (box) box.style.display = box.style.display === "none" ? "block" : "none";
      });
    });

    gate.querySelector("[data-lg-form]").addEventListener("submit", function (ev) {
      ev.preventDefault();
      errEl.textContent = "";
      var em = (emailInp.value || "").trim().toLowerCase();
      if (!em || em.indexOf("@") < 1) {
        errEl.textContent = tPair("กรุณากรอกอีเมลที่ถูกต้อง", "Please enter a valid email address.");
        return;
      }
      if (!pdpaChk.checked || !tosChk.checked) {
        errEl.textContent = tPair(
          "กรุณาติ๊กยอมรับทั้ง PDPA และข้อกำหนดการใช้งาน (Terms of Service) ก่อนเข้าใช้งาน",
          "Please accept both PDPA Privacy Policy and Terms of Service before continuing."
        );
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = tPair("กำลังโหลดพื้นที่ทำงานของคุณ…", "Loading your SQL workspace…");
      fetch("/api/auth/email-login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-ERP-Lang": getLang() },
        body: JSON.stringify({
          email: em,
          full_name: (nameInp.value || "").trim(),
          company_name: (compInp.value || "").trim(),
          country_code: ccSel.value || null,
          tz: tz || null,
          language: getLang(),
          accept_pdpa: true,
          accept_tos: true,
        }),
      })
        .then(function (r) {
          return r.json().then(function (d) {
            return { ok: r.ok, d: d };
          });
        })
        .then(function (res) {
          if (!res.ok) {
            submitBtn.disabled = false;
            submitBtn.textContent = tPair("เข้าสู่ระบบทดลองใช้ ERP", "Enter ERP Sandbox");
            errEl.textContent =
              res.d.detail === "pdpa_and_tos_required"
                ? tPair("กรุณายอมรับ PDPA และ Terms of Service", "PDPA and Terms of Service consent required")
                : res.d.detail || tPair("เข้าสู่ระบบไม่สำเร็จ", "Sign-in failed");
            return;
          }
          localStorage.setItem("erp_access_token", res.d.access_token);
          localStorage.setItem(EMAIL_KEY, res.d.account.email);
          localStorage.setItem(COUNTRY_KEY, res.d.account.country_code || "TH");
          writeProfileCache({
            account: res.d.account,
            country: res.d.country,
            sql_engine: res.d.sql_engine,
          });
          gate.remove();
          window.location.reload();
        })
        .catch(function (err) {
          submitBtn.disabled = false;
          submitBtn.textContent = tPair("เข้าสู่ระบบทดลองใช้ ERP", "Enter ERP Sandbox");
          errEl.textContent = String(err);
        });
    });
  }

  function openAccountModal() {
    var old = document.getElementById("erp-account-modal");
    if (old) old.remove();

    var modal = document.createElement("div");
    modal.id = "erp-account-modal";
    modal.style.cssText =
      "position:fixed;inset:0;z-index:2147483641;background:rgba(10,10,10,.45);display:flex;align-items:center;justify-content:center;padding:1rem;overflow:auto;font-family:Manrope,system-ui,sans-serif;color:#0a0a0a";
    modal.innerHTML =
      "<div style='width:100%;max-width:560px;background:#ffffff;border:1px solid rgba(10,10,10,.2);padding:1.5rem;max-height:92vh;overflow:auto'>" +
      "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem'>" +
      "<h3 style='margin:0;font-family:Syne,system-ui,sans-serif'>" +
      tPair("ตั้งค่าบัญชีทดลองใช้ & ประเทศ (SQL)", "Trial Account & Country Settings (SQL)") +
      "</h3>" +
      "<button type='button' data-acc-close style='border:1px solid rgba(10,10,10,.2);background:#fff;padding:0.25rem 0.6rem;cursor:pointer'>✕</button>" +
      "</div>" +
      "<div data-acc-body style='font-size:0.88rem'>" +
      tPair("กำลังโหลดข้อมูลจากฐานข้อมูล SQL…", "Loading profile from SQL database…") +
      "</div></div>";
    document.body.appendChild(modal);

    modal.querySelector("[data-acc-close]").addEventListener("click", function () {
      modal.remove();
    });
    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) modal.remove();
    });

    fetch("/api/account/profile", { headers: authHeaders() })
      .then(function (r) {
        return r.json();
      })
      .then(function (data) {
        var acct = data.account || {};
        var list = data.supported_countries || [];
        var cMap = {};
        list.forEach(function (c) {
          cMap[c.code] = c;
        });

        var body = modal.querySelector("[data-acc-body]");
        body.innerHTML =
          "<div style='background:#f7f7f5;border:1px solid rgba(10,10,10,.12);padding:0.6rem 0.75rem;margin-bottom:0.9rem;font-size:0.78rem;line-height:1.45'>" +
          "<b>" +
          tPair("อีเมลบัญชี: ", "Account Email: ") +
          "</b>" +
          (acct.email || getTrialEmail()) +
          "<br/>" +
          "<b>SQL Storage:</b> " +
          String(data.sql_engine || "sqlite").toUpperCase() +
          (data.workspace_saved_at ? " · " + tPair("บันทึกล่าสุด ", "Last saved ") + data.workspace_saved_at : "") +
          "<br/>" +
          "<b>PDPA & Terms:</b> " +
          (acct.pdpa_accepted && acct.tos_accepted
            ? tPair("ยอมรับแล้ว", "Accepted") + " (v" + (acct.policy_version || "") + ")"
            : "-") +
          "</div>" +
          "<form data-acc-form>" +
          "<label>" +
          tPair("ชื่อ-นามสกุล", "Full Name") +
          "</label><input data-af='full_name' />" +
          "<label>" +
          tPair("ชื่อบริษัท / ร้านของคุณ", "Company / Shop Name") +
          "</label><input data-af='company_name' />" +
          "<div style='display:grid;grid-template-columns:1fr 1fr;gap:0.6rem'>" +
          "<div><label>" +
          tPair("เลขประจำตัวผู้เสียภาษี (Tax ID)", "Tax ID") +
          "</label><input data-af='tax_id' /></div>" +
          "<div><label>" +
          tPair("เบอร์โทรศัพท์", "Phone") +
          "</label><input data-af='phone' /></div>" +
          "</div>" +
          "<label>" +
          tPair("ที่อยู่บริษัท", "Company Address") +
          "</label><input data-af='address' />" +
          "<label style='font-weight:600'>" +
          tPair("ประเทศ (เปลี่ยนกฎหมายแรงงาน ภาษี และสกุลเงินทั้งระบบ)", "Country (switches Labor Law, Tax & Currency)") +
          "</label><select data-af='country_code'></select>" +
          "<div data-acc-cc-preview style='font-size:0.78rem;line-height:1.45;background:#f7f7f5;border:1px solid rgba(10,10,10,.12);padding:0.55rem 0.7rem;margin-bottom:0.85rem'></div>" +
          "<div data-acc-msg style='font-size:0.83rem;margin-bottom:0.6rem;min-height:1.1em'></div>" +
          "<div style='display:flex;gap:0.5rem;flex-wrap:wrap'>" +
          "<button type='submit' class='btn btn-primary' data-acc-save>" +
          tPair("บันทึกข้อมูลลง SQL", "Save Profile to SQL") +
          "</button>" +
          "<button type='button' class='btn btn-ghost' data-acc-reset>" +
          tPair("รีเซ็ตข้อมูลทดลองของอีเมลนี้", "Reset My Workspace") +
          "</button>" +
          "</div></form>";

        var form = body.querySelector("[data-acc-form]");
        var ccSel = form.querySelector("[data-af='country_code']");
        var prev = body.querySelector("[data-acc-cc-preview]");
        var msg = body.querySelector("[data-acc-msg]");

        ["full_name", "company_name", "tax_id", "phone", "address"].forEach(function (k) {
          var el = form.querySelector("[data-af='" + k + "']");
          if (el) el.value = acct[k] || "";
        });

        list.forEach(function (c) {
          var o = document.createElement("option");
          o.value = c.code;
          o.textContent =
            (c.flag || "") +
            " " +
            (getLang() === "th" ? c.name_th + " (" + c.name + ")" : c.name) +
            " · " +
            c.currency +
            " · " +
            c.tax_name +
            " " +
            Math.round((c.vat_rate || 0) * 10000) / 100 +
            "%";
          ccSel.appendChild(o);
        });
        ccSel.value = acct.country_code || "TH";
        function showPrev() {
          prev.innerHTML = formatCountryRuleLine(cMap[ccSel.value]);
        }
        ccSel.addEventListener("change", showPrev);
        showPrev();

        form.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var payload = { language: getLang() };
          form.querySelectorAll("[data-af]").forEach(function (el) {
            payload[el.getAttribute("data-af")] = el.value;
          });
          msg.style.color = "rgba(10,10,10,.65)";
          msg.textContent = tPair("กำลังบันทึกลงฐานข้อมูล SQL…", "Saving to SQL database…");
          fetch("/api/account/profile", {
            method: "PUT",
            headers: authHeaders(),
            body: JSON.stringify(payload),
          })
            .then(function (r) {
              return r.json().then(function (d) {
                return { ok: r.ok, d: d };
              });
            })
            .then(function (res) {
              if (!res.ok) {
                msg.style.color = "#b42318";
                msg.textContent = res.d.detail || "Save failed";
                return;
              }
              writeProfileCache(res.d);
              msg.style.color = "#15803d";
              msg.textContent = tPair(
                "บันทึกเรียบร้อย! กำลังอัปเดตข้อมูลทั้งระบบ…",
                "Saved to SQL! Refreshing workspace…"
              );
              setTimeout(function () {
                window.location.reload();
              }, 450);
            })
            .catch(function (err) {
              msg.style.color = "#b42318";
              msg.textContent = String(err);
            });
        });

        var resetBtn = body.querySelector("[data-acc-reset]");
        resetBtn.addEventListener("click", function () {
          if (resetBtn.getAttribute("data-confirming") !== "1") {
            resetBtn.setAttribute("data-confirming", "1");
            resetBtn.style.background = "#b42318";
            resetBtn.style.color = "#ffffff";
            resetBtn.style.borderColor = "#b42318";
            resetBtn.textContent = tPair(
              "คลิกอีกครั้งเพื่อยืนยันรีเซ็ตข้อมูล",
              "Click again to confirm reset"
            );
            setTimeout(function () {
              if (resetBtn && resetBtn.getAttribute("data-confirming") === "1") {
                resetBtn.removeAttribute("data-confirming");
                resetBtn.style.background = "";
                resetBtn.style.color = "";
                resetBtn.style.borderColor = "";
                resetBtn.textContent = tPair("รีเซ็ตข้อมูลทดลอง", "Reset Sandbox Data");
              }
            }, 6000);
            return;
          }
          resetBtn.disabled = true;
          resetBtn.textContent = tPair("กำลังรีเซ็ต…", "Resetting…");
          fetch("/api/account/reset-workspace", { method: "POST", headers: authHeaders() })
            .then(function () {
              window.location.reload();
            })
            .catch(function () {});
        });
      })
      .catch(function (err) {
        var body = modal.querySelector("[data-acc-body]");
        if (body) body.textContent = String(err);
      });
  }

  function injectHome() {
    // Guard: never stay on /login or /register in open portfolio sandbox.
    var p = (location.pathname || "/").replace(/\/+$/, "") || "/";
    if (p === "/login" || p === "/register" || p === "/resto-menu") {
      try {
        window.history.replaceState(null, "", "/");
        window.dispatchEvent(new PopStateEvent("popstate"));
      } catch (e) {
        window.location.replace("/");
      }
      return;
    }

    // Hide Restaurant vertical links (/resto-menu) from sidebar & dashboard.
    document.querySelectorAll('a[href="/resto-menu"], a[href^="/resto-menu/"]').forEach(function (link) {
      link.style.display = "none";
    });

    // Hide legacy SPA logout button (we provide our own Account + Switch Email controls).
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
        "margin:0 0.75rem 0.75rem;padding:0.5rem 0.55rem;border:1px solid rgba(10,10,10,.16);background:rgba(10,10,10,.03);color:#0a0a0a;font-size:0.74rem;line-height:1.4;border-radius:4px";
      a.insertAdjacentElement("afterend", badge);
    }

    var em = getTrialEmail();
    var c = activeCountrySummary();
    var prof = readProfileCache();
    var comp = (prof && prof.account && prof.account.company_name) || "";
    var taxPct = Math.round(((c.accounting && c.accounting.tax_rate) || 0.07) * 10000) / 100;
    var taxName = (c.accounting && c.accounting.tax_name) || "VAT";

    badge.innerHTML =
      "<div style='font-weight:700;word-break:break-all'>" +
      (em || tPair("ยังไม่เข้าสู่ระบบ", "Not signed in")) +
      "</div>" +
      (comp
        ? "<div style='color:rgba(10,10,10,.65);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" +
          comp +
          "</div>"
        : "") +
      "<div style='margin:0.3rem 0 0.45rem;font-weight:600'>" +
      (c.flag || "") +
      " " +
      (c.code || "TH") +
      " · " +
      (c.currency || "THB") +
      " · " +
      taxName +
      " " +
      taxPct +
      "%</div>" +
      "<div style='display:flex;flex-direction:column;gap:0.3rem'>" +
      "<button type='button' data-erp-open-account style='width:100%;padding:0.3rem 0.4rem;border:1px solid #0a0a0a;background:#0a0a0a;color:#f4f4f2;font-size:0.74rem;font-weight:600;cursor:pointer'>" +
      tPair("บัญชีของฉัน / เปลี่ยนประเทศ", "My Account / Country") +
      "</button>" +
      "<button type='button' data-erp-signout style='width:100%;padding:0.25rem 0.4rem;border:1px solid rgba(10,10,10,.25);background:#ffffff;color:#0a0a0a;font-size:0.72rem;cursor:pointer'>" +
      tPair("เปลี่ยนอีเมล / ออกจากระบบ", "Switch Email / Sign Out") +
      "</button>" +
      "</div>";

    var openBtn = badge.querySelector("[data-erp-open-account]");
    if (openBtn) openBtn.onclick = openAccountModal;
    var outBtn = badge.querySelector("[data-erp-signout]");
    if (outBtn) outBtn.onclick = signOutTrialUser;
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
      if (pre.id === "erp-hv-out") return;
      var txt = (pre.textContent || "").trim();
      if (!txt || txt[0] !== "{") return;
      try {
        var obj = JSON.parse(txt);
        var answer = obj.answer || obj.summary || obj.message || obj.reply;
        if (answer) {
          var parts = [String(answer)];
          if (Array.isArray(obj.recommendations) && obj.recommendations.length) {
            parts.push("");
            parts.push(tPair("คำแนะนำ:", "Recommendations:"));
            obj.recommendations.forEach(function (item) {
              parts.push("• " + String(item));
            });
          }
          if (Array.isArray(obj.followups) && obj.followups.length) {
            parts.push("");
            parts.push(tPair("แผนติดตามผล:", "Follow-up actions:"));
            obj.followups.forEach(function (item) {
              parts.push("• " + String(item));
            });
          }
          if (Array.isArray(obj.alerts) && obj.alerts.length) {
            parts.push("");
            obj.alerts.forEach(function (item) {
              parts.push("• " + String(item));
            });
          }
          if (obj.hitl_note) {
            parts.push("");
            parts.push("ℹ " + String(obj.hitl_note));
          }
          pre.textContent = parts.join("\n");
          pre.style.whiteSpace = "pre-wrap";
          pre.style.fontFamily = "inherit";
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
        var en = EXACT_TH_TO_EN[labelText] || TH_TO_EN[labelText] || labelText;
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
    upgrade("Scope", ["ALL", "HQ", "BRANCH", "FINANCE"]);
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
    if (existing && !rebuild) return;
    if (existing && rebuild) existing.remove();
    var main = document.querySelector("main") || document.querySelector("#root");
    if (!main) return;
    var card = document.createElement("div");
    card.id = "erp-demo-manual-doc";
    card.className = "card";
    card.style.cssText = "margin:1rem 0;padding:1rem;border:1px dashed rgba(10,10,10,.28);border-radius:8px";
    card.innerHTML =
      "<h3 style='margin-top:0'>" +
      tPair("เอกสาร — อัปโหลดสแกน + กรอกด้วยมือ (สำรอง)", "Documents — scan upload + manual failover") +
      "</h3>" +
      "<p style='color:rgba(10,10,10,.62);font-size:0.85rem;margin-top:0'>" +
      tPair(
        "หลัก: อัปโหลดไฟล์สแกน · สำรอง: หากเครื่องสแกน/OCR ใช้งานไม่ได้ ให้กรอกฟอร์มด้านล่าง",
        "Primary: upload a scan file. Failover: if the scanner/OCR is broken, fill the manual form below."
      ) +
      "</p>" +
      "<div style='padding:0.75rem;margin-bottom:1rem;border:1px solid rgba(10,10,10,.14);border-radius:0;background:rgba(10,10,10,.04)'>" +
      "<div style='font-weight:600;margin-bottom:0.35rem'>" +
      tPair("1) อัปโหลดไฟล์สแกน", "1) Upload file scan") +
      "</div>" +
      "<label>" +
      tPair("ไฟล์สแกน (PNG, JPEG, WebP, PDF)", "Scan file (PNG, JPEG, WebP, PDF)") +
      "</label>" +
      "<input type='file' accept='image/png,image/jpeg,image/webp,application/pdf' data-scan-file />" +
      "<div style='margin-top:0.5rem'><button type='button' class='btn btn-primary' data-scan-upload>" +
      tPair("อัปโหลด & ดึงข้อมูล", "Upload &amp; extract") +
      "</button>" +
      "<span data-scan-status style='margin-left:0.75rem;font-size:0.85rem;color:rgba(10,10,10,.62)'></span></div>" +
      "</div>" +
      "<div style='font-weight:600;margin-bottom:0.35rem'>" +
      tPair("2) กรอกเอกสารด้วยมือ (สำรองเมื่อสแกน/OCR ขัดข้อง)", "2) Manual entry (scanner / OCR failover)") +
      "</div>" +
      "<label>" +
      tPair("ประเภทเอกสาร", "Document type") +
      "</label>" +
      "<select data-f='doc_type'><option value='invoice'>" +
      tPair("ใบแจ้งหนี้ (Invoice)", "Invoice") +
      "</option><option value='tor'>TOR</option><option value='contract'>" +
      tPair("สัญญา (Contract)", "Contract") +
      "</option></select>" +
      "<label>" +
      tPair("ผู้ขาย", "Vendor") +
      "</label><input data-f='vendor' required placeholder='" +
      tPair("ชื่อผู้ขาย", "Vendor name") +
      "' />" +
      "<label>" +
      tPair("เลขที่ใบแจ้งหนี้ / อ้างอิง", "Invoice / ref no.") +
      "</label><input data-f='invoice_number' placeholder='INV-2026-0001' />" +
      "<label>" +
      tPair("ยอดรวม (THB)", "Total (THB)") +
      "</label><input data-f='total' type='number' step='0.01' placeholder='0' />" +
      "<label>" +
      tPair("รายละเอียดรายการ", "Line description") +
      "</label><input data-f='line_desc' placeholder='" +
      tPair("รายการที่จัดซื้อ", "What was purchased") +
      "' />" +
      "<label>" +
      tPair("หมายเหตุ", "Notes") +
      "</label><textarea data-f='notes' rows='2' placeholder='" +
      tPair("หมายเหตุเพิ่มเติม", "Optional notes") +
      "'></textarea>" +
      "<div style='margin-top:0.75rem'><button type='button' class='btn btn-primary' data-manual-save>" +
      tPair("บันทึกข้อมูลเอกสาร", "Save manual entry") +
      "</button>" +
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
        st.textContent = tPair("กรุณาเลือกไฟล์สแกนก่อน", "Choose a scan file first");
        st.style.color = "#b91c1c";
        return;
      }
      var fd = new FormData();
      fd.append("file", file);
      st.textContent = tPair("กำลังอัปโหลดไฟล์สแกน…", "Uploading scan…");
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
            st.textContent = res.d.detail || tPair("อัปโหลดไม่สำเร็จ", "Upload failed");
            st.style.color = "#b91c1c";
            return;
          }
          st.textContent =
            tPair("บันทึกสแกนแล้ว ", "Scan saved ") +
            (res.d.id || "") +
            " (" +
            (res.d.status || "parsed") +
            ")";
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
      st.textContent = tPair("กำลังบันทึก…", "Saving…");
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
            st.textContent = res.d.detail || tPair("บันทึกไม่สำเร็จ", "Save failed");
            st.style.color = "#b91c1c";
            return;
          }
          st.textContent =
            tPair("บันทึกแล้ว ", "Saved ") +
            (res.d.id || "") +
            tPair(" — รีเฟรชประวัติหากต้องการดูรายการล่าสุด", " — refresh history if needed");
          st.style.color = "#15803d";
        })
        .catch(function (err) {
          st.textContent = String(err);
          st.style.color = "#b91c1c";
        });
    });
  }

  function enhanceAddIngredientToDb(rebuild) {
    var existing = document.getElementById("erp-demo-add-ingredient");
    if (existing) existing.remove();
    return;
  }

  function enhancePresentCampaign(rebuild) {
    var path = (location.pathname || "").replace(/\/+$/, "") || "/";
    if (path !== "/marketing") {
      var stalePanel = document.getElementById("erp-demo-present-panel");
      if (stalePanel) stalePanel.remove();
      var staleBtn = document.getElementById("erp-demo-present-tab");
      if (staleBtn) staleBtn.remove();
      document.querySelectorAll("[data-erp-hidden-by-present]").forEach(function (el) {
        el.style.display = el.getAttribute("data-erp-prev-display") || "";
        el.removeAttribute("data-erp-hidden-by-present");
        el.removeAttribute("data-erp-prev-display");
      });
      return;
    }

    var tabs = document.querySelector(".tabs");
    if (!tabs) return;
    var host = tabs.parentElement || document.querySelector("main");
    if (!host) return;

    // Update subtitle to reflect Pre / Present / Post marketing without vertical leg mention.
    var mktSub = host.querySelector("p.hint");
    if (mktSub) {
      var mktSubText = tPair(
        "วางแผน ติดตาม และสรุปผลแคมเปญการตลาด (Pre / Present / Post)",
        "Plan, monitor, and review marketing campaigns (Pre / Present / Post)"
      );
      if (mktSub.textContent !== mktSubText) mktSub.textContent = mktSubText;
    }

    function restoreOtherTabsContent() {
      host.querySelectorAll("[data-erp-hidden-by-present]").forEach(function (el) {
        el.style.display = el.getAttribute("data-erp-prev-display") || "";
        el.removeAttribute("data-erp-hidden-by-present");
        el.removeAttribute("data-erp-prev-display");
      });
    }

    function hideOtherTabsContent(panelEl) {
      var sib = tabs.nextElementSibling;
      while (sib) {
        if (sib !== panelEl) {
          if (!sib.hasAttribute("data-erp-hidden-by-present")) {
            sib.setAttribute("data-erp-prev-display", sib.style.display || "");
            sib.setAttribute("data-erp-hidden-by-present", "1");
          }
          sib.style.display = "none";
        }
        sib = sib.nextElementSibling;
      }
    }

    var btn = document.getElementById("erp-demo-present-tab");
    var panel = document.getElementById("erp-demo-present-panel");

    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = "erp-demo-present-tab";
      btn.className = "tab";
      if (tabs.children.length >= 1) tabs.insertBefore(btn, tabs.children[1] || null);
      else tabs.appendChild(btn);
    }

    if (!panel) {
      panel = document.createElement("div");
      panel.id = "erp-demo-present-panel";
      panel.style.display = "none";
      panel.className = "card";
      panel.style.cssText += ";margin-top:1rem;padding:1rem";
      tabs.insertAdjacentElement("afterend", panel);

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
            var isEn = getLang() === "en";
            var lines = [d.summary || tPair("สถานะแคมเปญสด", "Present campaign pulse")];
            (d.alerts || []).forEach(function (a) {
              lines.push("• " + a);
            });
            var list = (d.live_campaigns || []).slice(0, 5);
            if (list.length) {
              lines.push("");
              lines.push(tPair("แคมเปญที่ตรงกับช่องทางที่เลือก:", "Matching campaigns:"));
            }
            list.forEach(function (c) {
              var ctrPct = (Number(c.ctr || 0) * 100).toFixed(2) + "%";
              var spendFmt = Number(c.spend || 0).toLocaleString("en-US");
              var stText = isEn
                ? c.status || "live"
                : c.status === "paused"
                  ? "พักชั่วคราว"
                  : "กำลังรัน";
              if (isEn) {
                lines.push(
                  "- " +
                    c.name +
                    " | " +
                    c.channel +
                    " | " +
                    stText +
                    " | CTR " +
                    ctrPct +
                    " | Spend " +
                    spendFmt +
                    " THB"
                );
              } else {
                lines.push(
                  "- " +
                    c.name +
                    " | ช่องทาง " +
                    c.channel +
                    " | " +
                    stText +
                    " | CTR " +
                    ctrPct +
                    " | งบใช้ไป " +
                    spendFmt +
                    " บาท"
                );
              }
            });
            out.textContent = lines.join("\n");
          })
          .catch(function (err) {
            out.textContent = String(err);
          });
      });
    }

    // Bind delegated click handler on top-level tabs so switching to ANY other tab
    // cleanly closes Present-campaign, removes its active highlight, and restores tab content.
    if (!tabs.__erpPresentDelegated) {
      tabs.__erpPresentDelegated = true;
      tabs.addEventListener(
        "click",
        function (ev) {
          var clicked = ev.target && ev.target.closest ? ev.target.closest(".tab") : null;
          if (!clicked || !tabs.contains(clicked)) return;
          var p = document.getElementById("erp-demo-present-panel");
          var pb = document.getElementById("erp-demo-present-tab");
          if (!p || !pb) return;

          if (clicked === pb) {
            ev.preventDefault();
            ev.stopPropagation();
            Array.prototype.forEach.call(tabs.querySelectorAll(":scope > .tab"), function (t) {
              t.classList.remove("tab-active");
            });
            pb.classList.add("tab-active");
            hideOtherTabsContent(p);
            p.style.display = "block";
          } else {
            pb.classList.remove("tab-active");
            p.style.display = "none";
            restoreOtherTabsContent();
            // If user returned to the same React tab that was active before clicking Present-campaign,
            // React state didn't change so restore its active class explicitly.
            setTimeout(function () {
              if (!pb.classList.contains("tab-active")) {
                var anyActive = Array.prototype.some.call(
                  tabs.querySelectorAll(":scope > .tab"),
                  function (t) {
                    return t !== pb && t.classList.contains("tab-active");
                  }
                );
                if (!anyActive && clicked && tabs.contains(clicked)) {
                  clicked.classList.add("tab-active");
                }
              }
            }, 0);
          }
        },
        true
      );
    }

    // Keep state consistent across MutationObserver re-renders.
    if (panel.style.display !== "none" && btn.classList.contains("tab-active")) {
      hideOtherTabsContent(panel);
    }

    btn.textContent = tPair("Present-campaign", "Present-campaign");
    if (!panel.querySelector("[data-present-run]")) {
      panel.innerHTML =
        "<h3 data-present-h3 style='margin-top:0'></h3>" +
        "<p data-present-desc style='color:rgba(10,10,10,.62);font-size:0.85rem'></p>" +
        "<label data-present-lbl-ch></label>" +
        "<select data-present-channel>" +
        "<option value='facebook'>facebook</option>" +
        "<option value='line'>line</option>" +
        "<option value='instagram'>instagram</option>" +
        "<option value='tiktok'>tiktok</option>" +
        "<option value='email'>email</option>" +
        "<option value='google'>google</option>" +
        "<option value='all' data-present-opt-all></option>" +
        "</select>" +
        "<label data-present-lbl-note></label><textarea data-present-note rows='2'></textarea>" +
        "<div style='margin-top:0.75rem'><button type='button' class='btn btn-primary' data-present-run></button></div>" +
        "<pre data-present-out style='white-space:pre-wrap;font-family:inherit;margin-top:1rem'></pre>";
    }
    var h3 = panel.querySelector("[data-present-h3]") || panel.querySelector("h3");
    var desc = panel.querySelector("[data-present-desc]");
    var lblCh = panel.querySelector("[data-present-lbl-ch]");
    var optAll = panel.querySelector("[data-present-opt-all]");
    var lblNote = panel.querySelector("[data-present-lbl-note]");
    var noteTa = panel.querySelector("[data-present-note]");
    var runBtn = panel.querySelector("[data-present-run]");
    if (h3) h3.textContent = tPair("Present-campaign (สถานะแคมเปญสด)", "Present-campaign (live pulse)");
    if (desc)
      desc.textContent = tPair(
        "ติดตามสถานะแคมเปญขณะกำลังรัน (ข้อมูลจำลอง)",
        "Live monitoring while a campaign is running (demo data)."
      );
    if (lblCh) lblCh.textContent = tPair("ช่องทาง", "Focus channel");
    if (optAll) optAll.textContent = tPair("ทุกช่องทาง (All)", "All channels");
    if (lblNote) lblNote.textContent = tPair("หมายเหตุ", "Note");
    if (noteTa) noteTa.placeholder = tPair("สัปดาห์นี้ควรจับตาอะไร?", "What should we watch this week?");
    if (runBtn) runBtn.textContent = tPair("รัน Present pulse", "Run present pulse");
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
      var c = activeCountrySummary();
      var acct = c.accounting || {};
      var taxPct = Math.round((acct.tax_rate || 0.07) * 10000) / 100;
      var title = wrap.querySelector("[data-fin-title]");
      var desc = wrap.querySelector("[data-fin-desc]");
      var label = wrap.querySelector("[data-fin-label]");
      if (title)
        title.textContent =
          tPair("ตารางบันทึกบัญชี (Journal / GL)", "Accounting trail (Journal / GL)") +
          " · " +
          (c.flag || "") +
          " " +
          c.code +
          " (" +
          (c.currency || "THB") +
          ")";
      if (desc)
        desc.textContent =
          (acct.standard || "TFRS") +
          " · " +
          (getLang() === "th" ? acct.tax_name_th || acct.tax_name : acct.tax_name || "VAT") +
          " " +
          taxPct +
          "% (" +
          (acct.tax_filing_form || "PP30") +
          ") — " +
          tPair(
            "Invoice/Payment จะ Post เข้าสมุดรายวันอัตโนมัติ (Dr/Cr)",
            "Invoices and payments auto-post to the journal (Dr/Cr)."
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
            var jeLines = (je.lines || [])
              .map(function (ln) {
                var side = Number(ln.debit) ? "Dr " + fmtMoney(ln.debit) : "Cr " + fmtMoney(ln.credit);
                return "  • " + (ln.account || "") + " " + (ln.name || "") + " — " + side;
              })
              .join("\n");
            out.textContent =
              tPair("บันทึกสมุดรายวันสำเร็จ: ", "Journal entry saved: ") +
              (je.id || "") +
              " · " +
              (je.memo || "") +
              (jeLines ? "\n" + jeLines : "");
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
      var c = activeCountrySummary();
      var cur = c.currency || "THB";
      var acct = c.accounting || {};
      var taxName = acct.tax_name || "VAT";
      var taxPct = Math.round((acct.tax_rate || 0.07) * 10000) / 100;
      panel.innerHTML =
        "<div style='display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))'>" +
        "<div style='padding:0.75rem;border:1px dashed rgba(10,10,10,.35);border-radius:8px'>" +
        "<h4 style='margin:0 0 0.5rem'>" +
        tPair("สร้างใบแจ้งหนี้ + ลงบัญชี", "Create invoice + post JE") +
        "</h4>" +
        "<p style='font-size:0.8rem;color:rgba(10,10,10,.62);margin:0 0 0.5rem'>Dr AR / Cr Revenue + " +
        taxName +
        " " +
        taxPct +
        "%</p>" +
        "<label>" +
        tPair("ลูกค้า", "Customer") +
        "</label><input data-ap-cust value='Demo Customer' />" +
        "<label>Subtotal (" +
        cur +
        ")</label><input data-ap-amt type='number' value='10000' step='0.01' />" +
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
            var jeLines = (je.lines || [])
              .map(function (ln) {
                var side = Number(ln.debit) ? "Dr " + fmtMoney(ln.debit) : "Cr " + fmtMoney(ln.credit);
                return "  • " + (ln.account || "") + " " + (ln.name || "") + " — " + side;
              })
              .join("\n");
            out.textContent =
              tPair("ออกใบแจ้งหนี้และลงบัญชีสำเร็จ: ", "Invoice & journal posted: ") +
              (res.d.invoice && res.d.invoice.number) +
              " → " +
              (je.id || "") +
              (jeLines ? "\n" + jeLines : "");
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
            var jeLines = (je.lines || [])
              .map(function (ln) {
                var side = Number(ln.debit) ? "Dr " + fmtMoney(ln.debit) : "Cr " + fmtMoney(ln.credit);
                return "  • " + (ln.account || "") + " " + (ln.name || "") + " — " + side;
              })
              .join("\n");
            out.textContent =
              tPair("รับชำระและลงบัญชีสำเร็จ: ", "Payment & journal posted: ") +
              (res.d.invoice && res.d.invoice.number) +
              " · " +
              ((res.d.receipt && res.d.receipt.number) || "") +
              " → " +
              (je.id || "") +
              (jeLines ? "\n" + jeLines : "");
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
      var c = activeCountrySummary();
      var lab = c.labor || {};
      var ss = lab.social_security || {};
      var title = wrap.querySelector("[data-hr-title]");
      var desc = wrap.querySelector("[data-hr-desc]");
      var label = wrap.querySelector("[data-hr-label]");
      if (title)
        title.textContent =
          "Payroll " +
          (c.flag || "") +
          " " +
          (c.code || "TH") +
          " (" +
          (c.currency || "THB") +
          ") + " +
          tPair("วันลาคงเหลือ", "Leave Balance");
      if (desc)
        desc.textContent =
          (getLang() === "th" ? lab.law_name_th || lab.law_name : lab.law_name || "") +
          " · " +
          (lab.standard_hours_per_week || 48) +
          tPair(" ชม./สัปดาห์ · OT ", "h/wk · OT ") +
          (lab.overtime_multiplier || 1.5) +
          "x · " +
          (getLang() === "th" ? ss.name_th || ss.name_en : ss.name_en || "SS") +
          " → WHT → Net";
      if (label) label.textContent = tPair("มุมมอง HR", "HR view");
      var map = {
        payslip: tPair("สลิปเงินเดือน", "Payslip"),
        balances: tPair("วันลาคงเหลือ", "Leave balance"),
        run: tPair("รันเงินเดือน (" + (c.code || "TH") + ")", "Run payroll (" + (c.code || "TH") + ")"),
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
                var dedLabel =
                  getLang() === "en"
                    ? d.name_en || mapString(d.name || d.code || "", true)
                    : d.name || d.code;
                return (
                  "<tr><td style='padding:0.25rem;color:rgba(10,10,10,.62)'>— " +
                  dedLabel +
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
            var d = res.d || {};
            var cur = d.currency || (activeCountrySummary().currency || "THB");
            out.textContent =
              tPair("คำนวณเงินเดือนสำเร็จ — รอบ ", "Payroll calculated — Period ") +
              (d.period || period) +
              " (" +
              (d.country || "TH") +
              " · " +
              (d.employee_count || 0) +
              tPair(" คน)", " employees)") +
              "\n• Gross: " +
              fmtMoney(d.total_gross) +
              " " +
              cur +
              "\n• " +
              tPair("ประกันสังคม/กองทุน: -", "Statutory SS: -") +
              fmtMoney(d.total_sso_employee) +
              " " +
              cur +
              "\n• " +
              tPair("ภาษีหัก ณ ที่จ่าย: -", "Withholding Tax: -") +
              fmtMoney(d.total_withholding_tax) +
              " " +
              cur +
              "\n• " +
              tPair("หักขาด/สาย: -", "Absent/Late: -") +
              fmtMoney(d.total_attendance_deduction) +
              " " +
              cur +
              "\n• " +
              tPair("ยอดรับสุทธิ (Net): ", "Total Net Pay: ") +
              fmtMoney(d.total_net) +
              " " +
              cur;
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

  var procSelectedBand = "petty";
  var procPettySubtab = "purchases";

  function enhanceProcurementHighValue(rebuild) {
    if (!isProcurementPage()) {
      var stale = document.getElementById("erp-hv-proc");
      if (stale) stale.remove();
      return;
    }
    var main = document.querySelector("main");
    if (!main) return;
    var curLang = getLang();

    // Label the basic SPA PR section below so reviewers know it is for quick system testing
    var basicH2 = Array.from(main.querySelectorAll("header h2")).find(function (el) {
      return !el.closest("#erp-hv-proc");
    });
    if (basicH2) {
      var tag = basicH2.querySelector(".erp-pr-test-tag");
      if (!tag) {
        tag = document.createElement("span");
        tag.className = "erp-pr-test-tag";
        tag.style.cssText =
          "font-size:0.72em;font-weight:500;color:rgba(10,10,10,.55);margin-left:0.5rem;vertical-align:middle";
        basicH2.appendChild(tag);
      }
      tag.textContent = " " + tPair("(เพื่อทดสอบระบบ)", "(For System Testing)");
    }

    var old = document.getElementById("erp-hv-proc");
    if (old && main.contains(old) && (!rebuild || old.getAttribute("data-lang") === curLang)) {
      return;
    }
    if (old) old.remove();

    var host = main.querySelector(".page") || main;
    var box = document.createElement("div");
    box.id = "erp-hv-proc";
    box.setAttribute("data-lang", curLang);
    box.style.cssText =
      "margin:0 0 16px;padding:16px;border:1px solid rgba(10,10,10,.14);border-radius:0;background:#ffffff;color:#0a0a0a;font-family:Manrope,system-ui,sans-serif";
    box.innerHTML =
      "<h2 style='margin:0 0 8px;font-size:1.15rem'>" +
      tPair("จัดซื้อตามช่วงงบประมาณ", "Procurement by budget band") +
      "</h2>" +
      "<p style='margin:0 0 12px;color:rgba(10,10,10,.62);font-size:.9rem'><b style='color:#0a0a0a'>" +
      tPair("สแกนเอกสารเข้าระบบก่อนทุกกรณี", "Scan documents into the system first for all cases") +
      "</b> · " +
      tPair(
        "ใบเสร็จ/ใบกำกับภาษี/เอกสารสำคัญ ส่งตัวจริงให้บัญชีตามหลังเพื่อยื่นภาษี · ≤10k เงินสดยืม · 10k–100k ราคาตลาด+≥3 ราย · &gt;100k บอร์ด/PO/สัญญา",
        "Send original receipts/tax invoices to accounting later for tax filing · ≤10k Petty cash · 10k–100k Market price + ≥3 quotes · &gt;100k Public board / PO / Contract"
      ) +
      "</p>" +
      "<div style='display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px'>" +
      "<button type='button' data-band='petty' class='btn btn-primary'>" +
      tPair("A) ≤10,000 เงินสดยืม", "A) ≤10,000 Petty Cash") +
      "</button>" +
      "<button type='button' data-band='mid' class='btn'>" +
      tPair("B) 10k–100k", "B) 10k–100k (Mid)") +
      "</button>" +
      "<button type='button' data-band='high' class='btn'>" +
      tPair("C) &gt;100k", "C) &gt;100k (High)") +
      "</button>" +
      "<button type='button' data-hv='refresh' class='btn'>" +
      tPair("รีเฟรช", "Refresh") +
      "</button>" +
      "<button type='button' data-hv='sendPhys' class='btn'>" +
      tPair("ส่งตัวจริง → บัญชี", "Send Originals → Accounting") +
      "</button>" +
      "<button type='button' data-hv='recvPhys' class='btn'>" +
      tPair("บัญชีรับตัวจริง", "Accounting Confirm Originals") +
      "</button>" +
      "</div>" +
      "<div id='erp-hv-meta' style='font-size:.8rem;color:#64748b;margin-bottom:8px'></div>" +
      "<div id='erp-hv-next' style='display:none;font-size:.84rem;padding:7px 10px;margin-bottom:10px;background:#f8fafc;border-left:3px solid #0a0a0a;color:#0a0a0a'></div>" +
      "<div id='erp-hv-actions' style='display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px'></div>" +
      "<div id='erp-hv-msg' style='display:none;margin-bottom:10px;padding:7px 10px;font-weight:600;font-size:.86rem'></div>" +
      "<div id='erp-hv-view'></div>" +
      "<details style='margin-top:0.85rem;font-size:0.8rem;color:rgba(10,10,10,.6)'>" +
      "<summary style='cursor:pointer;user-select:none'>" +
      tPair("ดูข้อมูลดิบ (Developer JSON)", "Inspect raw payload (Developer JSON)") +
      "</summary>" +
      "<pre id='erp-hv-out' style='white-space:pre-wrap;background:#f4f4f2;border:1px solid rgba(10,10,10,.14);border-radius:0;padding:10px;max-height:300px;overflow:auto;font-size:.76rem;color:rgba(10,10,10,.62);margin-top:0.4rem'></pre>" +
      "</details>";

    var anchor = host.querySelector("h1, h2, .card, form") || host.firstChild;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor);
    else host.appendChild(box);

    var band = procSelectedBand || "petty";
    var tenderId = null;
    var lastInvoiceId = null;
    var lastSnapshot = null;
    var msg = box.querySelector("#erp-hv-msg");
    var out = box.querySelector("#erp-hv-out");
    var view = box.querySelector("#erp-hv-view");
    var meta = box.querySelector("#erp-hv-meta");
    var nextHint = box.querySelector("#erp-hv-next");
    var actions = box.querySelector("#erp-hv-actions");

    function esc(s) {
      return String(s == null ? "" : s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function locTxt(s) {
      var str = String(s == null ? "" : s);
      return getLang() === "en" ? mapString(str, true) : str;
    }

    function badgeHtml(text, tone) {
      var bg = "#f1f5f9", fg = "#0f172a";
      if (tone === "ok") { bg = "#dcfce7"; fg = "#166534"; }
      else if (tone === "warn") { bg = "#fef3c7"; fg = "#92400e"; }
      else if (tone === "bad") { bg = "#fee2e2"; fg = "#991b1b"; }
      else if (tone === "dark") { bg = "#0a0a0a"; fg = "#f4f4f2"; }
      return (
        "<span style='display:inline-block;padding:2px 8px;font-size:0.75rem;font-weight:600;background:" +
        bg +
        ";color:" +
        fg +
        "'>" +
        esc(text) +
        "</span>"
      );
    }

    function statusBadge(st) {
      var s = String(st || "").toLowerCase();
      var map = {
        pending_clearance: [tPair("รอเคลียร์บัญชี", "Pending Clearance"), "warn"],
        cleared: [tPair("เคลียร์แล้ว", "Cleared"), "ok"],
        balanced: [tPair("สมดุล", "Balanced"), "ok"],
        variance: [tPair("มียอดค้าง/ไม่ตรง", "Variance"), "warn"],
        received: [tPair("รับ PR+TOR", "PR+TOR Received"), ""],
        market_researched: [tPair("เช็กราคาตลาดแล้ว", "Market Researched"), "warn"],
        quoting: [tPair("กำลังขอใบเสนอราคา", "Quoting"), "warn"],
        board_open: [tPair("เปิดบอร์ดสาธารณะ", "Public Board Open"), "warn"],
        evaluated: [tPair("AI ประเมินแล้ว", "AI Evaluated"), "warn"],
        awaiting_manager_award: [tPair("รอผู้จัดการอนุมัติผู้ชนะ", "Awaiting Manager Award"), "warn"],
        award_approved: [tPair("อนุมัติผู้ชนะแล้ว", "Award Approved"), "ok"],
        award_rejected: [tPair("ไม่อนุมัติผู้ชนะ", "Award Rejected"), "bad"],
        awaiting_manager_doc: [tPair("รอผู้จัดการอนุมัติสัญญา", "Awaiting Contract Approval"), "warn"],
        doc_issued: [tPair("ออก PO/สัญญาแล้ว", "PO/Contract Issued"), "ok"],
        doc_rejected: [tPair("ไม่อนุมัติเอกสาร", "Document Rejected"), "bad"],
        contract_pending_approval: [tPair("รออนุมัติสัญญา", "Contract Pending Approval"), "warn"],
        accepted_pending_manager: [tPair("เจ้าหน้าที่ตรวจรับแล้ว รอผู้จัดการ", "Officer Received · Awaiting Manager"), "warn"],
        awaiting_delivery_approval: [tPair("รอผู้จัดการอนุมัติรับของ", "Awaiting Receipt Approval"), "warn"],
        delivery_rejected: [tPair("ปฏิเสธการรับของ", "Delivery Rejected"), "bad"],
        delivered: [tPair("ตรวจรับแล้ว", "Delivered"), "ok"],
        awaiting_invoice: [tPair("รอใบแจ้งหนี้", "Awaiting Invoice"), "warn"],
        invoice_received: [tPair("รับใบแจ้งหนี้แล้ว", "Invoice Received"), "warn"],
        invoice_rejected: [tPair("ปฏิเสธใบแจ้งหนี้", "Invoice Rejected"), "bad"],
        ap_posted: [tPair("ตั้งเจ้าหนี้ (AP) แล้ว", "AP Posted"), "ok"],
        pending_send: [tPair("รอส่งตัวจริง", "Pending Send"), "warn"],
        sent_to_accounting: [tPair("กำลังส่งบัญชี", "In Transit"), "warn"],
        in_transit: [tPair("กำลังส่งบัญชี", "In Transit"), "warn"],
        received_by_accounting: [tPair("บัญชีรับแล้ว", "Received"), "ok"],
        closed: [tPair("ปิดรอบแล้ว", "Closed"), "ok"],
      };
      var hit = map[s] || [s || "-", ""];
      return badgeHtml(hit[0], hit[1]);
    }

    function kpiCard(label, value, sub) {
      return (
        "<div style='border:1px solid rgba(10,10,10,.14);padding:0.65rem 0.8rem;background:#fafaf8'>" +
        "<div style='font-size:0.72rem;color:rgba(10,10,10,.6);text-transform:uppercase;letter-spacing:.04em'>" +
        esc(label) +
        "</div>" +
        "<div style='font-size:1.15rem;font-weight:700;margin:2px 0'>" +
        esc(value) +
        "</div>" +
        (sub ? "<div style='font-size:0.74rem;color:rgba(10,10,10,.58)'>" + esc(sub) + "</div>" : "") +
        "</div>"
      );
    }

    function renderView(snap) {
      lastSnapshot = snap;
      if (!view || !snap) return;
      var stats = snap.mock_stats || {};
      var c = stats.counts || {};
      var petty = snap.petty_cash || {};
      var docs = snap.documents || {};
      var allTenders = snap.all_tenders || [];
      var t = snap.selected_tender;
      var cur = "THB";

      // 1) KPI Summary Strip
      var pendingPur = (petty.purchases || []).filter(function (x) {
        return x.status === "pending_clearance";
      }).length;
      var html =
        "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:0.6rem;margin-bottom:1rem'>" +
        kpiCard(
          tPair("เงินสดยืมคงเหลือ", "Petty Cash Balance"),
          Number(petty.balance_thb || 0).toLocaleString() + " " + cur,
          tPair("วงเงิน ", "Float ") +
            Number(petty.float_thb || 50000).toLocaleString() +
            " · " +
            tPair("รอเคลียร์ ", "Pending ") +
            pendingPur
        ) +
        kpiCard(
          tPair("ผู้ประกอบการ (Vendors)", "Registered Vendors"),
          String(c.vendors || 0),
          tPair("บอร์ดสาธารณะ ", "Public board ") + (snap.board_count || 0)
        ) +
        kpiCard(
          tPair("โครงการจัดซื้อ (Tenders)", "Active Tenders"),
          String(c.tenders || 0),
          tPair("ใบเสนอราคา ", "Bids ") + (c.bids || 0)
        ) +
        kpiCard(
          tPair("เอกสารสแกนแล้ว", "Scanned Docs"),
          String(docs.total_scanned || 0),
          tPair("ใบแจ้งหนี้ผู้ขาย ", "Vendor invoices ") + (snap.vendor_invoices_count || 0)
        ) +
        kpiCard(
          tPair("ตัวจริงรอส่งบัญชี", "Pending Originals"),
          String(docs.pending_physical_send || 0),
          tPair("ระหว่างส่ง ", "In transit ") + (docs.in_transit_to_accounting || 0)
        ) +
        "</div>";

      // 2) Band-specific structured tables
      if (band === "petty") {
        var purchases = petty.purchases || [];
        var clears = petty.clearance_batches || [];
        var recons = petty.month_reconciles || [];
        var pendDocs = docs.pending_physical_items || [];
        var transitDocs = docs.in_transit_items || [];

        html +=
          "<div style='display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.75rem;border-bottom:1px solid rgba(10,10,10,.12);padding-bottom:0.5rem'>" +
          [
            ["purchases", tPair("รายการซื้อเงินสด (" + purchases.length + ")", "Cash Purchases (" + purchases.length + ")")],
            ["clearances", tPair("รอบเคลียร์บัญชี (" + clears.length + ")", "Clearance Batches (" + clears.length + ")")],
            ["reconciles", tPair("กระทบยอดสิ้นเดือน (" + recons.length + ")", "Month Reconciles (" + recons.length + ")")],
            ["originals", tPair("เอกสารตัวจริงส่งบัญชี (" + (pendDocs.length + transitDocs.length) + ")", "Physical Originals (" + (pendDocs.length + transitDocs.length) + ")")],
          ]
            .map(function (item) {
              var on = procPettySubtab === item[0];
              return (
                "<button type='button' data-petty-sub='" +
                item[0] +
                "' style='padding:0.35rem 0.7rem;font-size:0.82rem;cursor:pointer;border:1px solid rgba(10,10,10,.18);background:" +
                (on ? "#0a0a0a" : "#fff") +
                ";color:" +
                (on ? "#f4f4f2" : "#0a0a0a") +
                ";font-weight:600'>" +
                esc(item[1]) +
                "</button>"
              );
            })
            .join("") +
          "</div>";

        if (procPettySubtab === "purchases") {
          html +=
            "<div style='overflow:auto;max-height:340px'><table class='data-table'><thead><tr>" +
            "<th>" + tPair("รหัส", "ID") + "</th>" +
            "<th>" + tPair("รายการ", "Title") + "</th>" +
            "<th>" + tPair("แผนก", "Dept") + "</th>" +
            "<th>" + tPair("ร้านค้า", "Vendor") + "</th>" +
            "<th>" + tPair("ใบเสร็จ", "Receipt") + "</th>" +
            "<th style='text-align:right'>" + tPair("จำนวนเงิน (THB)", "Amount (THB)") + "</th>" +
            "<th>" + tPair("สถานะ", "Status") + "</th>" +
            "</tr></thead><tbody>" +
            purchases
              .slice(0, 20)
              .map(function (r) {
                return (
                  "<tr><td><code>" + esc(r.id) + "</code></td>" +
                  "<td>" + esc(locTxt(r.title)) + "</td>" +
                  "<td>" + esc(r.department || "-") + "</td>" +
                  "<td>" + esc(locTxt(r.vendor_name || "-")) + "</td>" +
                  "<td><code>" + esc(r.receipt_no || "-") + "</code></td>" +
                  "<td style='text-align:right;font-weight:600'>" + fmtMoney(r.amount) + "</td>" +
                  "<td>" + statusBadge(r.status) + "</td></tr>"
                );
              })
              .join("") +
            "</tbody></table></div>";
        } else if (procPettySubtab === "clearances") {
          html +=
            "<div style='overflow:auto;max-height:340px'><table class='data-table'><thead><tr>" +
            "<th>" + tPair("รหัสรอบ", "Batch ID") + "</th>" +
            "<th>" + tPair("อ้างอิงบัญชี", "Accounting Ref") + "</th>" +
            "<th>" + tPair("จำนวนบิล", "Receipts") + "</th>" +
            "<th style='text-align:right'>" + tPair("ยอดรวม (THB)", "Total (THB)") + "</th>" +
            "<th>" + tPair("สถานะ", "Status") + "</th>" +
            "</tr></thead><tbody>" +
            clears
              .slice(0, 20)
              .map(function (r) {
                return (
                  "<tr><td><code>" + esc(r.id) + "</code></td>" +
                  "<td><code>" + esc(r.accounting_ref || "-") + "</code></td>" +
                  "<td>" + ((r.purchase_ids && r.purchase_ids.length) || 0) + "</td>" +
                  "<td style='text-align:right;font-weight:600'>" + fmtMoney(r.amount) + "</td>" +
                  "<td>" + statusBadge(r.status === "sent_to_accounting" ? "cleared" : r.status) + "</td></tr>"
                );
              })
              .join("") +
            "</tbody></table></div>";
        } else if (procPettySubtab === "reconciles") {
          html +=
            "<div style='overflow:auto;max-height:340px'><table class='data-table'><thead><tr>" +
            "<th>" + tPair("เดือน", "Month") + "</th>" +
            "<th style='text-align:right'>" + tPair("วงเงิน", "Float") + "</th>" +
            "<th style='text-align:right'>" + tPair("ใช้ไป", "Spent") + "</th>" +
            "<th style='text-align:right'>" + tPair("คงเหลือ", "Balance") + "</th>" +
            "<th>" + tPair("ค้างเคลียร์", "Pending") + "</th>" +
            "<th>" + tPair("ผลกระทบยอด", "Result") + "</th>" +
            "</tr></thead><tbody>" +
            recons
              .slice(0, 20)
              .map(function (r) {
                return (
                  "<tr><td><b>" + esc(r.month) + "</b></td>" +
                  "<td style='text-align:right'>" + fmtMoney(r.float_thb) + "</td>" +
                  "<td style='text-align:right'>" + fmtMoney(r.spent_thb) + "</td>" +
                  "<td style='text-align:right;font-weight:600'>" + fmtMoney(r.balance_thb) + "</td>" +
                  "<td>" + (r.pending_count || 0) + "</td>" +
                  "<td>" + statusBadge(r.balanced ? "balanced" : "variance") + "</td></tr>"
                );
              })
              .join("") +
            "</tbody></table></div>";
        } else {
          var combined = transitDocs.slice(0, 10).concat(pendDocs.slice(0, 15));
          html +=
            "<div style='overflow:auto;max-height:340px'><table class='data-table'><thead><tr>" +
            "<th>" + tPair("รหัสเอกสาร", "Doc ID") + "</th>" +
            "<th>" + tPair("เคส", "Case") + "</th>" +
            "<th>" + tPair("ประเภท", "Type") + "</th>" +
            "<th>" + tPair("ไฟล์สแกน", "Scanned File") + "</th>" +
            "<th>" + tPair("สถานะตัวจริง", "Original Status") + "</th>" +
            "</tr></thead><tbody>" +
            combined
              .map(function (d) {
                var dtype = getLang() === "en" ? mapString(d.doc_type_th || d.doc_type || "", true) : d.doc_type_th || d.doc_type;
                return (
                  "<tr><td><code>" + esc(d.id) + "</code></td>" +
                  "<td><code>" + esc(d.case_id || "-") + "</code></td>" +
                  "<td>" + esc(dtype) + "</td>" +
                  "<td>" + esc(d.filename || "-") + "</td>" +
                  "<td>" + statusBadge(d.physical_status) + "</td></tr>"
                );
              })
              .join("") +
            "</tbody></table></div>";
        }
      } else {
        // Band B (mid) or Band C (high): Tender Picker + Progress Stepper + Bids Table
        var wantBand = band === "mid" ? "mid_value" : "high_value";
        var bandTenders = allTenders.filter(function (x) {
          return x.threshold === wantBand;
        });

        html +=
          "<div style='display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;margin-bottom:0.85rem;padding:0.65rem 0.75rem;background:#f7f7f5;border:1px solid rgba(10,10,10,.12)'>" +
          "<label style='margin:0;font-weight:600;color:#0a0a0a;white-space:nowrap'>" +
          tPair("เลือกโครงการตรวจสอบ:", "Inspect Tender:") +
          "</label>" +
          "<select id='erp-hv-tender-pick' style='margin:0;flex:1;min-width:260px;max-width:520px'>" +
          bandTenders
            .slice(0, 40)
            .map(function (item) {
              var selAttr = t && item.id === t.id ? " selected" : "";
              return (
                "<option value='" +
                esc(item.id) +
                "'" +
                selAttr +
                ">" +
                esc(item.id) +
                " · " +
                esc(locTxt(item.title)) +
                " (" +
                Number(item.budget || 0).toLocaleString() +
                " THB · " +
                esc(item.status) +
                ")</option>"
              );
            })
            .join("") +
          "</select></div>";

        if (t) {
          var stages = [
            ["received", tPair("1. PR+TOR", "1. PR+TOR")],
            ["quoting", tPair("2. ขอราคา ≥3 ราย", "2. Quotes ≥3")],
            ["board_open", tPair("3. บอร์ดสาธารณะ", "3. Public Board")],
            ["evaluated", tPair("4. AI ประเมิน", "4. AI Evaluate")],
            ["award_approved", tPair("5. อนุมัติผู้ชนะ", "5. Award")],
            ["doc_issued", tPair("6. PO/สัญญา", "6. PO/Contract")],
            ["delivered", tPair("7. ตรวจรับ", "7. Delivery")],
            ["ap_posted", tPair("8. ตั้งเจ้าหนี้ AP", "8. AP Posted")],
          ];
          var orderMap = {
            received: 0,
            market_researched: 0,
            quoting: 1,
            board_open: 2,
            evaluated: 3,
            awaiting_manager_award: 3,
            award_approved: 4,
            awaiting_manager_doc: 5,
            doc_issued: 5,
            contract_pending_approval: 5,
            accepted_pending_manager: 6,
            awaiting_delivery_approval: 6,
            delivered: 6,
            awaiting_invoice: 6,
            invoice_received: 6,
            ap_posted: 7,
          };
          var curStep = orderMap[t.status] != null ? orderMap[t.status] : 0;

          html +=
            "<div style='border:1px solid rgba(10,10,10,.14);padding:0.85rem;margin-bottom:0.85rem;background:#fff'>" +
            "<div style='display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;flex-wrap:wrap;margin-bottom:0.6rem'>" +
            "<div><div style='font-size:0.75rem;color:rgba(10,10,10,.55)'><code>" +
            esc(t.id) +
            "</code> · PR <code>" +
            esc(t.pr_id || "-") +
            "</code> · " +
            esc(t.department || "-") +
            "</div><div style='font-size:1rem;font-weight:700'>" +
            esc(locTxt(t.title)) +
            "</div></div>" +
            "<div style='text-align:right'><div style='font-size:1.05rem;font-weight:700'>" +
            fmtMoney(t.budget) +
            " " +
            esc(t.currency || "THB") +
            "</div>" +
            statusBadge(t.status) +
            "</div></div>";

          // Progress stepper
          html +=
            "<div style='display:flex;flex-wrap:wrap;gap:4px;margin-bottom:0.75rem'>" +
            stages
              .map(function (st, idx) {
                var done = idx <= curStep;
                return (
                  "<span style='padding:3px 8px;font-size:0.74rem;font-weight:600;border:1px solid " +
                  (done ? "#0a0a0a" : "rgba(10,10,10,.16)") +
                  ";background:" +
                  (done ? "#0a0a0a" : "#fff") +
                  ";color:" +
                  (done ? "#f4f4f2" : "rgba(10,10,10,.55)") +
                  "'>" +
                  (done ? "✓ " : "") +
                  esc(st[1]) +
                  "</span>"
                );
              })
              .join("") +
            "</div>";

          // Key details strip (Market research / AI Award / PO / Delivery)
          var details = [];
          if (t.market_research && t.market_research.market_median) {
            details.push(
              tPair("ราคากลางออนไลน์: ", "Market Median: ") +
                "<b>" +
                fmtMoney(t.market_research.market_median) +
                " THB</b> (" +
                fmtMoney(t.market_research.market_min) +
                " – " +
                fmtMoney(t.market_research.market_max) +
                ")"
            );
          }
          var aiWinName = t.ai_award && (t.ai_award.winner_vendor_name || t.ai_award.recommended_vendor_name);
          var aiWinAmt = t.ai_award && (t.ai_award.winner_amount != null ? t.ai_award.winner_amount : t.ai_award.recommended_amount);
          if (aiWinName) {
            details.push(
              tPair("AI แนะนำผู้ชนะ: ", "AI Recommended Winner: ") +
                "<b>" +
                esc(aiWinName) +
                "</b> (" +
                fmtMoney(aiWinAmt) +
                " THB)"
            );
          }
          if (t.document && t.document.number) {
            details.push(
              tPair("เอกสารที่ออก: ", "Issued Doc: ") +
                "<code>" +
                esc((t.document.type || "").toUpperCase() + " " + t.document.number) +
                "</code> (" +
                fmtMoney(t.document.amount) +
                " THB)"
            );
          }
          if (t.delivery && t.delivery.received_at) {
            details.push(
              tPair("ตรวจรับแล้ว: ", "Delivered: ") +
                (t.delivery.qty || 0) +
                " · " +
                (t.delivery.manager_approved
                  ? tPair("ผู้จัดการอนุมัติแล้ว (ตัดเข้าสต็อกแล้ว)", "Manager Approved (Stock Posted)")
                  : tPair("รอผู้จัดการอนุมัติ", "Awaiting Manager Approval"))
            );
          }
          if (details.length) {
            html +=
              "<div style='font-size:0.82rem;line-height:1.55;background:#f7f7f5;padding:0.55rem 0.75rem;margin-bottom:0.75rem'>" +
              details.join("<br/>") +
              "</div>";
          }

          // Bids comparison table
          var bids = t.bids || [];
          var recBidId = t.ai_award && (t.ai_award.winner_bid_id || t.ai_award.recommended_bid_id);
          html +=
            "<h4 style='margin:0 0 0.4rem;font-size:0.88rem'>" +
            tPair("ตารางเปรียบเทียบใบเสนอราคา (" + bids.length + " ราย)", "Bid Comparison (" + bids.length + " quotes)") +
            "</h4>" +
            "<div style='overflow:auto'><table class='data-table'><thead><tr>" +
            "<th>" + tPair("ผู้เสนอราคา", "Vendor") + "</th>" +
            "<th>" + tPair("ช่องทาง", "Channel") + "</th>" +
            "<th style='text-align:right'>" + tPair("ราคาเสนอ (THB)", "Quoted Price (THB)") + "</th>" +
            "<th>" + tPair("ผลตรวจ TOR", "TOR Fit") + "</th>" +
            "<th>" + tPair("หมายเหตุ", "Notes") + "</th>" +
            "</tr></thead><tbody>" +
            bids
              .map(function (b) {
                var isWin = recBidId && b.id === recBidId;
                return (
                  "<tr" +
                  (isWin ? " style='background:#f0fdf4'" : "") +
                  "><td><b>" +
                  esc(locTxt(b.vendor_name || b.vendor_id)) +
                  "</b>" +
                  (isWin ? " " + badgeHtml(tPair("★ AI แนะนำ", "★ AI Winner"), "ok") : "") +
                  "</td><td>" +
                  esc(b.channel || "-") +
                  "</td><td style='text-align:right;font-weight:700'>" +
                  fmtMoney(b.amount) +
                  "</td><td>" +
                  (b.tor_compliant
                    ? badgeHtml(tPair("✓ ผ่าน TOR", "✓ TOR Pass"), "ok")
                    : badgeHtml(tPair("✕ ไม่ครบ TOR", "✕ Fail TOR"), "bad")) +
                  "</td><td>" +
                  esc(locTxt(b.notes || "-")) +
                  "</td></tr>"
                );
              })
              .join("") +
            "</tbody></table></div></div>";
        }

        // Pending physical originals preview table below
        var pDocs = (docs.in_transit_items || []).slice(0, 3).concat((docs.pending_physical_items || []).slice(0, 5));
        if (pDocs.length) {
          html +=
            "<div style='border:1px solid rgba(10,10,10,.12);padding:0.75rem;background:#fafaf8'>" +
            "<h4 style='margin:0 0 0.4rem;font-size:0.86rem'>" +
            tPair("เอกสารภาษีรอส่งตัวจริงให้บัญชี (ตัวอย่างล่าสุด)", "Tax Originals Pending Delivery to Accounting (Latest)") +
            "</h4>" +
            "<div style='overflow:auto'><table class='data-table'><thead><tr>" +
            "<th>" + tPair("เคส", "Case") + "</th>" +
            "<th>" + tPair("ประเภท", "Doc Type") + "</th>" +
            "<th>" + tPair("ไฟล์สแกน", "File") + "</th>" +
            "<th>" + tPair("สถานะ", "Status") + "</th>" +
            "</tr></thead><tbody>" +
            pDocs
              .map(function (d) {
                var dtype = getLang() === "en" ? mapString(d.doc_type_th || d.doc_type || "", true) : d.doc_type_th || d.doc_type;
                return (
                  "<tr><td><code>" + esc(d.case_id || "-") + "</code></td>" +
                  "<td>" + esc(dtype) + "</td>" +
                  "<td>" + esc(d.filename || "-") + "</td>" +
                  "<td>" + statusBadge(d.physical_status) + "</td></tr>"
                );
              })
              .join("") +
            "</tbody></table></div></div>";
        }
      }

      view.innerHTML = html;

      // Bind sub-tabs (Band A) and tender selector (Band B/C)
      view.querySelectorAll("[data-petty-sub]").forEach(function (sb) {
        sb.addEventListener("click", function () {
          procPettySubtab = sb.getAttribute("data-petty-sub") || "purchases";
          renderView(lastSnapshot);
        });
      });
      var sel = view.querySelector("#erp-hv-tender-pick");
      if (sel) {
        sel.addEventListener("change", function () {
          tenderId = sel.value;
          var chosen = allTenders.find(function (x) {
            return x.id === tenderId;
          });
          if (chosen && lastSnapshot) {
            lastSnapshot.selected_tender = chosen;
            renderView(lastSnapshot);
            syncActionStates(lastSnapshot);
            show(lastSnapshot);
          }
        });
      }
    }

    function show(obj) {
      out.textContent = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
    }

    function formatProcError(err) {
      var raw = String((err && err.message) || err || "").trim();
      if (raw.indexOf("scan_required:") === 0) {
        var missing = raw.slice("scan_required:".length);
        return tPair(
          "ต้องสแกนเอกสารก่อน: " + missing + " (กดปุ่ม 0) สแกนเอกสาร)",
          "Required document scan missing: " + mapString(missing, true) + " (click 0) Scan first)"
        );
      }
      var dict = {
        document_missing: tPair(
          "ยังไม่ได้ออก PO/สัญญา — กรุณากด '5) ออก PO/สัญญา' ก่อน",
          "No PO/Contract issued yet — click '5) Issue PO / Contract' first."
        ),
        document_not_ready: tPair(
          "เอกสาร PO/สัญญายังไม่พร้อมตรวจรับ — กรุณาออกและอนุมัติเอกสารก่อน",
          "PO/Contract is not ready for receiving — issue and approve the document first."
        ),
        delivery_missing: tPair(
          "ยังไม่มีการบันทึกตรวจรับ — กรุณากด '6) เจ้าหน้าที่ตรวจรับ' ก่อน",
          "No delivery recorded yet — click '6) Officer Receive Goods' first."
        ),
        delivery_not_approved: tPair(
          "ยังไม่ได้อนุมัติตรวจรับสินค้า — กรุณากด '6) เจ้าหน้าที่ตรวจรับ' และ '6) ผู้จัดการอนุมัติรับ' ก่อน",
          "Delivery not approved yet — complete '6) Officer Receive Goods' and '6) Manager Approve Receipt' first."
        ),
        evaluate_first: tPair(
          "ยังไม่ได้ประเมินใบเสนอราคา — กรุณากด '4) AI พิจารณา' ก่อน",
          "Bids not evaluated yet — click '4) AI Evaluate' first."
        ),
        manager_award_required: tPair(
          "ผู้จัดการยังไม่อนุมัติผู้ชนะ — กรุณากด '4) ผู้จัดการอนุมัติผู้ชนะ' ก่อน",
          "Manager has not approved the winner yet — click '4) Manager Approve Winner' first."
        ),
        market_research_required: tPair(
          "งบกลางต้องเช็กราคากลางออนไลน์ก่อน — กรุณากด '2) ค้นหาราคาตลาดออนไลน์'",
          "Mid-budget tenders require online price research — click '2) Online Market Price Research' first."
        ),
        need_at_least_3_quotes: tPair(
          "ต้องมีใบเสนอราคาอย่างน้อย 3 ราย — กรุณากด 'เสนอราคา (บอร์ด)' เพิ่มให้ครบ 3 รายก่อน",
          "At least 3 quotes are required — click 'Submit Bid (Board)' until ≥3 quotes are recorded."
        ),
        bidding_closed: tPair(
          "ปิดรับใบเสนอราคาแล้ว (โครงการผ่านขั้นเสนอราคาไปแล้ว)",
          "Bidding is closed — this tender has already moved past the quoting stage."
        ),
        no_pending_receipts: tPair(
          "ไม่มีบิลเงินสดยืมที่รอเคลียร์ในขณะนี้",
          "There are no pending petty cash receipts to clear right now."
        ),
        insufficient_petty_cash_balance: tPair(
          "ยอดเงินสดยืมคงเหลือไม่พอ — กรุณาส่งเคลียร์และกด 'เติมเงินสดยืม → 50,000' ก่อน",
          "Insufficient petty cash balance — submit clearance and click 'Refill Petty Float → 50,000' first."
        ),
        amount_exceeds_10000_use_mid_or_high_flow: tPair(
          "ยอดเกิน 10,000 บาท — กรุณาใช้แท็บ B) 10k–100k หรือ C) >100k",
          "Amount exceeds 10,000 THB — use Band B (10k–100k) or Band C (>100k)."
        ),
        amount_mismatch: tPair(
          "ยอดใบแจ้งหนี้ไม่ตรงกับยอดที่อนุมัติ (คลาดเคลื่อนเกิน 1%)",
          "Vendor invoice amount does not match the awarded amount (>1% variance)."
        ),
        invoice_not_found: tPair(
          "ไม่พบใบแจ้งหนี้ของโครงการนี้ — กรุณากด '8) สแกนใบแจ้งหนี้/ใบกำกับ' ก่อน",
          "No vendor invoice found for this tender — click '8) Scan Vendor Invoice / Tax Inv' first."
        ),
        no_compliant_bid: tPair(
          "ไม่มีใบเสนอราคาที่ผ่านเกณฑ์ TOR",
          "No TOR-compliant bids available to award."
        ),
        nothing_to_receive: tPair(
          "ไม่มีเอกสารตัวจริงที่อยู่ระหว่างจัดส่งให้บัญชี",
          "No physical original documents are currently in transit to accounting."
        ),
        tender_not_found: tPair("ไม่พบโครงการที่เลือก", "Selected tender not found."),
        vendor_not_found: tPair("ไม่พบข้อมูลผู้ขาย", "Vendor not found."),
        vendors_required: tPair("กรุณาลงทะเบียนผู้ขายก่อน", "Please register at least one vendor first."),
      };
      return dict[raw] || raw;
    }

    function setMsg(t, isError) {
      if (!t) {
        msg.style.display = "none";
        msg.textContent = "";
        return;
      }
      msg.style.display = "block";
      if (isError) {
        msg.style.color = "#b42318";
        msg.style.background = "#fef2f2";
        msg.style.borderLeft = "3px solid #dc2626";
      } else {
        msg.style.color = "#15803d";
        msg.style.background = "#f0fdf4";
        msg.style.borderLeft = "3px solid #16a34a";
      }
      msg.textContent = t;
    }

    function findTenderPendingInvoice(snap, tid) {
      var invs = (snap && snap.vendor_invoices) || [];
      return invs.find(function (inv) {
        return inv.tender_id === tid && inv.status === "pending_procurement_check";
      });
    }

    function setBtnState(btn, enabled, primary, tip, doneMark) {
      if (!btn) return;
      if (!btn.getAttribute("data-orig-label")) {
        btn.setAttribute("data-orig-label", btn.textContent);
      }
      var baseLbl = btn.getAttribute("data-orig-label");
      btn.textContent = (doneMark ? "✓ " : "") + baseLbl;
      btn.disabled = !enabled;
      btn.title = tip || "";
      btn.className = primary && enabled ? "btn btn-primary" : "btn";
      btn.style.opacity = enabled ? "1" : "0.42";
      btn.style.cursor = enabled ? "pointer" : "not-allowed";
    }

    function syncActionStates(snap) {
      if (!snap) return;
      var docs = snap.documents || {};
      var petty = snap.petty_cash || {};
      var t = snap.selected_tender;

      // Top bar physical original buttons
      setBtnState(
        box.querySelector("[data-hv='sendPhys']"),
        (docs.pending_physical_send || 0) > 0,
        false,
        (docs.pending_physical_send || 0) > 0
          ? tPair("ส่งเอกสารตัวจริงให้บัญชี", "Send physical original to accounting")
          : tPair("ไม่มีเอกสารรอส่งตัวจริง", "No originals pending delivery"),
        false
      );
      setBtnState(
        box.querySelector("[data-hv='recvPhys']"),
        (docs.in_transit_to_accounting || 0) > 0,
        (docs.in_transit_to_accounting || 0) > 0,
        (docs.in_transit_to_accounting || 0) > 0
          ? tPair("ยืนยันบัญชีรับเอกสารตัวจริงแล้ว", "Confirm accounting received physical original")
          : tPair("กด 'ส่งตัวจริง → บัญชี' ก่อน", "Click 'Send Originals → Accounting' first"),
        false
      );

      if (band === "petty") {
        var pendCount = Number(petty.pending_clearance_count || 0);
        var bal = Number(petty.balance_thb || 0);
        var flt = Number(petty.float_thb || 50000);
        setBtnState(actions.querySelector("[data-hv='scanPetty']"), true, false, "", false);
        setBtnState(actions.querySelector("[data-hv='pettyBuy']"), bal > 0, pendCount === 0, bal <= 0 ? tPair("วงเงินหมด — เคลียร์และเติมเงินก่อน", "Float depleted — clear and refill first") : "", false);
        setBtnState(
          actions.querySelector("[data-hv='pettyClear']"),
          pendCount > 0,
          pendCount > 0,
          pendCount > 0 ? "" : tPair("ไม่มีบิลรอเคลียร์ในขณะนี้", "No pending receipts to clear"),
          pendCount === 0
        );
        setBtnState(actions.querySelector("[data-hv='pettyRecon']"), true, pendCount === 0 && bal < flt, "", false);
        setBtnState(
          actions.querySelector("[data-hv='pettyRefill']"),
          bal < flt,
          pendCount === 0 && bal < flt,
          bal >= flt ? tPair("เงินสดยืมเต็มวงเงินแล้ว", "Petty float is already full") : "",
          bal >= flt
        );
        if (nextHint) {
          nextHint.style.display = "block";
          nextHint.innerHTML =
            "<b>" +
            tPair("ขั้นตอนถัดไป: ", "Next step: ") +
            "</b>" +
            (pendCount > 0
              ? tPair(
                  "มีบิลรอเคลียร์ " + pendCount + " รายการ — กด <b>3) ส่งบิลเคลียร์บัญชี</b> หรือบันทึกซื้อเพิ่ม",
                  pendCount + " receipt(s) pending clearance — click <b>3) Submit Clearance to Accounting</b> or record a new purchase."
                )
              : bal < flt
                ? tPair(
                    "เคลียร์บิลครบแล้ว — กด <b>4) กระทบยอดสิ้นเดือน</b> และ <b>เติมเงินสดยืม → 50,000</b>",
                    "All receipts cleared — click <b>4) Month-End Reconcile</b> and <b>Refill Petty Float → 50,000</b>."
                  )
                : tPair(
                    "วงเงินสดยืมพร้อมใช้งาน 50,000 THB — กด <b>1–2) PR+TOR ซื้อเงินสด</b> เพื่อเริ่มรายการใหม่",
                    "Petty cash float ready (50,000 THB) — click <b>1–2) PR + TOR Cash Purchase</b> to start a new entry."
                  ));
        }
        return;
      }

      // Band B (mid) & Band C (high) state machine
      if (!t) {
        if (nextHint) nextHint.style.display = "none";
        return;
      }
      var st = String(t.status || "received");
      var bidsCount = (t.bids || []).length;
      var hasMarket = !!(t.market_research && t.market_research.market_median);
      var hasAward = !!(t.ai_award && (t.ai_award.winner_bid_id || t.ai_award.recommended_bid_id));
      var awardOk = !!t.manager_award_approved;
      var doc = t.document || null;
      var isContractPending = !!(doc && doc.type === "contract" && doc.status === "awaiting_manager");
      var docReady = !!(doc && doc.status === "issued");
      var del = t.delivery || null;
      var delOk = !!(del && del.manager_approved);
      var pendInv = findTenderPendingInvoice(snap, t.id);
      var apDone = st === "ap_posted";
      var canBid = st === "received" || st === "market_researched" || st === "quoting" || st === "board_open";
      var isMid = band === "mid";

      setBtnState(actions.querySelector("[data-hv='scanTender']"), true, false, "", true);
      setBtnState(actions.querySelector("[data-hv='register']"), true, false, "", false);
      setBtnState(actions.querySelector("[data-hv='prMid']"), true, false, "", false);
      setBtnState(actions.querySelector("[data-hv='pr']"), true, false, "", false);

      if (isMid) {
        setBtnState(
          actions.querySelector("[data-hv='market']"),
          !awardOk,
          !hasMarket && canBid,
          awardOk ? tPair("อนุมัติผู้ชนะไปแล้ว", "Winner already approved") : "",
          hasMarket
        );
      }

      setBtnState(
        actions.querySelector("[data-hv='invite']"),
        canBid,
        canBid && (!isMid || hasMarket) && (t.invitees || []).length < 3,
        canBid ? "" : tPair("ปิดรับใบเสนอราคาแล้ว", "Bidding already closed"),
        (t.invitees || []).length >= 3
      );
      setBtnState(
        actions.querySelector("[data-hv='publish']"),
        canBid,
        canBid && !isMid && !(t.board && t.board.published),
        canBid ? "" : tPair("ปิดรับใบเสนอราคาแล้ว", "Bidding already closed"),
        !!(t.board && t.board.published)
      );
      setBtnState(
        actions.querySelector("[data-hv='bid']"),
        canBid,
        canBid && bidsCount < 3 && (t.invitees || []).length >= 3,
        canBid ? tPair("เพิ่มใบเสนอราคาจากผู้ขายรายถัดไป", "Add next vendor quote") : tPair("ปิดรับใบเสนอราคาแล้ว", "Bidding closed"),
        bidsCount >= 3
      );

      var canEval = canBid && bidsCount >= 3 && (!isMid || hasMarket);
      var evalTip = !canBid
        ? tPair("ประเมินผู้ชนะเรียบร้อยแล้ว", "Already evaluated")
        : isMid && !hasMarket
          ? tPair("กรุณากด '2) ค้นหาราคาตลาดออนไลน์' ก่อน", "Run '2) Online Market Price Research' first")
          : bidsCount < 3
            ? tPair("ต้องมีใบเสนอราคาอย่างน้อย 3 ราย (ตอนนี้มี " + bidsCount + ")", "Need ≥3 bids first (currently " + bidsCount + ")")
            : "";
      setBtnState(actions.querySelector("[data-hv='evaluate']"), canEval, canEval, evalTip, hasAward);

      var canAward = hasAward && !awardOk;
      setBtnState(
        actions.querySelector("[data-hv='award']"),
        canAward,
        canAward,
        awardOk ? tPair("อนุมัติผู้ชนะแล้ว", "Winner already approved") : tPair("ต้องกด '4) AI พิจารณา' ก่อน", "Run '4) AI Evaluate' first"),
        awardOk
      );

      var canIssue = awardOk && !doc;
      setBtnState(
        actions.querySelector("[data-hv='issue']"),
        canIssue,
        canIssue,
        doc ? tPair("ออกเอกสารแล้ว (" + doc.number + ")", "Document already issued (" + doc.number + ")") : tPair("ต้องให้ผู้จัดการอนุมัติผู้ชนะก่อน", "Approve winning bid first"),
        !!doc
      );

      var docBtn = actions.querySelector("[data-hv='doc']");
      if (docBtn) {
        setBtnState(
          docBtn,
          isContractPending,
          isContractPending,
          doc && doc.type === "po"
            ? tPair("มูลค่า < 1 ล้านบาท ออกเป็น PO อัตโนมัติ ไม่ต้องอนุมัติสัญญา", "Under 1M THB — auto-issued as PO (contract approval only for ≥1M)")
            : !doc
              ? tPair("ต้องกด '5) ออก PO/สัญญา' ก่อน", "Issue PO / Contract first")
              : tPair("สัญญาอนุมัติแล้ว", "Contract already approved"),
          !!(doc && doc.type === "contract" && doc.status === "issued")
        );
      }

      var canRecv = docReady && !del;
      setBtnState(
        actions.querySelector("[data-hv='recv']"),
        canRecv,
        canRecv,
        del ? tPair("ตรวจรับแล้ว", "Delivery already recorded") : tPair("ต้องออกเอกสาร PO/สัญญาให้เสร็จก่อน", "Issue PO / Contract first"),
        !!del
      );

      var canRecvOk = !!(del && !delOk);
      setBtnState(
        actions.querySelector("[data-hv='recvOk']"),
        canRecvOk,
        canRecvOk,
        delOk ? tPair("ผู้จัดการอนุมัติรับแล้ว", "Receipt already approved") : tPair("ต้องกด '6) เจ้าหน้าที่ตรวจรับ' ก่อน", "Click '6) Officer Receive Goods' first"),
        delOk
      );

      var canVinv = delOk && !pendInv && !apDone;
      setBtnState(
        actions.querySelector("[data-hv='vinv']"),
        canVinv,
        canVinv,
        apDone
          ? tPair("ตั้งเจ้าหนี้ (AP) ครบแล้ว", "Already posted to AP")
          : pendInv
            ? tPair("รับใบแจ้งหนี้แล้ว (" + pendInv.number + ") — กดส่งบัญชีต่อได้เลย", "Invoice recorded (" + pendInv.number + ") — proceed to Verify & Post to AP")
            : tPair("ต้องผ่านขั้น '6) ผู้จัดการอนุมัติรับ' ก่อน", "Complete '6) Manager Approve Receipt' first"),
        !!(pendInv || apDone)
      );

      var canAp = delOk && !!pendInv && !apDone;
      setBtnState(
        actions.querySelector("[data-hv='ap']"),
        canAp,
        canAp,
        apDone
          ? tPair("ตั้งเจ้าหนี้ (AP) เสร็จสิ้นแล้ว", "Already posted to AP")
          : tPair("ต้องกด '8) สแกนใบแจ้งหนี้/ใบกำกับ' ของโครงการนี้ก่อน", "Scan vendor invoice for this tender first"),
        apDone
      );

      if (nextHint) {
        nextHint.style.display = "block";
        var guide = "";
        if (apDone) guide = tPair("โครงการนี้ครบทุกขั้นตอนแล้ว (ตั้งเจ้าหนี้ AP เรียบร้อย) — เลือกโครงการอื่นจาก dropdown หรือสร้าง PR+TOR ใหม่", "This tender is complete (AP Posted) — pick another tender from the dropdown or create a new PR + TOR.");
        else if (canAp) guide = tPair("กด <b>8) ตรวจแล้วส่งบัญชี (AP)</b> เพื่อตั้งเจ้าหนี้ใบแจ้งหนี้ " + pendInv.number, "Click <b>8) Verify & Post to AP</b> for invoice " + pendInv.number + ".");
        else if (canVinv) guide = tPair("ตรวจรับของครบแล้ว — กด <b>8) สแกนใบแจ้งหนี้/ใบกำกับ</b>", "Delivery approved — click <b>8) Scan Vendor Invoice / Tax Inv</b>.");
        else if (canRecvOk) guide = tPair("เจ้าหน้าที่รับของแล้ว — กด <b>6) ผู้จัดการอนุมัติรับ</b> เพื่อตัดสต็อกและแจ้งบัญชี", "Officer received goods — click <b>6) Manager Approve Receipt</b> to post stock & notify accounting.");
        else if (canRecv) guide = tPair("ออกเอกสาร " + doc.number + " แล้ว — กด <b>6) เจ้าหน้าที่ตรวจรับ</b>", "Document " + doc.number + " issued — click <b>6) Officer Receive Goods</b>.");
        else if (isContractPending) guide = tPair("สัญญา ≥1 ล้านบาท รออนุมัติ — กด <b>5) อนุมัติสัญญา (≥1ล.)</b>", "Contract (≥1M) awaiting approval — click <b>5) Approve Contract (≥1M)</b>.");
        else if (canIssue) guide = tPair("ผู้จัดการอนุมัติผู้ชนะแล้ว — กด <b>5) ออก PO/สัญญา</b>", "Winner approved — click <b>5) Issue PO / Contract</b>.");
        else if (canAward) guide = tPair("AI ประเมินแล้ว — กด <b>4) ผู้จัดการอนุมัติผู้ชนะ</b>", "AI evaluated — click <b>4) Manager Approve Winner</b>.");
        else if (canEval) guide = tPair("ใบเสนอราคาครบ " + bidsCount + " รายแล้ว — กด <b>4) AI พิจารณา</b>", bidsCount + " quotes ready — click <b>4) AI Evaluate</b>.");
        else if (isMid && !hasMarket) guide = tPair("งบกลาง — กด <b>2) ค้นหาราคาตลาดออนไลน์</b> เพื่อหาราคากลางก่อน", "Mid-budget — click <b>2) Online Market Price Research</b> first.");
        else if (bidsCount < 3) guide = tPair("ใบเสนอราคายังไม่ครบ 3 ราย (" + bidsCount + "/3) — กด <b>เชิญเสนอราคา</b> และ <b>เสนอราคา (บอร์ด)</b> ให้ครบ 3 ราย", "Quotes " + bidsCount + "/3 — click <b>Invite Quotes</b> and <b>Submit Bid (Board)</b> until 3 quotes are recorded.");
        nextHint.innerHTML = "<b>" + tPair("ขั้นตอนถัดไป (" + t.id + "): ", "Next step (" + t.id + "): ") + "</b>" + guide;
      }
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
          "<button type='button' data-hv='scanPetty' class='btn btn-primary'>" +
          tPair("0) สแกน PR+TOR+ใบเสร็จ", "0) Scan PR + TOR + Receipt") +
          "</button>" +
          "<button type='button' data-hv='pettyBuy' class='btn btn-primary'>" +
          tPair("1–2) PR+TOR ซื้อเงินสด", "1–2) PR + TOR Cash Purchase") +
          "</button>" +
          "<button type='button' data-hv='pettyClear' class='btn btn-primary'>" +
          tPair("3) ส่งบิลเคลียร์บัญชี", "3) Submit Clearance to Accounting") +
          "</button>" +
          "<button type='button' data-hv='pettyRecon' class='btn'>" +
          tPair("4) กระทบยอดสิ้นเดือน", "4) Month-End Reconcile") +
          "</button>" +
          "<button type='button' data-hv='pettyRefill' class='btn'>" +
          tPair("เติมเงินสดยืม → 50,000", "Refill Petty Float → 50,000") +
          "</button>";
      } else if (band === "mid") {
        html =
          "<button type='button' data-hv='scanTender' class='btn btn-primary'>" +
          tPair("0) สแกน PR+TOR", "0) Scan PR + TOR") +
          "</button>" +
          "<button type='button' data-hv='prMid' class='btn'>" +
          tPair("1) สร้าง PR+TOR (งบกลาง)", "1) Create PR + TOR (Mid)") +
          "</button>" +
          "<button type='button' data-hv='market' class='btn btn-primary'>" +
          tPair("2) ค้นหาราคาตลาดออนไลน์", "2) Online Market Price Research") +
          "</button>" +
          "<button type='button' data-hv='invite' class='btn btn-primary'>" +
          tPair("3) เชิญ ≥3 ราย", "3) Invite ≥3 Vendors") +
          "</button>" +
          "<button type='button' data-hv='publish' class='btn'>" +
          tPair("3) เปิด bidding สาธารณะ (ถ้ามีเวลา)", "3) Open Public Bidding (Optional)") +
          "</button>" +
          "<button type='button' data-hv='bid' class='btn'>" +
          tPair("เสนอราคา (บอร์ด)", "Submit Bid (Board)") +
          "</button>" +
          "<button type='button' data-hv='evaluate' class='btn btn-primary'>" +
          tPair("4) AI พิจารณา", "4) AI Evaluate") +
          "</button>" +
          "<button type='button' data-hv='award' class='btn btn-primary'>" +
          tPair("ผู้จัดการอนุมัติ", "Manager Approve") +
          "</button>" +
          "<button type='button' data-hv='issue' class='btn btn-primary'>" +
          tPair("ออก PO", "Issue PO") +
          "</button>" +
          "<button type='button' data-hv='recv' class='btn'>" +
          tPair("ตรวจรับ", "Accept Delivery") +
          "</button>" +
          "<button type='button' data-hv='recvOk' class='btn'>" +
          tPair("ผู้จัดการอนุมัติรับ", "Manager Approve Receipt") +
          "</button>" +
          "<button type='button' data-hv='vinv' class='btn'>" +
          tPair("สแกนใบแจ้งหนี้/ใบกำกับ", "Scan Vendor Invoice / Tax Inv") +
          "</button>" +
          "<button type='button' data-hv='ap' class='btn'>" +
          tPair("ส่งบัญชี", "Post to Accounting (AP)") +
          "</button>";
      } else {
        html =
          "<button type='button' data-hv='scanTender' class='btn btn-primary'>" +
          tPair("0) สแกน PR+TOR", "0) Scan PR + TOR") +
          "</button>" +
          "<button type='button' data-hv='register' class='btn'>" +
          tPair("0) ลงทะเบียนผู้ขาย", "0) Register Vendor") +
          "</button>" +
          "<button type='button' data-hv='pr' class='btn'>" +
          tPair("1) สร้าง PR + TOR", "1) Create PR + TOR") +
          "</button>" +
          "<button type='button' data-hv='invite' class='btn'>" +
          tPair("2) เชิญเสนอราคา", "2) Invite Quotes") +
          "</button>" +
          "<button type='button' data-hv='publish' class='btn'>" +
          tPair("3) ประกาศบอร์ด", "3) Publish to Board") +
          "</button>" +
          "<button type='button' data-hv='bid' class='btn'>" +
          tPair("เสนอราคา (บอร์ด)", "Submit Bid (Board)") +
          "</button>" +
          "<button type='button' data-hv='evaluate' class='btn btn-primary'>" +
          tPair("4) AI พิจารณา", "4) AI Evaluate") +
          "</button>" +
          "<button type='button' data-hv='award' class='btn btn-primary'>" +
          tPair("4) ผู้จัดการอนุมัติผู้ชนะ", "4) Manager Approve Winner") +
          "</button>" +
          "<button type='button' data-hv='issue' class='btn btn-primary'>" +
          tPair("5) ออก PO/สัญญา", "5) Issue PO / Contract") +
          "</button>" +
          "<button type='button' data-hv='doc' class='btn'>" +
          tPair("5) อนุมัติสัญญา (≥1ล.)", "5) Approve Contract (≥1M)") +
          "</button>" +
          "<button type='button' data-hv='recv' class='btn'>" +
          tPair("6) เจ้าหน้าที่ตรวจรับ", "6) Officer Receive Goods") +
          "</button>" +
          "<button type='button' data-hv='recvOk' class='btn btn-primary'>" +
          tPair("6) ผู้จัดการอนุมัติรับ", "6) Manager Approve Receipt") +
          "</button>" +
          "<button type='button' data-hv='vinv' class='btn'>" +
          tPair("8) สแกนใบแจ้งหนี้/ใบกำกับ", "8) Scan Vendor Invoice / Tax Inv") +
          "</button>" +
          "<button type='button' data-hv='ap' class='btn btn-primary'>" +
          tPair("8) ตรวจแล้วส่งบัญชี", "8) Verify & Post to AP") +
          "</button>";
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
        var policyText =
          getLang() === "en"
            ? m.scan_policy_en || "Scan-first policy for all cases"
            : m.scan_policy_th || "สแกนก่อนทุกกรณี";
        meta.style.lineHeight = "1.45";
        meta.style.wordBreak = "break-word";
        meta.textContent =
          policyText +
          " · " +
          tPair("ช่วงงบ: ", "Band: ") +
          (band === "petty"
            ? tPair("A) เงินสดยืม ≤10k", "A) Petty Cash ≤10k")
            : band === "mid"
              ? tPair("B) งบกลาง 10k–100k", "B) Mid 10k–100k")
              : tPair("C) งบสูง >100k", "C) High >100k")) +
          (tenderId ? " · Tender: " + tenderId : "");
        var snap = {
          band: band,
          mock_stats: stats,
          selected_tender: t,
          all_tenders: tenders,
          petty_cash: petty,
          documents: {
            total_scanned: docs.total_scanned,
            counts_by_type: docs.counts_by_type,
            pending_physical_send: docs.pending_physical_send,
            in_transit_to_accounting: docs.in_transit_to_accounting,
            pending_physical_items: (docs.pending_physical_items || []).slice(0, 20),
            in_transit_items: (docs.in_transit_items || []).slice(0, 15),
          },
          board_count: (arr[2].items || []).length,
          accounting_alerts_count: (arr[3].items || []).length,
          vendor_invoices_count: (arr[4].items || []).length,
          vendor_invoices: arr[4].items || [],
        };
        renderView(snap);
        syncActionStates(snap);
        show({
          band: snap.band,
          mock_stats: snap.mock_stats,
          selected_tender: snap.selected_tender,
          petty_cash_balance: petty.balance_thb,
          documents_summary: {
            total_scanned: docs.total_scanned,
            pending_physical_send: docs.pending_physical_send,
            in_transit_to_accounting: docs.in_transit_to_accounting,
          },
        });
        var pendingForTender = t ? findTenderPendingInvoice(snap, t.id) : null;
        lastInvoiceId = pendingForTender ? pendingForTender.id : null;
      });
    }

    function openProcModal(opts) {
      var prev = document.getElementById("erp-proc-modal");
      if (prev) prev.remove();
      var ov = document.createElement("div");
      ov.id = "erp-proc-modal";
      ov.style.cssText =
        "position:fixed;inset:0;z-index:2147483642;background:rgba(10,10,10,.48);display:flex;align-items:center;justify-content:center;padding:1rem;overflow:auto;font-family:Manrope,system-ui,sans-serif;color:#0a0a0a";
      ov.innerHTML =
        "<div role='dialog' aria-modal='true' style='width:100%;max-width:520px;background:#ffffff;border:1px solid rgba(10,10,10,.22);padding:1.35rem 1.45rem;max-height:92vh;overflow:auto;box-shadow:0 18px 48px rgba(0,0,0,.18)'>" +
        "<div style='display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;margin-bottom:0.65rem'>" +
        "<div><h3 style='margin:0;font-size:1.08rem;font-family:Syne,system-ui,sans-serif'>" +
        esc(opts.title || "") +
        "</h3>" +
        (opts.subtitle
          ? "<p style='margin:0.25rem 0 0;font-size:0.82rem;color:rgba(10,10,10,.62)'>" +
            esc(opts.subtitle) +
            "</p>"
          : "") +
        "</div>" +
        "<button type='button' data-pm-close aria-label='Close' style='border:1px solid rgba(10,10,10,.18);background:#fff;color:#0a0a0a;padding:0.2rem 0.55rem;cursor:pointer;font-size:0.88rem'>✕</button>" +
        "</div>" +
        "<form data-pm-form novalidate>" +
        opts.bodyHtml +
        "<div data-pm-err style='color:#b42318;font-size:0.82rem;margin:0.55rem 0 0;min-height:1.1em'></div>" +
        "<div style='display:flex;justify-content:flex-end;gap:0.5rem;margin-top:0.85rem;padding-top:0.75rem;border-top:1px solid rgba(10,10,10,.12)'>" +
        "<button type='button' data-pm-cancel class='btn'>" +
        tPair("ยกเลิก", "Cancel") +
        "</button>" +
        "<button type='submit' data-pm-submit class='btn btn-primary'>" +
        esc(opts.submitLabel || tPair("บันทึก", "Submit")) +
        "</button>" +
        "</div></form></div>";
      document.body.appendChild(ov);

      function closeModal() {
        document.removeEventListener("keydown", onKey);
        ov.remove();
      }
      function onKey(e) {
        if (e.key === "Escape") closeModal();
      }
      document.addEventListener("keydown", onKey);
      ov.querySelector("[data-pm-close]").addEventListener("click", closeModal);
      ov.querySelector("[data-pm-cancel]").addEventListener("click", closeModal);
      ov.addEventListener("click", function (e) {
        if (e.target === ov) closeModal();
      });

      var form = ov.querySelector("[data-pm-form]");
      var errEl = ov.querySelector("[data-pm-err]");
      var subBtn = ov.querySelector("[data-pm-submit]");
      var firstInp = form.querySelector("input:not([type='checkbox']):not([type='file']), select, textarea");
      if (firstInp) setTimeout(function () { try { firstInp.focus(); } catch (e) {} }, 20);

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        errEl.textContent = "";
        subBtn.disabled = true;
        var origLabel = subBtn.textContent;
        subBtn.textContent = tPair("กำลังบันทึก…", "Saving…");
        Promise.resolve()
          .then(function () {
            return opts.onSubmit(form, errEl);
          })
          .then(function (ok) {
            if (ok === false) {
              subBtn.disabled = false;
              subBtn.textContent = origLabel;
              return;
            }
            closeModal();
          })
          .catch(function (err) {
            subBtn.disabled = false;
            subBtn.textContent = origLabel;
            errEl.textContent = (err && err.message) || String(err);
          });
      });
    }

    renderActions();

    box.addEventListener("click", function (ev) {
      var bandBtn = ev.target.closest("[data-band]");
      if (bandBtn) {
        band = bandBtn.getAttribute("data-band");
        procSelectedBand = band;
        tenderId = null;
        renderActions();
        setMsg(tPair("สลับแท็บ: ", "Switched tab: ") + band);
        refresh().catch(function (e) {
          setMsg(tPair("ผิดพลาด: ", "Error: ") + (e.message || e));
        });
        return;
      }
      var btn = ev.target.closest("[data-hv]");
      if (!btn || btn.disabled) return;
      var act = btn.getAttribute("data-hv");

      // Modal-backed actions (no native browser prompt!)
      if (act === "scanPetty" || act === "scanTender") {
        var isPettyScan = act === "scanPetty";
        if (!isPettyScan && !tenderId) {
          setMsg(tPair("ยังไม่มีโครงการที่เลือก", "No tender selected"));
          return;
        }
        var pettyList = (lastSnapshot && lastSnapshot.petty_cash && lastSnapshot.petty_cash.purchases) || [];
        var defCase = isPettyScan ? (pettyList[0] && pettyList[0].id) || "petty-101" : tenderId;
        var caseOpts = isPettyScan
          ? "<datalist id='erp-pm-cases'>" +
            pettyList.slice(0, 20).map(function (x) {
              return "<option value='" + esc(x.id) + "'>" + esc(x.id + " — " + locTxt(x.title)) + "</option>";
            }).join("") +
            "</datalist>"
          : "";
        var docBoxes = isPettyScan
          ? [
              ["pr", tPair("ใบขอซื้อ (PR)", "Purchase Request (PR)"), true],
              ["tor", tPair("TOR / สเปก", "TOR / Specification"), true],
              ["receipt", tPair("ใบเสร็จรับเงิน (ส่งตัวจริงภายหลัง)", "Receipt (send original later)"), true],
              ["tax_invoice", tPair("ใบกำกับภาษี (ถ้ามี)", "Tax Invoice (optional)"), false],
            ]
          : [
              ["pr", tPair("ใบขอซื้อ (PR)", "Purchase Request (PR)"), true],
              ["tor", tPair("TOR / ขอบเขตงาน", "TOR / Specification"), true],
              ["quote", tPair("ใบเสนอราคา (Quotation)", "Vendor Quotation"), false],
              ["tax_invoice", tPair("ใบกำกับภาษี", "Tax Invoice"), false],
            ];
        openProcModal({
          title: isPettyScan
            ? tPair("สแกนเอกสารเงินสดยืม (PR + TOR + ใบเสร็จ)", "Scan Petty Cash Documents (PR + TOR + Receipt)")
            : tPair("สแกนเอกสารโครงการจัดซื้อ (PR + TOR)", "Scan Tender Documents (PR + TOR)"),
          subtitle: tPair(
            "สแกนเอกสารเข้าระบบก่อนทุกกรณี — ตัวจริงใบเสร็จ/ใบกำกับภาษีส่งให้บัญชีตามหลังเพื่อยื่นภาษี",
            "Scan documents into the system first — send original receipts/tax invoices to accounting later for tax filing."
          ),
          submitLabel: tPair("สแกนและบันทึกเข้าระบบ", "Scan & Save to System"),
          bodyHtml:
            "<div style='display:grid;gap:0.65rem'>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            (isPettyScan ? tPair("รหัสรายการเงินสดยืม (Case ID)", "Petty Cash Case ID") : tPair("รหัสโครงการ (Tender ID)", "Tender ID")) +
            "</label><input name='case_id' value='" +
            esc(defCase) +
            "'" +
            (isPettyScan ? " list='erp-pm-cases'" : " readonly style='background:#f7f7f5'") +
            " required />" +
            caseOpts +
            "</div>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("ประเภทเอกสารที่จะสแกนเข้าระบบ", "Document Types to Scan") +
            "</label><div style='display:grid;gap:0.35rem;padding:0.55rem 0.65rem;background:#fafaf8;border:1px solid rgba(10,10,10,.12)'>" +
            docBoxes
              .map(function (b) {
                return (
                  "<label style='display:flex;align-items:center;gap:0.45rem;font-size:0.83rem;margin:0;cursor:pointer'>" +
                  "<input type='checkbox' name='doc_type' value='" +
                  b[0] +
                  "'" +
                  (b[2] ? " checked" : "") +
                  " style='width:auto;margin:0' />" +
                  "<span>" +
                  esc(b[1]) +
                  "</span></label>"
                );
              })
              .join("") +
            "</div></div>" +
            "<div style='display:grid;grid-template-columns:1fr 1fr;gap:0.65rem'>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("แหล่งที่มาการสแกน", "Scan Source") +
            "</label><select name='source'>" +
            "<option value='upload'>" + tPair("อัปโหลด / เครื่องสแกน", "Upload / Scanner") + "</option>" +
            "<option value='camera'>" + tPair("ถ่ายภาพจากมือถือ", "Mobile Camera") + "</option>" +
            "<option value='email'>" + tPair("ไฟล์ PDF จากอีเมล", "Email PDF") + "</option>" +
            "</select></div>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("แนบไฟล์สแกน (ไม่บังคับ)", "Attach Scan File (optional)") +
            "</label><input type='file' name='scan_file' accept='image/*,application/pdf' style='font-size:0.8rem' /></div>" +
            "</div></div>",
          onSubmit: function (form, errEl) {
            var cid = (form.querySelector("[name='case_id']").value || "").trim();
            if (!cid) {
              errEl.textContent = tPair("กรุณาระบุรหัสรายการ", "Please enter a case ID");
              return false;
            }
            var types = Array.from(form.querySelectorAll("input[name='doc_type']:checked")).map(function (x) {
              return x.value;
            });
            if (!types.length) {
              errEl.textContent = tPair("กรุณาเลือกเอกสารอย่างน้อย 1 ประเภท", "Please select at least 1 document type");
              return false;
            }
            var src = form.querySelector("[name='source']").value || "upload";
            var fileInp = form.querySelector("[name='scan_file']");
            var pickedName = fileInp && fileInp.files && fileInp.files[0] ? fileInp.files[0].name : "";
            return Promise.all(
              types.map(function (dt) {
                return j("/api/procurement/documents/scan", {
                  method: "POST",
                  body: {
                    case_kind: isPettyScan ? "petty" : "tender",
                    case_id: cid,
                    doc_type: dt,
                    filename: pickedName ? dt.toUpperCase() + "-" + pickedName : dt.toUpperCase() + "-" + cid + ".pdf",
                    source: src,
                  },
                });
              })
            ).then(function () {
              setMsg(
                tPair("สแกนเอกสาร (" + types.join(", ").toUpperCase() + ") ของ ", "Scanned (" + types.join(", ").toUpperCase() + ") for ") +
                  cid +
                  tPair(" เข้าระบบแล้ว", " into system")
              );
              return refresh();
            });
          },
        });
        return;
      }

      if (act === "pettyBuy") {
        var rcDefault = "RC-" + Date.now().toString().slice(-6);
        openProcModal({
          title: tPair("บันทึกซื้อเงินสดยืม (PR + TOR ≤ 10,000 บาท)", "Record Petty Cash Purchase (PR + TOR ≤ 10,000 THB)"),
          subtitle: tPair(
            "ระบบจะแนบเอกสารสแกน PR + TOR + ใบเสร็จให้อัตโนมัติ และหักยอดเงินสดยืมคงเหลือทันที",
            "Automatically attaches PR + TOR + Receipt scans and deducts from the petty cash balance."
          ),
          submitLabel: tPair("บันทึกซื้อเงินสด", "Record Cash Purchase"),
          bodyHtml:
            "<div style='display:grid;gap:0.65rem'>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("เรื่อง PR + TOR", "PR + TOR Title") +
            "</label><input name='title' value='" +
            esc(tPair("ซื้อวัสดุสิ้นเปลืองด่วน", "Urgent office consumables")) +
            "' required /></div>" +
            "<div style='display:grid;grid-template-columns:1fr 1fr;gap:0.65rem'>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("จำนวนเงิน (THB, ไม่เกิน 10,000)", "Amount (THB, max 10,000)") +
            "</label><input type='number' name='amount' value='4500' min='1' max='10000' step='1' required /></div>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("แผนกผู้เบิก", "Department") +
            "</label><select name='department'>" +
            ["Admin", "Operations", "IT", "Finance", "Warehouse", "Marketing", "HR"]
              .map(function (d) { return "<option value='" + d + "'>" + d + "</option>"; })
              .join("") +
            "</select></div></div>" +
            "<div style='display:grid;grid-template-columns:1fr 1fr;gap:0.65rem'>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("ชื่อร้านค้า / ผู้ขาย", "Vendor / Shop Name") +
            "</label><input name='vendor_name' value='" +
            esc(tPair("ร้านค้าเงินสด", "Cash Vendor")) +
            "' required /></div>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("เลขที่ใบเสร็จ", "Receipt No.") +
            "</label><input name='receipt_no' value='" +
            esc(rcDefault) +
            "' required /></div></div>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("สรุป TOR / รายละเอียดสเปก", "TOR / Specification Summary") +
            "</label><textarea name='tor_summary' rows='2' placeholder='" +
            esc(tPair("เช่น วัสดุสำนักงานมาตรฐาน พร้อมใบเสร็จรับเงิน", "e.g. Standard office supplies with official receipt")) +
            "'></textarea></div></div>",
          onSubmit: function (form, errEl) {
            var title = (form.querySelector("[name='title']").value || "").trim();
            var amt = Number(form.querySelector("[name='amount']").value || 0);
            var dept = form.querySelector("[name='department']").value || "Admin";
            var ven = (form.querySelector("[name='vendor_name']").value || "").trim() || tPair("ร้านค้าเงินสด", "Cash Vendor");
            var rc = (form.querySelector("[name='receipt_no']").value || "").trim() || rcDefault;
            var tor = (form.querySelector("[name='tor_summary']").value || "").trim() || (title + tPair(" ตาม TOR หน่วยงาน", " per department TOR"));
            if (!title) {
              errEl.textContent = tPair("กรุณาระบุชื่อรายการ", "Please enter a title");
              return false;
            }
            if (!(amt > 0 && amt <= 10000)) {
              errEl.textContent = tPair("จำนวนเงินสดยืมต้องอยู่ระหว่าง 1 – 10,000 บาท", "Petty cash amount must be between 1 and 10,000 THB");
              return false;
            }
            return j("/api/procurement/petty-cash/purchase", {
              method: "POST",
              body: {
                title: title,
                tor_summary: tor,
                amount: amt,
                department: dept,
                vendor_name: ven,
                receipt_no: rc,
              },
            }).then(function (d) {
              setMsg(
                tPair("ซื้อเงินสดแล้ว ", "Petty cash purchased ") +
                  d.id +
                  " / " +
                  Number(d.amount || 0).toLocaleString() +
                  tPair(" THB — คงเหลือรอเคลียร์", " THB — pending clearance")
              );
              return refresh();
            });
          },
        });
        return;
      }

      if (act === "prMid" || act === "pr") {
        var isMid = act === "prMid";
        openProcModal({
          title: isMid
            ? tPair("สร้างใบขอซื้อ PR + TOR (งบกลาง 10k–100k)", "Create PR + TOR (Mid Budget 10k–100k)")
            : tPair("สร้างใบขอซื้อ PR + TOR (งบสูง >100,000)", "Create PR + TOR (High Value >100,000)"),
          subtitle: isMid
            ? tPair("สร้าง PR พร้อมเปิดโครงการ Tender อัตโนมัติสำหรับค้นหาราคาตลาดและเชิญ ≥3 ราย", "Creates PR and opens a tender for online market research and ≥3 quotes.")
            : tPair("สร้าง PR พร้อมเปิดโครงการ Tender อัตโนมัติสำหรับประกาศบอร์ดสาธารณะและ AI พิจารณา", "Creates PR and opens a tender for public board bidding and AI evaluation."),
          submitLabel: tPair("สร้าง PR & เปิดโครงการ", "Create PR & Tender"),
          bodyHtml:
            "<div style='display:grid;gap:0.65rem'>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("ชื่อโครงการ / เรื่อง PR + TOR", "PR + TOR Subject") +
            "</label><input name='subject' value='" +
            esc(
              isMid
                ? tPair("จัดซื้อวัสดุช่วงงบกลาง", "Mid-budget supplies procurement")
                : tPair("จัดซื้ออุปกรณ์คลัง (งบสูง)", "Warehouse equipment procurement (High)")
            ) +
            "' required /></div>" +
            "<div style='display:grid;grid-template-columns:1fr 1fr;gap:0.65rem'>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            (isMid ? tPair("งบประมาณ (10,001–100,000 THB)", "Budget (10,001–100,000 THB)") : tPair("งบประมาณ (>100,000 THB)", "Budget (>100,000 THB)")) +
            "</label><input type='number' name='budget' value='" +
            (isMid ? "45000" : "250000") +
            "' min='" +
            (isMid ? "10001" : "100001") +
            "' " +
            (isMid ? "max='100000' " : "") +
            "step='1' required /></div>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("จำนวน (Qty)", "Quantity") +
            "</label><input type='number' name='qty' value='" +
            (isMid ? "20" : "100") +
            "' min='1' required /></div></div>" +
            "<div style='display:grid;grid-template-columns:1fr 1fr;gap:0.65rem'>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("ประเภทการจัดซื้อ", "Procurement Kind") +
            "</label><select name='kind'><option value='goods'>" +
            tPair("สินค้า / วัสดุ (Goods)", "Goods") +
            "</option><option value='services'>" +
            tPair("บริการ / จ้างเหมา (Services)", "Services") +
            "</option></select></div>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("แผนก", "Department") +
            "</label><select name='department'>" +
            ["Operations", "Admin", "IT", "Finance", "Warehouse", "Marketing"]
              .map(function (d) { return "<option value='" + d + "'>" + d + "</option>"; })
              .join("") +
            "</select></div></div>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("ข้อกำหนด TOR (ทีละบรรทัด)", "TOR Requirements (one per line)") +
            "</label><textarea name='tor_text' rows='3'>" +
            esc(
              isMid
                ? tPair("คุณภาพมาตรฐาน\nส่งมอบภายใน 7 วัน", "Standard quality\nDelivery within 7 days")
                : tPair("รับประกัน 12 เดือน\nส่งมอบภายใน 14 วัน\nมีเอกสารรับรองคุณภาพ", "12-month warranty\n14-day delivery\nQuality certification required")
            ) +
            "</textarea></div></div>",
          onSubmit: function (form, errEl) {
            var subj = (form.querySelector("[name='subject']").value || "").trim();
            var bdg = Number(form.querySelector("[name='budget']").value || 0);
            var qty = Number(form.querySelector("[name='qty']").value || 1);
            var kind = form.querySelector("[name='kind']").value || "goods";
            var dept = form.querySelector("[name='department']").value || "Operations";
            var torTxt = (form.querySelector("[name='tor_text']").value || "").trim();
            if (!subj) {
              errEl.textContent = tPair("กรุณาระบุชื่อโครงการ", "Please enter a subject");
              return false;
            }
            if (isMid && (bdg <= 10000 || bdg > 100000)) {
              errEl.textContent = tPair("งบกลางต้องอยู่ระหว่าง 10,001 – 100,000 บาท", "Mid budget must be between 10,001 and 100,000 THB");
              return false;
            }
            if (!isMid && bdg <= 100000) {
              errEl.textContent = tPair("งบสูงต้องมากกว่า 100,000 บาท", "High budget must exceed 100,000 THB");
              return false;
            }
            return j("/api/procurement/pr", {
              method: "POST",
              body: {
                subject: subj,
                budget: bdg,
                qty: qty,
                kind: kind,
                create_tender: true,
                tor_summary: subj + tPair(" ตามสเปกหน่วยงาน", " per department spec"),
                tor_text: torTxt || subj,
                department: dept,
              },
            }).then(function (d) {
              if (d.tender_id) tenderId = d.tender_id;
              setMsg(
                tPair("สร้าง PR ", "Created PR ") +
                  d.id +
                  (d.tender_id ? " + tender " + d.tender_id : "")
              );
              return refresh();
            });
          },
        });
        return;
      }

      if (act === "register") {
        openProcModal({
          title: tPair("ลงทะเบียนผู้ประกอบการใหม่ (Vendor Registry)", "Register New Vendor"),
          subtitle: tPair(
            "เพิ่มผู้ขายเข้าสู่ทะเบียนกลางเพื่อรับเชิญเสนอราคาและเข้าร่วมบอร์ดประมูล",
            "Add a vendor to the central registry for quote invitations and public tenders."
          ),
          submitLabel: tPair("ลงทะเบียนผู้ขาย", "Register Vendor"),
          bodyHtml:
            "<div style='display:grid;gap:0.65rem'>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("ชื่อบริษัท / ผู้ประกอบการ", "Vendor / Company Name") +
            "</label><input name='name' value='Demo Vendor Co., Ltd.' required /></div>" +
            "<div style='display:grid;grid-template-columns:1fr 1fr;gap:0.65rem'>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("เลขประจำตัวผู้เสียภาษี (Tax ID)", "Tax ID") +
            "</label><input name='tax_id' value='0105559999999' required /></div>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("อีเมลติดต่อ", "Contact Email") +
            "</label><input type='email' name='email' value='sales@demo-vendor.local' required /></div></div>" +
            "<div><label style='display:block;font-size:0.82rem;font-weight:600;margin-bottom:4px'>" +
            tPair("หมวดสินค้า / บริการ", "Category") +
            "</label><select name='category'>" +
            "<option value='goods'>" + tPair("สินค้า / วัสดุ (Goods)", "Goods") + "</option>" +
            "<option value='services'>" + tPair("บริการ / จ้างเหมา (Services)", "Services") + "</option>" +
            "<option value='both'>" + tPair("ทั้งสินค้าและบริการ", "Goods & Services") + "</option>" +
            "</select></div></div>",
          onSubmit: function (form, errEl) {
            var vname = (form.querySelector("[name='name']").value || "").trim();
            var tid = (form.querySelector("[name='tax_id']").value || "").trim();
            var vem = (form.querySelector("[name='email']").value || "").trim();
            var cat = form.querySelector("[name='category']").value || "goods";
            if (!vname) {
              errEl.textContent = tPair("กรุณาระบุชื่อผู้ประกอบการ", "Please enter vendor name");
              return false;
            }
            var cats = cat === "both" ? ["goods", "services"] : [cat];
            return j("/api/procurement/vendors", {
              method: "POST",
              body: { name: vname, tax_id: tid, email: vem, categories: cats },
            }).then(function (d) {
              setMsg(tPair("ลงทะเบียนผู้ขายแล้ว: ", "Registered vendor: ") + vname + " (" + d.id + ")");
              return refresh();
            });
          },
        });
        return;
      }

      setMsg(tPair("กำลังทำ: ", "Running: ") + act + "…");
      var p = Promise.resolve();
      if (act === "refresh")
        p = refresh().then(function () {
          setMsg(tPair("อัปเดตแล้ว", "Refreshed"));
        });
      else if (act === "sendPhys") {
        p = j("/api/procurement/documents").then(function (docs) {
          var pending = docs.pending_physical_items || [];
          if (!pending.length)
            throw new Error(tPair("ไม่มีเอกสารรอส่งตัวจริง", "No documents pending physical delivery"));
          return j(
            "/api/procurement/documents/" + encodeURIComponent(pending[0].id) + "/send-original",
            {
              method: "POST",
              body: {
                note: tPair(
                  "ส่งตัวจริงตามหลังเพื่อยื่นภาษี",
                  "Original sent later for tax filing"
                ),
              },
            }
          ).then(function (d) {
            setMsg(
              tPair("ส่งตัวจริง ", "Sent original ") +
                (getLang() === "en" ? mapString(d.doc_type_th || d.doc_type, true) : d.doc_type_th) +
                " (" +
                d.filename +
                tPair(") ให้บัญชีแล้ว", ") to accounting")
            );
            return refresh();
          });
        });
      } else if (act === "recvPhys") {
        p = j("/api/procurement/documents").then(function (docs) {
          var transit = docs.in_transit_items || [];
          if (!transit.length)
            throw new Error(tPair("ไม่มีเอกสารระหว่างส่ง", "No documents in transit"));
          return j(
            "/api/procurement/documents/" +
              encodeURIComponent(transit[0].id) +
              "/receive-original",
            { method: "POST", body: { received_by: "accounting" } }
          ).then(function (d) {
            setMsg(
              tPair("บัญชีรับตัวจริง ", "Accounting received original ") +
                (getLang() === "en" ? mapString(d.doc_type_th || d.doc_type, true) : d.doc_type_th) +
                tPair(" แล้ว", "")
            );
            return refresh();
          });
        });
      } else if (act === "pettyClear") {
        p = j("/api/procurement/petty-cash/clearance", {
          method: "POST",
          body: {},
        }).then(function (d) {
          setMsg(
            tPair("ส่งบัญชีเคลียร์ยอดยืม ", "Submitted clearance to accounting: ") +
              d.amount +
              " THB (" +
              d.accounting_ref +
              ")"
          );
          return refresh();
        });
      } else if (act === "pettyRecon") {
        p = j("/api/procurement/petty-cash/reconcile", {
          method: "POST",
          body: { month: new Date().toISOString().slice(0, 7) },
        }).then(function (d) {
          setMsg(
            (d.balanced
              ? tPair("กระทบยอดครบ: ", "Reconciled: ")
              : tPair("ยอดคลาดเคลื่อน: ", "Variance detected: ")) +
              (getLang() === "en"
                ? d.balanced
                  ? "Month-end petty cash reconciled"
                  : "Pending clearance or variance — check receipts"
                : d.note_th) +
              " (" +
              tPair("ใช้ไป ", "spent ") +
              d.spent_thb +
              " THB)"
          );
          return refresh();
        });
      } else if (act === "pettyRefill") {
        p = j("/api/procurement/petty-cash/refill", {
          method: "POST",
          body: { float_thb: 50000 },
        }).then(function (d) {
          setMsg(
            tPair("เติมเงินสดยืมแล้ว คงเหลือ ", "Petty cash refilled — balance ") +
              d.after_thb +
              " THB"
          );
          return refresh();
        });
      } else if (act === "market") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/market-research", {
          method: "POST",
          body: {},
        }).then(function (d) {
          setMsg(
            tPair("ราคากลางออนไลน์ ", "Online market median ") +
              Number(d.market_median || 0).toLocaleString() +
              " THB (min " +
              d.market_min +
              " / max " +
              d.market_max +
              ")"
          );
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
            setMsg(tPair("เชิญผู้ขายอย่างน้อย 3 รายแล้ว", "Invited ≥3 registered vendors"));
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
          setMsg(tPair("ประกาศบนบอร์ดสาธารณะแล้ว", "Published on public tender board"));
          return refresh();
        });
      } else if (act === "bid") {
        p = j("/api/procurement/vendors")
          .then(function (v) {
            var list = v.items || [];
            var curT = lastSnapshot && lastSnapshot.selected_tender;
            var existingVens = {};
            ((curT && curT.bids) || []).forEach(function (b) {
              existingVens[b.vendor_id] = true;
            });
            var inviteSet = (curT && curT.invitees) || [];
            var ven =
              list.find(function (x) {
                return inviteSet.indexOf(x.id) >= 0 && !existingVens[x.id];
              }) ||
              list.find(function (x) {
                return !existingVens[x.id];
              }) ||
              list[0];
            if (!ven) throw new Error("vendor_not_found");
            var idx = ((curT && curT.bids) || []).length;
            var baseBudget = Number((curT && curT.budget) || (band === "mid" ? 45000 : 250000));
            var factors = [0.94, 0.88, 0.91, 0.86, 0.96];
            var quoted = Math.round(baseBudget * factors[idx % factors.length]);
            return j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/bids", {
              method: "POST",
              body: {
                vendor_id: ven.id,
                amount: quoted,
                tor_compliant: true,
                channel: "board",
                notes: tPair("เสนอผ่านบอร์ดสาธารณะ", "Submitted via public board"),
              },
            }).then(function (b) {
              return { bid: b, vendor: ven };
            });
          })
          .then(function (res) {
            setMsg(
              tPair("รับใบเสนอราคาจาก ", "Recorded quote from ") +
                (res.vendor.name || res.vendor.id) +
                " (" +
                Number(res.bid.amount || 0).toLocaleString() +
                " THB)"
            );
            return refresh();
          });
      } else if (act === "evaluate") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/evaluate", {
          method: "POST",
          body: {},
        }).then(function (d) {
          setMsg(
            getLang() === "en"
              ? "AI evaluation complete — recommended TOR-compliant lowest bid"
              : d.rationale_th || "AI ประเมินแล้ว"
          );
          return refresh();
        });
      } else if (act === "award") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/award/approve", {
          method: "POST",
          body: { approve: true, manager: "procurement_manager" },
        }).then(function () {
          setMsg(tPair("ผู้จัดการอนุมัติผู้ชนะแล้ว", "Manager approved winning bid"));
          return refresh();
        });
      } else if (act === "issue") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/issue-doc", {
          method: "POST",
          body: {},
        }).then(function (d) {
          var doc = d.document || {};
          setMsg(
            tPair("ออกเอกสาร: ", "Issued document: ") +
              (doc.type || "").toUpperCase() +
              " " +
              (doc.number || "") +
              (getLang() === "th" && doc.note_th ? " — " + doc.note_th : "")
          );
          return refresh();
        });
      } else if (act === "doc") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/document/approve", {
          method: "POST",
          body: { approve: true },
        }).then(function () {
          setMsg(tPair("ผู้จัดการอนุมัติสัญญาแล้ว", "Manager approved contract"));
          return refresh();
        });
      } else if (act === "recv") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/delivery", {
          method: "POST",
          body: { officer: "receiving_officer", note: tPair("ตรวจรับตาม TOR", "Inspected per TOR") },
        }).then(function () {
          setMsg(
            tPair(
              "เจ้าหน้าที่กดรับแล้ว รอผู้จัดการ",
              "Officer accepted delivery — awaiting manager approval"
            )
          );
          return refresh();
        });
      } else if (act === "recvOk") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/delivery/approve", {
          method: "POST",
          body: { approve: true, manager: "procurement_manager" },
        }).then(function () {
          setMsg(
            tPair(
              "ผู้จัดการอนุมัติรับ — สต็อก/แจ้งบัญชีอัปเดตแล้ว",
              "Manager approved receipt — stock & accounting updated"
            )
          );
          return refresh();
        });
      } else if (act === "vinv") {
        p = j("/api/procurement/tenders/" + encodeURIComponent(tenderId) + "/vendor-invoice", {
          method: "POST",
          body: {},
        }).then(function (d) {
          lastInvoiceId = d.id;
          setMsg(tPair("รับใบแจ้งหนี้ ", "Recorded vendor invoice ") + d.number);
          return refresh();
        });
      } else if (act === "ap") {
        var pendInv = findTenderPendingInvoice(lastSnapshot, tenderId);
        var invIdToUse = (pendInv && pendInv.id) || lastInvoiceId;
        if (!invIdToUse) {
          setMsg(formatProcError("invoice_not_found"), true);
          return;
        }
        p = j("/api/procurement/vendor-invoices/" + encodeURIComponent(invIdToUse) + "/verify", {
          method: "POST",
          body: { approve: true },
        }).then(function (d) {
          setMsg(tPair("ส่งบัญชีตั้งเจ้าหนี้แล้ว: ", "Posted to AP: ") + (d.ap_ref || ""));
          return refresh();
        });
      }
      p.catch(function (e) {
        setMsg(formatProcError(e), true);
      });
    });

    refresh().catch(function (e) {
      setMsg(tPair("โหลดไม่สำเร็จ: ", "Load failed: ") + formatProcError(e), true);
    });
  }

  function applyLanguage(force) {
    if (applyingLang) return;
    applyingLang = true;
    try {
      var lang = getLang();
      var toEn = lang === "en";
      var langChanged = lastAppliedLang !== lang;
      var doRebuild = !!(force || langChanged);
      document.documentElement.lang = lang;
      injectLangToggle();
      ensureEmailLoginGate(doRebuild);
      if (isTrialSignedIn() && !readProfileCache()) {
        syncProfileFromServer();
      }
      injectHome();
      hideJsonPayloadFields();
      enhanceStockManualHint();
      enhanceCfoDropdowns();
      // Build/update injected panels BEFORE translating DOM so injected text is always in sync.
      enhanceDocumentsManual(doRebuild);
      enhanceAddIngredientToDb(doRebuild);
      enhancePresentCampaign(doRebuild);
      enhanceFinanceJournal(doRebuild);
      enhanceHrPayroll(doRebuild);
      enhanceProcurementHighValue(doRebuild);
      // Full-tree translate on lang change or forced navigation refresh; light pass otherwise.
      if (doRebuild) {
        translateTree(document.body, toEn, false);
        lastAppliedLang = lang;
      } else {
        translateTree(document.body, toEn, true);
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
    }, 180);
  }

  function onRouteChange() {
    setTimeout(function () {
      applyLanguage(true);
    }, 50);
    setTimeout(function () {
      applyLanguage(true);
    }, 350);
  }

  // Hook React Router navigation (pushState / replaceState do not fire popstate).
  (function hookHistoryNavigation() {
    if (window.history && !window.history.__erpLangHooked) {
      ["pushState", "replaceState"].forEach(function (fn) {
        var orig = window.history[fn];
        if (typeof orig === "function") {
          window.history[fn] = function () {
            var res = orig.apply(this, arguments);
            onRouteChange();
            return res;
          };
        }
      });
      window.history.__erpLangHooked = true;
    }
  })();

  var obs = new MutationObserver(function () {
    if (applyingLang) return;
    scheduleApply();
  });
  obs.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      applyLanguage(true);
    });
  } else {
    applyLanguage(true);
  }
  window.addEventListener("popstate", onRouteChange);
})();

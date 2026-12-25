import type { GuideChapter, GuideFaqItem } from '@/lib/guideData';

export const GUIDE_CHAPTERS_PART_2: GuideChapter[] = [
  // ===========================================================================
  // CHAPTER 6: INVENTORY, STOCKTAKE, SUPPLIERS & PURCHASES (PO)
  // ===========================================================================
  {
    id: 'inventory-purchases',
    badge: { en: 'Chapter 6', mm: 'အခန်း (၆)' },
    title: {
      en: 'Inventory, Physical Stocktake, Suppliers & Purchase Orders',
      mm: 'ကုန်လက်ကျန်၊ ပစ္စည်းစစ် (Stocktake)၊ Supplier နှင့် အဝယ်စာရင်း (PO)',
    },
    description: {
      en: 'Track every stock movement, run live physical shelf counts without closing your shop, receive supplier shipments with automatic cost updates, and manage supplier payables.',
      mm: 'ကုန်ဝင်/ထွက်မှတ်တမ်းအားလုံး ထိန်းသိမ်းခြင်း၊ ဆိုင်မပိတ်ဘဲ လက်တွေ့ပစ္စည်းစစ်ခြင်း၊ အဝယ်စာရင်း (PO) သွင်း၍ အရင်းဈေးအလိုအလျောက်ပြင်ခြင်းနှင့် Supplier ကြွေးကျန်စီမံခြင်း။',
    },
    icon: 'inventory',
    planTag: 'BOTH',
    subsections: [
      {
        id: 'inventory-stocktake',
        title: {
          en: '6.1 Inventory Movements, Expiry Alerts & Physical Stocktake',
          mm: '၆.၁ ကုန်လက်ကျန်အဝင်/အထွက်၊ သက်တမ်းကုန်သတိပေးချက်နှင့် ပစ္စည်းစစ် (Stocktake)',
        },
        summary: {
          en: 'Every sale, purchase, refund, and manual adjustment automatically records an auditable stock ledger entry.',
          mm: 'အရောင်း၊ အဝယ်၊ ပြန်အမ်းငွေနှင့် ကိုယ်တိုင်ညှိနှိုင်းမှုတိုင်းအတွက် ကုန်လက်ကျန်မှတ်တမ်း (Stock Movement) အတိအကျ ကျန်ရှိပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/08-inventory-stocktake.webp',
            alt: {
              en: 'Inventory Management and Stock Movements Screen',
              mm: 'ကုန်လက်ကျန်နှင့် အဝင်/အထွက် စီမံခန့်ခွဲမှုမျက်နှာပြင်',
            },
            caption: {
              en: 'Inventory overview highlighting low-stock, out-of-stock, expiring products, and quick Stock In/Out/Adjustment controls.',
              mm: 'လက်ကျန်နည်း၊ ပစ္စည်းပြတ်၊ သက်တမ်းကုန်ခါနီး ပစ္စည်းများနှင့် အဝင်/အထွက် အမြန်ညှိနှိုင်းခလုတ်များ။',
            },
          },
        ],
        bullets: [
          {
            en: 'Manual Adjustments (/inventory): Record Stock In (restock), Stock Out (damaged/expired/internal use), or Adjustment with a reason note so shrinkage is always traceable.',
            mm: 'ကုန်အဝင်/အထွက် ညှိနှိုင်းခြင်း (/inventory) — ပစ္စည်းထပ်ဖြည့်ခြင်း (IN)၊ ပျက်စီး/သက်တမ်းကုန် ဖယ်ရှားခြင်း (OUT) သို့မဟုတ် အရေအတွက်ညှိခြင်း (Adjustment) ကို အကြောင်းပြချက်နှင့်တကွ မှတ်တမ်းတင်နိုင်ပါသည်။',
          },
          {
            en: 'Physical Stocktake (/stocktake — Pro): Start a count session (ST-YYYYMMDD-XXXX), scan barcodes with USB/BT or Camera to enter actual shelf quantities, inspect missing/surplus Variance Value, and click Complete Stocktake to post atomic adjustments + print an A4 Variance Report.',
            mm: 'လက်တွေ့ပစ္စည်းစစ်ခြင်း (/stocktake — Pro) — Stocktake session (ST-...) ဖွင့်ပြီး ဘားကုဒ်/ကင်မရာဖြင့် စင်ပေါ်ရှိတကယ့်လက်ကျန်ကို ရေတွက်ထည့်ပါ။ စာရင်းကွာခြားချက် (Variance) စစ်ဆေးပြီး အတည်ပြုလိုက်ပါက စတော့အားလုံး တစ်ပြိုင်တည်းညှိပေးပြီး A4 အစီရင်ခံစာ ထုတ်နိုင်ပါသည်။',
          },
        ],
      },
      {
        id: 'purchases-suppliers',
        title: {
          en: '6.2 Purchase Orders (Goods Receiving) & Supplier Accounts Payable',
          mm: '၆.၂ အဝယ်စာရင်း (Purchase Orders) နှင့် Supplier ပေးရန်ကြွေးကျန်',
        },
        summary: {
          en: 'Receive supplier deliveries cleanly in /purchases (Pro) — stock increases immediately, product Cost Price updates to Latest Purchase Cost, and unpaid balances sync to /suppliers.',
          mm: 'Supplier ထံမှ ပစ္စည်းလက်ခံချိန်တွင် /purchases (Pro) မှ အဝယ်စာရင်းသွင်းလိုက်ရုံဖြင့် ကုန်လက်ကျန်တိုးခြင်း၊ နောက်ဆုံးအရင်းဈေး (Cost Price) ပြောင်းခြင်းနှင့် Supplier ကြွေးကျန်စာရင်း အလိုအလျောက်ချိတ်ဆက်သွားပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/09-purchases-suppliers.webp',
            alt: {
              en: 'Purchase Orders Goods Receiving Screen',
              mm: 'အဝယ်စာရင်း (Purchase Orders) စီမံခန့်ခွဲမှုမျက်နှာပြင်',
            },
            caption: {
              en: 'Purchase Order ledger showing PO numbers, suppliers, received totals, paid vs due payables, and PO creation controls.',
              mm: 'PO နံပါတ်၊ Supplier၊ စုစုပေါင်းအဝယ်ပမာဏ၊ ပေးချေပြီး/ပေးရန်ကျန်နှင့် PO အသစ်သွင်းခလုတ်များ။',
            },
          },
        ],
        steps: [
          {
            en: 'Add suppliers once under Suppliers (/suppliers) with contact person, phone, and address.',
            mm: 'Suppliers (/suppliers) တွင် ကုန်သွင်းသူ (Supplier) အမည်၊ ဖုန်းနှင့် လိပ်စာများကို တစ်ကြိမ်သာ စာရင်းသွင်းထားပါ။',
          },
          {
            en: 'Go to Purchases (/purchases) → New Purchase Order: pick Supplier, add received products with quantity, unit cost price, optional batch/expiry date, and order discount.',
            mm: 'Purchases (/purchases) → အဝယ်စာရင်းအသစ် တွင် Supplier ရွေးပြီး ပစ္စည်းအရေအတွက်၊ အရင်းဈေး၊ သက်တမ်းကုန်ရက်နှင့် လျှော့ဈေးများ ဖြည့်ပါ။',
          },
          {
            en: 'Enter Paid Amount (leave 0 or partial for Credit Payable). Optionally check "Deduct from open Cash Drawer" if paying directly out of the POS register.',
            mm: 'ပေးချေငွေ (Paid Amount) ဖြည့်ပါ (အကြွေးဝယ်ပါက 0 သို့ တစ်စိတ်တစ်ပိုင်းထည့်ပါ)။ POS ငွေသေတ္တာထဲမှ တိုက်ရိုက်ပေးချေပါက "ငွေသေတ္တာမှနုတ်ရန်" အမှန်ခြစ်ထားနိုင်ပါသည်။',
          },
          {
            en: 'Later, pay off supplier balances from /suppliers → Repay Supplier Debt (updates payable ledger and optionally logs a Cash Drawer Paid-Out).',
            mm: 'နောက်မှ Supplier ကြွေးပြန်ဆပ်ချိန်တွင် /suppliers → "အကြွေးပေးချေရန်" မှ စာရင်းသွင်းနိုင်ပါသည်။',
          },
        ],
      },
    ],
  },

  // ===========================================================================
  // CHAPTER 7: CUSTOMERS, CREDIT LEDGER & LOYALTY POINTS
  // ===========================================================================
  {
    id: 'customers-credit',
    badge: { en: 'Chapter 7', mm: 'အခန်း (၇)' },
    title: {
      en: 'Customers, Credit Ledger (အကြွေးစာရင်း) & Loyalty Points',
      mm: 'ဖောက်သည်စာရင်း၊ အကြွေးစာရင်း (Credit Ledger) နှင့် ပွိုင့်စနစ်',
    },
    description: {
      en: 'Track customer receivables accurately, set credit limits, collect repayments with thermal/Bluetooth receipts, send 1-click Viber/SMS reminders, and reward repeat buyers with loyalty points.',
      mm: 'ဖောက်သည်အကြွေးများကို တိကျစွာထိန်းသိမ်းခြင်း၊ အကြွေးကန့်သတ်ခြင်း၊ အကြွေးဆပ်ပြေစာထုတ်ခြင်း၊ Viber/SMS ကြွေးတောင်းစာ ၁ ချက်တည်းကူးယူခြင်းနှင့် ပွိုင့်စနစ်။',
    },
    icon: 'customers',
    planTag: 'PRO',
    subsections: [
      {
        id: 'credit-ledger-loyalty',
        title: {
          en: '7.1 Credit Limits, Repayments, Statements & Loyalty Setup',
          mm: '၇.၁ အကြွေးကန့်သတ်ချက်၊ အကြွေးဆပ်ပြေစာ၊ ရှင်းတမ်းနှင့် ပွိုင့်စနစ်',
        },
        summary: {
          en: 'Manage every credit customer from /customers with live total receivables KPIs and zero math guesswork.',
          mm: '/customers တွင် ဖောက်သည်တစ်ဦးချင်းစီ၏ ကြွေးကျန်၊ စုစုပေါင်းရရန်ရှိငွေနှင့် ဝယ်ယူမှုမှတ်တမ်းအားလုံးကို တစ်နေရာတည်းတွင် စစ်ဆေးနိုင်ပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/10-customers-credit.webp',
            alt: {
              en: 'Customers Directory and Credit Ledger',
              mm: 'ဖောက်သည်စာရင်းနှင့် အကြွေးစာရင်းမျက်နှာပြင်',
            },
            caption: {
              en: 'Customer directory with Total Receivables KPI, per-customer credit balances, loyalty points, Repayment, and Credit Statement actions.',
              mm: 'စုစုပေါင်းရရန်အကြွေး KPI၊ ဖောက်သည်တစ်ဦးချင်း ကြွေးကျန်၊ ပွိုင့်၊ အကြွေးဆပ်ခြင်းနှင့် ကြွေးရှင်းတမ်းခလုတ်များ။',
            },
          },
        ],
        steps: [
          {
            en: 'Set Credit Limit: When creating/editing a customer, set Credit Limit (e.g. K 200,000) or leave 0 for no cap.',
            mm: 'အကြွေးကန့်သတ်ချက် — ဖောက်သည်ထည့်/ပြင်ချိန်တွင် Credit Limit (ဥပမာ ၂၀၀,၀၀၀ ကျပ်) သတ်မှတ်နိုင်ပြီး 0 ထားပါက အကန့်အသတ်မရှိ ဖြစ်ပါသည်။',
          },
          {
            en: 'Collect Debt Repayment: Click Repay Debt on a customer row, enter amount and method (Cash / Card / Mobile Banking). Cash repayments during an open shift automatically log into your Cash Drawer, and a printable Debt Repayment Thermal Receipt (Print / BT Print) opens immediately.',
            mm: 'အကြွေးဆပ်လက်ခံခြင်း — ဖောက်သည်ဘေးရှိ "အကြွေးဆပ်ရန်" နှိပ်ပြီး ပမာဏနှင့် ငွေပေးချေမှုနည်းလမ်းရွေးပါ။ ငွေသားဆပ်ငွေသည် ငွေသေတ္တာစာရင်းထဲ အလိုအလျောက်ဝင်ပြီး အကြွေးဆပ်ပြေစာ (Print / BT Print) ချက်ချင်းထုတ်ပေးနိုင်ပါသည်။',
          },
          {
            en: 'Statement & Viber Reminder: Click Credit Statement to print an A4 or 80mm statement of unpaid invoices, or click Copy Reminder to paste a polite bilingual balance message straight into Viber/SMS.',
            mm: 'အကြွေးရှင်းတမ်းနှင့် Viber သတိပေးစာ — "အကြွေးရှင်းတမ်း" မှ A4/80mm ရှင်းတမ်းထုတ်နိုင်သလို "Viber/SMS စာကူးရန်" ခလုတ်ဖြင့် ကြွေးကျန်သတိပေးစာကို ၁ ချက်တည်းကူးပို့နိုင်ပါသည်။',
          },
          {
            en: 'Loyalty Points: Configure Earn Rate (e.g. 1 point per K 1,000 spent) and Redeem Rate (e.g. 1 point = K 10 discount) in Settings → Tax & Loyalty. Attach the customer at POS checkout to earn/redeem automatically.',
            mm: 'ပွိုင့်စနစ် (Loyalty) — Settings → အခွန်နှင့် ပွိုင့်စနစ် တွင် ဝယ်ယူငွေဘယ်လောက်လျှင် ၁ ပွိုင့်ရမည်၊ ၁ ပွိုင့်လျှင် ဘယ်နှစ်ကျပ်လျှော့မည်ကို သတ်မှတ်ထားပါက POS ငွေရှင်းချိန်တွင် အလိုအလျောက်တွက်ပေးပါသည်။',
          },
        ],
      },
    ],
  },

  // ===========================================================================
  // CHAPTER 8: PROMOTIONS & WHOLESALE QUOTATIONS
  // ===========================================================================
  {
    id: 'promotions-quotations',
    badge: { en: 'Chapter 8', mm: 'အခန်း (၈)' },
    title: {
      en: 'Promotions, Auto-Discounts & Wholesale Quotations',
      mm: 'ပရိုမိုးရှင်းအလိုအလျောက်လျှော့ဈေး နှင့် လက်ကားဈေးနှုန်းတင်သွင်းလွှာ (Quotations)',
    },
    description: {
      en: 'Boost sales with automatic seasonal discounts, Buy X Get Y offers, and promo codes — plus issue formal A4 Proforma Quotations that load into POS in one click.',
      mm: 'ရာသီအလိုက်လျှော့ဈေး၊ Buy X Get Y နှင့် ပရိုမိုကုဒ်များ သတ်မှတ်ခြင်းအပြင် လက်ကားဖောက်သည်များအတွက် A4 ဈေးနှုန်းတင်သွင်းလွှာထုတ်၍ POS သို့ ၁ ချက်တည်းပြောင်းရောင်းခြင်း။',
    },
    icon: 'promotions',
    planTag: 'PRO',
    subsections: [
      {
        id: 'promotions-rules',
        title: {
          en: '8.1 Promotions Engine (Best Single Discount) & Quotations → POS',
          mm: '၈.၁ ပရိုမိုးရှင်းစည်းမျဉ်းများ နှင့် Quotation မှ POS သို့ ၁ ချက်တည်းပြောင်းရောင်းခြင်း',
        },
        summary: {
          en: 'Set start/end dates and rules once — POS evaluates and applies the best qualifying discount automatically without double-discount mistakes.',
          mm: 'ရက်စွဲနှင့် စည်းမျဉ်းများ တစ်ကြိမ်သတ်မှတ်ထားရုံဖြင့် POS တွင် အကျုံးဝင်သော အမြင့်ဆုံးလျှော့ဈေး ၁ ခုကို အလိုအလျောက်တွက်ချက်ပေးပြီး နှစ်ထပ်လျှော့မိခြင်းမှ ကာကွယ်ပေးပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/11-promotions-quotations.webp',
            alt: {
              en: 'Promotions and Auto-Discount Rules Manager',
              mm: 'ပရိုမိုးရှင်းနှင့် အလိုအလျောက်လျှော့ဈေး စီမံခန့်ခွဲမှု',
            },
            caption: {
              en: 'Promotions dashboard supporting Percentage Off, Fixed Off, Buy X Get Y, Min Spend rules, Promo Codes, and validity dates.',
              mm: 'ရာခိုင်နှုန်းလျှော့၊ ပုံသေငွေလျှော့၊ Buy X Get Y၊ အနည်းဆုံးဝယ်ယူငွေနှင့် ပရိုမိုကုဒ် စည်းမျဉ်းများ။',
            },
          },
        ],
        bullets: [
          {
            en: '4 Promotion Types (/promotions): Percentage Off (e.g. 10% off Drinks), Fixed Off (e.g. K 1,000 off), Buy X Get Y (e.g. Buy 2 Get 1 Free — normalized cleanly across multi-unit packs), and Minimum Spend discounts. Leave Promo Code blank for automatic checkout discounts, or enter a code for VIP coupons.',
            mm: 'ပရိုမိုးရှင်း ၄ မျိုး (/promotions) — ရာခိုင်နှုန်းလျှော့ (%)၊ ပုံသေငွေလျှော့ (ကျပ်)၊ Buy X Get Y (ဥပမာ ၂ ခုဝယ် ၁ ခုလက်ဆောင်) နှင့် အနည်းဆုံးဝယ်ယူငွေလျှော့ဈေး။ Promo Code ဗလာထားပါက အလိုအလျောက်လျှော့ပေးပြီး ကုဒ်ထည့်ထားပါက ကုဒ်ရိုက်မှ လျှော့ပေးပါသည်။',
          },
          {
            en: 'Wholesale Quotations (/quotations): Create Proforma Invoices (QT-YYYYMMDD-XXXX) with custom negotiated prices, expiry date, and customer info, print a formal A4 Quotation, and click "Load to POS Cart" whenever the buyer confirms the order.',
            mm: 'လက်ကားဈေးနှုန်းတင်သွင်းလွှာ (/quotations) — ညှိနှိုင်းဈေးနှုန်းနှင့် သက်တမ်းရက်စွဲပါ Quotation (QT-...) ဖန်တီး၍ A4 ပရင့်ထုတ်ပေးနိုင်ပြီး ဖောက်သည်အတည်ပြုချိန်တွင် "POS ဈေးခြင်းသို့ထည့်ရန်" ၁ ချက်နှိပ်ရုံဖြင့် တန်းရောင်းနိုင်ပါသည်။',
          },
        ],
      },
    ],
  },

  // ===========================================================================
  // CHAPTER 9: EXPENSES, NET PROFIT (P&L) & ADVANCED ANALYTICS
  // ===========================================================================
  {
    id: 'reports-expenses',
    badge: { en: 'Chapter 9', mm: 'အခန်း (၉)' },
    title: {
      en: 'Expenses, Net Profit (P&L), Aging & Cashier Analytics',
      mm: 'အသုံးစရိတ်၊ အသားတင်အမြတ် (P&L)၊ ကြွေးသက်တမ်းနှင့် ဝန်ထမ်းစွမ်းဆောင်ရည်',
    },
    description: {
      en: 'Know your real Net Profit every day — not just sales totals — with automatic COGS deduction, expense tracking, inventory valuation, AR/AP aging, and cashier risk audits.',
      mm: 'ရောင်းအားသာမက တကယ့်အသားတင်အမြတ်ကို နေ့စဉ်သိရှိနိုင်ရန် အရင်းနုတ်တွက်ချက်မှု၊ အသုံးစရိတ်၊ ကုန်ပစ္စည်းတန်ဖိုး၊ အကြွေးသက်တမ်းနှင့် ငွေကိုင်စွမ်းဆောင်ရည် အစီရင်ခံစာများ။',
    },
    icon: 'reports',
    planTag: 'BOTH',
    subsections: [
      {
        id: 'pnl-analytics',
        title: {
          en: '9.1 True Net Profit Formula, Expenses & 4 Analytics Tabs',
          mm: '၉.၁ အသားတင်အမြတ်တွက်ချက်မှု၊ အသုံးစရိတ်နှင့် စာရင်းအစီရင်ခံစာ ၄ မျိုး',
        },
        summary: {
          en: 'Filter any date range in Myanmar time (Free: last 30 days; Pro: unlimited history) and export clean CSV or printable P&L reports.',
          mm: 'မည်သည့်ရက်စွဲအပိုင်းအခြားကိုမဆို မြန်မာစံတော်ချိန်ဖြင့် စစ်ထုတ်ကြည့်ရှုနိုင်ပြီး (Free: ရက် ၃၀၊ Pro: အကန့်အသတ်မရှိ) CSV သို့ A4/Thermal ပရင့်ထုတ်နိုင်ပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/12-reports-pnl.webp',
            alt: {
              en: 'Reports Net Profit (P&L) and Analytics Dashboard',
              mm: 'အသားတင်အမြတ် (P&L) နှင့် အရောင်းအစီရင်ခံစာ မျက်နှာပြင်',
            },
            caption: {
              en: 'Sales & Profit Report showing Revenue, COGS, Gross Profit, Expenses, True Net Profit, daily/hourly charts, and advanced analytics tabs.',
              mm: 'ဝင်ငွေ၊ အရင်း၊ အကြမ်းအမြတ်၊ အသုံးစရိတ်၊ အသားတင်အမြတ်၊ နေ့စဉ်/နာရီအလိုက် ဂရပ်များနှင့် အဆင့်မြင့်အစီရင်ခံစာ Tab များ။',
            },
          },
        ],
        bullets: [
          {
            en: 'Shop Expenses (/expenses): Record Rent, Utilities, Staff Salaries, Packaging, and Delivery costs. Check "Deduct from active Cash Drawer" if paid directly in cash from the counter.',
            mm: 'ဆိုင်အသုံးစရိတ်များ (/expenses) — ဆိုင်ခန်းခ၊ မီတာခ၊ လစာ၊ ပစ္စည်းထုပ်ပိုးခ စသည်တို့ကို မှတ်တမ်းတင်နိုင်ပြီး ကောင်တာငွေသေတ္တာမှ ထုတ်သုံးပါက Shift နှင့်တိုက်ရိုက်ချိတ်နိုင်ပါသည်။',
          },
          {
            en: 'Sales & Profit (P&L) Tab: Automatically computes Gross Profit = Net Revenue − COGS and Net Profit = Gross Profit − Total Expenses, plus Hourly Peak Charts, Top Products, and Category Margins.',
            mm: 'အရောင်းနှင့် အမြတ် (P&L) — အကြမ်းအမြတ် = အသားတင်ရောင်းရငွေ − ကုန်အရင်း၊ အသားတင်အမြတ် = အကြမ်းအမြတ် − စုစုပေါင်းအသုံးစရိတ် ဟု တိကျစွာတွက်ပြပေးပါသည်။',
          },
          {
            en: 'Inventory Analytics Tab (Pro): View Total Inventory Asset Valuation (at Cost & Retail), Dead Stock (unsold in 30/60/90 days), and Sales-Velocity Reorder Suggestions with 1-Click Create PO.',
            mm: 'ကုန်ပစ္စည်းသုံးသပ်ချက် (Pro) — ဆိုင်ရှိကုန်ပစ္စည်းစုစုပေါင်းတန်ဖိုး၊ ရောင်းမထွက်သော Dead Stock နှင့် ရောင်းအားနှုန်းအလိုက် ထပ်မှာသင့်သောပစ္စည်းများ (1-Click PO ဖွင့်နိုင်)။',
          },
          {
            en: 'AR / AP Aging Tab (Pro): Break down overdue Customer Receivables (AR) and Supplier Payables (AP) into 0–30, 31–60, 61–90, and 90+ day buckets.',
            mm: 'အကြွေးသက်တမ်း AR / AP Aging (Pro) — ရရန်ကြွေးနှင့် ပေးရန်ကြွေးများကို ရက် ၀–၃၀၊ ၃၁–၆၀၊ ၆၁–၉၀၊ ၉၀+ ရက်အလိုက် ခွဲခြားစစ်ဆေးနိုင်ပါသည်။',
          },
          {
            en: 'Cashier Performance & Audit Logs (Pro): Compare sales, discounts, refunds, and voids per staff member in /reports, and inspect immutable security trails in /audit-logs.',
            mm: 'ဝန်ထမ်းစွမ်းဆောင်ရည်နှင့် လုံခြုံရေးမှတ်တမ်း (Pro) — ငွေကိုင်တစ်ဦးချင်းစီ၏ အရောင်း၊ လျှော့ဈေး၊ ပြန်အမ်း/ပယ်ဖျက်နှုန်းနှင့် /audit-logs မှတ်တမ်းအပြည့်အစုံ စစ်ဆေးနိုင်ပါသည်။',
          },
        ],
      },
    ],
  },

  // ===========================================================================
  // CHAPTER 10: STAFF ROLES, MULTI-BRANCH & BILLING / ADD-ONS
  // ===========================================================================
  {
    id: 'roles-billing',
    badge: { en: 'Chapter 10', mm: 'အခန်း (၁၀)' },
    title: {
      en: 'Staff Roles, Multi-Branch Switching & Plans / Billing',
      mm: 'ဝန်ထမ်းရာထူးခွဲဝေခြင်း၊ ဆိုင်ခွဲစီမံခြင်း နှင့် Plan / Add-On ငွေပေးချေမှု',
    },
    description: {
      en: 'Control exactly what each staff member can see (including hiding Cost & Profit from cashiers), manage multiple shop branches from one account, and upgrade or add capacity via KBZPay/WavePay/Vouchers.',
      mm: 'ဝန်ထမ်းတစ်ဦးချင်းစီ၏ ခွင့်ပြုချက် (အရင်း/အမြတ်ဖျောက်ထားခြင်းအပါအဝင်) သတ်မှတ်ခြင်း၊ ဆိုင်ခွဲများစီမံခြင်းနှင့် KBZPay/WavePay/Voucher ဖြင့် Plan နှင့် Add-On ဝယ်ယူခြင်း။',
    },
    icon: 'roles',
    planTag: 'BOTH',
    subsections: [
      {
        id: 'staff-roles-branches',
        title: {
          en: '10.1 Custom Staff Roles & Multi-Branch Store Switcher',
          mm: '၁၀.၁ ဝန်ထမ်းရာထူးခွင့်ပြုချက် (Roles) နှင့် ဆိုင်ခွဲပြောင်းလဲခြင်း',
        },
        summary: {
          en: 'Protect sensitive business data with fine-grained permissions across 19 modules and 4 special capabilities.',
          mm: 'စာမျက်နှာ ၁၉ ခု (ကြည့်/ပြင်/ဖျက်) နှင့် အထူးခွင့်ပြုချက် ၄ မျိုးဖြင့် ဆိုင်ဒေတာလုံခြုံရေးကို စိတ်ကြိုက်ထိန်းချုပ်နိုင်ပါသည်။',
        },
        bullets: [
          {
            en: 'Adding Staff (/users): Create accounts for Cashiers or Managers and assign built-in roles (Owner, Manager, Cashier) or custom roles (Pro).',
            mm: 'ဝန်ထမ်းထည့်ခြင်း (/users) — ငွေကိုင်/မန်နေဂျာ အကောင့်များဖွင့်ပြီး အသင့်ပါရာထူး (Owner, Manager, Cashier) သို့မဟုတ် ကိုယ်ပိုင်ရာထူး (Pro) သတ်မှတ်ပေးနိုင်ပါသည်။',
          },
          {
            en: '4 Critical Capabilities: Control View Cost & Profit (hide purchase cost & net profit from cashiers), POS Price Override (allow manual discounts/price edits), Process Refund/Void, and Export Data independently for every role.',
            mm: 'အရေးကြီးခွင့်ပြုချက် ၄ မျိုး — အရင်းနှင့်အမြတ်ကြည့်ခွင့် (Cashier များအား အရင်းဈေးမမြင်စေရန် ပိတ်ထားနိုင်)၊ POS ဈေးပြင်/လျှော့ခွင့်၊ ပြန်အမ်း/ပယ်ဖျက်ခွင့်နှင့် ဒေတာထုတ်ယူခွင့်တို့ကို သီးခြားထိန်းချုပ်နိုင်ပါသည်။',
          },
          {
            en: 'Instant Session Revocation: Updating a staff member’s password, role, or deactivating them immediately invalidates their active sessions.',
            mm: 'ချက်ချင်း Session ဖြတ်တောက်မှု — ဝန်ထမ်းတစ်ဦး၏ စကားဝှက်/ရာထူးပြောင်းခြင်း သို့မဟုတ် ပိတ်သိမ်းလိုက်ပါက ၎င်း၏လက်ရှိ Login များ ချက်ချင်းပြုတ်သွားပါသည်။',
          },
          {
            en: 'Multi-Branch Switcher (Pro + Extra Branch Add-On): Click the Store Switcher at the top of the Sidebar to create a new branch or switch between branches — each branch has strictly isolated stock, shifts, sales, and reports.',
            mm: 'ဆိုင်ခွဲပြောင်းလဲခြင်း (Pro + ဆိုင်ခွဲအပို) — Sidebar အပေါ်ဆုံးရှိ Store Switcher မှ ဆိုင်ခွဲအသစ်ဖွင့်ခြင်းနှင့် ဆိုင်ခွဲအချင်းချင်းပြောင်းကြည့်ခြင်း ပြုလုပ်နိုင်ပြီး ဆိုင်ခွဲတစ်ခုချင်းစီ၏ စတော့၊ အရောင်းနှင့် စာရင်းများ သီးခြားသန့်ရှင်းစွာ ခွဲထားပါသည်။',
          },
        ],
      },
      {
        id: 'billing-addons',
        title: {
          en: '10.2 Plans, Flexible Add-Ons, Slip Verification & Prepaid Vouchers',
          mm: '၁၀.၂ Plan များ၊ Add-On ထပ်တိုးဝယ်ယူခြင်း၊ ငွေလွှဲစလစ်နှင့် Voucher သုံးနည်း',
        },
        summary: {
          en: 'Track live product, staff, monthly bill, and branch usage meters on /billing, and scale up only what your shop needs.',
          mm: '/billing တွင် ကုန်ပစ္စည်း၊ ဝန်ထမ်း၊ လစဉ်ဘောင်ချာနှင့် ဆိုင်ခွဲသုံးစွဲမှုများကို တိုက်ရိုက်ကြည့်နိုင်ပြီး လိုအပ်သလောက်သာ Add-On ထပ်တိုးဝယ်ယူနိုင်ပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/14-roles-billing.webp',
            alt: {
              en: 'Billing Plans, Usage Meters and Flexible Add-Ons Screen',
              mm: 'Plan သုံးစွဲမှုပမာဏနှင့် ငွေပေးချေမှု/Add-On မျက်နှာပြင်',
            },
            caption: {
              en: 'Store Billing page showing current plan, live quota progress bars, KBZPay/WavePay transfer slip upload, Add-On selectors, and Voucher redemption.',
              mm: 'လက်ရှိ Plan၊ သုံးစွဲမှုဘားများ၊ KBZPay/WavePay ငွေလွှဲစလစ်တင်ခြင်း၊ Add-On ထပ်တိုးခြင်းနှင့် Voucher ကုဒ်ထည့်သွင်းခြင်း။',
            },
          },
        ],
        steps: [
          {
            en: 'Upgrade or Renew via KBZPay / WavePay: On /billing, pick Pro (Monthly or Yearly — Yearly saves 2 months!), optionally bundle Extra Product Packs, Extra Users (+1), or Extra Branches (+1), tap "Get QR on Telegram" (@tallymm_bot) to receive the official KBZPay / WavePay number & QR, transfer the exact amount, then enter your Transaction Reference ID and upload the slip screenshot on /billing.',
            mm: 'KBZPay / WavePay ဖြင့် သက်တမ်းတိုးခြင်း — /billing တွင် Pro (လစဉ် သို့ နှစ်စဉ် — နှစ်စဉ်ဝယ်ပါက ၂ လစာသက်သာ) ရွေးပြီး လိုအပ်ပါက ကုန်ပစ္စည်းအပို/ဝန်ထမ်းအပို/ဆိုင်ခွဲအပို တွဲရွေးကာ "Telegram တွင် QR ယူမည်" (@tallymm_bot) မှတစ်ဆင့် KBZPay/WavePay နံပါတ်နှင့် QR ရယူငွေလွှဲပြီး /billing တွင် စလစ်ပုံနှင့် Transaction ID တင်ပါ။',
          },
          {
            en: 'Fast Approval & Printable Invoice: Once approved by TallyMM Admin, you receive an email confirmation, your plan activates instantly, and a printable Subscription Invoice (A4 / 80mm) appears in your Billing History.',
            mm: 'အတည်ပြုမှုနှင့် ပြေစာ — Admin မှ စစ်ဆေးအတည်ပြုပြီးတာနှင့် အီးမေးလ်အကြောင်းကြားစာရရှိကာ Plan ချက်ချင်းပွင့်ပြီး Subscription Invoice (A4/80mm) ထုတ်ယူနိုင်ပါသည်။',
          },
          {
            en: 'Prepaid Voucher Code: Have a TALLY-PRO-XXXX-XXXX voucher card? Enter it in the Redeem Voucher box on /billing for instant activation with zero wait.',
            mm: 'Voucher ကုဒ်သုံးခြင်း — TALLY-PRO-XXXX-XXXX ကုဒ်ရှိပါက /billing ရှိ Voucher အကွက်တွင် ရိုက်ထည့်လိုက်ရုံဖြင့် စောင့်စရာမလိုဘဲ ချက်ချင်းသက်တမ်းတိုးသွားပါမည်။',
          },
          {
            en: 'Zero Data Loss on Downgrade: If a paid plan expires, all your historical sales, products, customers, and reports remain safely preserved — upgrading restores full access immediately.',
            mm: 'ဒေတာမပျောက်ဆုံးမှု — Plan သက်တမ်းကုန်သွားသော်လည်း ယခင်အရောင်း၊ ပစ္စည်းနှင့် ဖောက်သည်ဒေတာအားလုံး လုံခြုံစွာရှိနေပြီး သက်တမ်းပြန်တိုးတာနှင့် အကုန်ပြန်ဖွင့်သုံးနိုင်ပါသည်။',
          },
        ],
      },
    ],
  },
];

export const GUIDE_FAQ_ITEMS: GuideFaqItem[] = [
  {
    id: 'faq-shift-required',
    question: {
      en: 'Why can’t I complete a Cash sale in POS?',
      mm: 'POS မှာ ငွေသား (Cash) အရောင်းရှင်းမရတာ ဘာကြောင့်လဲ?',
    },
    answer: {
      en: 'TallyMM protects your cash register by requiring an open Cashier Shift before accepting Cash payments. Open Shifts (/shifts), enter your opening float (can be 0 if starting empty), click Open Shift, then return to POS.',
      mm: 'ငွေသေတ္တာစာရင်းတိကျစေရန် ငွေသားအရောင်းလက်ခံမီ ငွေကိုင်အလုပ်ချိန် (Shift) ဖွင့်ထားရန် လိုအပ်ပါသည်။ /shifts သို့သွားပြီး အဖွင့်ငွေ (0 ဖြစ်လည်းရ) ဖြည့်၍ "အလုပ်ချိန်ဖွင့်ရန်" နှိပ်ပြီး POS ပြန်ရောင်းနိုင်ပါသည်။',
    },
  },
  {
    id: 'faq-bt-not-found',
    question: {
      en: 'My Bluetooth printer does not show up in "Connect Bluetooth Printer". What should I do?',
      mm: 'Bluetooth ပရင်တာချိတ်တဲ့အခါ ကျွန်တော့်ပရင်တာအမည် စာရင်းထဲမပေါ်ဘူး ဘယ်လိုလုပ်ရမလဲ?',
    },
    answer: {
      en: 'Direct Web Bluetooth works on Chrome/Edge (Android, Windows, macOS) with BLE 4.0+ / Dual-Mode printers. First turn on Android Location + Bluetooth and restart the printer. If your printer is an older Classic Bluetooth 2.0 (SPP-only) model, install the free RawBT app from Google Play, connect your printer inside RawBT, enable Android Print Service, and use the standard "Print (80mm/58mm)" button — Myanmar text prints crisply!',
      mm: 'Direct Web Bluetooth သည် Chrome/Edge ပေါ်တွင် BLE 4.0+ / Dual-Mode ပရင်တာများဖြင့် အလုပ်လုပ်ပါသည်။ Android တွင် Bluetooth နှင့် Location နှစ်ခုလုံးဖွင့်ထားပါ။ ပရင်တာက Classic Bluetooth 2.0 သီးသန့်အဟောင်းဖြစ်ပါက Play Store မှ RawBT တင်ပြီး Android Print Service ဖွင့်ကာ ပုံမှန် "Print (80mm/58mm)" ခလုတ်ဖြင့် ထုတ်နိုင်ပါသည် (မြန်မာစာ လုံးဝမပျက်ပါ)။',
    },
  },
  {
    id: 'faq-bt-garbled',
    question: {
      en: 'Bluetooth receipt lines look broken, shifted, or cut off midway. How do I fix it?',
      mm: 'Bluetooth ပရင့်ထုတ်တဲ့အခါ စာကြောင်းတွေပျက်နေတာ/တစ်ဝက်ပြတ်နေတာ ဘယ်လိုပြင်မလဲ?',
    },
    answer: {
      en: 'Some budget 58mm printers have a small Bluetooth memory buffer. Open Settings → Direct Bluetooth Thermal Printer, switch "Bluetooth Speed / Compatibility" to "Safe Mode (20B)", verify Paper Width matches your roll (58mm vs 80mm), and run Test Print again.',
      mm: 'ဈေးသက်သာ 58mm ပရင်တာအချို့တွင် Memory buffer သေးတတ်ပါသည်။ Settings → Bluetooth ပရင်တာဆက်တင်တွင် ပို့နှုန်းကို "စိတ်ချမုဒ် (20B)" သို့ပြောင်းပြီး စက္ကူအကျယ် (58mm/80mm) မှန်မမှန်စစ်၍ စမ်းသပ်ပရင့်ပြန်ထုတ်ပါ။',
    },
  },
  {
    id: 'faq-offline',
    question: {
      en: 'What happens if the shop Wi-Fi or mobile data disconnects during a busy hour?',
      mm: 'ဆိုင်လူကျနေချိန် အင်တာနက်ပြတ်သွားရင် အရောင်းရပ်သွားမှာလား?',
    },
    answer: {
      en: 'No! Keep the POS screen open and continue selling normally. TallyMM queues sales locally in your browser (available on both Free & Pro plans), prints Offline Receipts, and automatically syncs all queued sales when internet reconnects.',
      mm: 'မရပ်ပါဘူး။ POS မျက်နှာပြင်ဖွင့်ထားလျက် ဆက်ရောင်းနိုင်ပါသည် (Free နှင့် Pro နှစ်မျိုးလုံးပါဝင်)။ အရောင်းများကို စက်ထဲတွင် ယာယီသိမ်းပြီး အော့ဖ်လိုင်းပြေစာထုတ်ပေးကာ အင်တာနက်ပြန်ရချိန်တွင် အလိုအလျောက် Cloud သို့တင်ပေးပါသည်။',
    },
  },
  {
    id: 'faq-hide-cost',
    question: {
      en: 'How do I hide Cost Price and Profit reports from my Cashiers?',
      mm: 'ငွေကိုင် (Cashier) တွေကို ကုန်အရင်းဈေးနဲ့ အမြတ်စာရင်း မမြင်စေချင်ရင် ဘယ်လိုပိတ်မလဲ?',
    },
    answer: {
      en: 'By default, the built-in Cashier role already has "View Cost & Profit" disabled. To customize further (Pro), open Users (/users) → Roles & Permissions tab, edit or create a role, and uncheck "View Cost & Profit" plus any restricted pages.',
      mm: 'အသင့်ပါ Cashier ရာထူးတွင် အရင်းနှင့်အမြတ်ကြည့်ခွင့်ကို အလိုအလျောက်ပိတ်ထားပြီးသားပါ။ ထပ်မံစိတ်ကြိုက်ပြင်လိုပါက /users → ရာထူးနှင့် ခွင့်ပြုချက်များ Tab တွင် "အရင်းနှင့်အမြတ်ကြည့်ခွင့်" နှင့် မပြလိုသောစာမျက်နှာများကို ပိတ်ထားနိုင်ပါသည်။',
    },
  },
  {
    id: 'faq-forgot-password',
    question: {
      en: 'What if I forget my login password?',
      mm: 'Login စကားဝှက် (Password) မေ့သွားရင် ဘယ်လိုပြန်ယူမလဲ?',
    },
    answer: {
      en: 'On the Sign In page (/login), click "Forgot Password?", enter your registered email, receive a 6-digit OTP code, and set a new password immediately. For staff accounts, the Store Owner can also reset a staff password anytime from /users.',
      mm: 'Login စာမျက်နှာ (/login) ရှိ "စကားဝှက်မေ့နေပါသလား?" ကိုနှိပ်ပြီး အီးမေးလ် OTP ကုဒ်ဖြင့် ချက်ချင်းပြန်ပြောင်းနိုင်ပါသည်။ ဝန်ထမ်းအကောင့်များအတွက် ဆိုင်ပိုင်ရှင်က /users မှလည်း တိုက်ရိုက်ပြန်ပြင်ပေးနိုင်ပါသည်။',
    },
  },
  {
    id: 'faq-backup',
    question: {
      en: 'How can I back up my shop’s data to my own computer?',
      mm: 'ဆိုင်ဒေတာတွေကို ကိုယ့်ကွန်ပျူတာထဲ ဘယ်လို Backup သိမ်းထားလို့ရမလဲ?',
    },
    answer: {
      en: 'On the Pro plan, open Settings (/settings) → Data Migration and click "Export All Store Data (.xlsx)" to download a clean 24-sheet Excel workbook containing every product, customer, supplier, sale, shift, expense, and setting.',
      mm: 'Pro Plan တွင် Settings → Data Migration မှ "ဒေတာအားလုံး Excel ထုတ်ရန်" နှိပ်ပြီး ပစ္စည်း၊ ဖောက်သည်၊ Supplier၊ အရောင်း၊ Shift နှင့် အသုံးစရိတ်အားလုံးပါသော 24-sheet Excel ဖိုင်ကို အချိန်မရွေး Backup ဆွဲသိမ်းနိုင်ပါသည်။',
    },
  },
  {
    id: 'faq-support',
    question: {
      en: 'How do I contact support or request a new feature?',
      mm: 'အကူအညီလိုရင် သို့မဟုတ် Feature အသစ်အကြံပြုချင်ရင် ဘယ်လိုဆက်သွယ်ရမလဲ?',
    },
    answer: {
      en: 'Chat 24/7 with our Telegram Support Bot (@tallymm_bot — instant Myanmar/English answers & private Admin relay), submit suggestions with screenshots directly from Sidebar → "Send Feedback" (/feedback), or email support@tallymm.shop.',
      mm: 'ကျွန်ုပ်တို့၏ 24/7 Telegram Support Bot (@tallymm_bot) တွင် မြန်မာ/English ဖြင့် ချက်ချင်းမေးမြန်းနိုင်သလို Admin ထံ တိုက်ရိုက်စာပို့နိုင်ပါသည်။ ဆိုင်ပိုင်ရှင်များသည် Sidebar ရှိ "အကြံပြုစာ ပို့ရန်" (/feedback) သို့မဟုတ် support@tallymm.shop မှလည်း ဆက်သွယ်နိုင်ပါသည်။',
    },
  },
];

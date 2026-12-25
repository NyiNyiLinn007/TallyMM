import type { GuideChapter } from '@/lib/guideData';

export const GUIDE_CHAPTERS_PART_1: GuideChapter[] = [
  // ===========================================================================
  // CHAPTER 1: QUICK START & DASHBOARD
  // ===========================================================================
  {
    id: 'quick-start',
    badge: { en: 'Chapter 1', mm: 'အခန်း (၁)' },
    title: {
      en: 'Quick Start & Dashboard Overview',
      mm: '၅ မိနစ်အတွင်း စတင်အသုံးပြုနည်း နှင့် ပင်မစာမျက်နှာ',
    },
    description: {
      en: 'Create your store account, complete first-time shop setup, install TallyMM as an app on phone/PC, and monitor daily business health at a glance.',
      mm: 'ဆိုင်အကောင့်ဖွင့်ခြင်း၊ ဆိုင်အချက်အလက်ဖြည့်သွင်းခြင်း၊ ဖုန်း/ကွန်ပျူတာတွင် App ကဲ့သို့ Install လုပ်ခြင်းနှင့် နေ့စဉ်အရောင်းအခြေအနေ စစ်ဆေးခြင်း။',
    },
    icon: 'dashboard',
    planTag: 'BOTH',
    subsections: [
      {
        id: 'account-onboarding',
        title: {
          en: '1.1 One-Click Google Sign-In, Email OTP & First-Login Setup',
          mm: '၁.၁ Google ဖြင့် ၁ ချက်တည်းဝင်ခြင်း၊ OTP မှတ်ပုံတင်ခြင်းနှင့် ကနဦးဆိုင်ပြင်ဆင်မှု',
        },
        summary: {
          en: 'Every new store starts with a free Pro Trial so you can test all features before choosing Free or Pro.',
          mm: 'ဆိုင်အသစ်တိုင်းအတွက် Pro စမ်းသပ်ကာလ (Trial) ပါဝင်သောကြောင့် Feature အားလုံးကို စိတ်ကြိုက်စမ်းသုံးနိုင်ပါသည်။',
        },
        steps: [
          {
            en: 'Fastest (Recommended) — One-Click Google Sign-In: Open tallymm.shop/login or tallymm.shop/register and click "Continue with Google". Your store and free Pro Trial are created automatically with zero OTP wait.',
            mm: 'အမြန်ဆုံးနည်း (အကြံပြု) — Google ဖြင့် ၁ ချက်တည်းဝင်ခြင်း — tallymm.shop/login သို့မဟုတ် /register တွင် "Google ဖြင့် ဆက်လုပ်မည်" ကိုနှိပ်လိုက်ရုံဖြင့် OTP စောင့်စရာမလိုဘဲ ဆိုင်အကောင့်နှင့် အခမဲ့ Pro Trial တန်းပွင့်လာပါမည်။',
          },
          {
            en: 'Or register with Email & OTP: On tallymm.shop/register, enter your Name, Email, strong Password (8+ characters with letters & numbers), and Store Name, then verify the 6-digit OTP sent to your email inbox (check Spam if needed).',
            mm: 'သို့မဟုတ် အီးမေးလ် + OTP ဖြင့် ဖွင့်ခြင်း — tallymm.shop/register တွင် အမည်၊ အီးမေးလ်၊ လျှို့ဝှက်နံပါတ် (စာလုံး+ဂဏန်း ၈ လုံးအထက်) နှင့် ဆိုင်အမည်ဖြည့်၍ အီးမေးလ်သို့ရောက်လာသော ဂဏန်း ၆ လုံး OTP ကုဒ်ဖြင့် အတည်ပြုပါ (Inbox မတွေ့ပါက Spam စစ်ပါ)။',
          },
          {
            en: 'On first sign-in, the 3-step Setup Wizard appears: enter your English & Myanmar shop name, phone, address, and optionally load 1-Click Sample Products to practice right away.',
            mm: 'ပထမဆုံး Login ဝင်ချိန်တွင် အဆင့် (၃) ဆင့် စတင်ပြင်ဆင်မှုပေါ်လာပါမည် — ဆိုင်အမည် (EN/MM)၊ ဖုန်း၊ လိပ်စာဖြည့်နိုင်ပြီး စမ်းသုံးရန် နမူနာပစ္စည်းများ (Sample Data) ကို ၁ ချက်တည်းဖြင့် ထည့်နိုင်ပါသည်။',
          },
          {
            en: 'When ready for real sales, click "Clear Sample Data" on the top banner to remove demo records cleanly.',
            mm: 'တကယ်အရောင်းစတင်လိုသည့်အခါ အပေါ်ဘားရှိ "နမူနာဒေတာ ဖျက်ရန်" ခလုတ်ကိုနှိပ်၍ သန့်ရှင်းစွာ ပြန်ဖျက်နိုင်ပါသည်။',
          },
        ],
        callout: {
          kind: 'tip',
          title: {
            en: 'Install TallyMM as an App (PWA) on Phone, Tablet or PC',
            mm: 'ဖုန်း၊ Tablet နှင့် PC ပေါ်တွင် App ကဲ့သို့ Install လုပ်ထားနည်း',
          },
          body: {
            en: 'Android Chrome: Tap Menu (⋮) → "Add to Home screen / Install app". iPhone/iPad Safari: Tap Share → "Add to Home Screen". Windows/Mac Chrome or Edge: Click the Install icon in the right edge of the address bar. TallyMM opens fullscreen with a matching theme bar.',
            mm: 'Android Chrome — ညာအပေါ် (⋮) နှိပ်ပြီး "Install app / Add to Home screen" ရွေးပါ။ iPhone/iPad Safari — Share ခလုတ် → "Add to Home Screen" နှိပ်ပါ။ Windows/Mac Chrome/Edge — Address bar ညာဘက်ထောင့်ရှိ Install icon ကိုနှိပ်ပါ။',
          },
        },
      },
      {
        id: 'dashboard-overview',
        title: {
          en: '1.2 Dashboard KPIs, Language & Theme Customization',
          mm: '၁.၂ ပင်မစာမျက်နှာ KPI များ၊ ဘာသာစကားနှင့် အရောင်ပြောင်းခြင်း',
        },
        summary: {
          en: 'All daily numbers are calculated strictly in Myanmar Standard Time (Asia/Yangon, UTC+6:30) and MMK currency.',
          mm: 'နေ့စဉ်အရောင်းနှင့် အမြတ်စာရင်းအားလုံးကို မြန်မာစံတော်ချိန် (UTC+6:30) နှင့် ကျပ်ငွေ (MMK) ဖြင့် တိကျစွာ တွက်ချက်ပြသပေးပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/01-dashboard.webp',
            alt: {
              en: 'TallyMM Dashboard Overview in Myanmar UI',
              mm: 'TallyMM ပင်မစာမျက်နှာ (Dashboard) မြင်ကွင်း',
            },
            caption: {
              en: 'Dashboard showing today’s sales, transactions, monthly profit, low-stock & expiry alerts, and 7-day sales chart.',
              mm: 'ယနေ့အရောင်း၊ ဘောင်ချာအရေအတွက်၊ လစဉ်အမြတ်၊ လက်ကျန်နည်း/သက်တမ်းကုန်သတိပေးချက်နှင့် ၇ ရက်အရောင်းဂရပ်။',
            },
          },
        ],
        bullets: [
          {
            en: 'Top KPI Cards: Monitor Today’s Sales, Today’s Transactions, Monthly Revenue, Gross/Net Profit (visible to roles with View Cost & Profit), and Total Active Products.',
            mm: 'KPI ကတ်များ — ယနေ့ရောင်းအား၊ ယနေ့ဘောင်ချာအရေအတွက်၊ လစဉ်ဝင်ငွေ၊ အမြတ် (အရင်း/အမြတ်ကြည့်ခွင့်ရှိသူများသာ) နှင့် ကုန်ပစ္စည်းအရေအတွက်ကို တစ်ချက်တည်းမြင်နိုင်ပါသည်။',
          },
          {
            en: 'Actionable Alerts: Click Low Stock or Expiring Soon (within 30 days) cards to jump directly to Inventory management.',
            mm: 'သတိပေးချက်များ — လက်ကျန်နည်းပစ္စည်းနှင့် ရက် ၃၀ အတွင်း သက်တမ်းကုန်မည့်ပစ္စည်းများကို ချက်ချင်းစစ်ဆေးနိုင်ပါသည်။',
          },
          {
            en: 'Per-Device Personalization: Use the bottom-left Sidebar controls to toggle English / မြန်မာ, Dark / Light Mode, or click the Palette icon to pick from 6 curated accent colors (saved per device).',
            mm: 'စက်တစ်လုံးချင်းစီ စိတ်ကြိုက်ပြင်ဆင်မှု — ဘယ်ဘက် Sidebar အောက်ခြေမှ မြန်မာ/အင်္ဂလိပ်၊ အလင်း/အမှောင်မုဒ် နှင့် Palette ခလုတ်မှ အရောင် ၆ မျိုးကို ကိုယ်တိုင်ပြောင်းသုံးနိုင်ပါသည်။',
          },
        ],
      },
    ],
  },

  // ===========================================================================
  // CHAPTER 2: DAILY POS CHECKOUT & PAYMENTS
  // ===========================================================================
  {
    id: 'pos-checkout',
    badge: { en: 'Chapter 2', mm: 'အခန်း (၂)' },
    title: {
      en: 'POS Counter, Payments, Receipts & Refunds',
      mm: 'နေ့စဉ် POS အရောင်းကောင်တာ၊ ငွေရှင်းခြင်း၊ ပြေစာနှင့် ပြန်အမ်းငွေ',
    },
    description: {
      en: 'Fast touch & keyboard checkout with barcode scanning, multi-unit switching, 5 payment methods, offline sales queue, thermal/Bluetooth printing, and partial or full refunds.',
      mm: 'ဘားကုဒ်စကင်ဖတ်ရောင်းချခြင်း၊ ယူနစ်ပြောင်းရောင်းခြင်း၊ ငွေပေးချေမှု ၅ မျိုး၊ အော့ဖ်လိုင်းအရောင်း၊ အပူ/Bluetooth ပြေစာထုတ်ခြင်းနှင့် ပြန်အမ်းငွေလုပ်ငန်းစဉ်များ။',
    },
    icon: 'pos',
    planTag: 'BOTH',
    subsections: [
      {
        id: 'pos-cart',
        title: {
          en: '2.1 Adding Items, Scanning, Multi-Unit, Discounts & Hold Bills',
          mm: '၂.၁ ပစ္စည်းထည့်ခြင်း၊ ဘားကုဒ်ဖတ်ခြင်း၊ ယူနစ်ပြောင်းခြင်းနှင့် ဘေလ်ဆိုင်းငံ့ခြင်း',
        },
        summary: {
          en: 'Open POS from the sidebar for a distraction-free fullscreen selling workspace that works smoothly on desktop, tablet, and phone.',
          mm: 'Sidebar မှ POS (အရောင်းကောင်တာ) ကိုဖွင့်ပါက ဖုန်း၊ Tablet နှင့် PC အားလုံးတွင် မြန်ဆန်စွာရောင်းချနိုင်သော Fullscreen မျက်နှာပြင်ပေါ်လာပါမည်။',
        },
        screenshots: [
          {
            src: '/guide/02-pos-checkout.webp',
            alt: {
              en: 'TallyMM POS Checkout Screen with Cart and Toolbar',
              mm: 'TallyMM POS အရောင်းကောင်တာနှင့် ဈေးခြင်းမြင်ကွင်း',
            },
            caption: {
              en: 'POS product grid on the left, live cart panel on the right, and quick Camera Scanner / Bluetooth Printer / Customer Display icons in the top bar.',
              mm: 'ဘယ်ဘက်တွင် ကုန်ပစ္စည်းများ၊ ညာဘက်တွင် ဈေးခြင်းစာရင်းနှင့် အပေါ်ဘားတွင် ကင်မရာစကင်နာ၊ Bluetooth ပရင်တာနှင့် ဖောက်သည်မျက်နှာပြင် ခလုတ်များ။',
            },
          },
        ],
        steps: [
          {
            en: 'Add items by tapping product cards, typing name/SKU/barcode (F2), scanning with a USB/Bluetooth barcode scanner (works even without clicking the search box!), or tapping the Camera icon.',
            mm: 'ပစ္စည်းကတ်ကိုနှိပ်ခြင်း၊ ရှာဖွေရေးဘား (F2) တွင်ရိုက်ရှာခြင်း၊ USB/Bluetooth ဘားကုဒ်စကင်နာဖြင့် တိုက်ရိုက်ပစ်ဖတ်ခြင်း သို့မဟုတ် ကင်မရာခလုတ်နှိပ်၍ ဖတ်ခြင်းဖြင့် ဈေးခြင်းထဲထည့်ပါ။',
          },
          {
            en: 'Adjust quantities with + / − or type exact fractional quantities (e.g. 0.5 kg, 1.25 liter). For products with alternate packaging (e.g. Piece vs Carton), pick the unit directly from the unit dropdown in the cart.',
            mm: '+ / − ခလုတ်ဖြင့် အရေအတွက်ပြင်နိုင်ပြီး အလေးချိန်/အရည်ပစ္စည်းများ (kg, liter) အတွက် ဒသမကိန်း (ဥပမာ 0.5) ရိုက်ထည့်နိုင်ပါသည်။ ဖာ/ကတ်/ခု ယူနစ်များစွာရှိပါက ဈေးခြင်းအတွင်းမှ ယူနစ်တန်းပြောင်းရောင်းနိုင်ပါသည်။',
          },
          {
            en: 'Apply item discounts, cart discounts (% or fixed K), or a custom unit price (requires POS Price Override permission — shows a warning if below cost price). Active Promotions apply automatically using the Best Single Discount rule.',
            mm: 'ပစ္စည်းတစ်ခုချင်း လျှော့ဈေး၊ စုစုပေါင်းလျှော့ဈေး (% သို့ ကျပ်) သို့မဟုတ် ဈေးပြင်ရောင်းခြင်း (POS Price Override ခွင့်ပြုချက်ရှိသူ) ပြုလုပ်နိုင်ပါသည်။ ပရိုမိုးရှင်းများရှိပါက အမြင့်ဆုံးလျှော့ဈေး ၁ ခုကို အလိုအလျောက်တွက်ပေးပါသည်။',
          },
          {
            en: 'Need to serve the next customer while someone grabs another item? Click Hold Bill (F4) to park the cart and resume it anytime from the Held Bills button.',
            mm: 'ဖောက်သည်တစ်ဦး ပစ္စည်းထပ်ယူနေစဉ် နောက်လူကို အရင်ရှင်းပေးလိုပါက "ဆိုင်းငံ့ထားရန် (F4)" နှိပ်ထားပြီး နောက်မှ ပြန်ခေါ်ရှင်းနိုင်ပါသည်။',
          },
        ],
        table: {
          headers: [
            { en: 'Shortcut', mm: 'ဖြတ်လမ်းခလုတ်' },
            { en: 'Action in POS', mm: 'POS လုပ်ဆောင်ချက်' },
          ],
          rows: [
            [{ en: 'F2', mm: 'F2' }, { en: 'Focus product search / barcode input', mm: 'ပစ္စည်းရှာဖွေရေးဘားသို့ ချက်ချင်းသွားရန်' }],
            [{ en: 'F4', mm: 'F4' }, { en: 'Hold current cart bill', mm: 'လက်ရှိဘေလ်ကို ယာယီဆိုင်းငံ့ထားရန်' }],
            [{ en: 'F8', mm: 'F8' }, { en: 'Open Checkout Payment modal', mm: 'ငွေရှင်းမျက်နှာပြင် ဖွင့်ရန်' }],
            [{ en: 'F9', mm: 'F9' }, { en: 'Open Checkout with Customer focus (Credit/Loyalty)', mm: 'ဖောက်သည်ရွေးချယ်မှုဖြင့် ငွေရှင်းဖွင့်ရန် (အကြွေး/ပွိုင့်)' }],
            [{ en: 'Ctrl + Enter', mm: 'Ctrl + Enter' }, { en: 'Confirm & Complete sale inside Payment modal', mm: 'ငွေရှင်းမျက်နှာပြင်တွင် အရောင်းအတည်ပြုရန်' }],
            [{ en: 'Esc / ?', mm: 'Esc / ?' }, { en: 'Close modal or view Keyboard Shortcuts cheat sheet', mm: 'Modal ပိတ်ရန် သို့မဟုတ် ဖြတ်လမ်းခလုတ်စာရင်းကြည့်ရန်' }],
          ],
        },
      },
      {
        id: 'pos-payment-offline',
        title: {
          en: '2.2 5 Payment Methods, Mobile QR, Offline Mode & Customer Display',
          mm: '၂.၂ ငွေပေးချေမှု ၅ မျိုး၊ Mobile Banking QR၊ အော့ဖ်လိုင်းမုဒ်နှင့် ဖောက်သည်မျက်နှာပြင်',
        },
        summary: {
          en: 'Accept Cash, Card, KBZPay/WavePay, Credit (အကြွေး), or Split Payments — and keep selling smoothly even if the shop internet drops.',
          mm: 'ငွေသား၊ ကတ်၊ KBZPay/WavePay၊ အကြွေး သို့မဟုတ် ပေါင်းစပ်ပေးချေမှု ၅ မျိုးလုံး လက်ခံနိုင်ပြီး အင်တာနက်ပြတ်တောက်နေချိန်တွင်ပါ အရောင်းမရပ်ဘဲ ဆက်ရောင်းနိုင်ပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/03-payment-modal.webp',
            alt: {
              en: 'TallyMM Payment Modal showing 5 payment methods',
              mm: 'TallyMM ငွေရှင်းမျက်နှာပြင် (ငွေပေးချေမှု ၅ မျိုး)',
            },
            caption: {
              en: 'Payment dialog with Cash quick-tender buttons, Mobile Banking QR preview, Customer Credit/Loyalty selector, and Split Payment builder.',
              mm: 'ငွေသားအမြန်နှိပ်ခလုတ်များ၊ Mobile Banking QR၊ ဖောက်သည်အကြွေး/ပွိုင့် ရွေးချယ်မှုနှင့် ပေါင်းစပ်ပေးချေမှု မျက်နှာပြင်။',
            },
          },
        ],
        bullets: [
          {
            en: 'Cash: Requires an active open Cashier Shift. Tap quick MMK denomination buttons (Exact, 5,000, 10,000, etc.) to calculate Change automatically.',
            mm: 'ငွေသား (Cash) — ငွေကိုင်အလုပ်ချိန် (Shift) ဖွင့်ထားရန် လိုအပ်ပြီး ကျသင့်ငွေ/ပြန်အမ်းငွေကို အလိုအလျောက်တွက်ပေးပါသည်။',
          },
          {
            en: 'Mobile Banking (KBZPay / WavePay): Click the QR preview inside the Payment modal to enlarge your shop’s payment QR for the customer to scan, and optionally record the transaction reference number.',
            mm: 'မိုဘိုင်းဘဏ် (KBZPay / WavePay) — Settings တွင်တင်ထားသော ဆိုင် QR ကို နှိပ်ချဲ့ပြ၍ ဖောက်သည်အား စကင်ဖတ်ပေးချေစေနိုင်ပြီး Reference နံပါတ်မှတ်ထားနိုင်ပါသည်။',
          },
          {
            en: 'Credit (အကြွေး) & Partial Credit: Select a Customer (or quick-create one). If a Credit Limit is set on that customer, TallyMM automatically prevents exceeding the limit.',
            mm: 'အကြွေး (Credit) — ဖောက်သည်ရွေးပေးရမည်ဖြစ်ပြီး အကြွေးကန့်သတ်ပမာဏ (Credit Limit) သတ်မှတ်ထားပါက ကျော်လွန်ရောင်းချမိခြင်းမှ အလိုအလျောက်တားပေးပါသည်။',
          },
          {
            en: 'Split Payment (ပေါင်းစပ်ပေးချေမှု): Combine multiple methods on one bill (e.g. K 10,000 Cash + K 15,000 KBZPay + K 5,000 Credit Due).',
            mm: 'ပေါင်းစပ်ပေးချေမှု (Split) — ဘောင်ချာတစ်စောင်တည်းတွင် ငွေသား + KBZPay + အကြွေး စသည်ဖြင့် ပေါင်းရှင်းနိုင်ပါသည်။',
          },
          {
            en: 'Offline POS Queue (Free & Pro): When internet disconnects, completed sales save safely to your device with an Offline Receipt and automatically sync to the cloud once internet returns.',
            mm: 'အော့ဖ်လိုင်းမုဒ် (Free & Pro နှစ်မျိုးလုံးပါဝင်) — အင်တာနက်ပြတ်သွားပါက အရောင်းများကို စက်ထဲတွင် ယာယီသိမ်းပြီး အော့ဖ်လိုင်းပြေစာထုတ်ပေးနိုင်ကာ အင်တာနက်ပြန်ရချိန်တွင် အလိုအလျောက် Sync လုပ်ပေးပါသည်။',
          },
          {
            en: 'Customer Facing Display (Pro): Click the Monitor icon on the POS toolbar to open /pos/display on a second screen/tablet showing live cart items, totals, and your payment QR.',
            mm: 'ဖောက်သည်မျက်နှာပြင် (Pro) — POS အပေါ်ဘားရှိ Monitor ခလုတ်ကိုနှိပ်၍ ဒုတိယစခရင်/Tablet တွင် ဖောက်သည်အတွက် ဈေးနှုန်းနှင့် QR ကို တိုက်ရိုက်ပြသနိုင်ပါသည်။',
          },
        ],
      },
      {
        id: 'pos-receipt-refund',
        title: {
          en: '2.3 Thermal Receipts (80mm / 58mm / Bluetooth), A4 Invoices & Refunds',
          mm: '၂.၃ အပူပြေစာ (80mm / 58mm / Bluetooth)၊ A4 ဘောင်ချာနှင့် ပြန်အမ်း/ပယ်ဖျက်ခြင်း',
        },
        summary: {
          en: 'Print receipts immediately after checkout or reprint/refund any historical bill from the Sales History page.',
          mm: 'ငွေရှင်းပြီးတာနှင့် ပြေစာတန်းထုတ်နိုင်သလို အရောင်းမှတ်တမ်း (/sales) မှလည်း ဘောင်ချာပြန်ထုတ်ခြင်းနှင့် ပြန်အမ်း/ပယ်ဖျက်ခြင်းများ လုပ်ဆောင်နိုင်ပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/04-receipt-bluetooth.webp',
            alt: {
              en: 'Thermal Receipt Modal with 80mm/58mm selector and BT Print button',
              mm: '80mm/58mm ရွေးချယ်မှုနှင့် BT ပရင့်ခလုတ်ပါ အပူပြေစာမြင်ကွင်း',
            },
            caption: {
              en: 'Thermal receipt preview supporting both 80mm and 58mm paper widths, standard Print (Driver/RawBT), and 1-tap Direct Bluetooth Print (BT Print).',
              mm: '80mm နှင့် 58mm စက္ကူအရွယ်အစား ရွေးချယ်နိုင်ပြီး ပုံမှန် Print (Driver/RawBT) နှင့် 1-tap BT ပရင့် နှစ်မျိုးလုံး ပါဝင်ပါသည်။',
            },
          },
        ],
        bullets: [
          {
            en: 'Paper Size Memory: Choose 80mm or 58mm at the top of the receipt modal — TallyMM remembers your counter’s paper width automatically.',
            mm: 'စက္ကူဆိုဒ် မှတ်သားမှု — 80mm သို့မဟုတ် 58mm ရွေးထားလိုက်ရုံဖြင့် နောက်တစ်ကြိမ်အတွက် အလိုအလျောက်မှတ်ထားပေးပါသည်။',
          },
          {
            en: 'A4 Formal Invoice & Delivery Order: Open any sale in /sales to print an A4 Formal Invoice or Delivery Order (prices hidden for dispatch).',
            mm: 'A4 ဘောင်ချာနှင့် ပစ္စည်းပို့လွှာ — /sales မှ မည်သည့်ဘောင်ချာကိုမဆို A4 Formal Invoice သို့မဟုတ် ဈေးနှုန်းမပါသော Delivery Order ထုတ်နိုင်ပါသည်။',
          },
          {
            en: 'Partial Refund, Full Refund & Void: From /sales, authorized staff (with Process Refund/Void capability) can return specific item quantities or void an entire bill. Stock, customer credit, loyalty points, and cash drawer entries are automatically reversed.',
            mm: 'တစ်စိတ်တစ်ပိုင်း/အပြည့် ပြန်အမ်းငွေနှင့် ပယ်ဖျက်ခြင်း — ခွင့်ပြုချက်ရှိသူများသည် /sales မှ ပစ္စည်းအချို့ကိုသာ ပြန်အမ်းခြင်း သို့မဟုတ် ဘောင်ချာတစ်ခုလုံး ပယ်ဖျက်ခြင်းပြုလုပ်နိုင်ပြီး ကုန်လက်ကျန်၊ အကြွေး၊ ပွိုင့်နှင့် ငွေသေတ္တာစာရင်းများကို အလိုအလျောက်ပြန်ညှိပေးပါသည်။',
          },
        ],
      },
    ],
  },

  // ===========================================================================
  // CHAPTER 3: CASHIER SHIFTS & CASH DRAWER
  // ===========================================================================
  {
    id: 'shifts',
    badge: { en: 'Chapter 3', mm: 'အခန်း (၃)' },
    title: {
      en: 'Cashier Shifts & Cash Drawer Control (X / Z-Reports)',
      mm: 'ငွေကိုင်အလုပ်ချိန်နှင့် ငွေသေတ္တာထိန်းချုပ်ခြင်း (X / Z-Report)',
    },
    description: {
      en: 'Eliminate register discrepancies by tracking opening float, cash sales, paid-in/paid-out movements, physical closing counts, and printable X/Z-Reports.',
      mm: 'အဖွင့်လက်ကျန်ငွေ၊ ငွေသားအရောင်း၊ ငွေသွင်း/ငွေထုတ်နှင့် အပိတ်လက်တွေ့ငွေရေတွက်မှုများကို တိကျစွာစစ်ဆေးပြီး ငွေကွာဟမှုမရှိအောင် ထိန်းချုပ်ခြင်း။',
    },
    icon: 'shifts',
    planTag: 'BOTH',
    subsections: [
      {
        id: 'shift-workflow',
        title: {
          en: '3.1 Opening a Shift, Cash Movements & Closing Z-Report',
          mm: '၃.၁ အလုပ်ချိန်ဖွင့်ခြင်း၊ ငွေသွင်း/ငွေထုတ် နှင့် အပိတ် Z-Report ထုတ်ခြင်း',
        },
        summary: {
          en: 'Cashiers must open a Shift before taking any Cash payment in POS, ensuring every Kyat entering or leaving the drawer is accounted for.',
          mm: 'POS တွင် ငွေသားအရောင်းလက်ခံရန် ငွေကိုင်အလုပ်ချိန် (Shift) ဖွင့်ထားရမည်ဖြစ်သောကြောင့် ငွေသေတ္တာအဝင်အထွက်အားလုံး စာရင်းအတိအကျကျန်ရှိပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/05-shifts-zreport.webp',
            alt: {
              en: 'Shift Z-Report Thermal Print Modal',
              mm: 'အလုပ်ချိန်ပိတ် စာရင်းချုပ် (Shift Z-Report) မြင်ကွင်း',
            },
            caption: {
              en: 'Thermal Shift Z-Report displaying opening float, cash sales, paid-in/out, expected vs actual cash variance, and signature line.',
              mm: 'အဖွင့်ငွေ၊ ငွေသားအရောင်း၊ ငွေသွင်း/ထုတ်၊ ရှိသင့်ငွေနှင့် လက်တွေ့ငွေကွာခြားချက်၊ လက်မှတ်နေရာပါ Z-Report။',
            },
          },
        ],
        steps: [
          {
            en: 'Start of Day / Shift: Go to Shifts (/shifts), enter the starting cash float in your drawer (e.g. K 50,000 for change), and click Open Shift.',
            mm: 'ဆိုင်ဖွင့်ချိန် — Shifts (/shifts) သို့သွားပြီး ငွေသေတ္တာထဲရှိ အဖွင့်အမ်းငွေ (ဥပမာ ၅၀,၀၀၀ ကျပ်) ရိုက်ထည့်၍ "အလုပ်ချိန်ဖွင့်ရန်" နှိပ်ပါ။',
          },
          {
            en: 'During Shift (Paid-In / Paid-Out): If the owner adds extra change (+Paid In) or takes cash for tea/delivery (−Paid Out), record it under Cash Drawer Movement with a note.',
            mm: 'အလုပ်ချိန်အတွင်း — အမ်းငွေထပ်ထည့်ခြင်း (+ငွေသွင်း) သို့မဟုတ် အသေးသုံး/ကယ်ရီခထုတ်ခြင်း (−ငွေထုတ်) ရှိပါက မှတ်ချက်နှင့်တကွ စာရင်းသွင်းပါ။',
          },
          {
            en: 'Mid-Shift Check (X-Report): Click View X-Report anytime while the shift is still open to verify current expected cash without closing.',
            mm: 'ကြားဖြတ်စစ်ဆေးခြင်း (X-Report) — အလုပ်ချိန်မပိတ်ဘဲ လက်ရှိရှိသင့်ငွေကို X-Report ဖွင့်ကြည့်/ပရင့်ထုတ်နိုင်ပါသည်။',
          },
          {
            en: 'End of Shift (Close & Z-Report): Count physical cash in the drawer, enter Actual Cash, and click Close Shift. TallyMM computes Variance (Balanced / Over / Short) and opens the printable Z-Report with signature line.',
            mm: 'အလုပ်ချိန်ပိတ်ခြင်း (Z-Report) — ငွေသေတ္တာထဲရှိ တကယ့်ငွေကိုရေတွက်ပြီး Actual Cash ဖြည့်၍ ပိတ်ပါ။ ကွာခြားချက် (ကိုက်ညီ/ပို/လို) ကို ချက်ချင်းတွက်ပြပြီး လက်မှတ်ထိုးရန် Z-Report ထုတ်ပေးပါသည်။',
          },
        ],
        callout: {
          kind: 'info',
          title: {
            en: 'Expected Cash Formula',
            mm: 'ရှိသင့်ငွေ (Expected Cash) တွက်ချက်ပုံ',
          },
          body: {
            en: 'Expected Cash = Opening Cash + Cash Sales (+ Cash Debt Repayments) + Paid-In − Paid-Out − Cash Refunds. Variance = Actual Cash − Expected Cash.',
            mm: 'ရှိသင့်ငွေ = အဖွင့်ငွေ + ငွေသားအရောင်း (+ ငွေသားအကြွေးဆပ်ငွေ) + ငွေသွင်း − ငွေထုတ် − ငွေသားပြန်အမ်းငွေ။ ကွာခြားချက် = လက်တွေ့ငွေ − ရှိသင့်ငွေ။',
          },
        },
      },
    ],
  },

  // ===========================================================================
  // CHAPTER 4: HARDWARE SETUP (BLUETOOTH PRINTERS & BARCODE SCANNERS)
  // ===========================================================================
  {
    id: 'hardware',
    badge: { en: 'Chapter 4', mm: 'အခန်း (၄)' },
    title: {
      en: 'Hardware Setup: Bluetooth Printers & Barcode Scanners',
      mm: 'ပရင်တာနှင့် ဘားကုဒ်စကင်နာ ချိတ်ဆက်အသုံးပြုနည်း',
    },
    description: {
      en: 'Connect 58mm/80mm BLE thermal printers directly from Chrome/Edge with crisp Myanmar Unicode, set up RawBT for Classic BT 2.0 printers, or pair USB/Bluetooth barcode scanners.',
      mm: '58mm/80mm Bluetooth အပူပရင်တာများကို Chrome/Edge မှ မြန်မာစာမပျက်ဘဲ တိုက်ရိုက်ချိတ်ဆက်နည်း၊ BT 2.0 အဟောင်းများအတွက် RawBT နည်းနှင့် ဘားကုဒ်စကင်နာ ချိတ်ဆက်နည်း။',
    },
    icon: 'hardware',
    planTag: 'BOTH',
    subsections: [
      {
        id: 'bluetooth-printer',
        title: {
          en: '4.1 Direct Web Bluetooth Thermal Printer (58mm / 80mm — Recommended)',
          mm: '၄.၁ Direct Web Bluetooth အပူပရင်တာ တိုက်ရိုက်ချိတ်ဆက်နည်း (58mm / 80mm)',
        },
        summary: {
          en: 'No third-party print app required for BLE 4.0+ / Dual-Mode ESC/POS printers on Chrome or Edge (Android, Windows, macOS). TallyMM renders full Myanmar Unicode and your shop logo cleanly as 203-DPI thermal graphics.',
          mm: 'Android, Windows သို့မဟုတ် macOS ပေါ်ရှိ Chrome/Edge တွင် BLE 4.0+ / Dual-Mode ESC/POS ပရင်တာများကို ကြားခံ App မလိုဘဲ တိုက်ရိုက်ထုတ်နိုင်ပြီး မြန်မာစာ Unicode နှင့် ဆိုင် Logo များ မပျက်ဘဲ ကြည်လင်စွာထွက်ပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/13-bluetooth-settings.webp',
            alt: {
              en: 'Direct Bluetooth Thermal Printer Settings Panel',
              mm: 'Bluetooth အပူပရင်တာ တိုက်ရိုက်ချိတ်ဆက်မှု ဆက်တင်ကတ်',
            },
            caption: {
              en: 'Per-device Bluetooth printer controls in Settings: Connect, Test Print (EN + MM), Paper Width, Speed, Darkness, Auto-Cut, Cash Drawer Kick, and POS Auto-Print.',
              mm: 'Settings ရှိ စက်တစ်လုံးချင်း Bluetooth ပရင်တာဆက်တင် — ချိတ်ဆက်ခြင်း၊ စမ်းသပ်ပရင့် (EN+MM)၊ စက္ကူအကျယ်၊ ပို့နှုန်း၊ မင်အရင့်၊ Auto-Cut နှင့် ငွေသေတ္တာဖွင့်ခြင်း။',
            },
          },
        ],
        steps: [
          {
            en: 'Turn on your Bluetooth thermal printer and make sure Bluetooth (and Location on Android) is turned on in your device settings.',
            mm: 'Bluetooth အပူပရင်တာကို ပါဝါဖွင့်ပြီး သင့်ဖုန်း/ကွန်ပျူတာတွင် Bluetooth ဖွင့်ထားပါ (Android တွင် Location ပါ ဖွင့်ထားရန် လိုအပ်တတ်သည်)။',
          },
          {
            en: 'Click the Bluetooth icon on the POS top bar (available to all staff including Cashiers!) or open Settings (/settings) → "Direct Bluetooth Thermal Printer", select your paper width (80mm or 58mm), and click "Connect Bluetooth Printer".',
            mm: 'POS အပေါ်ဘားရှိ Bluetooth ခလုတ် (Cashier များအပါအဝင် ဝန်ထမ်းအားလုံး သုံးနိုင်သည်) သို့မဟုတ် Settings (/settings) ရှိ "Bluetooth အပူပရင်တာ တိုက်ရိုက်ချိတ်ဆက်မှု" ကတ်တွင် စက္ကူအကျယ် (80mm သို့ 58mm) ရွေးပြီး "Bluetooth ပရင်တာချိတ်ရန်" နှိပ်ပါ။',
          },
          {
            en: 'Select your printer from the browser Bluetooth list (e.g. XP-58, XP-80, MPT-II, RPP02N, Gprinter) and tap Pair.',
            mm: 'Browser Bluetooth စာရင်းထဲမှ သင့်ပရင်တာအမည် (ဥပမာ XP-58, XP-80, RPP02N, Gprinter) ကိုရွေး၍ Pair လုပ်ပါ။',
          },
          {
            en: 'Click "Test Print (EN + MM)" to verify Myanmar text clarity. If lines look broken or skipped on a budget printer, change Speed to "Safe Mode (20B)" and test again. Adjust Darkness slider if ink is too light or dark.',
            mm: '"စမ်းသပ်ပရင့်ထုတ်ရန် (EN + MM)" နှိပ်၍ မြန်မာစာကြည်လင်မှုစစ်ပါ။ ဈေးသက်သာပရင်တာများတွင် စာကြောင်းပျက်နေပါက Speed ကို "စိတ်ချမုဒ် (20B)" ပြောင်းပြီး ထပ်စမ်းပါ။ မင်ဖျော့/ရင့်နေပါက Darkness slider ချိန်ညှိပါ။',
          },
          {
            en: 'Optional: Enable "Auto-print after POS checkout" for hands-free printing, "Auto-Cut" (80mm cutters), and "Kick RJ11 Cash Drawer" (triggers automatically on fresh cash sales only). You can also connect/disconnect anytime via the Bluetooth icon on the POS toolbar.',
            mm: 'စိတ်ကြိုက်ရွေးချယ်မှု — POS ငွေရှင်းပြီးတာနှင့် အလိုအလျောက်ပရင့်ထုတ်ခြင်း၊ Auto-Cut (80mm) နှင့် RJ11 ငွေသေတ္တာဖွင့်ခြင်း (ငွေသားအရောင်းသစ်များတွင်သာ ဖွင့်သည်) တို့ကို ဖွင့်ထားနိုင်ပါသည်။ POS အပေါ်ဘားရှိ Bluetooth icon မှလည်း အမြန်ချိတ်/ဖြုတ်နိုင်ပါသည်။',
          },
        ],
        table: {
          headers: [
            { en: 'Device / Printer Type', mm: 'စက်နှင့် ပရင်တာအမျိုးအစား' },
            { en: 'Recommended Method', mm: 'အကြံပြုနည်းလမ်း' },
            { en: 'Notes', mm: 'မှတ်ချက်' },
          ],
          rows: [
            [
              { en: 'Android / Windows / Mac Chrome + BLE 4.0+ Printer', mm: 'Android / Windows / Mac Chrome + BLE 4.0+ ပရင်တာ' },
              { en: 'Direct BT Print (Built-in)', mm: 'Direct BT ပရင့် (Built-in)' },
              { en: '1-tap print, zero bridge app, crisp Myanmar Unicode', mm: 'ကြားခံ App မလို၊ 1-tap ထုတ်နိုင်၊ မြန်မာစာမပျက်' },
            ],
            [
              { en: 'Android + Classic Bluetooth 2.0 (SPP-only) Printer', mm: 'Android + Classic Bluetooth 2.0 ပရင်တာအဟောင်း' },
              { en: 'RawBT Print Service + Standard Print', mm: 'RawBT App + ပုံမှန် Print ခလုတ်' },
              { en: 'Install RawBT from Play Store, pair printer inside RawBT, enable Android Print Service', mm: 'Play Store မှ RawBT တင်ပြီး Android Print Service ဖွင့်ထားပါက မြန်မာစာအပြည့်ထွက်သည်' },
            ],
            [
              { en: 'Windows PC + USB / LAN / BT Thermal Printer', mm: 'Windows PC + USB / LAN / BT ပရင်တာ' },
              { en: 'OS Printer Driver + Standard Print', mm: 'Windows Driver + ပုံမှန် Print ခလုတ်' },
              { en: 'Use Chrome --kiosk-printing flag for silent 1-click printing', mm: 'Chrome --kiosk-printing ဖွင့်ထားပါက Print dialog မပေါ်ဘဲ 1-click ထုတ်နိုင်' },
            ],
            [
              { en: 'iPhone / iPad (iOS Safari)', mm: 'iPhone / iPad (iOS Safari)' },
              { en: 'AirPrint Wi-Fi/LAN Printer + Standard Print', mm: 'AirPrint Wi-Fi/LAN ပရင်တာ + ပုံမှန် Print' },
              { en: 'Apple iOS does not allow Web Bluetooth; AirPrint thermal models work directly', mm: 'iOS တွင် Apple က Web Bluetooth ပိတ်ထား၍ AirPrint ပရင်တာများသာ တိုက်ရိုက်ရသည်' },
            ],
          ],
        },
      },
      {
        id: 'barcode-scanner',
        title: {
          en: '4.2 USB / Bluetooth Barcode Scanners & Phone Camera Scanner',
          mm: '၄.၂ USB / Bluetooth ဘားကုဒ်စကင်နာနှင့် ဖုန်းကင်မရာစကင်နာ',
        },
        summary: {
          en: 'TallyMM supports both hardware HID keyboard-wedge barcode scanners (wired USB or wireless Bluetooth) and built-in phone/tablet camera scanning.',
          mm: 'ကြိုးတပ် USB နှင့် Bluetooth ဘားကုဒ်စကင်နာ (HID Mode) များအပြင် ဖုန်းကင်မရာဖြင့် ဘားကုဒ်ဖတ်ခြင်းကိုပါ အသင့်ထည့်သွင်းထားပါသည်။',
        },
        bullets: [
          {
            en: 'Hardware Scanner Setup: Ensure your USB or Bluetooth scanner is set to HID (Keyboard Mode) with Enter Suffix (factory default on 95% of scanners). Pair Bluetooth scanners directly in your device’s OS Bluetooth menu.',
            mm: 'Hardware စကင်နာ — USB သို့ Bluetooth စကင်နာကို HID (Keyboard Mode) + Enter Suffix ထားပါ (စက်ရုံထုတ်အတိုင်း အများစုပါပြီးသား)။ Bluetooth စကင်နာကို ဖုန်း/PC Bluetooth Settings တွင် Pair လုပ်ရုံသာဖြစ်သည်။',
          },
          {
            en: 'Zero-Click POS Scanning: On the POS screen, scan any barcode directly without clicking the search bar — TallyMM automatically detects rapid scanner bursts, strips AIM prefixes, matches UPC-A ↔ EAN-13 codes, adds the item to cart, and plays a confirmation beep.',
            mm: 'Click နှိပ်စရာမလိုဘဲ စကင်ဖတ်ခြင်း — POS စာမျက်နှာတွင် ရှာဖွေရေးဘားကို click မနှိပ်ထားဘဲ ဘားကုဒ်ပစ်လိုက်ရုံဖြင့် ဈေးခြင်းထဲတန်းဝင်ပြီး Beep အသံမြည်ပေးပါသည်။',
          },
          {
            en: 'Mobile On-Screen Keyboard Tip: When a Bluetooth HID scanner is paired to Android, enable "Show on-screen keyboard" in Android Physical Keyboard settings so you can still type cash amounts easily.',
            mm: 'Android ဖုန်းအတွက် အကြံပြုချက် — Bluetooth စကင်နာချိတ်ထားစဉ် ဖုန်းကီးဘုတ်ပေါ်နေစေရန် Android Settings → Physical Keyboard → "Show on-screen keyboard" ကို ဖွင့်ထားပါ။',
          },
          {
            en: 'Phone Camera Scanner: Tap the Camera icon on POS, Product Form, or Stocktake to scan EAN-13, UPC-A, Code-128, and QR codes using your rear camera.',
            mm: 'ဖုန်းကင်မရာစကင်နာ — POS၊ ကုန်ပစ္စည်းအသစ်ထည့်ခြင်းနှင့် Stocktake တို့တွင် ကင်မရာခလုတ်နှိပ်၍ နောက်ကင်မရာဖြင့် တိုက်ရိုက်ဘားကုဒ်ဖတ်နိုင်ပါသည်။',
          },
        ],
      },
    ],
  },

  // ===========================================================================
  // CHAPTER 5: PRODUCTS, MULTI-UNIT, BARCODE STICKERS & EXCEL MIGRATION
  // ===========================================================================
  {
    id: 'products-excel',
    badge: { en: 'Chapter 5', mm: 'အခန်း (၅)' },
    title: {
      en: 'Products, Multi-Unit Packaging, Barcode Stickers & Excel Import',
      mm: 'ကုန်ပစ္စည်းစီမံခြင်း၊ ယူနစ်ခွဲရောင်းခြင်း၊ ဘားကုဒ်စတစ်ကာနှင့် Excel သွင်း/ထုတ်',
    },
    description: {
      en: 'Organize products with categories, photos, expiry dates, fractional units, alternate wholesale/retail packaging, printable thermal barcode stickers, and 24-sheet Excel bulk migration.',
      mm: 'အမျိုးအစားခွဲခြင်း၊ ပစ္စည်းဓာတ်ပုံနှင့် သက်တမ်းကုန်ရက်ထည့်ခြင်း၊ ဖာ/ကတ်/ခု ယူနစ်ခွဲရောင်းခြင်း၊ ဘားကုဒ်စတစ်ကာထုတ်ခြင်းနှင့် Excel ဖြင့် အစုလိုက်သွင်း/ထုတ်ခြင်း။',
    },
    icon: 'products',
    planTag: 'BOTH',
    subsections: [
      {
        id: 'products-catalog',
        title: {
          en: '5.1 Adding Products, Fractional Units & Multi-Unit Packaging',
          mm: '၅.၁ ကုန်ပစ္စည်းထည့်ခြင်း၊ ဒသမယူနစ်နှင့် ဖာ/ကတ်/ခု (Multi-Unit) သတ်မှတ်ခြင်း',
        },
        summary: {
          en: 'Manage both English & Myanmar product names, cost/selling prices, low-stock thresholds, expiry dates, and wholesale packaging units in one screen.',
          mm: 'အင်္ဂလိပ်/မြန်မာ ပစ္စည်းအမည်၊ အရင်း/အရောင်းဈေး၊ လက်ကျန်သတိပေးချက်၊ သက်တမ်းကုန်ရက်နှင့် လက်ကား/လက်လီ ယူနစ်များကို တစ်နေရာတည်းတွင် စီမံနိုင်ပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/06-products.webp',
            alt: {
              en: 'TallyMM Products Management Catalog',
              mm: 'TallyMM ကုန်ပစ္စည်းစာရင်း စီမံခန့်ခွဲမှုမျက်နှာပြင်',
            },
            caption: {
              en: 'Products table with search, category filter, stock status badges, cost/selling margins, barcode sticker shortcut, and edit controls.',
              mm: 'ရှာဖွေရေး၊ အမျိုးအစားစစ်ထုတ်မှု၊ လက်ကျန်အခြေအနေ၊ အရင်း/အရောင်းဈေးနှင့် ဘားကုဒ်စတစ်ကာထုတ် ခလုတ်များပါ ကုန်ပစ္စည်းစာရင်း။',
            },
          },
        ],
        bullets: [
          {
            en: 'Fractional Quantities: Choose units like kg, g, liter, or ml to track and sell decimal quantities up to 3 decimal places (e.g. 0.250 kg). Integer units (pcs, bottle, pack) enforce whole-number inventory.',
            mm: 'ဒသမယူနစ်များ — kg, g, liter, ml စသည့်ယူနစ်များတွင် ဒသမ ၃ နေရာအထိ (ဥပမာ 0.250 kg) တိကျစွာ သိုလှောင်/ရောင်းချနိုင်ပါသည်။',
          },
          {
            en: 'Multi-Unit Packaging (Pro): Define your smallest selling unit as the Base Unit (e.g. 1 Can = K 1,200), then add Alternate Units such as "Pack (6 Cans) = K 6,800" or "Case (24 Cans) = K 26,000" with their own barcodes. Selling 1 Case automatically deducts 24 Cans from stock!',
            mm: 'ယူနစ်ခွဲရောင်းချခြင်း (Pro) — အသေးဆုံးယူနစ် (ဥပမာ ၁ ဗူး = ၁,၂၀၀ ကျပ်) ကို Base ထားပြီး "၁ ကတ် (၆ ဗူး) = ၆,၈၀၀ ကျပ်"၊ "၁ ဖာ (၂၄ ဗူး) = ၂၆,၀၀၀ ကျပ်" နှင့် သီးခြားဘားကုဒ်ထည့်ထားပါက ၁ ဖာရောင်းချိန်တွင် စတော့မှ ၂၄ ဗူး အလိုအလျောက်နုတ်ပေးပါသည်။',
          },
          {
            en: 'Safe Archiving: Deactivating a product hides it from POS while preserving all historical sales and profit reports.',
            mm: 'ပစ္စည်းပိတ်သိမ်းခြင်း — မရောင်းတော့သောပစ္စည်းကို ဖျက်/ပိတ်လိုက်ပါက ယခင်အရောင်းမှတ်တမ်းနှင့် အမြတ်စာရင်းများ မပျက်စီးဘဲ POS မှသာ ဖျောက်ပေးပါသည်။',
          },
        ],
      },
      {
        id: 'barcode-stickers-excel',
        title: {
          en: '5.2 Barcode Sticker Printing & 24-Sheet Excel Bulk Import / Backup',
          mm: '၅.၂ ဘားကုဒ်စတစ်ကာထုတ်ခြင်း နှင့် Excel ဖြင့် အစုလိုက်သွင်း/Backup ထုတ်ခြင်း',
        },
        summary: {
          en: 'Print crisp Code-128B shelf/product labels for items without factory barcodes, and onboard hundreds of products or back up your entire shop in one Excel file.',
          mm: 'စက်ရုံဘားကုဒ်မပါသော ပစ္စည်းများအတွက် Code-128B စတစ်ကာထုတ်နိုင်သလို Excel ဖိုင်တစ်ဖိုင်တည်းဖြင့် ပစ္စည်းရာချီသွင်းခြင်းနှင့် ဆိုင်ဒေတာအားလုံး Backup သိမ်းခြင်း ပြုလုပ်နိုင်ပါသည်။',
        },
        screenshots: [
          {
            src: '/guide/07-barcode-sticker.webp',
            alt: {
              en: 'Code-128B Barcode Sticker Print Modal',
              mm: 'Code-128B ဘားကုဒ်စတစ်ကာ ထုတ်ယူမှုမျက်နှာပြင်',
            },
            caption: {
              en: 'Barcode Sticker generator with crisp Code-128B SVG output for 50×30mm and 40×30mm thermal label rolls or A4 sticker sheets.',
              mm: '50×30mm၊ 40×30mm စတစ်ကာလိပ်နှင့် A4 စာရွက်များအတွက် ကြည်လင်သော Code-128B ဘားကုဒ်စတစ်ကာ ဖန်တီးမှု။',
            },
          },
        ],
        steps: [
          {
            en: 'Barcode Stickers: On /products, click the Barcode icon on any product, choose copies count and paper format (50×30mm roll, 40×30mm roll, or A4 sheet), toggle Shop Name / Price visibility, and click Print Labels.',
            mm: 'ဘားကုဒ်စတစ်ကာ — /products တွင် ပစ္စည်းဘေးရှိ ဘားကုဒ်ခလုတ်ကိုနှိပ်ပြီး အရေအတွက်နှင့် စတစ်ကာဆိုဒ် (50×30mm, 40×30mm သို့ A4) ရွေး၍ ပရင့်ထုတ်ပါ။',
          },
          {
            en: 'Excel Bulk Import (Pro): Go to Settings (/settings) → Data Migration, click "Download Template (.xlsx)", read the bilingual Instructions sheet, fill Amber-highlighted required columns (e.g. Categories & Products), and upload the file.',
            mm: 'Excel ဖြင့် အစုလိုက်သွင်းခြင်း (Pro) — Settings → Data Migration တွင် "Template ဒေါင်းလုဒ်" ဆွဲပြီး အဝါရောင် (မဖြစ်မနေဖြည့်ရမည့်) ကော်လံများကိုဖြည့်၍ ပြန်တင်လိုက်ရုံဖြင့် ပစ္စည်းအများကြီး တစ်ပြိုင်တည်းဝင်သွားပါမည်။',
          },
          {
            en: 'Full Store Backup (Pro): Click "Export All Store Data (.xlsx)" regularly to save a complete 24-sheet backup of products, customers, suppliers, sales, shifts, expenses, and settings onto your own PC/Google Drive.',
            mm: 'ဆိုင်ဒေတာ Backup သိမ်းခြင်း (Pro) — "ဒေတာအားလုံး Excel ထုတ်ရန်" ကို ပုံမှန်နှိပ်၍ သင့်ကွန်ပျူတာ/Google Drive တွင် စိတ်ချစွာ သိမ်းဆည်းထားနိုင်ပါသည်။',
          },
        ],
      },
    ],
  },
];

/* Collections admin prototype — vanilla JS, hash routed, no build step.
   Routes:  #/                      list
            #/t/<IRN>               transaction detail
            #/t/<IRN>?s=<state>&m=<modal>   jump straight to a state / modal (for review) */

const A = (n) => `assets/${n}`;
const inr = (n) => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ---------- inline icons (not in the exported Figma assets) ---------- */
const svg = (d, extra = "") =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const I = {
  back: svg('<path d="M19 12H5M12 19l-7-7 7-7"/>'),
  refund: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
  circleCheck: svg('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'),
  alert: svg('<path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3"/><path d="M12 9v4M12 17h.01"/>'),
  circleAlert: svg('<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>'),
  circleX: svg('<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>'),
  x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  info: svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'),
  pause: svg('<circle cx="12" cy="12" r="10"/><path d="M10 15V9M14 15V9"/>'),
  chevDown: svg('<path d="m6 9 6 6 6-6"/>'),
  chevRight: svg('<path d="m9 18 6-6-6-6"/>'),
};

/* ---------- data ---------- */
const TXNS = [
  { irn: "YEURB4FS404G", date: "29/10/26", time: "3:32 PM", order: "ORD-88421", customer: "Rahul Verma", method: "UPI Intent", utr: "407813414008", amount: 2590, status: "Refunded" },
  { irn: "ZD8Y3K2F6T", date: "29/10/26", time: "3:30 PM", order: "ORD-88420", customer: "Ananya Iyer", method: "Credit Card", utr: "–", amount: 12499, status: "Failed" },
  { irn: "LJ3M0K9W5X", date: "29/10/26", time: "3:27 PM", order: "ORD-88419", customer: "Karthik Rao", method: "UPI QR", utr: "407813413992", amount: 850, status: "Success" },
  { irn: "QJ7P2T5D8H", date: "29/10/26", time: "3:24 PM", order: "ORD-88418", customer: "Meera Nair", method: "Net Banking", utr: "–", amount: 6750, status: "Pending" },
  { irn: "QJ7P2T5D8J", date: "29/10/26", time: "3:21 PM", order: "ORD-88417", customer: "Imran Sheikh", method: "Debit Card", utr: "407813413970", amount: 1299, status: "Success" },
  { irn: "RT5N8V2C1B", date: "29/10/26", time: "3:18 PM", order: "ORD-88416", customer: "Sneha Kulkarni", method: "UPI Intent", utr: "407813413951", amount: 3200, status: "Refund initiated" },
  { irn: "WK2P7D4M9S", date: "29/10/26", time: "3:15 PM", order: "ORD-88415", customer: "Arjun Mehta", method: "Wallet", utr: "–", amount: 499, status: "Failed" },
  { irn: "HB6C3X8Z2Q", date: "29/10/26", time: "3:11 PM", order: "ORD-88414", customer: "Divya Reddy", method: "Credit Card", utr: "407813413902", amount: 18750, status: "Success" },
  { irn: "PN4T9G1L7E", date: "29/10/26", time: "3:08 PM", order: "ORD-88413", customer: "Rohit Gupta", method: "UPI Collect", utr: "407813413887", amount: 1050, status: "Success" },
  { irn: "MC8Y2F6R3A", date: "29/10/26", time: "3:05 PM", order: "ORD-88412", customer: "Pooja Singh", method: "EMI", utr: "407813413860", amount: 24990, status: "Success" },
];
const STATUS_DOT = { Refunded: "#2f7cf6", Failed: "#e5484d", Success: "#12a150", Pending: "#f5a623", "Refund initiated": "#533cd2" };
const STATUS_STATE = { Refunded: "refunded", Failed: "failed", Success: "success", Pending: "pending", "Refund initiated": "initiated" };

/* mutable per-transaction state (so the refund flow actually moves a payment between states) */
const live = {}; // irn -> { state, refundSecs, sent }
const stateOf = (t) => (live[t.irn] && live[t.irn].state) || STATUS_STATE[t.status];
let ui = { selected: new Set(), page: 2, query: "", filter: { date: "", time: "", status: "" }, fd: null, statusOpen: false, menu: null, modal: null, dismissed: {} };

const $root = document.getElementById("root");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- shell ---------- */
function sidebar(detail) {
  const items = detail
    ? [["3cc42", "Home"], ["f18d1", "Collections", true], ["a9609", "Payouts"], ["93282", "Settlements"], ["4b3c4", "Reports"], ["7c19c", "Statements"], ["afde3", "Risk"], ["ae84c", "Insights"]]
    : [["imgFrame1", "Home"], ["imgFrame2", "Merchants"], ["imgFrame", "Resellers"], ["imgFrame3", "Collections", true], ["imgFrame4", "Payouts"], ["imgFrame5", "Chargebacks"], ["imgFrame6", "Risk"], ["imgFrame7", "Beneficiary"], ["imgFrame8", "Whitelisting"], ["imgFrame9", "Reports"], ["imgFrame10", "Support"], ["imgFrame11", "Settings"]];
  const logo = detail ? "fc8ab" : "img65";
  const nav = items
    .map(([f, label, active]) => `<a class="nav-item ${active ? "active" : ""}" href="#/" title="${label}"><img src="${A(f + ".svg")}" alt="${label}"></a>`)
    .join("");
  return `<aside class="sidebar">
    <div class="logo-wrap"><img class="logo" src="${A(logo + ".svg")}" alt="Logo" ${detail ? 'style="width:40px;height:40px"' : ""}><div class="nav">${nav}</div></div>
    ${detail ? `<div class="bottom"><a class="nav-item"><img src="${A("21286.svg")}" alt="Settings"></a><div class="avatar-rs">RS</div></div>` : ""}
  </aside>`;
}

/* ---------- list ---------- */
const toMin = (tm) => { const [h, rest] = tm.split(":"); const [m, ap] = rest.split(" "); return ((+h % 12) + (ap === "PM" ? 12 : 0)) * 60 + +m; };
const fmtDate = (d) => (d ? new Date(d + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");
const fmtTime = (t) => { if (!t) return ""; const [h, m] = t.split(":"); return `${(+h % 12) || 12}:${m} ${+h >= 12 ? "PM" : "AM"}`; };
function matchesFilter(t) {
  const f = ui.filter;
  if (f.status && t.status !== f.status) return false;
  if (f.date && f.date !== "2026-10-29") return false; // mock data is all 29 Oct 2026
  if (f.time && toMin(t.time) < +f.time.split(":")[0] * 60 + +f.time.split(":")[1]) return false;
  return true;
}
const hasFilter = () => !!(ui.filter.date || ui.filter.time || ui.filter.status);

function listView() {
  const rows = TXNS.filter((t) => {
    const q = ui.query.trim().toLowerCase();
    if (q && !(t.irn + t.order + t.customer + t.utr).toLowerCase().includes(q)) return false;
    if (!matchesFilter(t)) return false;
    return true;
  });
  const n = ui.selected.size;
  const allOn = rows.length && rows.every((t) => ui.selected.has(t.irn));
  const body = rows
    .map(
      (t) => `<tr class="${ui.selected.has(t.irn) ? "sel" : ""}" data-open="${t.irn}">
      <td data-sel="${t.irn}"><span class="cb ${ui.selected.has(t.irn) ? "on" : ""}"></span></td>
      <td class="t-date">${t.date} <small>${t.time}</small></td>
      <td class="irn">${t.irn}</td><td>${t.order}</td><td>${t.customer}</td><td>${t.method}</td><td>${t.utr}</td>
      <td class="cell-amt">${inr(t.amount)}</td>
      <td><span class="status"><i style="background:${STATUS_DOT[t.status]}"></i>${t.status}</span></td>
      <td data-kebab="${t.irn}"><button class="kebab" aria-label="Actions"><i></i><i></i><i></i></button></td></tr>`
    )
    .join("");
  const pages = [1, 2, 3, 4, 5].map((p) => `<button class="pn ${p === ui.page ? "cur" : ""}" data-page="${p}">${p}</button>`).join("");
  return `<div class="app">${sidebar(false)}
  <main class="main">
    <header class="topnav">
      <div class="title"><h1>PG Collections</h1><img class="dot" src="${A("imgDot.svg")}" alt=""><span class="date">20 Dec - 24 Jan</span></div>
      <div class="actions"><img src="${A("imgNotifications.svg")}" width="36" height="36" alt="Calendar"><button class="icon-btn"><img src="${A("imgIconBell.svg")}" alt="Notifications"></button><div class="user-avatar">AD</div></div>
    </header>
    <section class="metrics">
      <div class="row">
        <div class="tile big hero">
          <div class="top"><div class="hdr"><span class="icon-tile" style="background:var(--success-c)"><img src="${A("imgIconLandmark.svg")}" alt=""></span><span class="lbl">Todays collection</span></div>
            <span class="trend"><img src="${A("imgVector.svg")}" alt="">12% vs last period</span></div>
          <div class="bottom"><div class="amt"><b>₹9,27,700.48</b><span>(19,785)</span></div><div class="spark"><img src="${A("imgSparkline.svg")}" alt=""></div></div>
        </div>
        <div class="tile big refunds-tile">
          <div class="left"><div class="hdr"><span class="icon-tile" style="background:var(--primary-container)"><img src="${A("imgIconRefresh.svg")}" alt=""></span><span class="lbl">Refunds</span></div>
            <div class="amt"><b>₹9,457.48</b><span>(19,785)</span></div></div>
          <div class="reasons">
            <div class="reason"><div class="r"><span><i style="background:${"var(--primary)"}"></i>Initaited</span><em>₹2,590.00 <small>(001)</small></em></div><div class="track"><div style="width:77px;background:var(--primary)"></div></div></div>
            <div class="reason"><div class="r"><span><i style="background:var(--info)"></i>Success</span><em>₹2,590.00 <small>(547)</small></em></div><div class="track"><div style="width:135px;background:var(--info)"></div></div></div>
          </div>
        </div>
      </div>
      <div class="row">
        <div class="tile"><div class="hdr"><span class="icon-tile" style="background:var(--error-c)"><img src="${A("imgIconCircleX.svg")}" alt=""></span>
          <div><div class="lbl" style="margin-bottom:4px">Failed</div><div class="amt"><b>₹9,457.48</b><span>(19,785)</span></div></div></div>
          <div class="side-note"><p>Last Transaction</p><p>2,084.00</p></div></div>
        <div class="tile"><div class="hdr"><img class="donut" src="${A("imgDonut.svg")}" alt="">
          <div><div class="lbl" style="margin-bottom:4px">Success rate</div><div class="amt"><b>93.1%</b></div></div></div>
          <div class="side-note ok"><p>Healthy</p><p>Above 90% target</p></div></div>
      </div>
    </section>
    <section class="card table-card">
      <div class="table-head">
        ${n ? `<h2 class="bulk-count">${n} Selected</h2>` : `<h2>All</h2>`}
        <div class="tools">
          ${n
            ? `<button class="btn-export" id="export"><img src="${A("download-export.svg")}" alt="">Export (${n})</button>`
            : `<label class="search"><img src="${A("imgFrame12.svg")}" alt=""><input id="q" placeholder="Search" value="${esc(ui.query)}"></label>
               <button class="btn-outline ${hasFilter() ? "active" : ""}" id="filterBtn"><img src="${A("imgFrame13.svg")}" alt="">Filter</button>`}
        </div>
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th><span class="cb ${allOn ? "on" : ""}" id="all"></span></th><th>Date</th><th>IRN</th><th>Order ID</th><th>Customer</th><th>Method</th><th>UTR</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${body || `<tr><td colspan="10" style="text-align:center;height:120px;color:var(--text-2)">No transactions match.</td></tr>`}</tbody>
      </table></div>
      <div class="pager">
        <button class="nav"><img src="${A("imgIconChevronsLeft.svg")}" alt="First"></button>
        <button class="nav"><img src="${A("imgIconChevronLeft.svg")}" alt="Previous"></button>
        <span class="gap"></span>${pages}<span class="gap"></span>
        <button class="nav"><img src="${A("imgIconChevronLeft.svg")}" style="transform:scaleX(-1)" alt="Next"></button>
        <button class="nav"><img src="${A("imgIconChevronsRight.svg")}" alt="Last"></button>
      </div>
      ${listMenus()}
    </section>
  </main></div>`;
}

function listMenus() {
  if (!ui.menu) return "";
  if (ui.menu.type === "filter") {
    const d = ui.fd;
    const field = (label, req, id, text, ph, icon, open) => `<div class="ff"><div class="fl">${label}${req ? '<i>*</i>' : ""}</div>
      <button type="button" class="fbox ${text ? "has" : ""}" id="${id}"><span>${text || ph}</span><img src="${A(icon)}" alt=""></button>${open || ""}</div>`;
    const statusList = ui.statusOpen
      ? `<div class="status-list">${["Refunded", "Refund initiated", "Pending", "Failed", "Success"].map((o) => `<button type="button" data-fstatus="${o}"><i style="background:${STATUS_DOT[o]}"></i>${o}</button>`).join("")}</div>` : "";
    const canApply = !!(d.date || d.time || d.status);
    const canReset = !!(d.date || d.time || d.status || hasFilter());
    return `<div class="menu filter-pop" style="top:52px;right:16px">
      ${field("Date", false, "fDateBtn", fmtDate(d.date), "Select date", "filter-calendar.svg")}
      ${field("Time", false, "fTimeBtn", fmtTime(d.time), "Select time", "filter-chevron.svg")}
      ${field("Status", false, "fStatusBtn", d.status, "Select status", "filter-chevron.svg", statusList)}
      <input type="date" id="fDate" value="${d.date}" tabindex="-1" aria-hidden="true">
      <input type="time" id="fTime" value="${d.time}" tabindex="-1" aria-hidden="true">
      <div class="ffoot"><button type="button" class="fbtn reset ${canReset ? "on" : ""}" id="fReset" ${canReset ? "" : "disabled"}>Reset</button>
        <button type="button" class="fbtn apply ${canApply ? "on" : ""}" id="fApply" ${canApply ? "" : "disabled"}>Apply</button></div></div>`;
  }
  const t = TXNS.find((x) => x.irn === ui.menu.irn);
  const canRefund = STATUS_STATE[t.status] === "success";
  return `<div class="menu row-menu" style="top:${ui.menu.y}px;right:44px">
    <button data-act="receipt" data-irn="${t.irn}">Download receipt</button>
    <button data-act="${canRefund ? "refund" : "noop"}" data-irn="${t.irn}" ${canRefund ? "" : 'class="dis" title="Only successful payments can be refunded"'}>Refund Payment</button>
    <button data-act="share" data-irn="${t.irn}">Share</button></div>`;
}

/* ---------- detail model ---------- */
const fees = (amt) => { const f = +(amt * 0.018).toFixed(2); const g = +(f * 0.18).toFixed(2); return { f, g, net: +(amt - f - g).toFixed(2) }; };
const kv = (k, v, copy) => `<div class="kv"><div class="k">${k}</div><div class="v">${v}${copy ? `<img src="${A("b1746.svg")}" data-copy="${esc(copy)}" alt="Copy">` : ""}</div></div>`;
const grid = (items, cols) => `<div class="inner-grid" style="grid-template-columns:repeat(${cols || items.length},1fr)">${items.map(([k, v]) => kv(k, v)).join("")}</div>`;
const rrow = (title, sub, val, o = {}) => `<div class="line"><div class="rrow ${o.top ? "top" : ""}"><div class="lab"><b>${title}${o.info ? `<img src="${A("fcd5e.svg")}" alt="">` : ""}</b><span>${sub}</span></div><div class="val ${o.mut ? "mut" : ""}">${val}</div></div></div>`;
const step = (title, sub, kind, o = {}) => `<div class="step"><div class="rail"><span class="node ${kind}">${kind === "done" ? `<img src="${A("4c380.svg")}" alt="">` : kind === "active" ? `<img src="${A("4ae6a.svg")}" alt="">` : kind === "bad" ? I.x.replace("<svg", '<svg style="width:12px;height:12px;color:#fff"') : ""}</span><span class="line ${o.lineDone ? "done" : ""}"></span></div>
  <div class="t ${kind === "" ? "future" : ""}"><b class="${kind === "bad" ? "bad" : ""}">${title}</b>${sub.map((s) => `<span>${s}</span>`).join("")}${o.ip ? `<span class="ip">IP 49.36.756.21</span>` : ""}</div></div>`;

function model(t, state) {
  const a = t.amount, { f, g, net } = fees(a), irn = t.irn;
  const dateLine = (txt) => `${txt} 29 Oct 2026, ${t.time}`;
  const base = { chip: ["success", "Success"], amountLabel: "Amount paid", orderLine: `Order ${t.order} · ${t.method}`, fees: [`1.8% blended MDR on ${inr(a)}`, `- ${inr(f)}`, "18% of platform fee", `- ${inr(g)}`], refunds: ["No refunds on this payment", inr(0)], charge: "No chargebacks raised", refundTable: null };
  const detailGrid = grid([["Device", "Android · App"], ["Webhook", "Delivered · 200 OK"], ["Auth code", "218934"], ["Receipt", "Sent to customer"]]);
  const cust = (bank) => [["Customer", t.customer], ["Phone", "+91 98*****210"], bank ? ["Bank", bank] : ["Method", t.method], bank ? ["Method", t.method] : ["Customer UPI ID", `${t.customer.split(" ")[0].toLowerCase()}@okhdfc`], ["Email", `${t.customer.split(" ")[0].toLowerCase()}.${t.customer.split(" ")[1][0].toLowerCase()}@example.com`]];
  const utr = t.utr === "–" ? "-" : t.utr;
  const common = { t, irn, a, utr };
  const tl = (...s) => s.join("");
  const refundTable = (status, arn, dotColor) => ({ status, arn, dotColor });
  const feeNotReturned = { cls: "red", title: "Fee not returned", sub: "Platform fee + GST · deducted from your next settlement", val: `- ${inr(f + g)}` };
  const successTl = tl(
    step("Order created", [`${dateLine("")} · ${t.order}`.replace("29 Oct 2026,  ", "29 Oct 2026, ")], "done", { lineDone: 1 }),
    step("Payment initiated", [`${t.time} · ${t.method} via GPay`], "done", { lineDone: 1 }),
    step("Payment captured", [`${t.time} · Bank confirmed · UTR ${t.utr}`], "done", { ip: 1 }),
    step("Settlement", ["Expected 30 Oct 2026 · STL-20261029-02"], "")
  );
  const successBreak = { ...base, grid: detailGrid, net: { cls: "ok", title: "Net settlement", sub: "Settles 30 Oct 2026 · STL-20261029-02", val: inr(net) } };
  const succ = { ...common, header: { chip: ["success", "Success"], detail: `Paid 29 Oct 2026, ${t.time}` }, breakdown: successBreak, timeline: { chip: ["success", "Success"], html: successTl }, customer: cust(), actions: ["download", "share", "refund"], alert: null, refundTable: null };
  const refundTl = (third) => tl(
    step("Payment captured", [`29 Oct 2026, ${t.time} · UTR ${t.utr}`], "done", { lineDone: 1 }),
    step("Refund initiated", [`4:02 PM · ${inr(a)} · Instant · by RS`], "done", { lineDone: 1 }),
    third
  );
  const refundBreak = (refStatus, arn) => ({
    ...base, refunds: null,
    custom: `${rrow("Refunds", `1 refund${refStatus === "Queued" ? " · Queued" : ""}`, `- ${inr(a)}`)}`,
    grid: null,
    refundGrid: grid([["Refund ID", "RFD-20432"], ["Refund ARN", arn], ["Initiated by", "RS · Dashboard"], ["Webhook", "Delivered · refund.processed"]]),
    fees: [`1.8% on ${inr(a)} · not returned`, `- ${inr(f)}`, "18% of platform fee", `- ${inr(g)}`],
    net: feeNotReturned,
  });
  switch (state) {
    case "failed":
      return { ...common,
        header: { chip: ["failed", "Failed"], detail: `Attempted 29 Oct 2026, ${t.time}` },
        breakdown: { amountLabel: "Amount attempted", orderLine: `Order ${t.order} · ${t.method}`, grid: grid([["Device", "Chrome · Windows"], ["Issuer", "ICICI Bank · Visa"], ["Webhook", "Delivered · payment.failed"], ["Settlement", "Not applicable"]]), refunds: ["Not applicable", inr(0)], charge: "Not applicable", fees: ["Not charged on failed payments", inr(0), "Not charged on failed payments", inr(0)], net: { cls: "zero", title: "Net settlement", sub: "Nothing to settle for this payment", val: inr(0) } },
        timeline: { chip: ["failed", "Failed"], html: tl(
          step("Order created", [`29 Oct 2026, 3:29 PM · ${t.order}`], "done", { lineDone: 1 }),
          step("Payment attempted", [`${t.time} · Visa ••4242 · 3-D Secure passed`], "done", { lineDone: 1 }),
          step("Declined by bank", [`${t.time} · Code 05 · Do not honour`], "bad", { ip: 1 }),
          step("Settlement", ["Not applicable"], "")) },
        customer: cust("ICICI Bank").map((r) => (r[0] === "Method" ? ["Method", "Credit Card ••4242"] : r)),
        actions: ["shareFail", "resend"],
        alert: { kind: "error", title: "Payment failed · Card declined by the issuing bank", text: "Bank code 05 · Do not honour. No money was collected. If the customer was debited, it is reversed automatically in 5–7 working days." } };
    case "pending":
      return { ...common,
        header: { chip: ["pending", "Pending"], detail: `Initiated 29 Oct 2026, ${t.time}` },
        breakdown: { amountLabel: "Amount", orderLine: `Order ${t.order} · ${t.method}`, grid: grid([["Device", "Safari · iPhone"], ["Webhook", "Queued · payment.pending"], ["Settlement", "After confirmation"]]), refunds: ["Not applicable yet", inr(0)], charge: "Not applicable yet", fees: ["Calculated once confirmed", "Pending", "Calculated once confirmed", "Pending"], net: { cls: "wait", title: "Expected settlement", sub: "Settles after the bank confirms", val: inr(a) } },
        timeline: { chip: ["pending", "Pending"], html: tl(
          step("Order created", [`29 Oct 2026, 3:23 PM · ${t.order}`], "done", { lineDone: 1 }),
          step("Payment initiated", [`${t.time} · Net Banking · SBI`], "done", { lineDone: 1 }),
          step("Awaiting bank confirmation", ["Auto re-check in 3 min · expires 3:54 PM"], "active", { ip: 1 }),
          step("Settlement", ["Starts after confirmation"], "")) },
        customer: cust("State Bank of India"),
        actions: ["hold"],
        alert: { kind: "warning", title: "Waiting for the bank to confirm", text: "Net banking payments can take up to 30 minutes to confirm. We re-check every 5 minutes. Do not ship the order or ask the customer to pay again until this clears." } };
    case "refunded":
      return { ...common, header: { chip: ["refunded", "Refunded"], detail: `Paid 29 Oct 2026, ${t.time}` },
        breakdown: refundBreak("Processed", "640128845520"),
        timeline: { chip: ["refunded", "Refunded"], html: refundTl(tl(
          step("Refunded successfully", ["4:04 PM · ARN 640128845520"], "done", { lineDone: 1 }),
          step("Adjusted in settlement", [`STL-20261030-01 · - ${inr(f + g)}`], ""))) },
        customer: cust(), actions: ["download", "share"],
        alert: { kind: "success", title: `Refund completed · ${inr(a)} credited to the customer`, text: `Refund RFD-20432 was credited on 29 Oct 2026, 4:04 PM. This payment is fully refunded and cannot be refunded again.` },
        refundTable: refundTable("Refunded", "640128845520", "#2f7cf6") };
    case "initiated": {
      const sent = (live[irn] && live[irn].sent) || false;
      const left = live[irn] && live[irn].secs != null ? live[irn].secs : 580;
      return { ...common, header: { chip: ["initiated", "Refund initiated"], detail: `Paid 29 Oct 2026, ${t.time}` },
        breakdown: refundBreak("Queued", "Not yet generated"),
        timeline: { chip: ["refunded", "Refund initiated"], html: refundTl(tl(
          step(sent ? "Sent to bank" : "Sending to bank", [sent ? "Cannot be cancelled" : "Scheduled for 4:12 PM · can be cancelled until then"], "active"),
          step("Customer credited", ["After the bank confirms"], ""))) },
        customer: cust(), actions: ["download", "share", "cancelRefund"],
        alert: { kind: "info", id: "cdAlert", title: sent ? "Refund sent to the bank" : "Refund initiated · you can still cancel it", text: sent ? "Refund RFD-20432 was sent to HDFC Bank. It can no longer be cancelled." : `Refund RFD-20432 goes to HDFC Bank at 4:12 PM (in <span id="cd">${Math.floor(left / 60)} min ${left % 60} s</span>). Cancel before then and no money leaves your account.` },
        refundTable: refundTable("Queued", "Not yet generated", "#2f7cf6") };
    }
    case "cancelled":
      return { ...succ, header: { chip: ["success", "Success"], detail: `Paid 29 Oct 2026, ${t.time}` },
        breakdown: { ...successBreak, grid: grid([["Card type", "Credit · Domestic"], ["Auth code", "218934"], ["Webhook", "Delivered · 200 OK"], ["Receipt", "Sent to customer"]]) },
        timeline: { chip: ["cancelled", "Refund cancelled"], html: refundTl(tl(
          step("Refund cancelled", ["4:08 PM · by RS · before bank submission"], "done", { lineDone: 1 }),
          step("Ready to refund again", [`Full ${inr(a)} is refundable`], ""))) },
        alert: { kind: "success", title: "Refund cancelled · no money moved", text: "RFD-20432 was cancelled at 4:08 PM, before it reached the bank. The payment is back to Success and can be refunded again." },
        refundTable: refundTable("Cancelled", "None", "#8b8ba3"), actions: ["download", "share", "refund"] };
    default: return succ;
  }
}

/* ---------- detail ---------- */
const BTN = {
  download: `<button class="btn" data-act="receipt"><img src="${A("2c312.svg")}" alt="">Download receipt</button>`,
  share: `<button class="btn" data-act="share"><img src="${A("dd900.svg")}" alt="">Share</button>`,
  refund: `<button class="btn primary" data-act="refund">${I.refund}Refund payment</button>`,
  resend: `<button class="btn primary" data-act="resend"><img src="${A("a9609.svg")}" style="filter:brightness(0) invert(1)" alt="">Resend payment link</button>`,
  shareFail: `<button class="btn" data-act="shareFail"><img src="${A("dd900.svg")}" alt="">Share failure reason</button>`,
  hold: `<button class="btn" data-act="hold">${I.pause}Hold transaction</button>`,
  cancelRefund: `<button class="btn danger" data-act="cancelRefund"><img src="${A("9fc3c.svg")}" alt="">Cancel refund</button>`,
};
const ALERT_ICON = { error: I.circleX, warning: I.circleAlert, info: I.info, success: I.circleCheck };

function detailView(t, state) {
  const m = model(t, state);
  const b = m.breakdown;
  const actions = m.actions.map((k) => BTN[k]).join("");
  const alert = m.alert && !ui.dismissed[t.irn + state]
    ? `<div class="alert ${m.alert.kind}" ${m.alert.id ? `id="${m.alert.id}"` : ""}>${ALERT_ICON[m.alert.kind]}<div class="txt"><b>${m.alert.title}</b><p>${m.alert.text}</p></div><span class="x" data-dismiss="${t.irn + state}">${I.x}</span></div>` : "";
  const c = m.customer;
  const custHtml = c.slice(0, -1).reduce((acc, _, i) => (i % 2 === 0 ? acc + `<div class="pair">${kv(c[i][0], c[i][1])}${c[i + 1] ? kv(c[i + 1][0], c[i + 1][1]) : ""}</div>` : acc), "") + `<div class="pair" style="grid-template-columns:1fr">${kv(c[c.length - 1][0], c[c.length - 1][1])}</div>`;
  const rt = m.refundTable;
  const cols = rt && rt.status === "Refunded" ? "1.1fr 1fr 1.1fr 1fr 1fr 1fr 1fr" : "1.1fr 1fr 1.1fr 1fr 1fr 1fr";
  const refundsRow = b.custom ? b.custom + (b.refundGrid ? `<div style="padding:0">${b.refundGrid}</div>` : "") : rrow("Refunds", b.refunds[0], b.refunds[1], { mut: 1 });
  return `<div class="app">${sidebar(true)}
  <main class="main">
    <header class="topnav"><div class="title"><h1>${t.irn}</h1><span class="crumb">/ Collections</span></div>
      <div class="actions"><button class="icon-btn"><img src="${A("95955.svg")}" alt="Notifications"></button><div class="user-avatar">RS</div></div></header>
    <a class="back" href="#/"><span class="circle">${I.back.replace("<svg", '<svg width="18" height="18"')}</span>Back to Collections</a>
    <section class="card head-card">
      <div class="head-top"><div class="left"><span class="amount">${inr(t.amount)}</span><span class="chip ${m.header.chip[0]}">${m.header.chip[1]}</span></div><div class="actions">${actions}</div></div>
      <div class="details-grid">${kv("IRN", t.irn, t.irn)}${kv("Order ID", t.order)}${kv("UTR / RRN", m.utr, m.utr === "-" ? "" : m.utr)}${kv("Transaction Date", m.header.detail)}</div>
    </section>
    ${alert}
    <div class="cols">
      <div class="left">
        <section class="card panel">
          <div class="panel-title"><img src="${A("1c9a4.svg")}" alt="">Payment breakdown</div>
          <div class="rows">
            <div class="line"><div class="rrow top"><div class="lab"><b>${b.amountLabel}</b><span>${b.orderLine}</span></div><div class="val">${inr(t.amount)}</div></div>
              ${b.grid ? `<div style="margin-top:-2px">${b.grid}</div>` : ""}</div>
            ${refundsRow}
            ${rrow("Chargebacks", b.charge, inr(0), { mut: 1 })}
            ${rrow("Platform fee", b.fees[0], b.fees[1], { info: 1, mut: b.fees[1] === "Pending" || b.fees[1] === inr(0) })}
            ${rrow("GST on fees", b.fees[2], b.fees[3], { info: 1, mut: b.fees[3] === "Pending" || b.fees[3] === inr(0) })}
          </div>
          <div class="net ${b.net.cls}"><div><b>${b.net.title}</b><span>${b.net.sub}</span></div><div class="n">${b.net.val}</div></div>
        </section>
      </div>
      <div class="right">
        <section class="card panel"><div class="panel-title"><img src="${A("6f8f8.svg")}" alt="">Payment timeline<span class="chip ${m.timeline.chip[0]}">${m.timeline.chip[1]}</span></div><div class="timeline">${m.timeline.html}</div></section>
        <section class="card panel"><div class="panel-title"><img src="${A("aad33.svg")}" alt="">Customer &amp; payment</div><div class="cust">${custHtml}</div></section>
      </div>
    </div>
    ${rt ? `<section class="card refunds-table"><div class="panel-title"><img src="${A("1d5b9.svg")}" alt="">Refunds</div>
      <div class="rt-head" style="grid-template-columns:${cols}"><span>Refund ID</span><span>Amount</span><span>Initiated</span>${rt.status === "Refunded" ? "<span>UTR</span>" : ""}<span>Mode</span><span>ARN</span><span>Status</span></div>
      <div class="rt-row" style="grid-template-columns:${cols}"><span>${t.date} <small>${t.time}</small></span><b style="font-weight:600">${inr(t.amount)}</b><span>29 Oct 2026, 4:02 PM</span>${rt.status === "Refunded" ? `<span>${t.utr}</span>` : ""}<span>Instant · UPI</span><span>${rt.arn}</span><span class="status"><i style="background:${rt.dotColor}"></i>${rt.status}</span></div></section>` : ""}
  </main></div>`;
}

/* ---------- modals ---------- */
const tags = (opts, on, key, multi) => `<div class="chips">${opts.map((o) => `<button class="sel-chip ${on.includes(o) ? "on" : ""}" data-chip="${key}" data-val="${o}">${on.includes(o) ? I.check : ""}${o}</button>`).join("")}</div>`;
const shell = (inner, cls = "") => `<div class="overlay" data-overlay><div class="modal ${cls}" role="dialog" aria-modal="true"><button class="close" data-close aria-label="Close">${I.x.replace("<svg", '<svg width="16" height="16"')}</button>${inner}</div></div>`;

function modalView(t) {
  const m = ui.modal;
  if (!m) return "";
  const first = t.customer.split(" ")[0];
  switch (m.type) {
    case "refund": {
      const amt = m.amount;
      const valid = amt > 0 && amt <= t.amount;
      return shell(`<h3>Refund payment</h3><div class="sub">${t.customer} • ${t.order} • ${inr(t.amount)}</div>
        <div class="field"><label>Refund amount <i>*</i></label><div class="input ${valid ? "" : "err"}"><span style="display:flex;gap:6px;flex:1">₹<input id="rAmt" inputmode="decimal" value="${esc(m.raw)}"></span>${amt === t.amount ? `<span class="tag">Full payment</span>` : ""}</div></div>
        <div class="field"><label>Reason <i>*</i></label>${tags(["Customer request", "Duplicate payment", "Order cancelled", "Item unavailable", "Other"], [m.reason], "reason")}</div>
        <div class="summary"><div><span>Refund to</span><b>${first}’s UPI · ${first.toLowerCase()}@okhdfc</b></div><div><span>Arrives</span><b>Instantly (UPI)</b></div><div><span>Platform fee</span><b>Not returned · ${inr(fees(t.amount).f)}</b></div><div><span>Deducted from</span><b>Next settlement</b></div></div>
        <p class="note">You can cancel this refund until the bank starts processing it.</p>
        <div class="foot"><button class="btn" data-close>Cancel</button><button class="btn dark" data-submit ${valid ? "" : "disabled style='opacity:.5'"}>Refund ${valid ? inr(amt) : ""}</button></div>`);
    }
    case "refundDone":
      return shell(`<div class="big-ic" style="background:var(--primary-container);color:var(--primary)">${I.circleCheck}</div><h3>Refund initiated</h3>
        <p class="sub">${inr(m.amount)} is on its way to ${first}’s account and should arrive instantly. We’ll email the confirmation.</p>
        <div class="summary"><div><span>Refund ID</span><b>RFD-20432</b></div><div><span>Status</span><b>Processing</b></div></div>
        <div class="foot"><button class="btn" data-act="cancelRefund">Cancel</button><button class="btn dark" data-done>Done</button></div>`, "center");
    case "resend":
      return shell(`<h3>Resend payment link</h3><div class="sub">Create a fresh link for ${t.order} · ${inr(t.amount)}</div>
        <div class="field"><label>Send to <i>*</i></label><div class="input">+91 99*****874 · ${t.customer}</div></div>
        <div class="field"><label>Send via <i>*</i></label>${tags(["WhatsApp", "SMS", "Email"], m.via, "via")}</div>
        <div class="field"><label>Link valid for</label><div class="input"><select id="valid">${["10 mins", "30 mins", "1 hour", "12 hours", "24 hours"].map((o) => `<option>${o}</option>`).join("")}</select>${I.chevDown.replace("<svg", '<svg width="16" height="16"')}</div></div>
        <div class="alert info"><span>${I.info}</span><div class="txt"><b>This creates a new payment</b><p>The failed attempt stays as Failed. If the customer pays through the new link, it appears as a separate transaction.</p></div></div>
        <div class="foot right"><button class="btn" data-close>Cancel</button><button class="btn dark" data-send="Payment link sent">Send link</button></div>`);
    case "shareFail":
      return shell(`<h3>Share failure reason</h3><div class="sub">Explain to the customer why ${t.order} · ${inr(t.amount)} failed</div>
        <div class="field"><label>Send to <i>*</i></label><div class="input">+91 99*****874 · ${t.customer}</div></div>
        <div class="field"><label>Send via <i>*</i></label>${tags(["WhatsApp", "SMS", "Email"], m.via, "via")}</div>
        <div class="field"><label>Message preview</label><textarea id="msg" maxlength="50" placeholder="Description">${esc(m.msg || "")}</textarea><div class="count" id="cnt">${(m.msg || "").length}/50 characters</div></div>
        <div class="alert info"><span>${I.info}</span><div class="txt"><b>No payment link is included</b><p>This message only explains the failure. Use Resend payment link if you want the customer to pay again.</p></div></div>
        <div class="foot right"><button class="btn" data-close>Cancel</button><button class="btn dark" data-send="Message sent">Send message</button></div>`);
    case "shareReceipt":
      return shell(`<h3>Share receipt</h3><div class="sub">${t.order} · ${inr(t.amount)} · Paid 29 Oct 2026, ${t.time}</div>
        <div class="field"><label>Send to <i>*</i></label><div class="input">+91 99*****874 · ${t.customer}</div></div>
        <div class="field"><label>Send via <i>*</i></label>${tags(["WhatsApp", "SMS", "Email"], m.via, "via")}</div>
        <div class="alert info"><span>${I.info}</span><div class="txt"><b>The customer sees only their own details</b><p>Fees, settlement and internal IDs are never included in the shared receipt.</p></div></div>
        <div class="foot right"><button class="btn" data-close>Cancel</button><button class="btn dark" data-send="Receipt sent">Send receipt</button></div>`);
    case "cancelConfirm": {
      const left = (live[t.irn] && live[t.irn].secs) || 580;
      return shell(`<h3>Cancel this refund?</h3><div class="sub">It has not reached the bank yet</div>
        <div class="summary" style="margin-top:16px"><div><span>Refund ID</span><b>RFD-20432</b></div><div><span>Amount</span><b>${inr(t.amount)}</b></div><div><span>To</span><b>${t.customer} · ${first.toLowerCase()}@okhdfc</b></div><div><span>Goes to bank in</span><b class="red"><span id="cd2" style="color:inherit">${Math.floor(left / 60)} min ${left % 60} s</span></b></div></div>
        <div class="field"><label>Reason (optional)</label>${tags(["Created by mistake", "Wrong amount", "Customer changed mind", "Other"], [m.reason], "creason")}</div>
        <div class="alert info"><span>${I.info}</span><div class="txt"><p>The payment goes back to Success and ${inr(t.amount)} can be refunded again later. The customer is not notified.</p></div></div>
        <div class="foot right"><button class="btn" data-close>Keep refund</button><button class="btn red" data-confirm-cancel>Cancel refund</button></div>`);
    }
    case "tooLate":
      return shell(`<div class="big-ic" style="background:var(--warning-c);color:var(--on-warning-c)">${I.alert}</div><h3>Too late to cancel this refund</h3>
        <p class="sub">RFD-20432 was sent to HDFC Bank. Refunds with the bank cannot be stopped. ${first} should see the money soon.</p>
        <div class="summary"><div><span>Refund ID</span><b>RFD-20432</b></div><div><span>Status</span><b class="blue">Processing</b></div></div>
        <div class="foot"><button class="btn" data-send="Query raised">Raise a query</button><button class="btn dark" data-close>Got it</button></div>`, "center");
  }
  return "";
}

/* ---------- routing / render ---------- */
let route = { name: "list" };
function parse() {
  const h = location.hash.replace(/^#/, "") || "/";
  const [path, qs] = h.split("?");
  const p = new URLSearchParams(qs || "");
  const m = path.match(/^\/t\/(.+)$/);
  route = m ? { name: "detail", irn: decodeURIComponent(m[1]), s: p.get("s"), m: p.get("m") } : { name: "list" };
}
function openModal(type, t, extra = {}) {
  const defaults = { refund: { amount: t.amount, raw: t.amount.toFixed(2), reason: "Customer request" }, resend: { via: ["WhatsApp", "SMS"] }, shareFail: { via: ["WhatsApp", "SMS"] }, shareReceipt: { via: ["WhatsApp", "SMS"] }, cancelConfirm: { reason: "Created by mistake" } };
  ui.modal = { type, ...(defaults[type] || {}), ...extra };
}

function render(keepFocus) {
  const t = route.name === "detail" ? TXNS.find((x) => x.irn === route.irn) : null;
  const active = document.activeElement && document.activeElement.id;
  if (route.name === "detail" && t) {
    const st = route.s && !live[t.irn] ? route.s : stateOf(t);
    if (route.s && !live[t.irn]) live[t.irn] = { state: st, secs: 580 };
    $root.innerHTML = detailView(t, stateOf(t)) + modalView(t);
    document.title = `${t.irn} · Collections`;
  } else {
    $root.innerHTML = listView();
    document.title = "Collections · Admin";
  }
  if (keepFocus && active) { const el = document.getElementById(active); if (el) { el.focus(); if (el.setSelectionRange && el.value != null) el.setSelectionRange(el.value.length, el.value.length); } }
}

function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast"; el.textContent = msg; document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

/* countdown for an initiated refund */
setInterval(() => {
  if (route.name !== "detail") return;
  const t = TXNS.find((x) => x.irn === route.irn);
  const L = t && live[t.irn];
  if (!L || L.state !== "initiated" || L.sent) return;
  L.secs = Math.max(0, (L.secs == null ? 580 : L.secs) - 1);
  const f = `${Math.floor(L.secs / 60)} min ${L.secs % 60} s`;
  const a = document.getElementById("cd"), b = document.getElementById("cd2");
  if (a) a.textContent = f; if (b) b.textContent = f;
  if (L.secs === 0) { L.sent = true; if (ui.modal && ui.modal.type === "cancelConfirm") ui.modal = { type: "tooLate" }; render(); }
}, 1000);

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  const q = (s) => e.target.closest(s);
  const t = route.name === "detail" ? TXNS.find((x) => x.irn === route.irn) : null;

  // modal controls
  if (ui.modal) {
    if (q("[data-close]") || (e.target.matches("[data-overlay]"))) { ui.modal = null; return render(); }
    const chip = q("[data-chip]");
    if (chip) {
      const k = chip.dataset.chip, v = chip.dataset.val;
      if (k === "via") ui.modal.via = ui.modal.via.includes(v) ? ui.modal.via.filter((x) => x !== v) : [...ui.modal.via, v];
      else ui.modal[k === "creason" ? "reason" : k] = v;
      return render(true);
    }
    if (q("[data-submit]")) { const amt = ui.modal.amount; ui.modal = { type: "refundDone", amount: amt }; return render(); }
    if (q("[data-done]")) { live[t.irn] = { state: "initiated", secs: 580 }; ui.modal = null; return render(); }
    if (q("[data-send]")) { const msg = q("[data-send]").dataset.send; ui.modal = null; render(); return toast(msg); }
    if (q("[data-confirm-cancel]")) { live[t.irn] = { state: "cancelled" }; ui.modal = null; return render(); }
  }

  // page actions (detail buttons, list kebab menu)
  const act = q("[data-act]");
  if (act) {
    const a = act.dataset.act;
    const tx = act.dataset.irn ? TXNS.find((x) => x.irn === act.dataset.irn) : t;
    ui.menu = null;
    if (a === "noop") return;
    if (a === "open") { location.hash = `#/t/${tx.irn}`; return; }
    if (a === "receipt") { toast("Receipt downloaded"); return render(); }
    if (a === "hold") { toast("Transaction held"); return; }
    const withTx = (type) => { if (route.name !== "detail") { location.hash = `#/t/${tx.irn}`; setTimeout(() => { openModal(type, tx); render(); }, 0); } else { openModal(type, tx); render(); } };
    if (a === "refund") return withTx("refund");
    if (a === "resend") return withTx("resend");
    if (a === "shareFail") return withTx("shareFail");
    if (a === "share") return withTx("shareReceipt");
    if (a === "cancelRefund") {
      const L = live[tx.irn];
      if (L && L.sent) openModal("tooLate", tx); else openModal("cancelConfirm", tx);
      return render();
    }
  }
  const dis = q("[data-dismiss]");
  if (dis) { ui.dismissed[dis.dataset.dismiss] = true; return render(); }
  const cp = q("[data-copy]");
  if (cp) { navigator.clipboard && navigator.clipboard.writeText(cp.dataset.copy); return toast("Copied"); }

  // list
  if (route.name === "list") {
    if (q("#filterBtn")) { ui.menu = ui.menu && ui.menu.type === "filter" ? null : { type: "filter" }; ui.fd = { ...ui.filter }; ui.statusOpen = false; return render(); }
    if (q("#fDateBtn")) { const el = document.getElementById("fDate"); return el.showPicker ? el.showPicker() : el.click(); }
    if (q("#fTimeBtn")) { const el = document.getElementById("fTime"); return el.showPicker ? el.showPicker() : el.click(); }
    if (q("#fStatusBtn")) { ui.statusOpen = !ui.statusOpen; return render(); }
    const fs = q("[data-fstatus]"); if (fs) { ui.fd.status = fs.dataset.fstatus; ui.statusOpen = false; return render(); }
    if (q("#fApply") && (ui.fd.date || ui.fd.time || ui.fd.status)) { ui.filter = { ...ui.fd }; ui.menu = null; return render(); }
    if (q("#fReset")) { ui.filter = { date: "", time: "", status: "" }; ui.fd = { date: "", time: "", status: "" }; ui.statusOpen = false; ui.menu = null; return render(); }
    if (q("#export")) {
      const rows = TXNS.filter((x) => ui.selected.has(x.irn));
      const csv = ["IRN,Order,Customer,Method,UTR,Amount,Status", ...rows.map((r) => [r.irn, r.order, r.customer, r.method, r.utr, r.amount, r.status].join(","))].join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "collections.csv"; a.click();
      return toast(`Exported ${rows.length} rows`);
    }
    if (q("#all")) {
      const vis = TXNS.filter(matchesFilter);
      const all = vis.every((x) => ui.selected.has(x.irn));
      vis.forEach((x) => (all ? ui.selected.delete(x.irn) : ui.selected.add(x.irn)));
      return render();
    }
    const pg = q("[data-page]"); if (pg) { ui.page = +pg.dataset.page; return render(); }
    const kb = q("[data-kebab]");
    if (kb) { const r = kb.closest("tr"); const same = ui.menu && ui.menu.irn === kb.dataset.kebab; ui.menu = same ? null : { type: "row", irn: kb.dataset.kebab, y: r.offsetTop + 52 + 30 + 4 - 0 }; return render(); }
    const sel = q("[data-sel]");
    if (sel) { const i = sel.dataset.sel; ui.selected.has(i) ? ui.selected.delete(i) : ui.selected.add(i); return render(); }
    const row = q("tr[data-open]");
    if (row) { ui.menu = null; location.hash = `#/t/${row.dataset.open}`; return; }
    if (ui.menu && !q(".menu")) { ui.menu = null; render(); }
  }
});

document.addEventListener("input", (e) => {
  if (e.target.id === "fDate" && ui.fd) { ui.fd.date = e.target.value; render(); }
  if (e.target.id === "fTime" && ui.fd) { ui.fd.time = e.target.value; render(); }
  if (e.target.id === "q") { ui.query = e.target.value; render(true); }
  if (e.target.id === "rAmt" && ui.modal) {
    const raw = e.target.value.replace(/[^\d.]/g, "");
    ui.modal.raw = raw; ui.modal.amount = parseFloat(raw) || 0; render(true);
  }
  if (e.target.id === "msg" && ui.modal) { ui.modal.msg = e.target.value; document.getElementById("cnt").textContent = `${e.target.value.length}/50 characters`; }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && ui.modal) { ui.modal = null; render(); } });

window.addEventListener("hashchange", () => { ui.modal = null; ui.menu = null; parse(); applyModalParam(); render(); window.scrollTo(0, 0); });
function applyModalParam() {
  if (route.name !== "detail" || !route.m) return;
  const t = TXNS.find((x) => x.irn === route.irn);
  if (!t) return;
  if (route.s && !live[t.irn]) live[t.irn] = { state: route.s, secs: 580 };
  if (route.m === "tooLate") { live[t.irn] = { ...(live[t.irn] || { state: "initiated" }), sent: true }; }
  openModal(route.m, t);
}
parse(); applyModalParam(); render();

// QuickCharge front-end demo. No real payment is processed.
const plans = [
  {price:199, validity:"23 days", data:"1 GB/day", calls:"Unlimited calls", sms:"100 SMS/day"},
  {price:299, validity:"28 days", data:"1.5 GB/day", calls:"Unlimited calls", sms:"100 SMS/day"},
  {price:399, validity:"28 days", data:"2.5 GB/day", calls:"Unlimited calls", sms:"100 SMS/day"},
  {price:599, validity:"56 days", data:"1.5 GB/day", calls:"Unlimited calls", sms:"100 SMS/day"},
  {price:799, validity:"84 days", data:"2 GB/day", calls:"Unlimited calls", sms:"100 SMS/day"},
  {price:999, validity:"84 days", data:"3 GB/day", calls:"Unlimited calls", sms:"100 SMS/day"}
];

const $ = (id) => document.getElementById(id);
const form = $("rechargeForm");
const modal = $("paymentModal");
let currentRecharge = null;
let toastTimer;

function renderPlans(list = plans) {
  $("plansGrid").innerHTML = list.map((plan) => `
    <article class="plan-card ${plan.price === 399 ? "featured" : ""}">
      ${plan.price === 399 ? '<span class="popular">POPULAR CHOICE</span>' : ""}
      <div class="plan-top"><small>PREPAID PLAN</small><small>QUICKCHARGE</small></div>
      <div class="plan-price">₹${plan.price}<small> / recharge</small></div>
      <div class="plan-validity">${plan.validity} validity</div>
      <div class="plan-divider"></div>
      <ul class="benefit-list">
        <li><span>✓</span>${plan.data}</li><li><span>✓</span>${plan.calls}</li>
        <li><span>✓</span>${plan.sms}</li><li><span>✓</span>Standard plan benefits</li>
      </ul>
      <button class="btn btn-primary choose-plan" data-price="${plan.price}">Recharge now <span>→</span></button>
    </article>`).join("");
}
renderPlans();

function showToast(message, type = "success") {
  const toast = $("toast");
  toast.textContent = message;
  toast.className = `toast show ${type === "error" ? "error" : ""}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.className = "toast", 3200);
}

function validateDetails() {
  const mobile = $("mobileNumber").value.trim();
  const operator = $("operator").value;
  const circle = $("circle").value;
  const amount = Number($("amount").value);
  $("mobileError").textContent = "";
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    $("mobileError").textContent = "Enter a valid 10-digit Indian mobile number.";
    $("mobileNumber").focus();
    return false;
  }
  if (!operator || !circle) {
    showToast("Please select your telecom operator and circle.", "error");
    return false;
  }
  if (!Number.isInteger(amount) || amount < 1 || amount > 100000) {
    showToast("Enter a valid recharge amount.", "error");
    $("amount").focus();
    return false;
  }
  return true;
}

function openPayment(price) {
  if (!validateDetails()) return;
  const plan = plans.find(p => p.price === Number(price));
  if (!plan) {
    showToast("That sample plan could not be found.", "error");
    return;
  }
  currentRecharge = {
    mobile: $("mobileNumber").value.trim(),
    operator: $("operator").value,
    circle: $("circle").value,
    amount: plan.price,
    plan: `${plan.validity} · ${plan.data}`
  };
  $("receiptMobile").textContent = `+91 ${currentRecharge.mobile}`;
  $("receiptOperator").textContent = `${currentRecharge.operator} · ${currentRecharge.circle}`;
  $("receiptPlan").textContent = `₹${plan.price} — ${currentRecharge.plan}`;
  $("receiptAmount").textContent = `₹${plan.price}`;
  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  $("closeModal").focus();
}

function closePayment() {
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validateDetails()) return;
  const enteredAmount = Number($("amount").value);
  const exactPlan = plans.find(p => p.price === enteredAmount);
  if (exactPlan) {
    $("planContext").textContent = `Showing the matching ₹${enteredAmount} sample plan for ${$("operator").value}.`;
    openPayment(enteredAmount);
  } else {
    $("planContext").textContent = `No exact ₹${enteredAmount} plan is listed. Choose one of the sample plans below.`;
    $("plans").scrollIntoView({behavior:"smooth"});
    showToast("Choose one of the available sample plans below.", "error");
  }
});

$("plansGrid").addEventListener("click", (event) => {
  const button = event.target.closest(".choose-plan");
  if (button) openPayment(Number(button.dataset.price));
});

document.querySelectorAll("[data-amount]").forEach(button => {
  button.addEventListener("click", () => {
    $("amount").value = button.dataset.amount;
    $("amount").focus();
  });
});

$("closeModal").addEventListener("click", closePayment);
modal.addEventListener("click", event => { if (event.target === modal) closePayment(); });
document.addEventListener("keydown", event => { if (event.key === "Escape" && modal.classList.contains("show")) closePayment(); });

function getHistory() {
  try { return JSON.parse(localStorage.getItem("quickchargeHistory") || "[]"); }
  catch { return []; }
}
function saveHistory(item) {
  const history = getHistory();
  history.unshift(item);
  localStorage.setItem("quickchargeHistory", JSON.stringify(history.slice(0, 8)));
  renderHistory();
}
function renderHistory() {
  const history = getHistory();
  const target = $("historyList");
  if (!history.length) {
    target.innerHTML = '<div class="empty-history">No demo recharge attempts yet. Your recent activity will appear here.</div>';
    return;
  }
  target.innerHTML = history.map(item => `
    <div class="history-item">
      <div><b>+91 ${escapeHTML(item.mobile)} · ${escapeHTML(item.operator)}</b><small>${escapeHTML(item.plan)} · ${escapeHTML(item.date)}</small></div>
      <span class="history-status">Demo only — not paid</span><b class="history-amount">₹${Number(item.amount).toLocaleString("en-IN")}</b>
    </div>`).join("");
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

$("paymentForm").addEventListener("submit", event => {
  event.preventDefault();
  if (!currentRecharge) return;
  const method = document.querySelector('input[name="payment"]:checked').value;
  saveHistory({...currentRecharge, method, date:new Date().toLocaleString("en-IN")});
  closePayment();
  showToast(`Demo checkout selected: ${method}. No payment was taken.`);
  currentRecharge = null;
  $("history").scrollIntoView({behavior:"smooth"});
});
$("clearHistory").addEventListener("click", () => {
  localStorage.removeItem("quickchargeHistory");
  renderHistory();
  showToast("Demo recharge history cleared.");
});

$("mobileNumber").addEventListener("input", event => {
  event.target.value = event.target.value.replace(/\D/g, "").slice(0, 10);
  $("mobileError").textContent = "";
});
$("year").textContent = new Date().getFullYear();
renderHistory();

const menuToggle = $("menuToggle");
const navLinks = $("navLinks");
menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});
navLinks.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  navLinks.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}));

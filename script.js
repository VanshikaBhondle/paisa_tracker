(() => {
  const CATS = {
    expense: ["Food", "Transport", "Rent", "Shopping", "Bills", "Health", "Fun", "Other"],
    income: ["Salary", "Freelance", "Gift", "Other"]
  };
  const COLORS = {
    Food:"#e4572e", Transport:"#2f3fd1", Rent:"#8e44ad", Shopping:"#f2a900", Bills:"#00a6a6",
    Health:"#d6336c", Fun:"#5c9a24", Other:"#7a8499", Salary:"#12a37f", Freelance:"#2b8fd6", Gift:"#e67e9a"
  };
  const KEY = "paisa-data-v1";
  const $ = id => document.getElementById(id);

  let state = { tx: [], budget: 0, theme: "light", recurring: [] };
  let editingId = null;
  try { Object.assign(state, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  const inr = n => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
  const today = () => new Date().toISOString().slice(0, 10);
  const monthKey = d => d.slice(0, 7);
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  // ---------- setup ----------
  $("date").value = today();
  $("monthPicker").value = today().slice(0, 7);
  document.documentElement.dataset.theme = state.theme;
  $("budgetInput").value = state.budget || "";

  function fillCategories() {
    const type = document.querySelector('input[name="type"]:checked').value;
    $("category").innerHTML = CATS[type].map(c => `<option>${c}</option>`).join("");
  }
  fillCategories();
  document.querySelectorAll('input[name="type"]').forEach(r => r.addEventListener("change", fillCategories));

  // ---------- events ----------
  $("txForm").addEventListener("submit", e => {
    e.preventDefault();
    const amount = parseFloat($("amount").value);
    if (!(amount > 0)) { $("formMsg").textContent = "Enter an amount greater than 0."; return; }
    if (!$("date").value) { $("formMsg").textContent = "Pick a date."; return; }
    $("formMsg").textContent = "";
    const data = {
      type: document.querySelector('input[name="type"]:checked').value,
      amount, category: $("category").value, date: $("date").value, note: $("note").value.trim()
    };
    if (editingId !== null) {
      const t = state.tx.find(x => String(x.id) === String(editingId));
      if (t) Object.assign(t, data);
      stopEdit();
    } else {
      const tx = { id: Date.now() + Math.random(), ...data };
      if ($("repeat").checked) {
        const rule = { id: Date.now() + Math.random(), ...data, day: +data.date.slice(8), start: monthKey(data.date), done: [monthKey(data.date)] };
        state.recurring.push(rule);
        tx.recId = rule.id;
      }
      state.tx.push(tx);
    }
    save();
    $("monthPicker").value = monthKey(data.date);
    $("amount").value = ""; $("note").value = ""; $("repeat").checked = false;
    render();
  });

  // ---------- edit ----------
  function startEdit(id) {
    const t = state.tx.find(x => String(x.id) === String(id));
    if (!t) return;
    editingId = t.id;
    document.querySelector(`input[name="type"][value="${t.type}"]`).checked = true;
    fillCategories();
    $("category").value = t.category;
    $("amount").value = t.amount; $("date").value = t.date; $("note").value = t.note;
    $("formTitle").textContent = "Edit transaction";
    $("submitBtn").textContent = "Save changes";
    $("cancelEdit").hidden = false; $("repeatWrap").hidden = true;
    $("txForm").scrollIntoView({ behavior: "smooth", block: "center" });
    render();
  }
  function stopEdit() {
    editingId = null;
    $("formTitle").textContent = "Add transaction";
    $("submitBtn").textContent = "Add transaction";
    $("cancelEdit").hidden = true; $("repeatWrap").hidden = false;
    $("amount").value = ""; $("note").value = ""; $("date").value = today();
  }
  $("cancelEdit").addEventListener("click", () => { stopEdit(); render(); });

  // ---------- recurring ----------
  function applyRecurring() {
    const now = new Date(), cy = now.getFullYear(), cm = now.getMonth() + 1;
    let changed = false;
    state.recurring.forEach(r => {
      let [y, m] = r.start.split("-").map(Number);
      while (y < cy || (y === cy && m <= cm)) {
        const key = `${y}-${String(m).padStart(2, "0")}`;
        if (!r.done.includes(key)) {
          const last = new Date(y, m, 0).getDate();
          const date = `${key}-${String(Math.min(r.day, last)).padStart(2, "0")}`;
          if (date <= today()) {
            state.tx.push({ id: Date.now() + Math.random(), type: r.type, amount: r.amount, category: r.category, date, note: r.note, recId: r.id });
            r.done.push(key); changed = true;
          }
        }
        m++; if (m > 12) { m = 1; y++; }
      }
    });
    if (changed) save();
  }
  function renderRecurring() {
    $("recList").innerHTML = state.recurring.map(r => `<li class="rec">
      <div class="badge" style="background:${COLORS[r.category] || "#7a8499"}">${r.category[0]}</div>
      <div class="tx-main"><b>${esc(r.note || r.category)}</b>
      <span class="muted">${r.type === "income" ? "Income" : "Expense"} · ${inr(r.amount)} on day ${r.day} each month</span></div>
      <button class="del" data-rid="${r.id}" aria-label="Stop repeating">×</button></li>`).join("");
    $("recEmpty").hidden = state.recurring.length > 0;
  }
  $("recList").addEventListener("click", e => {
    const btn = e.target.closest(".del");
    if (!btn) return;
    state.recurring = state.recurring.filter(r => String(r.id) !== btn.dataset.rid);
    save(); render();
  });

  // ---------- currency converter ----------
  const CUR = ["USD", "EUR", "GBP", "AED", "SGD", "AUD", "CAD", "JPY", "CHF", "INR"];
  $("convFrom").innerHTML = $("convTo").innerHTML = CUR.map(c => `<option>${c}</option>`).join("");
  $("convFrom").value = "USD"; $("convTo").value = "INR";
  let lastConv = null;
  $("convSwap").addEventListener("click", () => {
    const f = $("convFrom").value; $("convFrom").value = $("convTo").value; $("convTo").value = f;
  });
  $("convBtn").addEventListener("click", async () => {
    const out = $("convResult"), amt = parseFloat($("convAmt").value);
    const from = $("convFrom").value, to = $("convTo").value;
    out.className = "conv-result"; $("convUse").hidden = true;
    if (!(amt > 0)) { out.className = "conv-result err"; out.textContent = "Enter an amount greater than 0."; return; }
    let value = amt, date = "";
    if (from !== to) {
      out.textContent = "Fetching live rate…";
      try {
        const res = await fetch(`https://api.frankfurter.dev/v1/latest?amount=${amt}&base=${from}&symbols=${to}`);
        if (!res.ok) throw new Error("bad response");
        const d = await res.json();
        value = d.rates[to]; date = d.date;
      } catch (err) {
        out.className = "conv-result err";
        out.textContent = "Could not fetch the rate. Check your internet connection and try again.";
        return;
      }
    }
    const fmt = n => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
    out.textContent = `${fmt(amt)} ${from} = ${fmt(value)} ${to}` + (date ? `  (rate of ${date})` : "");
    lastConv = value;
    $("convUse").hidden = to !== "INR";
  });
  $("convUse").addEventListener("click", () => {
    if (editingId !== null) { stopEdit(); }
    $("amount").value = Math.round(lastConv * 100) / 100;
    $("txForm").scrollIntoView({ behavior: "smooth", block: "center" });
    $("amount").focus();
  });

  $("budgetBtn").addEventListener("click", () => {
    state.budget = Math.max(0, parseFloat($("budgetInput").value) || 0);
    save(); render();
  });

  $("txList").addEventListener("click", e => {
    const ed = e.target.closest(".edit");
    if (ed) { startEdit(ed.dataset.id); return; }
    const btn = e.target.closest(".del");
    if (!btn) return;
    state.tx = state.tx.filter(t => String(t.id) !== btn.dataset.id);
    if (String(editingId) === btn.dataset.id) stopEdit();
    save(); render();
  });

  ["monthPicker", "search", "filterType"].forEach(id => $(id).addEventListener("input", render));

  $("themeBtn").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = state.theme;
    save(); render();
  });

  $("sampleBtn").addEventListener("click", () => {
    const now = new Date();
    const mk = (monthsBack, day, type, category, amount, note) => {
      const d = new Date(now.getFullYear(), now.getMonth() - monthsBack, day);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return { id: Date.now() + Math.random(), type, category, amount, date: iso, note };
    };
    for (let m = 0; m < 6; m++) {
      state.tx.push(
        mk(m, 1, "income", "Salary", 62000, "Monthly salary"),
        mk(m, 3, "expense", "Rent", 18000, "House rent"),
        mk(m, 6, "expense", "Food", 3000 + m * 350, "Groceries"),
        mk(m, 10, "expense", "Transport", 1800 + m * 120, "Metro & fuel"),
        mk(m, 14, "expense", "Bills", 2400, "Electricity & internet"),
        mk(m, 18, "expense", "Shopping", 2500 + (m % 3) * 1500, "Clothes"),
        mk(m, 22, "expense", "Fun", 1500 + (m % 2) * 900, "Movies & dining")
      );
    }
    state.tx.push(mk(0, 8, "income", "Freelance", 9000, "Website project"));
    if (!state.budget) { state.budget = 40000; $("budgetInput").value = 40000; }
    save(); render();
  });

  $("exportBtn").addEventListener("click", () => {
    const rows = [["Date", "Type", "Category", "Amount", "Note"]]
      .concat([...state.tx].sort((a, b) => a.date.localeCompare(b.date))
        .map(t => [t.date, t.type, t.category, t.amount, `"${t.note.replace(/"/g, '""')}"`]));
    const blob = new Blob([rows.map(r => r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "paisa-transactions.csv"; a.click();
    URL.revokeObjectURL(a.href);
  });

  // ---------- rendering ----------
  const sum = (list, type) => list.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);

  function render() {
    const month = $("monthPicker").value || today().slice(0, 7);
    const monthTx = state.tx.filter(t => monthKey(t.date) === month);
    const income = sum(monthTx, "income"), expense = sum(monthTx, "expense");

    $("balance").textContent = inr(sum(state.tx, "income") - sum(state.tx, "expense"));
    $("monthIncome").textContent = inr(income);
    $("monthExpense").textContent = inr(expense);

    // budget
    const fill = $("budgetFill");
    if (state.budget > 0) {
      const pct = expense / state.budget * 100;
      fill.style.width = Math.min(pct, 100) + "%";
      fill.style.background = pct >= 100 ? css("--out") : pct >= 80 ? "#f2a900" : css("--in");
      $("budgetText").textContent = `${inr(expense)} of ${inr(state.budget)} (${Math.round(pct)}%)`;
    } else {
      fill.style.width = "0"; $("budgetText").textContent = "Not set";
    }

    renderList(monthTx);
    renderRecurring();
    drawDonut(monthTx);
    drawBars(month);
  }

  function renderList(monthTx) {
    const q = $("search").value.trim().toLowerCase();
    const type = $("filterType").value;
    const list = monthTx
      .filter(t => type === "all" || t.type === type)
      .filter(t => !q || t.note.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date));
    $("empty").hidden = list.length > 0;
    $("txList").innerHTML = list.map(t => {
      const d = new Date(t.date + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
      const sign = t.type === "income" ? "+" : "−";
      return `<li class="tx${String(t.id) === String(editingId) ? " editing" : ""}">
        <div class="badge" style="background:${COLORS[t.category] || "#7a8499"}">${t.category[0]}</div>
        <div class="tx-main"><b>${esc(t.note || t.category)}</b><span class="muted">${t.category} · ${d}${t.recId ? '<span class="rec-tag" title="Repeats monthly">↻ monthly</span>' : ""}</span></div>
        <span class="tx-amt ${t.type === "income" ? "in" : "out"}">${sign}${inr(t.amount)}</span>
        <button class="edit" data-id="${t.id}" aria-label="Edit transaction">✎</button>
        <button class="del" data-id="${t.id}" aria-label="Delete transaction">×</button>
      </li>`;
    }).join("");
  }
  const esc = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function setupCanvas(c, w, h) {
    const r = window.devicePixelRatio || 1;
    c.width = w * r; c.height = h * r; c.style.height = h + "px";
    const ctx = c.getContext("2d"); ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, w, h);
    return ctx;
  }

  function drawDonut(monthTx) {
    const c = $("donut"), S = 220, ctx = setupCanvas(c, S, S);
    c.style.width = S + "px";
    const by = {};
    monthTx.filter(t => t.type === "expense").forEach(t => by[t.category] = (by[t.category] || 0) + t.amount);
    const entries = Object.entries(by).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((s, e) => s + e[1], 0);
    const cx = S / 2, cy = S / 2, R = 100, r = 66;
    if (!total) {
      ctx.beginPath(); ctx.arc(cx, cy, (R + r) / 2, 0, Math.PI * 2);
      ctx.lineWidth = R - r; ctx.strokeStyle = css("--track"); ctx.stroke();
    } else {
      let a = -Math.PI / 2;
      entries.forEach(([cat, v]) => {
        const sweep = v / total * Math.PI * 2;
        ctx.beginPath(); ctx.arc(cx, cy, (R + r) / 2, a, a + sweep);
        ctx.lineWidth = R - r; ctx.strokeStyle = COLORS[cat] || "#7a8499"; ctx.stroke();
        a += sweep;
      });
    }
    ctx.fillStyle = css("--ink"); ctx.textAlign = "center";
    ctx.font = "700 20px 'Segoe UI',system-ui,sans-serif"; ctx.fillText(inr(total), cx, cy + 4);
    ctx.fillStyle = css("--muted"); ctx.font = "12px 'Segoe UI',system-ui,sans-serif"; ctx.fillText("spent", cx, cy + 22);
    $("legend").innerHTML = entries.length
      ? entries.map(([cat, v]) => `<li><span><i style="background:${COLORS[cat] || "#7a8499"}"></i>${cat}</span><span>${Math.round(v / total * 100)}%</span></li>`).join("")
      : `<li class="muted">No spending yet this month.</li>`;
  }

  function drawBars(month) {
    const c = $("bars"), W = Math.max(c.parentElement.clientWidth - 44, 260), H = 220, ctx = setupCanvas(c, W, H);
    c.style.width = W + "px";
    const [y, m] = month.split("-").map(Number);
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(y, m - 1 - i, 1);
      months.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleString("en-IN", { month: "short" }) });
    }
    const data = months.map(mo => {
      const l = state.tx.filter(t => monthKey(t.date) === mo.key);
      return { label: mo.label, inc: sum(l, "income"), exp: sum(l, "expense") };
    });
    const max = Math.max(1, ...data.flatMap(d => [d.inc, d.exp]));
    const padB = 26, padT = 10, ch = H - padB - padT, slot = W / data.length, bw = Math.min(18, slot / 3.2);
    ctx.font = "12px 'Segoe UI',system-ui,sans-serif"; ctx.textAlign = "center";
    ctx.strokeStyle = css("--line"); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, H - padB + .5); ctx.lineTo(W, H - padB + .5); ctx.stroke();
    data.forEach((d, i) => {
      const x = slot * i + slot / 2;
      [[d.inc, css("--in"), -bw - 2], [d.exp, css("--out"), 2]].forEach(([v, col, off]) => {
        const h = v / max * ch;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + off, H - padB - h, bw, h, [4, 4, 0, 0]) : ctx.rect(x + off, H - padB - h, bw, h);
        ctx.fill();
      });
      ctx.fillStyle = css("--muted"); ctx.fillText(d.label, x, H - 8);
    });
  }

  window.addEventListener("resize", () => drawBars($("monthPicker").value));
  applyRecurring();
  render();
})();

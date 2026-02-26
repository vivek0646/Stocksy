// - CONFIG -
const FINNHUB_API_KEY = "d3vfc4pr01qt2ctph8v0d3vfc4pr01qt2ctph8vg"; // <-- replace or leave empty for mock fallback
const FINNHUB_BASE = "https://finnhub.io/api/v1";

// - STATE & STORAGE KEYS -
let state = {
  wallet: 100000, // starting ₹100,000
  portfolio: [],  // { symbol, qty, avgPrice, lastPrice }
  orders: [],     // { type, symbol, qty, price, date }
  user: {},
  currentSymbol: "",
  lastQuote: null
};
const STORAGE_KEYS = {
  wallet: "tradepro_wallet_v1",
  portfolio: "tradepro_portfolio_v1",
  orders: "tradepro_orders_v1",
  user: "tradepro_user_v1"
};

// - UTIL -
const rupee = n => `₹${Number(n || 0).toLocaleString('en-IN', {maximumFractionDigits:2, minimumFractionDigits:2})}`;
const nowStr = () => new Date().toLocaleString();

// - PERSISTENCE -
function loadState() {
  const w = localStorage.getItem(STORAGE_KEYS.wallet);
  const p = localStorage.getItem(STORAGE_KEYS.portfolio);
  const o = localStorage.getItem(STORAGE_KEYS.orders);
  const u = localStorage.getItem(STORAGE_KEYS.user);
  if (w) state.wallet = parseFloat(w);
  if (p) state.portfolio = JSON.parse(p);
  if (o) state.orders = JSON.parse(o);
  if (u) state.user = JSON.parse(u);
}
function saveState() {
  localStorage.setItem(STORAGE_KEYS.wallet, state.wallet);
  localStorage.setItem(STORAGE_KEYS.portfolio, JSON.stringify(state.portfolio));
  localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(state.orders));
}

// - NAVIGATION -
function showSection(id, evt) {
  document.querySelectorAll('.section').forEach(s => s.style.display = 'none');
  document.getElementById(id).style.display = 'block';
  document.querySelectorAll('.sidebar nav a').forEach(a => a.classList.remove('active'));
  if (evt && evt.currentTarget) evt.currentTarget.classList.add('active');
  // update small header info on switch
  if (id === 'portfolio') updatePortfolioTable();
  if (id === 'orders') updateOrdersTable();
  if (id === 'profile') loadProfileToForm();
}

// - WALLET & PROFILE -
function updateWalletUI(){
  document.getElementById('wallet-balance').textContent = rupee(state.wallet);
}
function addMoneyPrompt(){
  const v = prompt("Enter amount to add to wallet (INR):", "1000");
  if (!v) return;
  const amt = parseFloat(v);
  if (isNaN(amt) || amt <= 0) return alert("Invalid amount");
  state.wallet += amt;
  saveState();
  updateWalletUI();
  alert(`✅ Added ${rupee(amt)} to wallet`);
}


function saveProfile(){
  const phoneInput = document.getElementById('userPhone');
  const phoneError = document.getElementById('phone-error');
  const phone = phoneInput.value.trim();

  // Re-run validation before saving
  if (phone.length > 0 && !/^\d{10}$/.test(phone)) {
    phoneError.textContent = 'Enter a valid 10-digit mobile number before saving.';
    return;
  }
  
  phoneError.textContent = ''; // Clear error on successful validation
q                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      
  state.user = {
    name: document.getElementById('userName').value || "Guest",
    phone: phoneInput.value || "",
    email: document.getElementById('userEmail').value || "",
    country: document.getElementById('userCountry').value || ""
  };
  localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(state.user));
  document.getElementById('profileName_small').textContent = state.user.name || "Guest";
  alert("✅ Profile saved");
}
function loadProfileToForm(){
  const u = JSON.parse(localStorage.getItem(STORAGE_KEYS.user) || "{}");
  document.getElementById('userName').value = u.name || "";
  document.getElementById('userPhone').value = u.phone || "";
  document.getElementById('userEmail').value = u.email || "";
  document.getElementById('userCountry').value = u.country || "";
  document.getElementById('profileName_small').textContent = u.name || "Guest";
}
function exportProfile(){
  const data = JSON.stringify(state.user || {}, null, 2);
  const blob = new Blob([data], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'tradepro_profile.json'; a.click();
  URL.revokeObjectURL(url);
}

// - STOCK API (with fallback) -
async function fetchFinnhub(endpoint, params = {}){
  // if FINNHUB_API_KEY empty -> throw to go to fallback
  if (!FINNHUB_API_KEY || FINNHUB_API_KEY === 'YOUR_API_KEY_HERE') throw new Error("No API key");
  const url = new URL(`${FINNHUB_BASE}/${endpoint}`);
  params.token = FINNHUB_API_KEY;
  Object.keys(params).forEach(k => url.searchParams.set(k, params[k]));
  const res = await fetch(url);
  if (!res.ok) throw new Error("API error");
  return res.json();
}

// get quote (o,h,l,c)
async function getQuote(symbol){
  try {
    const data = await fetchFinnhub('quote', {symbol});
    // data structure: c (current), h, l, o, pc (prev close)
    return {
      o: data.o, h: data.h, l: data.l, c: data.c, pc: data.pc
    };
  } catch (e) {
    // fallback: return mocked values
    console.warn("Using fallback quote for", symbol, e);
    const base = 100 + Math.round(Math.random()*400);
    return {
      o: base - Math.round(Math.random()*5),
      h: base + Math.round(Math.random()*8),
      l: base - Math.round(Math.random()*8),
      c: base + Math.round(Math.random()*3),
      pc: base - Math.round(Math.random()*2)
    };
  }
}

// News fetch
async function loadNews(force=false){
  const newsContainer = document.getElementById('news-container');
  newsContainer.innerHTML = "Loading news...";
  try {
    const data = await fetchFinnhub('news', {category: 'general', minId: 0});
    // map first 6
    const arr = data.slice(0,6).map(n => `<p><a href="${n.url}" target="_blank">${n.headline}</a><br/><small class="small muted">${n.source} • ${new Date(n.datetime*1000).toLocaleString()}</small></p>`);
    newsContainer.innerHTML = arr.join('');
  } catch (e){
    // fallback: static news
    const fallback = [
      {headline: "Global markets steady as investors await policy cues", url:"#", source:"Reuters"},
      {headline: "Tech stocks lead gains in early trading", url:"#", source:"Bloomberg"},
      {headline: "Crude oil prices dip on demand concerns", url:"#", source:"CNBC"},
      {headline: "RBI signals continue support for growth - analysis", url:"#", source:"Economic Times"}
    ];
    newsContainer.innerHTML = fallback.map(n => `<p><a href="${n.url}" target="_blank">${n.headline}</a><br/><small class="small muted">${n.source}</small></p>`).join('');
  }
}

// - CHART SETUP & UPDATES -
let chartInstance = null;
function renderChart(labels = [], data = [], title = "Stock Chart"){
  const ctx = document.getElementById('stockChart').getContext('2d');
  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: title,
        data,
        borderColor: '#007bff',
        backgroundColor: 'rgba(38,128,255,0.12)',
        tension: 0.25,
        pointRadius: 3,
        pointBackgroundColor: '#005ce6'
      }]
    },
    options: {
      responsive:true,
      maintainAspectRatio:false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color:'#334b6b' } },
        y: { ticks: { color:'#334b6b' } }
      }
    }
  });
}

// Keep an in-memory mini timeseries for the chart
const chartSeries = { labels: [], values: [] };
function pushChartPoint(label, val){
  // keep last 30 points
  chartSeries.labels.push(label);
  chartSeries.values.push(val);
  if (chartSeries.labels.length > 30) { chartSeries.labels.shift(); chartSeries.values.shift(); }
  renderChart(chartSeries.labels, chartSeries.values, `${state.currentSymbol} (Realtime)`);
}

// - TRADING LOGIC -
async function fetchStockData(){
  const symbol = (document.getElementById('stockSymbol').value || "").trim().toUpperCase();
  if (!symbol) return alert("Enter a stock symbol (e.g. AAPL)");
  state.currentSymbol = symbol;
  document.getElementById('currentSym').textContent = symbol;
  document.getElementById('chartTitle').textContent = `${symbol} Price Chart`;
  // clear series
  chartSeries.labels = []; chartSeries.values = [];
  // fetch initial quote & populate chart with a few simulated previous points
  const q = await getQuote(symbol);
  state.lastQuote = q;
  updateQuoteUI(q);
  // seed chart with some pseudo-history (use lastPrice plus small variations)
  for (let i=6;i>=1;i--){
    const t = new Date(Date.now() - i * 60000);
    const p = +(q.c * (1 + (Math.random()-0.5)/100)).toFixed(2);
    pushChartPoint(t.toLocaleTimeString(), p);
  }
  pushChartPoint(new Date().toLocaleTimeString(), q.c);
  // start background refresh for this symbol every 8s
  startRealtimePolling(symbol);
}

let pollTimer = null;
function startRealtimePolling(symbol){
  if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  pollTimer = setInterval(async () => {
    try {
      const q = await getQuote(symbol);
      state.lastQuote = q;
      updateQuoteUI(q);
      pushChartPoint(new Date().toLocaleTimeString(), q.c);
    } catch (e){
      console.warn("Polling failed", e);
    }
  }, 8000);
}

function updateQuoteUI(q){
  document.getElementById('valOpen').textContent = rupee(q.o);
  document.getElementById('valHigh').textContent = rupee(q.h);
  document.getElementById('valLow').textContent = rupee(q.l);
  document.getElementById('valClose').textContent = rupee(q.c);
  document.getElementById('lastUpdated').textContent = nowStr();
}

// handle order button
async function handleOrder(){
  const type = document.getElementById('orderType').value;
  const qty = Math.floor(Number(document.getElementById('stockQty').value || 0));
  const symbol = (document.getElementById('stockSymbol').value || "").trim().toUpperCase();
  if (!symbol || qty <= 0) return alert("Enter symbol and valid quantity");
  // ensure we have fresh price
  const quote = state.lastQuote || await getQuote(symbol);
  const price = quote.c || quote.o || 0;
  if (!price) return alert("Unable to fetch price. Try again.");
  if (type === "BUY") {
    const cost = price * qty;
    if (cost > state.wallet) return alert("Not enough wallet balance for this purchase.");
    // debit wallet
    state.wallet -= cost;
    // update portfolio: weighted avg
    const existing = state.portfolio.find(p => p.symbol === symbol);
    if (existing){
      const newQty = existing.qty + qty;
      existing.avgPrice = ((existing.avgPrice * existing.qty) + (price * qty)) / newQty;
      existing.qty = newQty;
      existing.lastPrice = price;
    } else {
      state.portfolio.push({ symbol, qty, avgPrice: price, lastPrice: price });
    }
    // add order
    const order = { type:'BUY', symbol, qty, price, date: nowStr() };
    state.orders.unshift(order);
    saveState();
    updateWalletUI(); updatePortfolioTable(); updateOrdersTable(); updateSummaryPanels();
    alert(`✅ Bought ${qty} ${symbol} @ ${rupee(price)} => ${rupee(cost)}`);
  } else { // SELL
    const holding = state.portfolio.find(p => p.symbol === symbol);
    if (!holding || holding.qty < qty) return alert("Not enough shares to sell.");
    const revenue = price * qty;
    holding.qty -= qty;
    holding.lastPrice = price;
    if (holding.qty === 0) {
      state.portfolio = state.portfolio.filter(p => p.symbol !== symbol);
    }
    state.wallet += revenue;
    const order = { type:'SELL', symbol, qty, price, date: nowStr() };
    state.orders.unshift(order);
    saveState();
    updateWalletUI(); updatePortfolioTable(); updateOrdersTable(); updateSummaryPanels();
    alert(`💸 Sold ${qty} ${symbol} @ ${rupee(price)} => ${rupee(revenue)}`);
  }
}

async function sellPrompt(symbol){
  const holding = state.portfolio.find(p => p.symbol === symbol);
  if (!holding) return;
  const maxQty = holding.qty;

  let qtyStr = prompt(`Enter qty to sell for ${symbol} (max ${maxQty}):`, "1");
  if (qtyStr === null) return; // User cancelled
  
  const qty = parseInt(qtyStr);
  
  if (!qty || qty <= 0 || qty > maxQty) {
    return alert(`Invalid quantity. Enter a number between 1 and ${maxQty}.`);
  }
  
  document.getElementById('stockSymbol').value = symbol;
  document.getElementById('orderType').value = 'SELL';
  document.getElementById('stockQty').value = qty;
  
  // ensure price updated
  const q = await getQuote(symbol);
  state.lastQuote = q;
  await handleOrder();
}

//  UI TABLE UPDATES 
function updatePortfolioTable(){
  const body = document.getElementById('portfolio-body');
  body.innerHTML = '';
  if (!state.portfolio.length){
    body.innerHTML = `<tr><td colspan="6" class="small muted">No holdings yet</td></tr>`;
    return;
  }
  // Use a map to track symbols being fetched to prevent duplicate rows from async updates
  const tempPortfolioRows = {}; 
  
  state.portfolio.forEach(p => {
    const row = document.createElement('tr');
    row.id = `portfolio-row-${p.symbol}`;
    const total = (p.qty * (p.lastPrice || p.avgPrice || 0)).toFixed(2);
    row.innerHTML = `
      <td>${p.symbol}</td>
      <td>${p.qty}</td>
      <td>${Number(p.avgPrice).toFixed(2)}</td>
      <td id="current-price-${p.symbol}">${rupee(p.lastPrice || 0)}</td>
      <td id="total-value-${p.symbol}">${rupee(total)}</td>
      <td><button onclick="sellPrompt('${p.symbol}')">Sell</button></td>
    `;
    tempPortfolioRows[p.symbol] = row;
    body.appendChild(row);

    // fetch latest (and update only the current price/total value cells)
    getQuote(p.symbol).then(q => {
      if (q && q.c) {
        p.lastPrice = q.c;
        saveState(); // save updated last price
        const updatedTotal = (p.qty * p.lastPrice).toFixed(2);
        
        const priceCell = document.getElementById(`current-price-${p.symbol}`);
        const totalCell = document.getElementById(`total-value-${p.symbol}`);
        
        if (priceCell) priceCell.textContent = rupee(p.lastPrice);
        if (totalCell) totalCell.textContent = rupee(updatedTotal);
      }
    }).catch(() => null);
  });
}

function updateOrdersTable(){
  const body = document.getElementById('orders-body');
  body.innerHTML = '';
  if (!state.orders.length){
    body.innerHTML = `<tr><td colspan="5" class="small muted">No orders</td></tr>`;
    return;
  }
  state.orders.forEach(o => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${o.type}</td><td>${o.symbol}</td><td>${o.qty}</td><td>${rupee(o.price)}</td><td>${o.date}</td>`;
    body.appendChild(tr);
  });
}

function updateSummaryPanels(){
  const psb = document.getElementById('portfolio-summary-body');
  const osb = document.getElementById('orders-summary-body');
  psb.innerHTML = '';
  osb.innerHTML = '';
  if (!state.portfolio.length) {
    document.getElementById('portfolioCount').textContent = 'No holdings';
    psb.innerHTML = `<tr><td colspan="3" class="small muted">—</td></tr>`;
  } else {
    document.getElementById('portfolioCount').textContent = `${state.portfolio.length} symbols`;
    state.portfolio.slice(0,5).forEach(p => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${p.symbol}</td><td>${p.qty}</td><td>${rupee(p.avgPrice)}</td>`;
      psb.appendChild(tr);
    });
  }

  if (!state.orders.length) {
    document.getElementById('ordersCount').textContent = 'No orders today';
    osb.innerHTML = `<tr><td colspan="3" class="small muted">—</td></tr>`;
  } else {
    // Filter orders for today's date (simplified check, assumes date format includes date)
    const todayOrders = state.orders.filter(o => o.date.includes(new Date().toLocaleDateString()));
    const displayOrders = todayOrders.length > 0 ? todayOrders : state.orders; // Show today's, or fall back to all if none today
    
    document.getElementById('ordersCount').textContent = `${Math.min(displayOrders.length, 6)} recent`;
    displayOrders.slice(0,6).forEach(o => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${o.type}</td><td>${o.symbol}</td><td>${o.qty}</td>`;
      osb.appendChild(tr);
    });
  }
}

// HELPERS / ACTIONS 
function clearOrders(){
  if (!confirm("Clear all orders history?")) return;
  state.orders = [];
  saveState();
  updateOrdersTable(); updateSummaryPanels();
  alert("✅ Orders history cleared!");
}

async function refreshPortfolioPrices(){
  let refreshCount = 0;
  for (const p of state.portfolio){
    const q = await getQuote(p.symbol).catch(()=>null);
    if (q && q.c) {
      p.lastPrice = q.c;
      refreshCount++;
    }
  }
  saveState();
  updatePortfolioTable();
  updateSummaryPanels();
  alert(`✅ Portfolio prices refreshed for ${refreshCount} symbol(s)`);
}

// USER PROFILE VALIDATION & BINDING

function setupProfileValidation() {
    const userPhone = document.getElementById('userPhone');
    const phoneError = document.getElementById('phone-error');
    
    if (!userPhone) return;

    // Prevent typing of non-numeric characters
    userPhone.addEventListener('keypress', (e) => {
        const char = String.fromCharCode(e.which);
        if (!/[0-9]/.test(char)) {
            e.preventDefault(); // block non-numeric input
        }
    });

    // Clean pasted input and enforce max length
    userPhone.addEventListener('input', () => {
        // Remove any non-numeric characters
        userPhone.value = userPhone.value.replace(/\D/g, '');

        // Limit to 10 digits
        if (userPhone.value.length > 10) {
            userPhone.value = userPhone.value.slice(0, 10);
        }

        // Live feedback
        if (userPhone.value.length === 0) {
            phoneError.textContent = '';
        } else if (userPhone.value.length > 0 && userPhone.value.length < 10) {
            phoneError.textContent = 'Please enter a valid 10-digit mobile number.';
        } else {
            phoneError.textContent = '';
        }
    });

    // The saveProfile function now handles validation on click/submit
}


//  INIT 
(function init(){
  loadState();
  updateWalletUI();
  loadProfileToForm();
  updatePortfolioTable();
  updateOrdersTable(); // For the Orders tab view
  updateSummaryPanels(); // For the Dashboard summary panels
  loadNews();
  setupProfileValidation();

  // show dashboard by default
  showSection('dashboard');
  
  // if already had a last portfolio symbol, prefill chart
  if (state.portfolio.length){
    // show first holding in chart
    document.getElementById('stockSymbol').value = state.portfolio[0].symbol;
  }
  
  // bind small name text
  document.getElementById('profileName_small').textContent = state.user.name || 'Guest';
  
  // initial empty chart
  renderChart([],[], 'Stock Chart');
  
  // save state periodically
  setInterval(saveState, 5000);
})();

// make sure to save state on page unload
window.addEventListener('beforeunload', () => {
  saveState();
});

// Expose functions globally for use in HTML onclick attributes
window.showSection = showSection;
window.addMoneyPrompt = addMoneyPrompt;
window.saveProfile = saveProfile;
window.exportProfile = exportProfile;
window.fetchStockData = fetchStockData;
window.handleOrder = handleOrder;
window.sellPrompt = sellPrompt;
window.clearOrders = clearOrders;
window.refreshPortfolioPrices = refreshPortfolioPrices;
window.loadNews = loadNews;
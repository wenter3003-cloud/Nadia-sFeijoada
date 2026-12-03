// =========================================
// TEMA CLARO / ESCURO (COMPARTILHADO)
// =========================================
const root = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
const themeLabel = document.getElementById('themeLabel');

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  localStorage.setItem('feijoada-theme', theme);
  if (theme === 'dark') {
    themeIcon.textContent = '☀️';
    themeLabel.textContent = 'Modo claro';
  } else {
    themeIcon.textContent = '🌙';
    themeLabel.textContent = 'Modo escuro';
  }
}

const savedTheme = localStorage.getItem('feijoada-theme');
const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

themeToggle.addEventListener('click', () => {
  const current = root.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

// =========================================
// ACESSO RESTRITO DO ADM AO BANCO DE DADOS
// =========================================
const USERS_KEY = 'feijoada-users';
const ORDERS_KEY = 'feijoada-orders';
const SESSION_KEY = 'feijoada-session';
const ADMIN_SESSION_KEY = 'feijoada-admin-pass';
const ADMIN_PASSWORD = 'Went3r17@';

const adminGate = document.getElementById('adminGate');
const adminDashboard = document.getElementById('adminDashboard');
const adminLockBtn = document.getElementById('adminLockBtn');
const adminLoginForm = document.getElementById('adminLoginForm');
const adminPasswordInput = document.getElementById('adminPasswordInput');
const togglePassBtn = document.getElementById('togglePassBtn');
const adminGateFeedback = document.getElementById('adminGateFeedback');

const dbSourceBadge = document.getElementById('dbSourceBadge');
const dbCountBadge = document.getElementById('dbCountBadge');
const ordersCountBadge = document.getElementById('ordersCountBadge');
const adminTabs = document.querySelectorAll('[data-admin-tab]');
const accountsPanel = document.getElementById('accountsPanel');
const ordersPanel = document.getElementById('ordersPanel');

const dbSearch = document.getElementById('dbSearch');
const dbTableBody = document.getElementById('dbTableBody');
const dbEmpty = document.getElementById('dbEmpty');

const orderSearch = document.getElementById('orderSearch');
const orderStatusFilter = document.getElementById('orderStatusFilter');
const ordersTableBody = document.getElementById('ordersTableBody');
const ordersEmpty = document.getElementById('ordersEmpty');

const refreshDbBtn = document.getElementById('refreshDbBtn');
const exportCsvBtn = document.getElementById('exportCsvBtn');

let usingSqlBackend = false;
let cachedUsers = [];
let cachedOrders = [];
let activeTab = 'accounts';

const formatBRL = (value) =>
  Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function formatDateBR(isoString) {
  if (!isoString) return 'Não registrado';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }) + ' às ' + date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function getLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveLocalUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getLocalOrders() {
  try {
    return JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
  } catch {
    return [];
  }
}

function saveLocalOrders(orders) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

function getAdminPass() {
  return sessionStorage.getItem(ADMIN_SESSION_KEY) || '';
}

async function verifyAdminPassword(password) {
  if (window.location.protocol.startsWith('http')) {
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      if (res.ok) return true;
      if (res.status === 401) return false;
    } catch {
      // Fallback para verificação local
    }
  }
  return password === ADMIN_PASSWORD;
}

async function fetchAllData() {
  const adminPass = getAdminPass();
  let usersLoadedFromApi = false;
  let ordersLoadedFromApi = false;

  if (window.location.protocol.startsWith('http')) {
    try {
      const usersRes = await fetch('/api/users', {
        headers: { 'X-Admin-Password': adminPass }
      });
      if (usersRes.status === 401) {
        lockAdmin();
        return;
      }
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        cachedUsers = usersData.users || [];
        usersLoadedFromApi = true;
      }
    } catch {
      // Fallback para armazenamento local
    }

    try {
      const ordersRes = await fetch('/api/orders', {
        headers: { 'X-Admin-Password': adminPass }
      });
      if (ordersRes.status === 401) {
        lockAdmin();
        return;
      }
      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        cachedOrders = ordersData.orders || [];
        ordersLoadedFromApi = true;
      }
    } catch {
      // Fallback para armazenamento local
    }
  }

  usingSqlBackend = usersLoadedFromApi && ordersLoadedFromApi;
  if (!usersLoadedFromApi) {
    cachedUsers = getLocalUsers().slice().reverse();
  }
  if (!ordersLoadedFromApi) {
    cachedOrders = getLocalOrders();
  }
}

function renderAccountsTable() {
  const query = (dbSearch.value || '').trim().toLowerCase();
  const filtered = cachedUsers.filter((u) => {
    if (!query) return true;
    return (
      (u.name || '').toLowerCase().includes(query) ||
      (u.email || '').toLowerCase().includes(query) ||
      (u.address || '').toLowerCase().includes(query)
    );
  });

  dbSourceBadge.textContent = usingSqlBackend
    ? 'SQLite (feijoada.db)'
    : 'Banco local do navegador';
  dbCountBadge.textContent = `${cachedUsers.length} ${cachedUsers.length === 1 ? 'conta' : 'contas'}`;
  ordersCountBadge.textContent = `${cachedOrders.length} ${cachedOrders.length === 1 ? 'pedido' : 'pedidos'}`;

  dbTableBody.innerHTML = '';
  if (filtered.length === 0) {
    dbEmpty.hidden = false;
    return;
  }

  dbEmpty.hidden = true;
  filtered.forEach((u) => {
    const tr = document.createElement('tr');

    const tdName = document.createElement('td');
    tdName.textContent = u.name || '-';

    const tdEmail = document.createElement('td');
    tdEmail.textContent = u.email || '-';

    const tdPass = document.createElement('td');
    const passPill = document.createElement('span');
    passPill.className = 'db-password-pill';
    passPill.textContent = u.password || '-';
    tdPass.appendChild(passPill);

    const tdAddress = document.createElement('td');
    tdAddress.textContent = u.address || '-';

    const tdDate = document.createElement('td');
    tdDate.textContent = formatDateBR(u.createdAt);

    const tdAction = document.createElement('td');
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'db-delete-btn';
    delBtn.textContent = 'Excluir';
    delBtn.addEventListener('click', () => deleteUserRecord(u));
    tdAction.appendChild(delBtn);

    tr.append(tdName, tdEmail, tdPass, tdAddress, tdDate, tdAction);
    dbTableBody.appendChild(tr);
  });
}

function renderOrdersTable() {
  const query = (orderSearch.value || '').trim().toLowerCase();
  const statusFilter = orderStatusFilter.value;

  const filtered = cachedOrders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (!query) return true;
    const itemsText = (o.items || []).map((i) => i.name).join(' ').toLowerCase();
    return (
      (o.customerName || '').toLowerCase().includes(query) ||
      (o.customerEmail || '').toLowerCase().includes(query) ||
      (o.address || '').toLowerCase().includes(query) ||
      itemsText.includes(query) ||
      String(o.id).includes(query)
    );
  });

  ordersCountBadge.textContent = `${cachedOrders.length} ${cachedOrders.length === 1 ? 'pedido' : 'pedidos'}`;
  ordersTableBody.innerHTML = '';

  if (filtered.length === 0) {
    ordersEmpty.hidden = false;
    return;
  }

  ordersEmpty.hidden = true;
  filtered.forEach((order) => {
    const tr = document.createElement('tr');

    const tdId = document.createElement('td');
    const strongId = document.createElement('strong');
    strongId.textContent = `#${order.id}`;
    const br = document.createElement('br');
    const dateSmall = document.createElement('small');
    dateSmall.className = 'db-subtext';
    dateSmall.textContent = formatDateBR(order.createdAt);
    tdId.append(strongId, br, dateSmall);

    const tdCustomer = document.createElement('td');
    const cName = document.createElement('strong');
    cName.textContent = order.customerName || '-';
    const br2 = document.createElement('br');
    const cEmail = document.createElement('small');
    cEmail.className = 'db-subtext';
    cEmail.textContent = order.customerEmail || '-';
    tdCustomer.append(cName, br2, cEmail);

    const tdItems = document.createElement('td');
    const ul = document.createElement('ul');
    ul.className = 'order-items-mini';
    (order.items || []).forEach((item) => {
      const li = document.createElement('li');
      li.textContent = `${item.qty}x ${item.name} (${formatBRL(item.price)})`;
      ul.appendChild(li);
    });
    tdItems.appendChild(ul);

    const tdDelivery = document.createElement('td');
    const addrSpan = document.createElement('div');
    addrSpan.textContent = order.address || '-';
    const paySmall = document.createElement('small');
    paySmall.className = 'db-subtext';
    paySmall.textContent = order.paymentMethod || '-';
    tdDelivery.append(addrSpan, paySmall);

    const tdTotal = document.createElement('td');
    const totalStrong = document.createElement('strong');
    totalStrong.textContent = formatBRL(order.total);
    tdTotal.appendChild(totalStrong);

    const tdStatus = document.createElement('td');
    const statusPill = document.createElement('span');
    const isCancelled = order.status === 'cancelado';
    statusPill.className = `order-status-pill ${isCancelled ? 'cancelled' : 'active'}`;
    statusPill.textContent = isCancelled ? 'Cancelado' : 'Em andamento';
    tdStatus.appendChild(statusPill);

    const tdAction = document.createElement('td');
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'db-cancel-btn';
    if (isCancelled) {
      cancelBtn.textContent = 'Cancelado';
      cancelBtn.disabled = true;
    } else {
      cancelBtn.textContent = 'Cancelar pedido';
      cancelBtn.addEventListener('click', () => cancelOrderRecord(order));
    }
    tdAction.appendChild(cancelBtn);

    tr.append(tdId, tdCustomer, tdItems, tdDelivery, tdTotal, tdStatus, tdAction);
    ordersTableBody.appendChild(tr);
  });
}

function renderAll() {
  renderAccountsTable();
  renderOrdersTable();
}

async function deleteUserRecord(user) {
  if (usingSqlBackend && user.id != null) {
    await fetch(`/api/users/${user.id}`, {
      method: 'DELETE',
      headers: { 'X-Admin-Password': getAdminPass() }
    });
  } else {
    const next = getLocalUsers().filter((item) => item.email !== user.email);
    saveLocalUsers(next);
  }
  const session = localStorage.getItem(SESSION_KEY);
  if (session) {
    try {
      const parsed = JSON.parse(session);
      if (parsed && parsed.email === user.email) {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignora sessão inválida
    }
  }
  await fetchAllData();
  renderAll();
}

async function cancelOrderRecord(order) {
  if (usingSqlBackend && order.id != null) {
    const res = await fetch(`/api/orders/${order.id}/cancel`, {
      method: 'POST',
      headers: { 'X-Admin-Password': getAdminPass() }
    });
    if (res.status === 401) {
      lockAdmin();
      return;
    }
  } else {
    const orders = getLocalOrders().map((item) => {
      if (item.id === order.id) {
        return {
          ...item,
          status: 'cancelado',
          cancelledAt: new Date().toISOString()
        };
      }
      return item;
    });
    saveLocalOrders(orders);
  }
  await fetchAllData();
  renderAll();
}

async function unlockAdmin() {
  adminGate.hidden = true;
  adminDashboard.hidden = false;
  adminLockBtn.hidden = false;
  await fetchAllData();
  renderAll();
}

function lockAdmin() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  adminDashboard.hidden = true;
  adminLockBtn.hidden = true;
  adminGate.hidden = false;
  adminPasswordInput.value = '';
  adminGateFeedback.textContent = '';
}

adminTabs.forEach((tab) => {
  tab.addEventListener('click', async () => {
    activeTab = tab.dataset.adminTab;
    adminTabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    accountsPanel.hidden = activeTab !== 'accounts';
    ordersPanel.hidden = activeTab !== 'orders';
    await fetchAllData();
    renderAll();
  });
});

togglePassBtn.addEventListener('click', () => {
  const isPassword = adminPasswordInput.type === 'password';
  adminPasswordInput.type = isPassword ? 'text' : 'password';
  togglePassBtn.textContent = isPassword ? '🙈' : '👁️';
});

adminLoginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = adminPasswordInput.value;
  const ok = await verifyAdminPassword(password);
  if (!ok) {
    adminGateFeedback.textContent = 'Senha incorreta. Acesso negado.';
    return;
  }
  sessionStorage.setItem(ADMIN_SESSION_KEY, password);
  adminGateFeedback.textContent = '';
  await unlockAdmin();
});

adminLockBtn.addEventListener('click', lockAdmin);
refreshDbBtn.addEventListener('click', async () => {
  await fetchAllData();
  renderAll();
});
dbSearch.addEventListener('input', renderAccountsTable);
orderSearch.addEventListener('input', renderOrdersTable);
orderStatusFilter.addEventListener('change', renderOrdersTable);

exportCsvBtn.addEventListener('click', () => {
  if (activeTab === 'orders') {
    if (cachedOrders.length === 0) return;
    const header = ['Pedido', 'Nome', 'Email', 'Itens', 'Endereco', 'Pagamento', 'Total', 'Status', 'Criado em'];
    const rows = cachedOrders.map((o) => [
      o.id,
      o.customerName || '',
      o.customerEmail || '',
      (o.items || []).map((i) => `${i.qty}x ${i.name}`).join(' | '),
      o.address || '',
      o.paymentMethod || '',
      formatBRL(o.total),
      o.status || 'ativo',
      formatDateBR(o.createdAt)
    ].map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','));
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pedidos-nadias-feijoada.csv';
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  if (cachedUsers.length === 0) return;
  const header = ['Nome', 'Email', 'Senha', 'Localizacao', 'Dia de Criacao'];
  const rows = cachedUsers.map((u) => [
    u.name || '',
    u.email || '',
    u.password || '',
    u.address || '',
    formatDateBR(u.createdAt)
  ].map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','));
  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'contas-nadias-feijoada.csv';
  a.click();
  URL.revokeObjectURL(url);
});

window.addEventListener('storage', (e) => {
  if ((e.key === ORDERS_KEY || e.key === USERS_KEY) && !adminDashboard.hidden) {
    fetchAllData().then(renderAll);
  }
});

window.addEventListener('focus', () => {
  if (!adminDashboard.hidden) {
    fetchAllData().then(renderAll);
  }
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !adminDashboard.hidden) {
    fetchAllData().then(renderAll);
  }
});

setInterval(() => {
  if (!adminDashboard.hidden) {
    fetchAllData().then(renderAll);
  }
}, 3000);

// Verifica se já está autenticado nesta sessão
(async () => {
  const savedPass = getAdminPass();
  if (savedPass && await verifyAdminPassword(savedPass)) {
    await unlockAdmin();
  } else {
    lockAdmin();
  }
})();

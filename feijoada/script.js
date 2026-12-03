// =========================================
// ALTERNÂNCIA DE TEMA (MODO CLARO / ESCURO)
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

// Inicializa com preferência salva ou do sistema
const savedTheme = localStorage.getItem('feijoada-theme');
const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

themeToggle.addEventListener('click', () => {
  const current = root.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

// =========================================
// MENU MOBILE
// =========================================
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');

hamburger.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});
navLinks.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => navLinks.classList.remove('open'));
});

// =========================================
// PRODUTOS DO CARDÁPIO
// =========================================
const products = [
  {
    id: 'marmita-p',
    name: 'Marmita P – Tradicional',
    weight: '400g • Ideal para 1 pessoa',
    category: 'tradicional',
    tag: 'Clássica',
    icon: '🍲',
    desc: 'Feijão preto, costelinha, paio e calabresa + arroz, couve, farofa, vinagrete e laranja.',
    price: 24.90
  },
  {
    id: 'marmita-m',
    name: 'Marmita M – Completa',
    weight: '600g • Mais pedida',
    category: 'tradicional',
    tag: 'Campeã de vendas',
    icon: '🥘',
    desc: 'Feijoada completa com carne seca, lombo, costelinha, paio + todos os acompanhamentos e torresmo.',
    price: 34.90
  },
  {
    id: 'marmita-g',
    name: 'Marmita G – Caprichada',
    weight: '850g • Serve até 2 pessoas',
    category: 'tradicional',
    tag: 'Bem servida',
    icon: '🫕',
    desc: 'Porção generosa de feijoada completa em embalagem reforçada com todos os acompanhamentos.',
    price: 46.90
  },
  {
    id: 'marmita-light',
    name: 'Marmita Light – Carnes Magras',
    weight: '500g • Leve e saborosa',
    category: 'especial',
    tag: 'Leve',
    icon: '🥗',
    desc: 'Feita apenas com lombo suíno e carne seca magra dessalgada, acompanhada de arroz, couve e laranja.',
    price: 32.90
  },
  {
    id: 'marmita-veg',
    name: 'Feijoada Vegetariana',
    weight: '500g • 100% vegetal',
    category: 'especial',
    tag: 'Sem carne',
    icon: '🌱',
    desc: 'Feijão preto temperado com abóbora cabotiá, cogumelos defumados e tofu dourado + kit completo.',
    price: 29.90
  },
  {
    id: 'combo-casal',
    name: 'Combo Feijoada Casal',
    weight: '2x Marmitas M + Extras',
    category: 'especial',
    tag: 'Economia',
    icon: '🎉',
    desc: 'Duas marmitas M completas, porção extra de torresmo pururuca e dois refrigerantes lata.',
    price: 74.90
  },
  {
    id: 'torresmo-extra',
    name: 'Porção Extra de Torresmo',
    weight: '150g • Crocante na hora',
    category: 'extra',
    tag: 'Acompanhamento',
    icon: '🥓',
    desc: 'Torresmo de barriga pururuca sequinho, embalado separado para não murchar.',
    price: 12.90
  },
  {
    id: 'couve-farofa',
    name: 'Dupla Couve + Farofa Extra',
    weight: '200g • Pote adicional',
    category: 'extra',
    tag: 'Acompanhamento',
    icon: '🥬',
    desc: 'Pote extra com nossa couve refogada no alho e farofa crocante na manteiga.',
    price: 10.90
  },
  {
    id: 'guarana-lata',
    name: 'Guaraná Antárctica 350ml',
    weight: 'Bem gelado',
    category: 'extra',
    tag: 'Bebida',
    icon: '🥤',
    desc: 'O par perfeito para acompanhar sua feijoada quentinha.',
    price: 6.50
  }
];

const formatBRL = (value) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const menuGrid = document.getElementById('menuGrid');
const filterBtns = document.querySelectorAll('.filter-btn');
let activeFilter = 'all';

function renderMenu() {
  const filtered = activeFilter === 'all'
    ? products
    : products.filter((p) => p.category === activeFilter);

  menuGrid.innerHTML = filtered.map((item) => `
    <article class="menu-card">
      <div>
        <div class="card-top">
          <span class="card-icon" aria-hidden="true">${item.icon}</span>
          <span class="card-tag">${item.tag}</span>
        </div>
        <h3>${item.name}</h3>
        <div class="card-weight">${item.weight}</div>
        <p class="card-desc">${item.desc}</p>
      </div>
      <div class="card-footer">
        <span class="price">${formatBRL(item.price)}</span>
        <button type="button" class="add-btn" data-add="${item.id}">
          + Adicionar
        </button>
      </div>
    </article>
  `).join('');
}

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.dataset.filter;
    renderMenu();
  });
});

// =========================================
// SACOLA DE PEDIDOS (CARRINHO)
// =========================================
const cart = new Map();
const DELIVERY_FEE = 6.00;

const cartDrawer = document.getElementById('cartDrawer');
const drawerBackdrop = document.getElementById('drawerBackdrop');
const openCartBtn = document.getElementById('openCartBtn');
const closeCartBtn = document.getElementById('closeCartBtn');
const cartItemsEl = document.getElementById('cartItems');
const cartCountEl = document.getElementById('cartCount');
const cartSubtotalEl = document.getElementById('cartSubtotal');
const cartDeliveryEl = document.getElementById('cartDelivery');
const cartTotalEl = document.getElementById('cartTotal');
const checkoutForm = document.getElementById('checkoutForm');
const orderFeedback = document.getElementById('orderFeedback');

function openCart() {
  cartDrawer.classList.add('open');
  cartDrawer.setAttribute('aria-hidden', 'false');
  drawerBackdrop.hidden = false;
}

function closeCart() {
  cartDrawer.classList.remove('open');
  cartDrawer.setAttribute('aria-hidden', 'true');
  drawerBackdrop.hidden = true;
}

openCartBtn.addEventListener('click', () => {
  syncCheckoutUser();
  refreshCustomerOrders();
  openCart();
});
closeCartBtn.addEventListener('click', closeCart);
drawerBackdrop.addEventListener('click', closeCart);

function updateCartUI() {
  let totalQty = 0;
  let subtotal = 0;

  if (cart.size === 0) {
    cartItemsEl.innerHTML = `<p class="empty-cart">Sua sacola está vazia. Escolha uma marmita no cardápio!</p>`;
  } else {
    cartItemsEl.innerHTML = Array.from(cart.entries()).map(([id, qty]) => {
      const product = products.find((p) => p.id === id);
      totalQty += qty;
      subtotal += product.price * qty;

      return `
        <div class="cart-item">
          <div class="cart-item-info">
            <strong>${product.name}</strong>
            <span>${formatBRL(product.price)} cada</span>
          </div>
          <div class="qty-controls">
            <button type="button" class="qty-btn" data-dec="${id}" aria-label="Diminuir quantidade">−</button>
            <span>${qty}</span>
            <button type="button" class="qty-btn" data-inc="${id}" aria-label="Aumentar quantidade">+</button>
          </div>
        </div>
      `;
    }).join('');
  }

  const delivery = cart.size > 0 ? DELIVERY_FEE : 0;
  cartCountEl.textContent = totalQty;
  cartSubtotalEl.textContent = formatBRL(subtotal);
  cartDeliveryEl.textContent = formatBRL(delivery);
  cartTotalEl.textContent = formatBRL(subtotal + delivery);
}

menuGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-add]');
  if (!btn) return;
  const id = btn.dataset.add;
  cart.set(id, (cart.get(id) || 0) + 1);
  orderFeedback.textContent = '';
  updateCartUI();

  btn.textContent = 'Adicionado ✓';
  setTimeout(() => {
    btn.textContent = '+ Adicionar';
  }, 900);
});

cartItemsEl.addEventListener('click', (e) => {
  const inc = e.target.closest('[data-inc]');
  const dec = e.target.closest('[data-dec]');

  if (inc) {
    const id = inc.dataset.inc;
    cart.set(id, (cart.get(id) || 0) + 1);
    updateCartUI();
  }
  if (dec) {
    const id = dec.dataset.dec;
    const next = (cart.get(id) || 0) - 1;
    if (next <= 0) {
      cart.delete(id);
    } else {
      cart.set(id, next);
    }
    updateCartUI();
  }
});

const ORDERS_KEY = 'feijoada-orders';
const LAST_ORDER_EMAIL_KEY = 'feijoada-last-order-email';
const DISMISSED_CANCEL_KEY = 'feijoada-dismissed-cancelled';

const orderAlertBanner = document.getElementById('orderAlertBanner');
const orderAlertDetails = document.getElementById('orderAlertDetails');
const dismissOrderAlert = document.getElementById('dismissOrderAlert');
const drawerOrdersStatus = document.getElementById('drawerOrdersStatus');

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

function getDismissedCancelledIds() {
  try {
    return JSON.parse(localStorage.getItem(DISMISSED_CANCEL_KEY)) || [];
  } catch {
    return [];
  }
}

function formatOrderItemsSummary(items) {
  return (items || []).map((i) => `${i.qty}x ${i.name}`).join(', ');
}

checkoutForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (cart.size === 0) {
    orderFeedback.textContent = 'Adicione pelo menos 1 item antes de finalizar.';
    return;
  }

  const name = document.getElementById('clientName').value.trim();
  const email = document.getElementById('clientEmail').value.trim().toLowerCase();
  const address = document.getElementById('clientAddress').value.trim();
  const payment = document.getElementById('paymentMethod').value;

  if (!name || !email || !address) {
    orderFeedback.textContent = 'Preencha nome, e-mail e endereço.';
    return;
  }

  const items = Array.from(cart.entries()).map(([id, qty]) => {
    const product = products.find((p) => p.id === id);
    return {
      id,
      name: product.name,
      qty,
      price: product.price
    };
  });
  const subtotal = items.reduce((acc, item) => acc + item.price * item.qty, 0);
  const deliveryFee = DELIVERY_FEE;
  const total = subtotal + deliveryFee;

  let createdOrder = null;
  if (window.location.protocol.startsWith('http')) {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name,
          customerEmail: email,
          address,
          paymentMethod: payment,
          items,
          subtotal,
          deliveryFee,
          total
        })
      });
      if (res.ok) {
        const data = await res.json();
        createdOrder = data.order;
      }
    } catch {
      // Fallback para armazenamento local
    }
  }

  if (!createdOrder) {
    createdOrder = {
      id: Date.now(),
      customerName: name,
      customerEmail: email,
      address,
      paymentMethod: payment,
      items,
      subtotal,
      deliveryFee,
      total,
      status: 'ativo',
      createdAt: new Date().toISOString(),
      cancelledAt: null
    };
    const orders = getLocalOrders();
    orders.unshift(createdOrder);
    saveLocalOrders(orders);
  }

  localStorage.setItem(LAST_ORDER_EMAIL_KEY, email);
  orderFeedback.textContent = `✔ Pedido #${createdOrder.id} recebido, ${name}! Pagamento (${payment}). Sua feijoada já vai para a embalagem térmica!`;

  cart.clear();
  checkoutForm.reset();
  syncCheckoutUser();
  updateCartUI();
  await refreshCustomerOrders();
});

// =========================================
// ABAS SEPARADAS: ENTRAR E CRIAR CONTA
// =========================================
const USERS_KEY = 'feijoada-users';
const SESSION_KEY = 'feijoada-session';

const openLoginBtn = document.getElementById('openLoginBtn');
const openRegisterBtn = document.getElementById('openRegisterBtn');
const openAccountBtn = document.getElementById('openAccountBtn');
const accountBtnText = document.getElementById('accountBtnText');
const authBackdrop = document.getElementById('authBackdrop');
const loginModal = document.getElementById('loginModal');
const registerModal = document.getElementById('registerModal');
const accountModal = document.getElementById('accountModal');
const closeAuthBtns = document.querySelectorAll('[data-close-auth]');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const loginFeedback = document.getElementById('loginFeedback');
const registerFeedback = document.getElementById('registerFeedback');
const accountFeedback = document.getElementById('accountFeedback');
const accountName = document.getElementById('accountName');
const accountEmail = document.getElementById('accountEmail');
const accountAddress = document.getElementById('accountAddress');
const accountCreatedAt = document.getElementById('accountCreatedAt');
const myOrdersList = document.getElementById('myOrdersList');
const logoutBtn = document.getElementById('logoutBtn');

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

function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

function getActiveCustomerEmail() {
  const user = getSession();
  if (user && user.email) return user.email.toLowerCase();
  return (localStorage.getItem(LAST_ORDER_EMAIL_KEY) || '').toLowerCase();
}

function syncCheckoutUser() {
  const user = getSession();
  const clientNameInput = document.getElementById('clientName');
  const clientEmailInput = document.getElementById('clientEmail');
  const clientAddressInput = document.getElementById('clientAddress');
  if (user) {
    if (!clientNameInput.value) clientNameInput.value = user.name;
    if (!clientEmailInput.value) clientEmailInput.value = user.email;
    if (!clientAddressInput.value && user.address) clientAddressInput.value = user.address;
  }
}

function renderCustomerOrderViews(orders) {
  const dismissed = getDismissedCancelledIds();
  const cancelledOrders = orders.filter((o) => o.status === 'cancelado');
  const latestUnseenCancel = cancelledOrders.find((o) => !dismissed.includes(String(o.id)));

  if (latestUnseenCancel) {
    orderAlertBanner.hidden = false;
    orderAlertBanner.dataset.orderId = String(latestUnseenCancel.id);
    orderAlertDetails.textContent = `Pedido #${latestUnseenCancel.id} (${formatOrderItemsSummary(latestUnseenCancel.items)}) • ${formatBRL(latestUnseenCancel.total)}`;
  } else {
    orderAlertBanner.hidden = true;
    orderAlertBanner.dataset.orderId = '';
  }

  // Atualiza status na sacola lateral
  if (orders.length > 0) {
    const latest = orders[0];
    drawerOrdersStatus.hidden = false;
    drawerOrdersStatus.classList.toggle('is-cancelled', latest.status === 'cancelado');
    drawerOrdersStatus.innerHTML = '';
    const title = document.createElement('strong');
    title.textContent = latest.status === 'cancelado'
      ? `❌ Pedido #${latest.id} foi cancelado`
      : `🍲 Pedido #${latest.id} em andamento`;
    const sub = document.createElement('span');
    sub.textContent = formatOrderItemsSummary(latest.items);
    drawerOrdersStatus.append(title, sub);
  } else {
    drawerOrdersStatus.hidden = true;
  }

  // Atualiza lista de pedidos em Minha Conta
  if (!myOrdersList) return;
  myOrdersList.innerHTML = '';
  if (orders.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'account-meta';
    empty.textContent = 'Você ainda não fez nenhum pedido.';
    myOrdersList.appendChild(empty);
    return;
  }

  orders.slice(0, 6).forEach((order) => {
    const card = document.createElement('div');
    card.className = `my-order-item ${order.status === 'cancelado' ? 'cancelled' : ''}`;

    const head = document.createElement('div');
    head.className = 'my-order-head';
    const idStrong = document.createElement('strong');
    idStrong.textContent = `Pedido #${order.id}`;
    const badge = document.createElement('span');
    badge.className = `order-status-pill ${order.status === 'cancelado' ? 'cancelled' : 'active'}`;
    badge.textContent = order.status === 'cancelado' ? 'Pedido cancelado' : 'Em andamento';
    head.append(idStrong, badge);

    const itemsP = document.createElement('p');
    itemsP.textContent = formatOrderItemsSummary(order.items);

    const metaP = document.createElement('small');
    metaP.textContent = `${formatBRL(order.total)} • ${formatDateBR(order.createdAt)}`;

    card.append(head, itemsP, metaP);
    myOrdersList.appendChild(card);
  });
}

async function refreshCustomerOrders() {
  const email = getActiveCustomerEmail();
  if (!email) {
    renderCustomerOrderViews([]);
    return;
  }

  let orders = null;
  if (window.location.protocol.startsWith('http')) {
    try {
      const res = await fetch(`/api/orders?email=${encodeURIComponent(email)}`);
      if (res.ok) {
        const data = await res.json();
        orders = data.orders || [];
      }
    } catch {
      // Fallback para armazenamento local
    }
  }

  if (!orders) {
    orders = getLocalOrders().filter(
      (o) => (o.customerEmail || '').toLowerCase() === email
    );
  }

  renderCustomerOrderViews(orders);
}

dismissOrderAlert.addEventListener('click', () => {
  const orderId = orderAlertBanner.dataset.orderId;
  if (orderId) {
    const dismissed = getDismissedCancelledIds();
    if (!dismissed.includes(orderId)) {
      dismissed.push(orderId);
      localStorage.setItem(DISMISSED_CANCEL_KEY, JSON.stringify(dismissed));
    }
  }
  orderAlertBanner.hidden = true;
});

function updateAuthUI() {
  const user = getSession();
  if (user) {
    const firstName = user.name.split(' ')[0];
    openLoginBtn.hidden = true;
    openRegisterBtn.hidden = true;
    openAccountBtn.hidden = false;
    accountBtnText.textContent = `Olá, ${firstName}`;
    accountName.textContent = user.name;
    accountEmail.textContent = user.email;
    accountAddress.textContent = user.address
      ? `Localização: ${user.address}`
      : 'Nenhuma localização salva.';
    accountCreatedAt.textContent = `Conta criada em: ${formatDateBR(user.createdAt)}`;
    syncCheckoutUser();
  } else {
    openLoginBtn.hidden = false;
    openRegisterBtn.hidden = false;
    openAccountBtn.hidden = true;
  }
}

function closeAllAuthModals() {
  authBackdrop.hidden = true;
  loginModal.hidden = true;
  registerModal.hidden = true;
  accountModal.hidden = true;
}

function openSpecificModal(modal) {
  closeAllAuthModals();
  loginFeedback.textContent = '';
  registerFeedback.textContent = '';
  accountFeedback.textContent = '';
  authBackdrop.hidden = false;
  modal.hidden = false;
}

openLoginBtn.addEventListener('click', () => openSpecificModal(loginModal));
openRegisterBtn.addEventListener('click', () => openSpecificModal(registerModal));
openAccountBtn.addEventListener('click', async () => {
  openSpecificModal(accountModal);
  await refreshCustomerOrders();
});
closeAuthBtns.forEach((btn) => btn.addEventListener('click', closeAllAuthModals));
authBackdrop.addEventListener('click', closeAllAuthModals);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeAllAuthModals();
    closeCart();
  }
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const password = document.getElementById('loginPassword').value;

  let found = null;
  if (window.location.protocol.startsWith('http')) {
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      if (res.ok) {
        const data = await res.json();
        found = data.user;
      } else if (res.status === 401) {
        loginFeedback.textContent = 'E-mail ou senha inválidos.';
        return;
      }
    } catch {
      // Continua para verificação local
    }
  }

  if (!found) {
    const users = getLocalUsers();
    found = users.find((u) => u.email === email && u.password === password);
  }

  if (!found) {
    loginFeedback.textContent = 'E-mail ou senha inválidos.';
    return;
  }

  localStorage.setItem(SESSION_KEY, JSON.stringify({
    name: found.name,
    email: found.email,
    address: found.address || '',
    createdAt: found.createdAt || ''
  }));
  loginForm.reset();
  updateAuthUI();
  await refreshCustomerOrders();
  loginFeedback.textContent = '✔ Login realizado com sucesso!';
  setTimeout(closeAllAuthModals, 900);
});

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim().toLowerCase();
  const address = document.getElementById('regAddress').value.trim();
  const password = document.getElementById('regPassword').value;

  if (!name || !address) {
    registerFeedback.textContent = 'Informe seu nome e o endereço para entrega.';
    return;
  }

  let createdUser = null;
  if (window.location.protocol.startsWith('http')) {
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, address, password })
      });
      const data = await res.json();
      if (!res.ok) {
        registerFeedback.textContent = data.error || 'Erro ao criar conta.';
        return;
      }
      createdUser = data.user;
    } catch {
      // Continua no armazenamento local se não houver servidor rodando
    }
  }

  if (!createdUser) {
    const users = getLocalUsers();
    if (users.some((u) => u.email === email)) {
      registerFeedback.textContent = 'Já existe uma conta com este e-mail.';
      return;
    }
    createdUser = {
      id: Date.now(),
      name,
      email,
      address,
      password,
      createdAt: new Date().toISOString()
    };
    users.push(createdUser);
    saveLocalUsers(users);
  }

  localStorage.setItem(SESSION_KEY, JSON.stringify({
    name: createdUser.name,
    email: createdUser.email,
    address: createdUser.address,
    createdAt: createdUser.createdAt
  }));

  registerForm.reset();
  updateAuthUI();
  await refreshCustomerOrders();
  registerFeedback.textContent = '✔ Conta criada! Você já está conectado.';
  setTimeout(closeAllAuthModals, 900);
});

logoutBtn.addEventListener('click', () => {
  localStorage.removeItem(SESSION_KEY);
  updateAuthUI();
  refreshCustomerOrders();
  closeAllAuthModals();
});

window.addEventListener('storage', (e) => {
  if (e.key === ORDERS_KEY) {
    refreshCustomerOrders();
  }
});
window.addEventListener('focus', refreshCustomerOrders);

if (window.location.protocol.startsWith('http')) {
  setInterval(refreshCustomerOrders, 4000);
}

// Inicialização
renderMenu();
updateCartUI();
updateAuthUI();
refreshCustomerOrders();

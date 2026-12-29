const formatCLP = (v) => '$' + Math.round(Number(v) || 0).toLocaleString('es-CL');

let adminData = null;

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2600);
}

async function checkAuth() {
  const res = await fetch('/api/admin/me');
  const data = await res.json();
  if (data.authenticated) {
    document.getElementById('loginView').style.display = 'none';
    document.getElementById('dashboardView').style.display = 'block';
    document.getElementById('logoutBtn').style.display = 'inline-block';
    loadOverview();
  } else {
    document.getElementById('loginView').style.display = 'block';
    document.getElementById('dashboardView').style.display = 'none';
    document.getElementById('logoutBtn').style.display = 'none';
  }
}

async function loadOverview() {
  const res = await fetch('/api/admin/overview');
  if (res.status === 401) {
    checkAuth();
    return;
  }
  adminData = await res.json();
  renderKPIs();
  renderOrders();
  renderProducts();
  renderConfig();
}

function renderKPIs() {
  const s = adminData.stats;
  document.getElementById('kpiGrid').innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Ventas Confirmadas</div>
      <div class="kpi-value">${formatCLP(s.confirmedRevenueCLP)}</div>
      <div class="kpi-sub">${s.totalOrders} órdenes registradas</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Por Despachar</div>
      <div class="kpi-value">${s.toShipCount}</div>
      <div class="kpi-sub">Pedidos pagados listos para envío</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Transferencias Pendientes</div>
      <div class="kpi-value" style="color: var(--accent);">${s.pendingTransfers}</div>
      <div class="kpi-sub">Requieren validación bancaria</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Alertas Stock Bajo</div>
      <div class="kpi-value">${s.lowStockCount}</div>
      <div class="kpi-sub">${s.publishedProducts}/${s.totalProducts} artículos publicados</div>
    </div>
  `;
}

function getStatusBadge(status) {
  switch (status) {
    case 'PAGADO':
      return '<span class="badge badge-ok">Pagado</span>';
    case 'ENVIADO':
      return '<span class="badge badge-info">Enviado</span>';
    case 'ENTREGADO':
      return '<span class="badge badge-ok">Entregado</span>';
    case 'PENDIENTE_TRANSFERENCIA':
      return '<span class="badge badge-warn">Pend. Transferencia</span>';
    case 'ANULADO':
    case 'RECHAZADO':
      return `<span class="badge badge-err">${status}</span>`;
    default:
      return `<span class="badge badge-muted">${status}</span>`;
  }
}

function renderOrders() {
  const filter = document.getElementById('orderStatusFilter').value;
  const orders = adminData.orders.filter((o) => filter === 'ALL' || o.status === filter);
  const tbody = document.getElementById('ordersTableBody');

  if (orders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 32px; color: var(--muted);">No hay pedidos en este estado.</td></tr>';
    return;
  }

  tbody.innerHTML = orders
    .map((o) => {
      const itemsHtml = o.items
        .map((i) => `<div><strong>${i.qty}x</strong> ${i.name} <span style="color:var(--muted)">(${i.variantLabel})</span></div>`)
        .join('');
      const payInfo =
        o.paymentMethod === 'WEBPAY_PLUS'
          ? `Webpay Plus ${o.webpay?.authorizationCode ? `(Aut: ${o.webpay.authorizationCode})` : ''}`
          : `Transferencia ${o.transferReceipt?.reference ? `<br><small style="color:var(--success)">Ref: ${o.transferReceipt.reference}</small>` : '<br><small style="color:var(--muted)">Sin comprobante aún</small>'}`;

      return `
        <tr>
          <td>
            <strong>${o.id}</strong><br />
            <small style="color: var(--muted);">${new Date(o.createdAt).toLocaleDateString('es-CL')}</small>
          </td>
          <td>
            <strong>${o.customer.name}</strong> (${o.customer.rut || '-'})<br />
            <small style="color: var(--muted);">${o.customer.comuna}, ${o.customer.region}</small><br />
            <small style="color: var(--muted);">${o.customer.phone}</small>
          </td>
          <td>${itemsHtml}</td>
          <td>${payInfo}</td>
          <td><strong>${formatCLP(o.totalCLP)}</strong></td>
          <td>
            ${getStatusBadge(o.status)}
            ${o.trackingCode ? `<div style="font-size:11px; margin-top:4px; color:var(--muted);">Seguimiento: ${o.trackingCode}</div>` : ''}
          </td>
          <td>
            <div style="display:flex; flex-direction:column; gap:6px;">
              ${
                o.status === 'PENDIENTE_TRANSFERENCIA'
                  ? `<button class="btn-sm dark" onclick="updateOrderStatus('${o.id}', 'PAGADO')">Aprobar Pago</button>`
                  : ''
              }
              ${
                o.status === 'PAGADO'
                  ? `<button class="btn-sm dark" onclick="markShipped('${o.id}')">Marcar Enviado</button>`
                  : ''
              }
              ${
                o.status === 'ENVIADO'
                  ? `<button class="btn-sm" onclick="updateOrderStatus('${o.id}', 'ENTREGADO')">Marcar Entregado</button>`
                  : ''
              }
              ${
                o.status !== 'ANULADO' && o.status !== 'ENTREGADO'
                  ? `<button class="btn-sm danger" onclick="updateOrderStatus('${o.id}', 'ANULADO')">Anular</button>`
                  : ''
              }
            </div>
          </td>
        </tr>`;
    })
    .join('');
}

window.updateOrderStatus = async (id, status, trackingCode) => {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, trackingCode })
  });
  if (res.ok) {
    showToast(`Orden ${id} actualizada a ${status}`);
    loadOverview();
  } else {
    showToast('Error al actualizar la orden');
  }
};

window.markShipped = (id) => {
  const code = prompt('Ingresa el código de seguimiento (Chilexpress / Starken):', `STX-${Math.floor(100000 + Math.random() * 899999)}CL`);
  if (code !== null) {
    window.updateOrderStatus(id, 'ENVIADO', code.trim());
  }
};

function renderProducts() {
  const tbody = document.getElementById('productsTableBody');
  tbody.innerHTML = adminData.products
    .map((p) => {
      const stockInputs = p.variants
        .map(
          (v) => `
          <div class="stock-cell">
            <span>${v.cl}</span>
            <input type="number" min="0" value="${v.stock}" data-prod="${p.id}" data-key="${v.key}" class="stock-input-${p.id}" />
          </div>`
        )
        .join('');

      return `
        <tr>
          <td>
            <div style="display:flex; gap:12px; align-items:center;">
              <img src="${p.images[0]}" alt="${p.name}" style="width:54px; height:54px; border-radius:8px; object-fit:cover; background:var(--surface);" />
              <div>
                <strong>${p.name}</strong><br />
                <small style="color:var(--muted);">${p.brand} &bull; ${p.origin}</small>
              </div>
            </div>
          </td>
          <td>${p.category}</td>
          <td><strong>${formatCLP(p.priceCLP)}</strong></td>
          <td>
            <span class="badge ${p.published ? 'badge-ok' : 'badge-muted'}">
              ${p.published ? 'Publicado' : 'Pausado'}
            </span>
          </td>
          <td><div class="stock-matrix">${stockInputs}</div></td>
          <td>
            <div style="display:flex; flex-direction:column; gap:6px;">
              <button class="btn-sm dark" onclick="saveStock('${p.id}')">Guardar Stock</button>
              <button class="btn-sm" onclick="togglePublish('${p.id}')">${p.published ? 'Pausar' : 'Publicar'}</button>
              <button class="btn-sm danger" onclick="removeProduct('${p.id}')">Eliminar</button>
            </div>
          </td>
        </tr>`;
    })
    .join('');
}

window.saveStock = async (prodId) => {
  const inputs = document.querySelectorAll(`.stock-input-${prodId}`);
  const stocks = {};
  inputs.forEach((inp) => {
    stocks[inp.dataset.key] = Number(inp.value) || 0;
  });
  const res = await fetch(`/api/admin/products/${encodeURIComponent(prodId)}/stock`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stocks })
  });
  if (res.ok) {
    showToast('Stock actualizado correctamente');
    loadOverview();
  }
};

window.togglePublish = async (prodId) => {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(prodId)}/toggle`, {
    method: 'PATCH'
  });
  if (res.ok) {
    showToast('Estado de publicación actualizado');
    loadOverview();
  }
};

window.removeProduct = async (prodId) => {
  if (!confirm('¿Eliminar este artículo del catálogo?')) return;
  const res = await fetch(`/api/admin/products/${encodeURIComponent(prodId)}`, {
    method: 'DELETE'
  });
  if (res.ok) {
    showToast('Artículo eliminado');
    loadOverview();
  }
};

function renderConfig() {
  const tbk = adminData.transbank;
  const bank = adminData.bankDetails;
  document.getElementById('configDetails').innerHTML = `
    <div style="background: var(--surface); padding: 18px; border-radius: 12px;">
      <h3 style="font-size: 15px; margin-bottom: 10px;">Transbank Webpay Plus REST v1.2</h3>
      <p style="font-size: 13px; color: var(--muted); margin-bottom: 10px;">
        Ambiente activo: <strong>${tbk.environment.toUpperCase()}</strong><br />
        Código de Comercio: <code>${tbk.commerceCode}</code>
      </p>
      <p style="font-size: 12px; color: var(--muted);">
        Para pasar a producción real en Chile, define las variables de entorno <code>TRANSBANK_ENV=production</code>, <code>TRANSBANK_COMMERCE_CODE</code> y <code>TRANSBANK_API_KEY</code>.
      </p>
    </div>
    <div style="background: var(--surface); padding: 18px; border-radius: 12px;">
      <h3 style="font-size: 15px; margin-bottom: 10px;">Cuenta para Transferencias</h3>
      <p style="font-size: 13px; color: var(--muted); line-height: 1.7;">
        <strong>${bank.bank}</strong> (${bank.accountType})<br />
        Cuenta: <strong>${bank.accountNumber}</strong><br />
        Titular: ${bank.holder} &bull; RUT: ${bank.rut}<br />
        Email: ${bank.email}
      </p>
    </div>
  `;
}

// Tabs
document.querySelectorAll('.admin-tabs .pill-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.admin-tabs .pill-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    ['orders', 'products', 'config'].forEach((t) => {
      document.getElementById(`tab-${t}`).style.display = btn.dataset.tab === t ? 'block' : 'none';
    });
  });
});

document.getElementById('orderStatusFilter').addEventListener('change', renderOrders);

// Login & Logout
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const password = document.getElementById('adminPass').value;
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password })
  });
  if (res.ok) {
    document.getElementById('loginError').textContent = '';
    checkAuth();
  } else {
    document.getElementById('loginError').textContent = 'Contraseña incorrecta.';
  }
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await fetch('/api/admin/logout', { method: 'POST' });
  checkAuth();
});

// New Product Modal
const prodModal = document.getElementById('productModal');
document.getElementById('openNewProductBtn').addEventListener('click', () => prodModal.classList.add('open'));
document.getElementById('closeProductModalBtn').addEventListener('click', () => prodModal.classList.remove('open'));

document.getElementById('newProductForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const category = document.getElementById('prodCategory').value;
  const initStock = Math.max(0, Number(document.getElementById('prodInitialStock').value) || 0);

  const variants =
    category === 'Zapatillas'
      ? [
          { key: 'CL40', cl: '40 CL', eu: '41 EU', cm: '26.0 CM', label: '40 CL | 41 EU | 26 CM', stock: initStock },
          { key: 'CL41', cl: '41 CL', eu: '42 EU', cm: '27.0 CM', label: '41 CL | 42 EU | 27 CM', stock: initStock },
          { key: 'CL42', cl: '42 CL', eu: '43 EU', cm: '27.5 CM', label: '42 CL | 43 EU | 27.5 CM', stock: initStock },
          { key: 'CL43', cl: '43 CL', eu: '44 EU', cm: '28.0 CM', label: '43 CL | 44 EU | 28 CM', stock: initStock },
          { key: 'CL44', cl: '44 CL', eu: '45 EU', cm: '29.0 CM', label: '44 CL | 45 EU | 29 CM', stock: initStock }
        ]
      : category === 'Accesorios'
        ? [
            { key: 'UNICA', cl: 'Única', eu: 'One Size', cm: 'Ajustable', label: 'Talla Única USA', stock: initStock }
          ]
        : [
            { key: 'S', cl: 'S', eu: 'S', cm: 'Pecho 112 cm', label: 'S (Calce Oversize USA)', stock: initStock },
            { key: 'M', cl: 'M', eu: 'M', cm: 'Pecho 118 cm', label: 'M (Calce Oversize USA)', stock: initStock },
            { key: 'L', cl: 'L', eu: 'L', cm: 'Pecho 124 cm', label: 'L (Calce Oversize USA)', stock: initStock },
            { key: 'XL', cl: 'XL', eu: 'XL', cm: 'Pecho 130 cm', label: 'XL (Calce Oversize USA)', stock: initStock }
          ];

  const payload = {
    name: document.getElementById('prodName').value.trim(),
    brand: document.getElementById('prodBrand').value.trim(),
    category,
    subCategory: category === 'Zapatillas' ? 'Sneakers USA' : 'Apparel USA',
    origin: document.getElementById('prodOrigin').value.trim(),
    priceCLP: Number(document.getElementById('prodPrice').value),
    badge: document.getElementById('prodBadge').value.trim(),
    images: [document.getElementById('prodImage').value],
    description: document.getElementById('prodDesc').value.trim(),
    published: true,
    variants
  };

  const res = await fetch('/api/admin/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    prodModal.classList.remove('open');
    document.getElementById('newProductForm').reset();
    showToast('Artículo publicado en el catálogo');
    loadOverview();
  }
});

checkAuth();

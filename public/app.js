const formatCLP = (val) =>
  '$' + Math.round(Number(val) || 0).toLocaleString('es-CL');

let state = {
  products: [],
  sizeGuides: { sneakers: [], apparel: [] },
  bankDetails: null,
  category: 'ALL',
  sizeFilter: 'ALL',
  sort: 'featured',
  search: '',
  cart: JSON.parse(localStorage.getItem('dz_cart') || '[]'),
  selectedProduct: null,
  selectedVariantKey: null,
  paymentMethod: 'WEBPAY_PLUS'
};

const els = {
  grid: document.getElementById('productGrid'),
  accessoriesGrid: document.getElementById('accessoriesShowcaseGrid'),
  cartCount: document.getElementById('cartCount'),
  cartItems: document.getElementById('cartItemsContainer'),
  cartSubtotal: document.getElementById('cartSubtotal'),
  cartShippingHint: document.getElementById('cartShippingHint'),
  cartTotal: document.getElementById('cartTotal'),
  pdpModal: document.getElementById('pdpModal'),
  pdpContent: document.getElementById('pdpContent'),
  sizeGuideModal: document.getElementById('sizeGuideModal'),
  cartDrawer: document.getElementById('cartDrawer'),
  checkoutModal: document.getElementById('checkoutModal'),
  toast: document.getElementById('toast')
};

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  setTimeout(() => els.toast.classList.remove('show'), 2600);
}

function saveCart() {
  localStorage.setItem('dz_cart', JSON.stringify(state.cart));
  renderCart();
}

async function loadCatalog() {
  const res = await fetch('/api/products');
  const data = await res.json();
  state.products = data.products || [];
  state.sizeGuides = data.sizeGuides || { sneakers: [], apparel: [] };
  state.bankDetails = data.bankDetails || null;
  renderSizeGuideTables();
  renderProducts();
  renderAccessoriesShowcase();
  renderCart();
}

function renderSizeGuideTables() {
  const sneakerBody = document.getElementById('sneakerGuideBody');
  sneakerBody.innerHTML = state.sizeGuides.sneakers
    .map(
      (r) => `
      <tr>
        <td><strong>${r.cl}</strong></td>
        <td>${r.eu}</td>
        <td>${r.cm}</td>
        <td>${r.us}</td>
      </tr>`
    )
    .join('');

  const apparelBody = document.getElementById('apparelGuideBody');
  apparelBody.innerHTML = state.sizeGuides.apparel
    .map(
      (r) => `
      <tr>
        <td><strong>${r.cl}</strong></td>
        <td>${r.us}</td>
        <td>${r.cm}</td>
      </tr>`
    )
    .join('');
}

function getFilteredProducts() {
  let list = [...state.products];

  if (state.category !== 'ALL') {
    list = list.filter((p) => p.category === state.category);
  }
  if (state.sizeFilter !== 'ALL') {
    list = list.filter((p) =>
      p.variants.some((v) => v.key === state.sizeFilter && v.stock > 0)
    );
  }
  if (state.search.trim()) {
    const q = state.search.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.subCategory.toLowerCase().includes(q)
    );
  }
  if (state.sort === 'price-asc') {
    list.sort((a, b) => a.priceCLP - b.priceCLP);
  } else if (state.sort === 'price-desc') {
    list.sort((a, b) => b.priceCLP - a.priceCLP);
  }
  return list;
}

function renderProducts() {
  const items = getFilteredProducts();
  if (items.length === 0) {
    els.grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; color: var(--muted);">
        No encontramos drops con esos filtros. Prueba otra talla o categoría.
      </div>`;
    return;
  }

  els.grid.innerHTML = items
    .map((p) => {
      const availableSizes = p.variants
        .filter((v) => v.stock > 0)
        .map((v) => v.cl)
        .join(' · ');
      const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
      const badgeClass = p.badge && p.badge.includes('%') ? 'product-badge accent' : 'product-badge';

      return `
        <article class="product-card" data-id="${p.id}">
          <div class="product-media">
            <img src="${p.images[0]}" alt="${p.name}" loading="lazy" />
            ${p.badge ? `<span class="${badgeClass}">${p.badge}</span>` : ''}
            <span class="origin-tag">${p.origin}</span>
          </div>
          <div class="product-meta">
            <span class="product-brand">${p.brand}</span>
            <h3 class="product-name">${p.name}</h3>
            <div class="product-sizes-preview">
              ${
                totalStock > 0
                  ? p.category === 'Accesorios'
                    ? `Talla: ${availableSizes || 'Única'}`
                    : `Tallas: ${availableSizes}`
                  : 'Agotado temporalmente'
              }
            </div>
            <div class="product-price-row">
              <span class="price-current">${formatCLP(p.priceCLP)}</span>
              ${p.compareAtCLP ? `<span class="price-compare">${formatCLP(p.compareAtCLP)}</span>` : ''}
            </div>
          </div>
        </article>`;
    })
    .join('');

  els.grid.querySelectorAll('.product-card').forEach((card) => {
    card.addEventListener('click', () => openProductModal(card.dataset.id));
  });
}

function renderAccessoriesShowcase() {
  if (!els.accessoriesGrid) return;
  const accessories = state.products.filter((p) => p.category === 'Accesorios');

  if (accessories.length === 0) {
    els.accessoriesGrid.innerHTML = `
      <div class="accessories-empty-banner">
        <span>Próximamente nuevos accesorios importados de USA (Caps, Crossbody &amp; Socks).</span>
        <button type="button" class="btn-volt" id="emptyAccCta">Explorar Catálogo</button>
      </div>`;
    const emptyBtn = document.getElementById('emptyAccCta');
    if (emptyBtn) {
      emptyBtn.addEventListener('click', () => selectCategory('ALL', { scrollToCatalog: true }));
    }
    return;
  }

  els.accessoriesGrid.innerHTML = accessories
    .map((p) => {
      const totalStock = p.variants.reduce((sum, v) => sum + v.stock, 0);
      const sizeLabel = p.variants[0]?.cl || 'Talla Única';
      return `
        <article class="accessory-card" data-id="${p.id}">
          <div class="accessory-media">
            <img src="${p.images[0]}" alt="${p.name}" loading="lazy" />
            ${p.badge ? `<span class="product-badge accent">${p.badge}</span>` : ''}
          </div>
          <div class="accessory-body">
            <span class="accessory-tag">${p.brand} &bull; ${p.subCategory || 'Accesorios'}</span>
            <h3 class="accessory-name">${p.name}</h3>
            <div class="accessory-meta">
              <span>${formatCLP(p.priceCLP)}</span>
              <span class="accessory-size-pill">${totalStock > 0 ? sizeLabel : 'Agotado'}</span>
            </div>
          </div>
        </article>`;
    })
    .join('');

  els.accessoriesGrid.querySelectorAll('.accessory-card').forEach((card) => {
    card.addEventListener('click', () => openProductModal(card.dataset.id));
  });
}

function openProductModal(productId) {
  const product = state.products.find((p) => p.id === productId);
  if (!product) return;

  state.selectedProduct = product;
  const firstAvailable = product.variants.find((v) => v.stock > 0);
  state.selectedVariantKey = firstAvailable ? firstAvailable.key : null;

  renderProductModal();
  els.pdpModal.classList.add('open');
}

function renderProductModal() {
  const p = state.selectedProduct;
  if (!p) return;
  const selectedVariant = p.variants.find((v) => v.key === state.selectedVariantKey);

  els.pdpContent.innerHTML = `
    <div class="pdp-img-wrap">
      <img src="${p.images[0]}" alt="${p.name}" />
    </div>
    <div class="pdp-info">
      <div>
        <span class="product-brand">${p.brand} &bull; ${p.origin}</span>
        <h2 class="pdp-title">${p.name}</h2>
      </div>
      <div class="product-price-row">
        <span class="price-current" style="font-size: 22px;">${formatCLP(p.priceCLP)}</span>
        ${p.compareAtCLP ? `<span class="price-compare" style="font-size: 16px;">${formatCLP(p.compareAtCLP)}</span>` : ''}
      </div>
      <p class="pdp-desc">${p.description}</p>

      <div class="size-header">
        <span>${
          p.category === 'Zapatillas'
            ? 'Selecciona tu talla (CL | EU | CM)'
            : p.category === 'Accesorios'
              ? 'Talla Única / Calce'
              : 'Selecciona tu talla (Calce USA)'
        }</span>
        <button type="button" class="size-guide-link" id="pdpGuideTrigger">Guía de tallas</button>
      </div>

      <div class="size-grid">
        ${p.variants
          .map((v) => {
            const isSelected = v.key === state.selectedVariantKey;
            const subText =
              p.category === 'Zapatillas'
                ? `${v.eu} · ${v.cm}`
                : p.category === 'Accesorios'
                  ? v.cm || v.label || 'Talla Única'
                  : v.cm || v.label || '';
            return `
              <button
                type="button"
                class="size-btn ${isSelected ? 'selected' : ''}"
                data-key="${v.key}"
                ${v.stock === 0 ? 'disabled' : ''}
              >
                <span class="size-btn-main">${v.cl}</span>
                <span class="size-btn-sub">${v.stock === 0 ? 'Sin stock' : subText}</span>
              </button>`;
          })
          .join('')}
      </div>

      ${
        selectedVariant
          ? `<div class="stock-alert">${
              selectedVariant.stock <= 2
                ? `¡Últimas ${selectedVariant.stock} unidades en ${selectedVariant.cl}!`
                : `Stock disponible: ${selectedVariant.stock} unidades (${selectedVariant.label})`
            }</div>`
          : `<div class="stock-alert">Producto agotado en todas las tallas</div>`
      }

      <button
        type="button"
        class="btn-primary"
        style="width: 100%; margin-top: 8px;"
        id="addToCartBtn"
        ${!selectedVariant ? 'disabled' : ''}
      >
        ${selectedVariant ? `Agregar a la Bolsa — ${formatCLP(p.priceCLP)}` : 'Agotado'}
      </button>
    </div>
  `;

  els.pdpContent.querySelectorAll('.size-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedVariantKey = btn.dataset.key;
      renderProductModal();
    });
  });

  document.getElementById('pdpGuideTrigger').addEventListener('click', () => {
    els.sizeGuideModal.classList.add('open');
  });

  const addBtn = document.getElementById('addToCartBtn');
  if (addBtn && selectedVariant) {
    addBtn.addEventListener('click', () => {
      addToCart(p, selectedVariant);
      els.pdpModal.classList.remove('open');
      els.cartDrawer.classList.add('open');
    });
  }
}

function addToCart(product, variant) {
  const existing = state.cart.find(
    (c) => c.productId === product.id && c.variantKey === variant.key
  );
  if (existing) {
    if (existing.qty >= variant.stock) {
      showToast(`Máximo stock disponible (${variant.stock}) alcanzado`);
      return;
    }
    existing.qty += 1;
  } else {
    state.cart.push({
      productId: product.id,
      name: product.name,
      priceCLP: product.priceCLP,
      image: product.images[0],
      variantKey: variant.key,
      variantLabel: variant.label,
      maxStock: variant.stock,
      qty: 1
    });
  }
  saveCart();
  showToast('Agregado a tu bolsa');
}

function renderCart() {
  const totalQty = state.cart.reduce((s, i) => s + i.qty, 0);
  els.cartCount.textContent = totalQty;

  if (state.cart.length === 0) {
    els.cartItems.innerHTML = `
      <div style="text-align: center; padding: 60px 10px; color: var(--muted);">
        Tu bolsa está vacía. Explora los últimos drops de USA.
      </div>`;
    els.cartSubtotal.textContent = '$0';
    els.cartShippingHint.textContent = 'Gratis desde $150.000';
    els.cartTotal.textContent = '$0';
    return;
  }

  els.cartItems.innerHTML = state.cart
    .map(
      (item, idx) => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" />
        <div>
          <strong style="font-size: 14px; display: block;">${item.name}</strong>
          <span style="font-size: 12px; color: var(--muted); display: block; margin-top: 2px;">${item.variantLabel}</span>
          <strong style="font-size: 14px; display: block; margin-top: 6px;">${formatCLP(item.priceCLP * item.qty)}</strong>
          <div class="qty-row">
            <button class="qty-btn" data-action="dec" data-idx="${idx}">-</button>
            <span style="font-size: 13px; font-weight: 600;">${item.qty}</span>
            <button class="qty-btn" data-action="inc" data-idx="${idx}">+</button>
            <button style="margin-left: auto; font-size: 12px; color: var(--muted); text-decoration: underline;" data-action="del" data-idx="${idx}">Quitar</button>
          </div>
        </div>
      </div>`
    )
    .join('');

  els.cartItems.querySelectorAll('button[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      const act = btn.dataset.action;
      if (act === 'inc') {
        if (state.cart[idx].qty < state.cart[idx].maxStock) {
          state.cart[idx].qty += 1;
        } else {
          showToast('No hay más stock disponible para esa talla');
        }
      } else if (act === 'dec') {
        state.cart[idx].qty -= 1;
        if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
      } else if (act === 'del') {
        state.cart.splice(idx, 1);
      }
      saveCart();
    });
  });

  const subtotal = state.cart.reduce((s, i) => s + i.priceCLP * i.qty, 0);
  const freeShip = subtotal >= 150000;
  els.cartSubtotal.textContent = formatCLP(subtotal);
  els.cartShippingHint.textContent = freeShip ? 'GRATIS' : 'Desde $3.990';
  els.cartTotal.textContent = formatCLP(subtotal);
}

function updateCheckoutTotals() {
  const subtotal = state.cart.reduce((s, i) => s + i.priceCLP * i.qty, 0);
  const region = document.getElementById('custRegion').value;
  const shipping = subtotal >= 150000 ? 0 : region === 'Región Metropolitana' ? 3990 : 5990;
  document.getElementById('chkSubtotal').textContent = formatCLP(subtotal);
  document.getElementById('chkShipping').textContent = shipping === 0 ? 'GRATIS' : formatCLP(shipping);
  document.getElementById('chkTotal').textContent = formatCLP(subtotal + shipping);
}

function selectCategory(cat, { scrollToCatalog = false } = {}) {
  state.category = cat;
  document.querySelectorAll('[data-cat]').forEach((b) => {
    b.classList.toggle('active', b.dataset.cat === cat);
  });
  renderProducts();
  if (scrollToCatalog) {
    const catalogEl = document.getElementById('catalogo');
    if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
  }
}

// Event Listeners
document.querySelectorAll('.nav-btn[data-cat]').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectCategory(btn.dataset.cat, { scrollToCatalog: true });
  });
});

document.querySelectorAll('.pill-btn[data-cat]').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectCategory(btn.dataset.cat);
  });
});

const viewAccessoriesBtn = document.getElementById('viewAccessoriesBtn');
if (viewAccessoriesBtn) {
  viewAccessoriesBtn.addEventListener('click', () => {
    selectCategory('Accesorios', { scrollToCatalog: true });
  });
}

const accessoriesAllBtn = document.getElementById('accessoriesAllBtn');
if (accessoriesAllBtn) {
  accessoriesAllBtn.addEventListener('click', (e) => {
    e.preventDefault();
    selectCategory('ALL', { scrollToCatalog: true });
  });
}

document.getElementById('sizeFilter').addEventListener('change', (e) => {
  state.sizeFilter = e.target.value;
  renderProducts();
});

document.getElementById('sortSelect').addEventListener('change', (e) => {
  state.sort = e.target.value;
  renderProducts();
});

document.getElementById('searchInput').addEventListener('input', (e) => {
  state.search = e.target.value;
  renderProducts();
});

document.getElementById('closePdpBtn').addEventListener('click', () => els.pdpModal.classList.remove('open'));
document.getElementById('openSizeGuideBtn').addEventListener('click', () => els.sizeGuideModal.classList.add('open'));
document.getElementById('heroSizeGuideBtn').addEventListener('click', () => els.sizeGuideModal.classList.add('open'));
document.getElementById('closeSizeGuideBtn').addEventListener('click', () => els.sizeGuideModal.classList.remove('open'));

document.getElementById('openCartBtn').addEventListener('click', () => els.cartDrawer.classList.add('open'));
document.getElementById('closeCartBtn').addEventListener('click', () => els.cartDrawer.classList.remove('open'));

document.getElementById('goToCheckoutBtn').addEventListener('click', () => {
  if (state.cart.length === 0) {
    showToast('Agrega al menos un producto a tu bolsa');
    return;
  }
  els.cartDrawer.classList.remove('open');
  updateCheckoutTotals();
  els.checkoutModal.classList.add('open');
});

document.getElementById('closeCheckoutBtn').addEventListener('click', () => els.checkoutModal.classList.remove('open'));
document.getElementById('custRegion').addEventListener('change', updateCheckoutTotals);

document.querySelectorAll('.pay-option').forEach((opt) => {
  opt.addEventListener('click', () => {
    state.paymentMethod = opt.dataset.method;
    document.querySelectorAll('.pay-option').forEach((o) => o.classList.remove('selected'));
    opt.classList.add('selected');
    document.getElementById('submitOrderBtn').textContent =
      state.paymentMethod === 'WEBPAY_PLUS'
        ? 'Pagar con Webpay Plus'
        : 'Confirmar Pedido por Transferencia';
  });
});

document.getElementById('checkoutForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const submitBtn = document.getElementById('submitOrderBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Procesando...';

  const customer = {
    name: document.getElementById('custName').value.trim(),
    rut: document.getElementById('custRut').value.trim(),
    email: document.getElementById('custEmail').value.trim(),
    phone: document.getElementById('custPhone').value.trim(),
    region: document.getElementById('custRegion').value,
    comuna: document.getElementById('custComuna').value.trim(),
    address: document.getElementById('custAddress').value.trim()
  };

  const items = state.cart.map((c) => ({
    productId: c.productId,
    variantKey: c.variantKey,
    qty: c.qty
  }));

  try {
    if (state.paymentMethod === 'WEBPAY_PLUS') {
      const res = await fetch('/api/orders/webpay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer, items })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al iniciar Webpay');

      // Transbank requiere redirección mediante POST con token_ws
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = data.url;
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'token_ws';
      input.value = data.token;
      form.appendChild(input);
      document.body.appendChild(form);
      form.submit();
    } else {
      const res = await fetch('/api/orders/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer, items })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al crear orden');

      state.cart = [];
      saveCart();
      window.location.href = `/checkout/result?order=${encodeURIComponent(data.order.id)}&status=transfer`;
    }
  } catch (err) {
    showToast(err.message);
    submitBtn.disabled = false;
    submitBtn.textContent =
      state.paymentMethod === 'WEBPAY_PLUS'
        ? 'Pagar con Webpay Plus'
        : 'Confirmar Pedido por Transferencia';
  }
});

// Close modals on backdrop click
[els.pdpModal, els.sizeGuideModal, els.checkoutModal].forEach((modal) => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('open');
  });
});
els.cartDrawer.addEventListener('click', (e) => {
  if (e.target === els.cartDrawer) els.cartDrawer.classList.remove('open');
});

loadCatalog();

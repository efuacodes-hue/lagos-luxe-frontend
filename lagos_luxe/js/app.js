/**
 * ============================================================================
 * js/app.js — Customer Storefront Controller (Home, Catalog, Cart, Checkout)
 * ============================================================================
 */

function showToast(message) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function createProductCardHTML(product) {
  const inStock = product.stock > 0;
  const stockBadge = inStock
    ? `<span class="badge badge-success product-stock-tag">${product.stock} in stock</span>`
    : `<span class="badge badge-danger product-stock-tag">Out of stock</span>`;

  return `
    <article class="product-card">
      <div class="product-img-wrap">
        <img src="${product.image}" alt="${product.name}" loading="lazy">
        ${stockBadge}
      </div>
      <div class="product-body">
        <span class="product-category">${product.category}</span>
        <h3 class="product-title">${product.name}</h3>
        <p class="product-desc">${product.description}</p>
        <div class="product-price">${ProductStore.formatNaira(product.price)}</div>
        <div class="product-actions">
          <button type="button" class="btn btn-outline btn-sm" data-view-id="${product.id}">
            View Details
          </button>
          <button type="button" class="btn btn-primary btn-sm" data-add-id="${product.id}" ${!inStock ? 'disabled' : ''}>
            ${inStock ? 'Add to Cart' : 'Sold Out'}
          </button>
        </div>
      </div>
    </article>
  `;
}

function openProductModal(productId) {
  const product = ProductStore.getById(productId);
  if (!product) return;

  const existing = document.getElementById('product-detail-modal');
  if (existing) existing.remove();

  const inStock = product.stock > 0;
  const modal = document.createElement('div');
  modal.id = 'product-detail-modal';
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-prod-title">
      <button type="button" class="modal-close" aria-label="Close modal">&times;</button>
      <div class="modal-grid">
        <img src="${product.image}" alt="${product.name}">
        <div class="modal-content">
          <span class="product-category">${product.category}</span>
          <h2 id="modal-prod-title" style="margin-bottom:0.65rem;">${product.name}</h2>
          <p style="color:var(--text-secondary); margin-bottom:1.1rem;">${product.description}</p>
          <div style="margin-bottom:0.75rem;">
            ${inStock
              ? `<span class="badge badge-success">In Stock (${product.stock} available)</span>`
              : `<span class="badge badge-danger">Out of Stock</span>`}
          </div>
          <div class="product-price" style="font-size:1.5rem;">${ProductStore.formatNaira(product.price)}</div>
          <button type="button" class="btn btn-primary" id="modal-add-btn" ${!inStock ? 'disabled' : ''}>
            ${inStock ? 'Add to Shopping Cart' : 'Out of Stock'}
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  modal.querySelector('.modal-close').addEventListener('click', () => modal.remove());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });

  const addBtn = modal.querySelector('#modal-add-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      const res = CartStore.addItem(product.id, 1);
      showToast(res.message);
      if (res.success) modal.remove();
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  CartStore.updateCartBadge();

  // Mobile hamburger navigation toggle
  const hamburger = document.getElementById('hamburger-btn');
  const navLinks = document.getElementById('nav-links');
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      const expanded = navLinks.classList.toggle('open');
      hamburger.setAttribute('aria-expanded', expanded);
    });
  }

  // Global navbar quick search redirect
  const navSearchForm = document.getElementById('nav-search-form');
  if (navSearchForm) {
    navSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const query = document.getElementById('nav-search-input').value.trim();
      window.location.href = `products.html?q=${encodeURIComponent(query)}`;
    });
  }

  // Event delegation for product cards ("View Details" & "Add to Cart")
  document.body.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('[data-view-id]');
    if (viewBtn) {
      openProductModal(viewBtn.dataset.viewId);
      return;
    }

    const addBtn = e.target.closest('[data-add-id]');
    if (addBtn) {
      const res = CartStore.addItem(addBtn.dataset.addId, 1);
      showToast(res.message);
    }
  });

  // --------------------------------------------------------------------------
  // HOMEPAGE INITIALIZATION (index.html)
  // --------------------------------------------------------------------------
  const featuredContainer = document.getElementById('featured-products-grid');
  const newArrivalsContainer = document.getElementById('new-arrivals-grid');
  const categoriesContainer = document.getElementById('home-categories-grid');

  if (featuredContainer && newArrivalsContainer) {
    const products = ProductStore.getAll();
    featuredContainer.innerHTML = products.slice(0, 4).map(createProductCardHTML).join('');
    newArrivalsContainer.innerHTML = products.slice(-4).reverse().map(createProductCardHTML).join('');

    if (categoriesContainer) {
      const icons = {
        'Fashion': '👜',
        'Electronics': '🎧',
        'Home & Living': '🏺',
        'Beauty & Care': '✨'
      };
      categoriesContainer.innerHTML = ProductStore.getCategories()
        .map(
          (cat) => `
          <a href="products.html?category=${encodeURIComponent(cat)}" class="category-card">
            <div class="category-icon">${icons[cat] || '🛍️'}</div>
            <h3>${cat}</h3>
            <p style="font-size:0.85rem; color:var(--text-secondary);">Explore ${cat}</p>
          </a>
        `
        )
        .join('');
    }
  }

  // --------------------------------------------------------------------------
  // CATALOG PAGE INITIALIZATION (products.html)
  // --------------------------------------------------------------------------
  const catalogGrid = document.getElementById('catalog-products-grid');
  if (catalogGrid) {
    const searchInput = document.getElementById('catalog-search');
    const categorySelect = document.getElementById('catalog-category');
    const sortSelect = document.getElementById('catalog-sort');
    const countLabel = document.getElementById('catalog-count');

    // Populate category dropdown
    ProductStore.getCategories().forEach((cat) => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      categorySelect.appendChild(opt);
    });

    // Apply URL query parameters if present
    const params = new URLSearchParams(window.location.search);
    if (params.get('q')) searchInput.value = params.get('q');
    if (params.get('category')) categorySelect.value = params.get('category');

    function renderCatalog() {
      const q = searchInput.value.trim().toLowerCase();
      const cat = categorySelect.value;
      const sort = sortSelect.value;

      let list = ProductStore.getAll().filter((p) => {
        const matchesQuery =
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        const matchesCat = cat === 'all' || p.category === cat;
        return matchesQuery && matchesCat;
      });

      if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
      if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);

      countLabel.textContent = `Showing ${list.length} product${list.length === 1 ? '' : 's'}`;
      catalogGrid.innerHTML = list.length
        ? list.map(createProductCardHTML).join('')
        : `<div class="panel" style="grid-column:1/-1; text-align:center;">No products matched your search criteria.</div>`;
    }

    searchInput.addEventListener('input', renderCatalog);
    categorySelect.addEventListener('change', renderCatalog);
    sortSelect.addEventListener('change', renderCatalog);
    renderCatalog();
  }

  // --------------------------------------------------------------------------
  // CART PAGE INITIALIZATION (cart.html)
  // --------------------------------------------------------------------------
  const cartItemsContainer = document.getElementById('cart-items-container');
  if (cartItemsContainer) {
    function renderCartPage() {
      const cart = CartStore.getCart();
      const { subtotal, deliveryFee, total } = CartStore.getTotals();

      document.getElementById('cart-subtotal').textContent = ProductStore.formatNaira(subtotal);
      document.getElementById('cart-delivery').textContent = ProductStore.formatNaira(deliveryFee);
      document.getElementById('cart-total').textContent = ProductStore.formatNaira(total);

      const checkoutBtn = document.getElementById('proceed-checkout-btn');
      if (checkoutBtn) checkoutBtn.disabled = cart.length === 0;

      if (!cart.length) {
        cartItemsContainer.innerHTML = `
          <div style="text-align:center; padding:2.5rem 1rem;">
            <h3 style="margin-bottom:0.5rem;">Your shopping cart is empty</h3>
            <p style="color:var(--text-secondary); margin-bottom:1.25rem;">Browse our curated collection to add items.</p>
            <a href="products.html" class="btn btn-primary">Explore Products</a>
          </div>
        `;
        return;
      }

      cartItemsContainer.innerHTML = cart
        .map(
          (item) => `
        <div class="cart-item">
          <img src="${item.image}" alt="${item.name}">
          <div>
            <h4 style="font-weight:700;">${item.name}</h4>
            <div style="color:var(--primary); font-weight:700;">${ProductStore.formatNaira(item.price)}</div>
            <div class="qty-control">
              <button type="button" aria-label="Decrease quantity" data-qty-id="${item.id}" data-delta="-1">−</button>
              <span>${item.quantity}</span>
              <button type="button" aria-label="Increase quantity" data-qty-id="${item.id}" data-delta="1">+</button>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-weight:800; margin-bottom:0.5rem;">${ProductStore.formatNaira(item.price * item.quantity)}</div>
            <button type="button" class="btn btn-outline btn-sm" data-remove-id="${item.id}">Remove</button>
          </div>
        </div>
      `
        )
        .join('');
    }

    cartItemsContainer.addEventListener('click', (e) => {
      const qtyBtn = e.target.closest('[data-qty-id]');
      if (qtyBtn) {
        CartStore.updateQuantity(qtyBtn.dataset.qtyId, Number(qtyBtn.dataset.delta));
        renderCartPage();
      }
      const removeBtn = e.target.closest('[data-remove-id]');
      if (removeBtn) {
        CartStore.removeItem(removeBtn.dataset.removeId);
        renderCartPage();
        showToast('Item removed from cart.');
      }
    });

    renderCartPage();
  }

  // --------------------------------------------------------------------------
  // CHECKOUT PAGE INITIALIZATION (checkout.html)
  // --------------------------------------------------------------------------
  const checkoutForm = document.getElementById('checkout-form');
  if (checkoutForm) {
    const cart = CartStore.getCart();
    if (!cart.length) {
      window.location.href = 'cart.html';
      return;
    }

    const { subtotal, deliveryFee, total } = CartStore.getTotals();
    document.getElementById('checkout-items-list').innerHTML = cart
      .map(
        (item) => `
      <div class="summary-row">
        <span>${item.name} &times; ${item.quantity}</span>
        <strong>${ProductStore.formatNaira(item.price * item.quantity)}</strong>
      </div>
    `
      )
      .join('');

    document.getElementById('checkout-subtotal').textContent = ProductStore.formatNaira(subtotal);
    document.getElementById('checkout-delivery').textContent = ProductStore.formatNaira(deliveryFee);
    document.getElementById('checkout-total').textContent = ProductStore.formatNaira(total);

    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const customer = {
        fullName: document.getElementById('cust-name').value.trim(),
        email: document.getElementById('cust-email').value.trim(),
        phone: document.getElementById('cust-phone').value.trim(),
        address: document.getElementById('cust-address').value.trim()
      };

      if (!customer.fullName || !customer.email || !customer.phone || !customer.address) {
        showToast('Please complete all delivery fields.');
        return;
      }

      const order = ProductStore.createOrder(customer, cart, subtotal, deliveryFee, total);
      CartStore.clearCart();

      document.getElementById('checkout-section').innerHTML = `
        <div class="panel" style="max-width:620px; margin:0 auto; text-align:center; padding:2.5rem;">
          <span class="badge badge-success" style="margin-bottom:0.85rem;">Order Confirmed</span>
          <h2 style="margin-bottom:0.5rem;">Thank you, ${customer.fullName}!</h2>
          <p style="color:var(--text-secondary); margin-bottom:1.25rem;">
            Your order <strong>${order.orderId}</strong> has been placed and is now being prepared for dispatch to <strong>${customer.address}</strong>.
          </p>
          <div style="background:var(--bg-subtle); padding:1rem; border-radius:var(--radius-sm); margin-bottom:1.5rem;">
            Total Charged: <strong>${ProductStore.formatNaira(order.total)}</strong>
          </div>
          <a href="index.html" class="btn btn-primary">Continue Shopping</a>
        </div>
      `;
    });
  }
});
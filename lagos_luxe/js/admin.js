/**
 * ============================================================================
 * js/admin.js — Private Creator/Admin Dashboard Controller
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Handle Creator Login Page (login.html)
  const loginForm = document.getElementById('creator-login-form');
  if (loginForm) {
    if (AuthService.isCreatorAuthenticated()) {
      window.location.replace('admin.html');
      return;
    }

    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('login-email').value;
      const passInput = document.getElementById('login-password').value;
      const errorBox = document.getElementById('login-error');

      const result = AuthService.login(emailInput, passInput);
      if (result.success) {
        window.location.href = 'admin.html';
      } else {
        errorBox.textContent = result.message;
        errorBox.classList.remove('hidden');
      }
    });
    return;
  }

  // 2. Enforce Creator-Only Access on admin.html
  const adminShell = document.getElementById('admin-dashboard-shell');
  if (!adminShell) return;

  if (!AuthService.requireCreatorAccess()) return;

  let uploadedImageDataUrl = '';
  let editingProductId = null;

  // Sidebar view switching
  const navButtons = document.querySelectorAll('[data-admin-tab]');
  const views = document.querySelectorAll('[data-admin-view]');

  function switchTab(tabName) {
    navButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.adminTab === tabName));
    views.forEach((view) => view.classList.toggle('hidden', view.dataset.adminView !== tabName));

    if (tabName === 'overview') renderOverview();
    if (tabName === 'products') renderAdminProducts();
    if (tabName === 'orders') renderOrders();
    if (tabName === 'customers') renderCustomers();
  }

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.adminTab === 'add-product' && !editingProductId) {
        resetProductForm();
      }
      switchTab(btn.dataset.adminTab);
    });
  });

  // Logout button
  document.getElementById('admin-logout-btn').addEventListener('click', () => {
    AuthService.logout();
  });

  // Overview KPIs
  function renderOverview() {
    const products = ProductStore.getAll();
    const orders = ProductStore.getOrders();
    const totalRevenue = orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const lowStockCount = products.filter((p) => p.stock <= 5).length;

    document.getElementById('kpi-revenue').textContent = ProductStore.formatNaira(totalRevenue);
    document.getElementById('kpi-orders').textContent = orders.length;
    document.getElementById('kpi-products').textContent = products.length;
    document.getElementById('kpi-low-stock').textContent = lowStockCount;

    const recentOrdersBody = document.getElementById('overview-orders-body');
    recentOrdersBody.innerHTML = orders.length
      ? orders
          .slice(0, 5)
          .map(
            (o) => `
          <tr>
            <td><strong>${o.orderId}</strong></td>
            <td>${o.customer.fullName}</td>
            <td>${o.items.length} item(s)</td>
            <td><strong>${ProductStore.formatNaira(o.total)}</strong></td>
            <td><span class="badge badge-success">${o.status}</span></td>
          </tr>
        `
          )
          .join('')
      : `<tr><td colspan="5" style="text-align:center; color:var(--text-secondary);">No customer orders placed yet.</td></tr>`;
  }

  // Products Table + Search
  const adminSearchInput = document.getElementById('admin-product-search');
  if (adminSearchInput) {
    adminSearchInput.addEventListener('input', renderAdminProducts);
  }

  function renderAdminProducts() {
    const query = (adminSearchInput ? adminSearchInput.value : '').trim().toLowerCase();
    const products = ProductStore.getAll().filter(
      (p) =>
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
    );

    const tbody = document.getElementById('admin-products-tbody');
    tbody.innerHTML = products
      .map(
        (p) => `
      <tr>
        <td><img src="${p.image}" alt="${p.name}" class="table-thumb"></td>
        <td><strong>${p.name}</strong></td>
        <td>${p.category}</td>
        <td><strong>${ProductStore.formatNaira(p.price)}</strong></td>
        <td>
          <span class="badge ${p.stock > 5 ? 'badge-success' : p.stock > 0 ? 'badge-warning' : 'badge-danger'}">
            ${p.stock} units
          </span>
        </td>
        <td>
          <div style="display:flex; gap:0.45rem;">
            <button type="button" class="btn btn-outline btn-sm" data-edit-prod="${p.id}">Edit</button>
            <button type="button" class="btn btn-danger btn-sm" data-del-prod="${p.id}">Delete</button>
          </div>
        </td>
      </tr>
    `
      )
      .join('');
  }

  // Edit & Delete Product Delegation
  document.getElementById('admin-products-tbody').addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit-prod]');
    if (editBtn) {
      const prod = ProductStore.getById(editBtn.dataset.editProd);
      if (!prod) return;

      editingProductId = prod.id;
      uploadedImageDataUrl = prod.image;

      document.getElementById('product-form-heading').textContent = `Edit Product: ${prod.name}`;
      document.getElementById('prod-submit-btn').textContent = 'Update Product';
      document.getElementById('prod-name').value = prod.name;
      document.getElementById('prod-desc').value = prod.description;
      document.getElementById('prod-price').value = prod.price;
      document.getElementById('prod-category').value = prod.category;
      document.getElementById('prod-stock').value = prod.stock;
      document.getElementById('image-preview-box').innerHTML = `<img src="${prod.image}" alt="Preview">`;

      switchTab('add-product');
    }

    const delBtn = e.target.closest('[data-del-prod]');
    if (delBtn) {
      if (confirm('Are you sure you want to permanently delete this product?')) {
        ProductStore.deleteProduct(delBtn.dataset.delProd);
        renderAdminProducts();
        renderOverview();
      }
    }
  });

  // FileReader Image Upload & Live Preview
  const imageInput = document.getElementById('prod-image-file');
  const previewBox = document.getElementById('image-preview-box');

  imageInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (PNG, JPG, WebP).');
      imageInput.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      uploadedImageDataUrl = event.target.result;
      previewBox.innerHTML = `<img src="${uploadedImageDataUrl}" alt="Selected Product Preview">`;
    };
    reader.readAsDataURL(file);
  });

  function resetProductForm() {
    editingProductId = null;
    uploadedImageDataUrl = '';
    document.getElementById('product-form-heading').textContent = 'Add New Product';
    document.getElementById('prod-submit-btn').textContent = 'Add Product';
    document.getElementById('admin-product-form').reset();
    previewBox.innerHTML = '<span>Image Preview</span>';
  }

  // Add / Update Product Form Submission
  const productForm = document.getElementById('admin-product-form');
  const formFeedback = document.getElementById('admin-form-feedback');

  productForm.addEventListener('submit', (e) => {
    e.preventDefault();
    formFeedback.classList.add('hidden');

    const name = document.getElementById('prod-name').value.trim();
    const description = document.getElementById('prod-desc').value.trim();
    const price = Number(document.getElementById('prod-price').value);
    const category = document.getElementById('prod-category').value;
    const stock = Number(document.getElementById('prod-stock').value);

    if (!name || !description || price <= 0 || !category || stock < 0 || !uploadedImageDataUrl) {
      formFeedback.className = 'alert alert-danger';
      formFeedback.textContent = 'Please fill in all fields, enter a valid price/stock, and upload a product image.';
      formFeedback.classList.remove('hidden');
      return;
    }

    if (editingProductId) {
      ProductStore.updateProduct(editingProductId, {
        name,
        description,
        price,
        category,
        stock,
        image: uploadedImageDataUrl
      });
      formFeedback.className = 'alert alert-success';
      formFeedback.textContent = `Product "${name}" has been updated and synced to the storefront!`;
    } else {
      ProductStore.addProduct({
        name,
        description,
        price,
        category,
        stock,
        image: uploadedImageDataUrl
      });
      formFeedback.className = 'alert alert-success';
      formFeedback.textContent = `Product "${name}" published! It is now live on the customer storefront.`;
    }

    formFeedback.classList.remove('hidden');
    resetProductForm();
    renderOverview();
  });

  // Orders View
  function renderOrders() {
    const orders = ProductStore.getOrders();
    const tbody = document.getElementById('admin-orders-tbody');
    tbody.innerHTML = orders.length
      ? orders
          .map(
            (o) => `
          <tr>
            <td><strong>${o.orderId}</strong></td>
            <td>${o.customer.fullName}<br><small style="color:var(--text-secondary);">${o.customer.phone}</small></td>
            <td>${o.customer.address}</td>
            <td><strong>${ProductStore.formatNaira(o.total)}</strong></td>
            <td>
              <select data-order-status="${o.orderId}" style="padding:0.35rem; border-radius:6px;">
                <option value="Processing" ${o.status === 'Processing' ? 'selected' : ''}>Processing</option>
                <option value="Dispatched" ${o.status === 'Dispatched' ? 'selected' : ''}>Dispatched</option>
                <option value="Delivered" ${o.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
              </select>
            </td>
          </tr>
        `
          )
          .join('')
      : `<tr><td colspan="5" style="text-align:center;">No orders recorded yet.</td></tr>`;

    tbody.querySelectorAll('[data-order-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        ProductStore.updateOrderStatus(sel.dataset.orderStatus, sel.value);
      });
    });
  }

  // Customers View
  function renderCustomers() {
    const orders = ProductStore.getOrders();
    const tbody = document.getElementById('admin-customers-tbody');
    tbody.innerHTML = orders.length
      ? orders
          .map(
            (o) => `
          <tr>
            <td><strong>${o.customer.fullName}</strong></td>
            <td>${o.customer.email}</td>
            <td>${o.customer.phone}</td>
            <td>${o.customer.address}</td>
          </tr>
        `
          )
          .join('')
      : `<tr><td colspan="4" style="text-align:center;">Customer records appear automatically when orders are placed.</td></tr>`;
  }

  // Initial load
  renderOverview();
});
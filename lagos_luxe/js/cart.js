/**
 * ============================================================================
 * js/cart.js — Persistent Shopping Cart State & Calculations
 * ============================================================================
 */

const CartStore = (() => {
  const CART_KEY = 'lagosluxe_cart_v1';
  const DELIVERY_FEE = 2500;

  function getCart() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadge();
  }

  function addItem(productId, quantity = 1) {
    const product = ProductStore.getById(productId);
    if (!product || product.stock <= 0) {
      return { success: false, message: 'This item is currently out of stock.' };
    }

    const cart = getCart();
    const existing = cart.find((item) => Number(item.id) === Number(productId));

    if (existing) {
      if (existing.quantity + quantity > product.stock) {
        return { success: false, message: `Only ${product.stock} unit(s) available in stock.` };
      }
      existing.quantity += quantity;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        quantity: Math.min(quantity, product.stock)
      });
    }

    saveCart(cart);
    return { success: true, message: `"${product.name}" added to your cart.` };
  }

  function updateQuantity(productId, delta) {
    const cart = getCart();
    const index = cart.findIndex((item) => Number(item.id) === Number(productId));
    if (index === -1) return;

    const product = ProductStore.getById(productId);
    const maxStock = product ? product.stock : 99;
    const newQty = cart[index].quantity + delta;

    if (newQty <= 0) {
      cart.splice(index, 1);
    } else if (newQty <= maxStock) {
      cart[index].quantity = newQty;
    }

    saveCart(cart);
  }

  function removeItem(productId) {
    const cart = getCart().filter((item) => Number(item.id) !== Number(productId));
    saveCart(cart);
  }

  function clearCart() {
    saveCart([]);
  }

  function getTotals() {
    const cart = getCart();
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const deliveryFee = subtotal > 0 ? DELIVERY_FEE : 0;
    const total = subtotal + deliveryFee;
    return { itemCount, subtotal, deliveryFee, total };
  }

  function updateCartBadge() {
    const { itemCount } = getTotals();
    document.querySelectorAll('.cart-badge').forEach((badge) => {
      badge.textContent = itemCount;
    });
  }

  return {
    getCart,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    getTotals,
    updateCartBadge
  };
})();
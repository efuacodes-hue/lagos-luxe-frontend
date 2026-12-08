/**
 * ============================================================================
 * js/products.js — Product Data Store, Naira Formatting & CRUD Operations
 * ============================================================================
 */

const ProductStore = (() => {
  const PRODUCTS_KEY = 'lagosluxe_products_v1';
  const ORDERS_KEY = 'lagosluxe_orders_v1';

  const DEFAULT_PRODUCTS = [
    {
      id: 1,
      name: 'Eko Heritage Leather Tote',
      description: 'Handcrafted full-grain Nigerian vegetable-tanned leather tote bag with brass hardware and laptop sleeve.',
      price: 45000,
      category: 'Fashion',
      image: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80',
      stock: 14,
      featured: true
    },
    {
      id: 2,
      name: 'Lekki Studio Wireless ANC Headphones',
      description: 'Active noise-cancelling over-ear headphones with 40-hour battery life and rich studio acoustics.',
      price: 68500,
      category: 'Electronics',
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      stock: 9,
      featured: true
    },
    {
      id: 3,
      name: 'Adire Indigo Silk Throw Pillow Set',
      description: 'Set of two artisan hand-dyed Adire cushions crafted on heavyweight breathable cotton-silk.',
      price: 18500,
      category: 'Home & Living',
      image: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=800&q=80',
      stock: 22,
      featured: true
    },
    {
      id: 4,
      name: 'Shea & Hibiscus Radiance Body Oil',
      description: 'Cold-pressed unrefined Nigerian shea oil infused with hibiscus extract and sweet almond oil.',
      price: 12000,
      category: 'Beauty & Care',
      image: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=800&q=80',
      stock: 30,
      featured: true
    },
    {
      id: 5,
      name: 'Victoria Chronograph Wristwatch',
      description: 'Minimalist brushed stainless-steel timepiece with sapphire crystal glass and genuine leather strap.',
      price: 54000,
      category: 'Fashion',
      image: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=800&q=80',
      stock: 6,
      featured: false
    },
    {
      id: 6,
      name: 'Abuja Ceramic Pour-Over Coffee Set',
      description: 'Matte stoneware dripper and matching server engineered for smooth, balanced morning brews.',
      price: 25000,
      category: 'Home & Living',
      image: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=800&q=80',
      stock: 11,
      featured: false
    }
  ];

  function formatNaira(amount) {
    const num = Number(amount) || 0;
    return '₦' + num.toLocaleString('en-NG');
  }

  function getAll() {
    try {
      const saved = localStorage.getItem(PRODUCTS_KEY);
      if (!saved) {
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(DEFAULT_PRODUCTS));
        return [...DEFAULT_PRODUCTS];
      }
      return JSON.parse(saved);
    } catch {
      return [...DEFAULT_PRODUCTS];
    }
  }

  function saveAll(products) {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
  }

  function getById(id) {
    return getAll().find((p) => Number(p.id) === Number(id)) || null;
  }

  function addProduct(productData) {
    const products = getAll();
    const nextId = products.length ? Math.max(...products.map((p) => Number(p.id))) + 1 : 1;
    const newProduct = {
      id: nextId,
      name: productData.name.trim(),
      description: productData.description.trim(),
      price: Number(productData.price),
      category: productData.category,
      image: productData.image,
      stock: Number(productData.stock),
      featured: true
    };
    products.unshift(newProduct);
    saveAll(products);
    return newProduct;
  }

  function updateProduct(id, updatedFields) {
    const products = getAll();
    const index = products.findIndex((p) => Number(p.id) === Number(id));
    if (index === -1) return null;

    products[index] = {
      ...products[index],
      ...updatedFields,
      price: Number(updatedFields.price),
      stock: Number(updatedFields.stock)
    };
    saveAll(products);
    return products[index];
  }

  function deleteProduct(id) {
    const filtered = getAll().filter((p) => Number(p.id) !== Number(id));
    saveAll(filtered);
  }

  function getCategories() {
    const base = ['Fashion', 'Electronics', 'Home & Living', 'Beauty & Care'];
    const dynamic = getAll().map((p) => p.category);
    return Array.from(new Set([...base, ...dynamic]));
  }

  // Orders persistence for Checkout & Admin Dashboard
  function getOrders() {
    try {
      return JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
    } catch {
      return [];
    }
  }

  function createOrder(customerInfo, items, subtotal, deliveryFee, total) {
    const orders = getOrders();
    const order = {
      orderId: 'LLX-' + Math.floor(100000 + Math.random() * 900000),
      customer: customerInfo,
      items,
      subtotal,
      deliveryFee,
      total,
      status: 'Processing',
      createdAt: new Date().toISOString()
    };

    // Deduct purchased quantities from product stock
    const products = getAll();
    items.forEach((item) => {
      const prod = products.find((p) => Number(p.id) === Number(item.id));
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.quantity);
      }
    });
    saveAll(products);

    orders.unshift(order);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    return order;
  }

  function updateOrderStatus(orderId, status) {
    const orders = getOrders();
    const target = orders.find((o) => o.orderId === orderId);
    if (target) {
      target.status = status;
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    }
  }

  return {
    formatNaira,
    getAll,
    getById,
    addProduct,
    updateProduct,
    deleteProduct,
    getCategories,
    getOrders,
    createOrder,
    updateOrderStatus
  };
})();
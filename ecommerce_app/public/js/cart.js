// ── Session ID ─────────────────────────────────────────────        
// Each browser gets a unique ID stored in localStorage.
// This is sent with every cart request so the server knows which cart belongs to whom.
function getSessionId() {
  let id = localStorage.getItem('ifSessionId');
  if (!id) {
    id = 'sess_' + Math.random().toString(36).slice(2) + Date.now();
    localStorage.setItem('ifSessionId', id);
  }
  return id;
}

// ── Shared fetch helper (auto-attaches session header)               
async function apiFetch(url, options = {}) {
  return fetch(url, {...options,
    headers: {
      'Content-Type': 'application/json',
      'x-session-id': getSessionId(), 
      ...(options.headers || {})
    }
  });
}



async function loadCart() {
  const container = document.getElementById('cartItemsContainer');
  container.innerHTML = '<p class="empty">Loading cart…</p>';

  try {
    const res = await apiFetch('/api/cart');
    const cart = await res.json();
    renderCart(cart.items || []);
  } catch {
    container.innerHTML = '<p class="empty">Failed to load cart.</p>';
  }
}

// function called both by loadCart() on page load and again after any cart change
function renderCart(items) {
  const container  = document.getElementById('cartItemsContainer');
  const subtotalEl = document.getElementById('cartSubtotal');
  const totalEl    = document.getElementById('cartGrandTotal');

  if (!items.length) {
    container.innerHTML = '<p class="empty">Your cart is empty. <a href="products.html">Shop now →</a></p>';
    subtotalEl.textContent = '€0.00';
    totalEl.textContent    = '€0.00';
    return;
  }

  let subtotal = 0;

  container.innerHTML = items.map(item => {
    const lineTotal = item.price * item.quantity;
    subtotal += lineTotal;
    return `
      <div class="cart-item">
        <div class="cart-product">
          <img src="${item.image}" alt="${item.productName}" />
          <div class="cart-item-detail">
            <p class="cart-item-name">${item.productName}</p>
          </div>
        </div>
        <span class="cart-item-price">€${item.price.toFixed(2)}</span>
        <div class="cart-item-qty">
          <input
            type="number"
            value="${item.quantity}"
            min="1"
            data-id="${item.product}"
            onchange="updateQuantity('${item.product}', this.value)"
          />
        </div>
        <span class="cart-item-total">€${lineTotal.toFixed(2)}</span>
        <button class="cart-remove-btn" onclick="removeItem('${item.product}')">
          <i class="ri-close-line"></i>
        </button>
      </div>`;
  }).join('');

  subtotalEl.textContent = `€${subtotal.toFixed(2)}`;
  totalEl.textContent    = `€${subtotal.toFixed(2)}`;
}


// function called when the user changes the number in the quantity input on a cart row. 
async function updateQuantity(productId, qty) {
  try {
    const res = await apiFetch(`/api/cart/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity: parseInt(qty) })
    });
    const cart = await res.json();
    renderCart(cart.items || []);
    updateCartBadge();
  } catch {
    showToast('Could not update quantity.');
  }
}


// function alled when the × button on a cart row is clicked. sends DELETE request 
async function removeItem(productId) {
  try {
    const res = await apiFetch(`/api/cart/${productId}`, { method: 'DELETE' });
    const cart = await res.json();
    renderCart(cart.items || []);
    updateCartBadge();
    showToast('Item removed.');
  } catch {
    showToast('Could not remove item.');
  }
}

// function called when the 'Proceed to Checkout' button is clicked
async function checkout() {
  try {
    const res  = await apiFetch('/api/cart');
    const cart = await res.json();

    if (!cart.items || !cart.items.length) {
      showToast('Your cart is empty!');
      return;
    }

    // Clear the cart in MongoDB
    await apiFetch('/api/cart', { method: 'DELETE' });

    showToast('Order placed successfully!');
    updateCartBadge();

  } catch (err) {
    showToast('Checkout failed: ' + err.message);
  }
}

// Kick off on page load
loadCart();
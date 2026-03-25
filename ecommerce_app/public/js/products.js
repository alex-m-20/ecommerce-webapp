let currentProduct = null;

// function called on page load and every time the user searches. It fetches products from the server and renders them as cards.
async function loadProducts() {
  const search = document.getElementById('searchInput').value.trim(); //removes accidental spaces. 
  const url = '/api/products' + (search ? `?search=${encodeURIComponent(search)}` : '');
  const grid = document.getElementById('productGrid');
  grid.innerHTML = '<p class="empty">Loading…</p>';

  try {
    const res = await fetch(url);
    const products = await res.json();

    if (!products.length) {
      grid.innerHTML = '<p class="empty">No products found.</p>';
      return;
    }

    grid.innerHTML = products.map(p => `
      <div class="product-card" onclick='openModal(${JSON.stringify(p)})'>
        <div class="card-img-box">
          <img src="${p.image}" alt="${p.name}" />
        </div>
        <div class="card-body">
          <h3>${p.name}</h3>
          <div class="price">€${p.price.toFixed(2)}</div>
        </div>
      </div>`).join('');

  } catch {
    grid.innerHTML = '<p class="empty">Failed to load products.</p>';
  }
}

// Triggers the search once the enter key is pressed. 
document.getElementById('searchInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') loadProducts();
});



// function called when a product card is clicked. 
function openModal(product) {
  currentProduct = product;

  document.getElementById('modalImg').src = product.image;
  document.getElementById('modalName').textContent = product.name;
  document.getElementById('modalPrice').textContent = `€${product.price.toFixed(2)}`;
  document.getElementById('modalDesc').textContent = product.description;
  document.getElementById('productModal').classList.add('active');
  closeEditPanel();

}

// function removes 'active' class from modal overlay, closing it
function closeModal() {
  document.getElementById('productModal').classList.remove('active');
  currentProduct = null;
}

// The actual click function. Runs when dark backdrop is clicked.
document.getElementById('productModal').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});


// ── Modal — edit panel ─────────────────────────────────────
/* 
Switches the modal from view mode to edit mode by hiding one panel
and showing the other, then pre-filling the form with current values. 
*/
function openEditPanel() {
  document.getElementById('editName').value = currentProduct.name;
  document.getElementById('editDescription').value = currentProduct.description;
  document.getElementById('editPrice').value = currentProduct.price;
  document.getElementById('editImage').value = currentProduct.image;
 
  document.getElementById('modalViewPanel').classList.add('hidden');
  document.getElementById('modalEditPanel').classList.remove('hidden');
}
 
// Switches back to the view panel without saving anything.
function closeEditPanel() {
  document.getElementById('modalViewPanel').classList.remove('hidden');
  document.getElementById('modalEditPanel').classList.add('hidden');
}
 
 
// function called when Save Changes is clicked in the edit panel.
async function handleEdit() {
  if (!currentProduct) return;
 
  const body = {
    name:        document.getElementById('editName').value.trim(),
    description: document.getElementById('editDescription').value.trim(),
    price:       parseFloat(document.getElementById('editPrice').value),
    image:       document.getElementById('editImage').value.trim(),
  };
 
  try {
    const res = await fetch(`/api/products/${currentProduct._id}`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
    });
 
    if (!res.ok) throw new Error('Failed to update product');
 
    const updated = await res.json();
 
    showToast(`"${updated.name}" updated successfully!`);
    closeModal();
    loadProducts();
  } catch (err) {
    showToast('Error: ' + err.message);
  }
}
 
 
// function called when Delete button is clicked
async function handleDelete() {
  if (!currentProduct) return;
 
  // Ask for confirmation before permanently deleting
  if (!confirm(`Delete "${currentProduct.name}"? This cannot be undone.`)) return;
 
  try {
    const res = await fetch(`/api/products/${currentProduct._id}`, {
      method: 'DELETE',
    });
 
    if (!res.ok) throw new Error('Failed to delete product');
 
    showToast(`"${currentProduct.name}" deleted.`);
    closeModal();
    loadProducts();
  } catch (err) {
    showToast('Error: ' + err.message);
  }
}

// function called when Add to Cart is clicked in the modal
async function handleAddToCart() {
  if (!currentProduct) return;

  try {
    const res = await apiFetch('/api/cart', {
      method: 'POST',
      body: JSON.stringify({
        productId:   currentProduct._id,
        productName: currentProduct.name,
        price:       currentProduct.price,
        image:       currentProduct.image
      })
    });

    if (!res.ok) throw new Error('Failed to add to cart');

    showToast(`"${currentProduct.name}" added to cart!`);
    updateCartBadge();
    closeModal();
  } catch (err) {
    showToast('Error: ' + err.message);
  }
}


// Load products on page load
loadProducts();
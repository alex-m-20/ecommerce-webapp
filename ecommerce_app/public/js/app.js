// __Toast notification _______________________________________
// Displays a brief message at the bottom of the screen then fades out. This element is on all HTML pages.
function showToast(message, duration = 3000) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), duration);
}


// __Cart item count _______________________________________
// Fetches the total number of items from the server and updates the number on the cart icon on the right side of the nav bar.
async function updateCartBadge() {
  try {
    const res = await apiFetch('/api/cart/count');
    const { count } = await res.json();
    //querySelectorAll() because the element exists on every page
    document.querySelectorAll('.cart-item-count').forEach(badge => {
      badge.textContent = count > 0 ? count : '';
      badge.style.display = count > 0 ? 'flex' : 'none';
    });
  } catch {
  }
}

// Refresh badge on every page load
updateCartBadge();
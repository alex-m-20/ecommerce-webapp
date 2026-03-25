// Listens for the form submission, collects the field values, and sends
// them to the server as a POST request to create a new product.
/**
    After user clicks submit, the 




 */
document.getElementById('productForm').addEventListener('submit', async function(e) {
  e.preventDefault();
 
  const body = {
    name:        document.getElementById('name').value.trim(),
    description: document.getElementById('description').value.trim(),
    price:       parseFloat(document.getElementById('price').value),
    image:       document.getElementById('image').value.trim() || undefined,
  };
 
  try {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
 
    if (!res.ok) throw new Error('Failed to add product');
 
    showToast('Product added successfully!');
    this.reset();
 
    // Redirect to products page after 1.5secs(1500) to give the toast a bit of time.
    setTimeout(() => (window.location.href = 'products.html'), 1500);
 
  } catch (err) {
    showToast('Error: ' + err.message);
  }
});
 
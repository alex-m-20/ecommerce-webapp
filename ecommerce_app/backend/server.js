//reads .env file and loads MONGO URI & PORT
require('dotenv').config();

const express   = require('express');
const mongoose  = require('mongoose');
const cors      = require('cors');
const path      = require('path');
const Product   = require('./models/Product');
const Cart     = require('./models/Cart'); 


const app = express(); //creates server
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public'))); // serves the files in public folder

// establishes a connection to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => console.error('MongoDB error:', err));
      


// __ Products_______________________________________________________________________

// GET- Called when page loads or when user searches for an item.
app.get('/api/products', async (req, res) => {
  try {
    const filterProducts = req.query.search
      ? { name: { $regex: req.query.search, $options: 'i' } } //makes search case insensitive
      : {};
    const filteredProducts = await Product.find(filterProducts).sort({ createdAt: -1 });
    res.json(filteredProducts);
  } 
  catch (err) {
    res.status(500).json({ error: 'Server Error' });
  }
});

// POST- called when Add product form is submitted. Creates a new product. 
app.post('/api/products', async (req, res) => {
  try {
    const createProduct = await Product.create(req.body); //takes form fata as a JSON object.
    res.status(201).json(createProduct); //201 signals created, more specific than 200.
  } 
  catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT- called when user saves changes made to the product in the edit panel of Modal pop up
app.put('/api/products/:id', async (req, res) => {
  try {
    const updateProduct = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updateProduct);
  } 
  catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE- Called when the user deletes an item in the modal.
app.delete('/api/products/:id', async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id); // finds item by its ID
    res.json({ message: 'Product deleted' });
  } 
  catch (err) {
    res.status(500).json({ error: err.message });
  }
});



// __Cart___________________________________________________________________________________

// x-session-id is how the server knows which cart in MongoDB belongs to the browser making the request.
function getSessionId(req) {
  return req.headers['x-session-id'];
}
 
// Returns the cart for this session. If there is no cart, it returns { items: [] }
app.get('/api/cart', async (req, res) => {
  const sessionId = getSessionId(req);
  if (!sessionId) return res.json({ items: [] });
 
  try {
    const cart = await Cart.findOne({ sessionId }); //searches MongoDB for cart docx where sessionId matches
    res.json(cart || { items: [] });
  } 
  catch (err) {
    res.status(500).json({ error: err.message });
  }
});
 

// Returns only the total number of items across all the cart entries. 
app.get('/api/cart/count', async (req, res) => {
  const sessionId = getSessionId(req);
  if (!sessionId) return res.json({ count: 0 });
 
  try {
    const cart = await Cart.findOne({ sessionId });
    if (!cart) return res.json({ count: 0 });
    const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    res.json({ count });
  } 
  catch (err) {
    res.status(500).json({ error: err.message });
  }
});
 


// called when 'Add to Cart' is clicked. If product already exists in cart, the quantity is incremented. 
app.post('/api/cart', async (req, res) => {
  const sessionId = getSessionId(req);
  if (!sessionId) return res.status(400).json({ error: 'No session ID' });
 
  const { productId, productName, price, image } = req.body;
 
  try {
    let cart = await Cart.findOne({ sessionId });
 
    if (!cart) {
      //creates a new cart document
      cart = new Cart({
        sessionId,
        items: [{ product: productId, productName, price, image, quantity: 1 }]
      });
    } else {
      // Increments the existing cart. 
      const existing = cart.items.find(i => i.product.toString() === productId);
      if (existing) {
        existing.quantity += 1;
      } else {
        cart.items.push({ product: productId, productName, price, image, quantity: 1 });
      }
    }
 
    await cart.save();
    res.json(cart);
  } 
  catch (err) {
    res.status(400).json({ error: err.message });
  }
});
 
// called when user changes the quantity on the cart page. 
app.patch('/api/cart/:productId', async (req, res) => {
  const sessionId = getSessionId(req);
  if (!sessionId) return res.status(400).json({ error: 'No session ID' });
 
  const { quantity } = req.body;
 
  try {
    const cart = await Cart.findOne({ sessionId });
    if (!cart) return res.status(404).json({ error: 'Cart not found' });
 
    const item = cart.items.find(i => i.product.toString() === req.params.productId);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    
    //prevents the quantity from being set below 1.
    item.quantity = Math.max(1, quantity);
    await cart.save();
    res.json(cart);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
 
// DELETE removes a single item from cart by filtering it out of the items array. 
app.delete('/api/cart/:productId', async (req, res) => {
  const sessionId = getSessionId(req);
  if (!sessionId) return res.status(400).json({ error: 'No session ID' });
 
  try {
    const cart = await Cart.findOne({ sessionId });
    if (!cart) return res.status(404).json({ error: 'Cart not found' });
 
    cart.items = cart.items.filter(i => i.product.toString() !== req.params.productId);
    await cart.save();
    res.json(cart);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
 
// Deletes the entire cart document for this session(called after checkout)
app.delete('/api/cart', async (req, res) => {
  const sessionId = getSessionId(req);
  if (!sessionId) return res.status(400).json({ error: 'No session ID' });
 
  try {
    await Cart.findOneAndDelete({ sessionId });
    res.json({ message: 'Cart cleared' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});




// __Starting the server___________________________________________________________________________________
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));

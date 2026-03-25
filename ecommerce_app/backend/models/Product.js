const mongoose = require('mongoose');

// This schema defines what fields a product can have and what rules apply.
const productSchema = new mongoose.Schema({
  name:        { type: String, required: true },
  description: { type: String, required: true },
  price:       { type: Number, required: true },
  image:       { type: String, default: '/images/img-placeholder.png' },
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);



/* 
'timestamps: true' automatically adds createdAt and updatedAt to every document.
createdAt is what .sort({ createdAt: -1 }) uses to return newest products first. 

*/


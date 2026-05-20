// =========================================================================
// 1. IMPORTS & CONFIGURATION
// =========================================================================
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json()); // This must be at the top of your server.js

// =========================================================================
// 2. DATABASE SCHEMAS & MODELS
// =========================================================================

// --- USER SCHEMA ---
const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' }
}, { timestamps: true });

userSchema.pre('save', async function() {
  console.log('Running pre-save logic...');
  
  // Perform your asynchronous work here
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  
  // NO 'next()' call here!
});

userSchema.methods.comparePassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);

// --- PRODUCT SCHEMA ---
const productSchema = new mongoose.Schema({
    name: { type: String, required: true },
    price: { type: Number, required: true },
    discountPercentage: { type: Number, default: 0 },
    finalPrice: { type: Number }
});


// Define the .pre('save') hook
// This function will run every time you call product.save()
productSchema.pre('save', function(next) {
    // Access the current document using 'this'
    if (this.isModified('price') || this.isModified('discountPercentage')) {
        const discountAmount = this.price * (this.discountPercentage / 100);
        this.finalPrice = this.price - discountAmount;
    }
    
    // Call next() to proceed with the save operation
    next();
});

const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
module.exports = Product;
// =========================================================================
// 3. AUTHENTICATION MIDDLEWARES
// =========================================================================

const protect = async (req, res, next) => {
    let token = req.headers.authorization?.startsWith('Bearer') 
        ? req.headers.authorization.split(' ')[1] 
        : null;

    if (!token) return res.status(401).json({ success: false, message: 'Not authorized, no token' });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(decoded.id).select('-password');
        next();
    } catch (error) {
        res.status(401).json({ success: false, message: 'Not authorized, token failed' });
    }
};

const adminOnly = (req, res, next) => {
    if (req.user?.role === 'admin') next();
    else res.status(403).json({ success: false, message: 'Forbidden: Admin access required' });
};

// =========================================================================
// 4. API ROUTES
// =========================================================================

app.post('/api/auth/signup', async (req, res, next) => {
    try {
        const { name, email, password, role } = req.body;
        if (await User.findOne({ email })) return res.status(400).json({ message: 'User exists' });
        const user = await User.create({ name, email, password, role });
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({ success: true, token, user: { name: user.name, role: user.role } });
    } catch (err) { next(err); }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (user && (await user.comparePassword(password))) {
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
        res.json({ success: true, token });
    } else {
        res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
});

app.get('/api/products', protect, async (req, res) => {
    const products = await Product.find({}).populate('createdBy', 'name');
    res.json({ success: true, products });
});

app.post('/api/products', protect, adminOnly, async (req, res) => {
    const newProduct = await Product.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ success: true, product: newProduct });
});

// Note: Using save() instead of findByIdAndUpdate to trigger pre-save hooks
app.put('/api/products/:id', protect, adminOnly, async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Not found' });
    
    Object.assign(product, req.body);
    await product.save(); // This triggers the productSchema.pre('save') hook
    res.json({ success: true, product });
});

app.delete('/api/products/:id', protect, adminOnly, async (req, res) => {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Deleted' });
});

// =========================================================================
// 5. DATABASE CONNECTION & SERVER START
// =========================================================================
mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log('✅ Connected to MongoDB');
        app.listen(PORT, () => console.log(`🚀 Active on port: ${PORT}`));
    })
    .catch(err => console.error('❌ Connection Error:', err));
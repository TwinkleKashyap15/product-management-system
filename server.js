// ==========================================
// 1. IMPORT DEPENDENCIES
// ==========================================
const express = require('express');
const cors = require('cors');
const path = require('path');

// Initialize the Express application
const app = express();

// Define the port our server will run on
const PORT = process.env.PORT || 8080;

// ==========================================
// 2. MIDDLEWARE SETUP
// ==========================================
// Enable CORS (Cross-Origin Resource Sharing) so our frontend can securely talk to our backend
app.use(cors());

// Enable built-in Express middleware to parse incoming JSON payloads
app.use(express.json());

// Serve static files from the "public" directory (our HTML/CSS/JS frontend)
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// 3. IN-MEMORY DATABASE (Array)
// ==========================================
// We use a simple array instead of a database to keep things beginner-friendly.
// When the server restarts, this data resets back to these initial values.
let products = [
    { id: 1, name: "Wireless Headphones", price: 99.99, category: "Electronics", description: "High-quality sound with active noise cancellation." },
    { id: 2, name: "Mechanical Keyboard", price: 79.49, category: "Accessories", description: "RGB backlit mechanical keyboard with blue switches." },
    { id: 3, name: "Ergonomic Office Chair", price: 189.99, category: "Furniture", description: "Comfortable lumbar support with breathable mesh fabric." }
];

// Helper variable to generate unique IDs automatically
let nextId = 4;

// ==========================================
// 4. REST API ROUTES (CRUD Operations)
// ==========================================

/**
 * @route   GET /api/products
 * @desc    Get all products
 * @access  Public
 */
app.get('/api/products', (req, res) => {
    try {
        // Return 200 OK along with the list of products
        res.status(200).json(products);
    } catch (error) {
        // Handle unexpected server errors
        res.status(500).json({ success: false, message: "Server error while fetching products." });
    }
});

/**
 * @route   GET /api/products/:id
 * @desc    Get a single product by ID
 * @access  Public
 */
app.get('/api/products/:id', (req, res) => {
    try {
        const productId = parseInt(req.params.id);
        const product = products.find(p => p.id === productId);

        // Error Handing: If product doesn't exist, return 404 Not Found
        if (!product) {
            return res.status(404).json({ success: false, message: `Product with ID ${productId} not found.` });
        }

        // Return the product with a 200 OK status
        res.status(200).json(product);
    } catch (error) {
        res.status(500).json({ success: false, message: "Server error while fetching the product." });
    }
});

/**
 * @route   POST /api/products
 * @desc    Create a new product
 * @access  Public
 */
app.post('/api/products', (req, res) => {
    try {
        const { name, price, category, description } = req.body;

        // Validation: Ensure all required fields are provided
        if (!name || price === undefined || !category || !description) {
            return res.status(400).json({ 
                success: false, 
                message: "Validation Error: All fields (name, price, category, description) are required." 
            });
        }

        // Validation: Ensure price is a valid positive number
        const parsedPrice = parseFloat(price);
        if (isNaN(parsedPrice) || parsedPrice <= 0) {
            return res.status(400).json({ 
                success: false, 
                message: "Validation Error: Price must be a positive number." 
            });
        }

        // Construct the new product object
        const newProduct = {
            id: nextId++,
            name: name.trim(),
            price: parsedPrice,
            category: category.trim(),
            description: description.trim()
        };

        // Add the product to our local array
        products.push(newProduct);

        // Return 201 Created along with the newly created product
        res.status(201).json({
            success: true,
            message: "Product added successfully!",
            data: newProduct
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server error while adding the product." });
    }
});

/**
 * @route   PUT /api/products/:id
 * @desc    Update an existing product
 * @access  Public
 */
app.put('/api/products/:id', (req, res) => {
    try {
        const productId = parseInt(req.params.id);
        const productIndex = products.findIndex(p => p.id === productId);

        // Error Handling: Return 404 if product to update is not found
        if (productIndex === -1) {
            return res.status(404).json({ success: false, message: `Product with ID ${productId} not found.` });
        }

        const { name, price, category, description } = req.body;

        // Validation: Ensure all fields are filled
        if (!name || price === undefined || !category || !description) {
            return res.status(400).json({ 
                success: false, 
                message: "Validation Error: All fields are required for updates." 
            });
        }

        // Validation: Ensure price is a valid positive number
        const parsedPrice = parseFloat(price);
        if (isNaN(parsedPrice) || parsedPrice <= 0) {
            return res.status(400).json({ 
                success: false, 
                message: "Validation Error: Price must be a positive number." 
            });
        }

        // Update the product values
        products[productIndex] = {
            id: productId,
            name: name.trim(),
            price: parsedPrice,
            category: category.trim(),
            description: description.trim()
        };

        // Return 200 OK along with updated product data
        res.status(200).json({
            success: true,
            message: "Product updated successfully!",
            data: products[productIndex]
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server error while updating the product." });
    }
});

/**
 * @route   DELETE /api/products/:id
 * @desc    Delete a product
 * @access  Public
 */
app.delete('/api/products/:id', (req, res) => {
    try {
        const productId = parseInt(req.params.id);
        const productIndex = products.findIndex(p => p.id === productId);

        // Error Handling: Return 404 if product doesn't exist
        if (productIndex === -1) {
            return res.status(404).json({ success: false, message: `Product with ID ${productId} not found.` });
        }

        // Remove the product from our array
        products.splice(productIndex, 1);

        // Return 200 OK with success response
        res.status(200).json({
            success: true,
            message: "Product deleted successfully!"
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Server error while deleting the product." });
    }
});

// ==========================================
// 5. GLOBAL ERROR HANDLING MIDDLEWARE
// ==========================================
// Catch-all route for non-existent endpoints (404 Handler)
app.use((req, res, next) => {
    res.status(404).json({ success: false, message: "API endpoint not found." });
});

// Global error handler for syntax errors or unexpected failures
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ success: false, message: "Something went wrong internally on our server!" });
});

// ==========================================
// 6. START THE EXPRESS SERVER
// ==========================================
app.listen(PORT, () => {
    console.log(`🚀 Server running at: http://localhost:${PORT}`);
    console.log(`💻 Frontend is served automatically at the same address!`);
});



Project API Documentation

Overview

This project includes a backend API for managing product data. This documentation covers the current testing structure, validation requirements, and common troubleshooting steps.

Testing Your API Endpoints

1. Create a Product (POST)

To create a new product in the system, send a POST request to the relevant endpoint (typically /api/products).

Headers:

Content-Type: application/json

Example Request Body:

{
  "name": "Product Name",
  "price": 29.99,
  "description": "A brief description of the product.",
  "category": "Electronics",
  "stock": 50
}


Troubleshooting & Common Errors

Validation Errors

If you receive a ValidationError (e.g., Path 'price' is required), it means your request body is missing a mandatory field defined in your Mongoose schema.

Error Message

Likely Cause

Solution

ValidationError: Path 'price' is required

Missing mandatory field

Include "price": <number> in your JSON body.

CastError: Cast to Number failed

Incorrect data type

Ensure price or stock are sent as numbers, not strings.

Server Connection Issues

Check the URL: Ensure you are hitting the correct port (e.g., http://localhost:5000/api/...).

Verify Server Status: Confirm the Node.js process is actively running in your terminal.

JSON Syntax: Ensure your body in Postman or your API client is formatted as strict valid JSON (all keys quoted, no trailing commas).

Best Practices for Developers

Use Postman/Insomnia: Use these tools to save your request configurations so you don't have to manually type the JSON every time.

Schema Sync: Always ensure the fields you send in your POST request match the fields defined in your backend Mongoose model files.
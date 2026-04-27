-- Create database if it doesn't exist
CREATE DATABASE IF NOT EXISTS butuan_market;
USE butuan_market;

-- Markets
CREATE TABLE IF NOT EXISTS markets (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  barangay VARCHAR(255),
  address TEXT,
  description TEXT,
  image_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Product categories
CREATE TABLE IF NOT EXISTS categories (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  icon VARCHAR(255)
);

-- Vendor profiles
CREATE TABLE IF NOT EXISTS vendors (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36),
  market_id CHAR(36),
  business_name VARCHAR(255) NOT NULL,
  owner_name VARCHAR(255),
  stall_number VARCHAR(255),
  contact_number VARCHAR(255),
  is_approved BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  is_online BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (market_id) REFERENCES markets(id)
);

-- Buyer profiles
CREATE TABLE IF NOT EXISTS buyer_profiles (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  contact_number VARCHAR(255),
  barangay VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Shared product catalog
CREATE TABLE IF NOT EXISTS products (
  id CHAR(36) PRIMARY KEY,
  category_id CHAR(36),
  name VARCHAR(255) NOT NULL,
  unit VARCHAR(255) NOT NULL,
  image_url TEXT,
  description TEXT,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- Active price listings per vendor
CREATE TABLE IF NOT EXISTS price_listings (
  id CHAR(36) PRIMARY KEY,
  vendor_id CHAR(36) NOT NULL,
  product_id CHAR(36) NOT NULL,
  market_id CHAR(36) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  is_available BOOLEAN DEFAULT TRUE,
  stock_quantity INTEGER DEFAULT 0,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (market_id) REFERENCES markets(id)
);

-- Price change history for trend charts
CREATE TABLE IF NOT EXISTS price_history (
  id CHAR(36) PRIMARY KEY,
  listing_id CHAR(36) NOT NULL,
  price DECIMAL(10,2),
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (listing_id) REFERENCES price_listings(id) ON DELETE CASCADE
);

-- Canvass lists
CREATE TABLE IF NOT EXISTS canvass_lists (
  id CHAR(36) PRIMARY KEY,
  buyer_id CHAR(36) NOT NULL,
  name VARCHAR(255) DEFAULT 'My Canvass List',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (buyer_id) REFERENCES buyer_profiles(id)
);

-- Canvass items
CREATE TABLE IF NOT EXISTS canvass_items (
  id CHAR(36) PRIMARY KEY,
  canvass_list_id CHAR(36) NOT NULL,
  product_id CHAR(36) NOT NULL,
  quantity DECIMAL(10,2) DEFAULT 1.00,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (canvass_list_id) REFERENCES canvass_lists(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- Conversations
CREATE TABLE IF NOT EXISTS conversations (
  id CHAR(36) PRIMARY KEY,
  buyer_id CHAR(36) NOT NULL,
  vendor_id CHAR(36) NOT NULL,
  buyer_unread_count INTEGER DEFAULT 0,
  vendor_unread_count INTEGER DEFAULT 0,
  last_message_text TEXT,
  last_message_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id)
);

-- Messages
CREATE TABLE IF NOT EXISTS messages (
  id CHAR(36) PRIMARY KEY,
  conversation_id CHAR(36) NOT NULL,
  sender_id CHAR(36) NOT NULL,
  sender_type ENUM('buyer', 'vendor') NOT NULL,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

-- Insert Sample Data
-- We generate UUIDs manually for consistency in seeding
SET @market1 = UUID();
SET @market2 = UUID();
SET @market3 = UUID();
SET @market4 = UUID();
SET @market5 = UUID();
SET @market6 = UUID();

INSERT INTO markets (id, name, barangay, address, description, image_url) VALUES
(@market1, 'Divisoria Market', 'Brgy. Divisoria', 'Divisoria, Butuan City', 'A central hub for fresh local products in Divisoria.', 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=800'),
(@market2, 'Pili Market', 'Brgy. Pili', 'Pili, Butuan City', 'Famous for its affordable seafood and fresh catch from the nearby coasts.', 'https://images.unsplash.com/photo-1543083477-4f7fe1921694?auto=format&fit=crop&q=80&w=800'),
(@market3, 'Cogon Market', 'Brgy. Cogon', 'Cogon, Butuan City', 'The go-to market for vegetables and meat in the heart of Cogon.', 'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&q=80&w=800'),
(@market4, 'Robinsons Wet Market', 'Robinsons Place Butuan', 'JC Aquino Ave, Butuan City', 'Clean, air-conditioned alternative for your fresh market needs inside the mall.', 'https://images.unsplash.com/photo-1506484334402-40f21557d66a?auto=format&fit=crop&q=80&w=800'),
(@market5, 'Libertad Public Market', 'Brgy. Libertad', 'Libertad, Butuan City', 'One of the largest public markets with a wide variety of goods and supplies.', 'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&q=80&w=800'),
(@market6, 'Agora Market', 'Brgy. Agora', 'Agora, Butuan City', 'Bustling market known for wholesale prices and diverse product selections.', 'https://images.unsplash.com/photo-1516594798947-e65505dbb29d?auto=format&fit=crop&q=80&w=800');

SET @cat1 = UUID();
SET @cat2 = UUID();
SET @cat3 = UUID();
SET @cat4 = UUID();
SET @cat5 = UUID();
SET @cat6 = UUID();
SET @cat7 = UUID();

INSERT INTO categories (id, name, icon) VALUES
(@cat1, 'Vegetables', 'leaf'),
(@cat2, 'Fruits', 'apple'),
(@cat3, 'Meat', 'meat'),
(@cat4, 'Seafood', 'fish'),
(@cat5, 'Dry Goods', 'package'),
(@cat6, 'Rice & Grains', 'wheat'),
(@cat7, 'Condiments', 'bottle');

INSERT INTO products (id, category_id, name, unit, description) VALUES
(UUID(), @cat6, 'Rice', 'kg', 'Local high quality rice.'),
(UUID(), @cat3, 'Pork', 'kg', 'Fresh local pork.'),
(UUID(), @cat3, 'Chicken', 'kg', 'Fresh spring chicken.'),
(UUID(), @cat4, 'Bangus', 'kg', 'Fresh milk fish.'),
(UUID(), @cat4, 'Tilapia', 'kg', 'Fresh river tilapia.'),
(UUID(), @cat1, 'Tomato', 'kg', 'Red ripe tomatoes.'),
(UUID(), @cat1, 'Onion', 'kg', 'White/Red onions.'),
(UUID(), @cat1, 'Garlic', 'kg', 'Local garlic.'),
(UUID(), @cat5, 'Eggs', 'piece', 'Fresh table eggs.'),
(UUID(), @cat7, 'Cooking Oil', 'liter', 'Refined vegetable oil.'),
(UUID(), @cat1, 'Cabbage', 'kg', 'Fresh green cabbage.');

-- Create a mock vendor for initial view
SET @vendor_id = UUID();
INSERT INTO vendors (id, user_id, market_id, business_name, owner_name, stall_number, contact_number, is_approved, is_active) VALUES
(@vendor_id, 'vendor-123', @market1, 'Aling Nena''s Store', 'Nena Dela Cruz', 'Stall #12', '09123456789', TRUE, TRUE);

-- Add some listings for the mock vendor
INSERT INTO price_listings (id, vendor_id, product_id, market_id, price, is_available)
SELECT UUID(), @vendor_id, id, @market1, 50.00, TRUE FROM products LIMIT 5;

-- Create a mock buyer profile
SET @buyer_id = UUID();
INSERT INTO buyer_profiles (id, user_id, full_name, contact_number, barangay) VALUES
(@buyer_id, 'buyer-123', 'John Doe', '09987654321', 'Brgy. Libertad');

-- Create a mock canvass list for the buyer
SET @canvass_id = UUID();
INSERT INTO canvass_lists (id, buyer_id, name) VALUES
(@canvass_id, @buyer_id, 'My Canvass List');

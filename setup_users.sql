USE butuan_market;

CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'vendor', 'buyer') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed some users (Password is 'password123' for all)
-- In a real app, these would be hashed with bcrypt
INSERT IGNORE INTO users (id, email, password_hash, role) VALUES
('buyer-123', 'buyer@example.com', 'password123', 'buyer'),
('vendor-123', 'vendor@example.com', 'password123', 'vendor'),
('admin-123', 'admin@example.com', 'password123', 'admin');

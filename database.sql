-- Create Database
CREATE DATABASE IF NOT EXISTS land_holdings;
USE land_holdings;

-- Create Table
CREATE TABLE IF NOT EXISTS land_holdings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lhid VARCHAR(255),
    owner VARCHAR(255),
    location VARCHAR(255),
    area DECIMAL(10, 4),
    status VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (status),
    INDEX idx_location (location),
    INDEX idx_owner (owner)
);

-- Create Database
CREATE DATABASE IF NOT EXISTS land_holdings;
USE land_holdings;

-- Create Table
CREATE TABLE IF NOT EXISTS land_holdings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lhid VARCHAR(255),
    title VARCHAR(255),
    lot_no VARCHAR(255),
    survey_no VARCHAR(255),
    landholding VARCHAR(255),
    accomplished VARCHAR(255),
    area_has DECIMAL(10, 4),
    claimant_landowner VARCHAR(255),
    location VARCHAR(255),
    date_started DATE,
    `request` TEXT,
    date_accomplished DATE,
    remarks TEXT,
    status VARCHAR(255),
    update_problem TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (status),
    INDEX idx_location (location),
    INDEX idx_owner (claimant_landowner)
);

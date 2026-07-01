<?php
/**
 * Database Configuration
 * Supports both local and cloud deployment
 */

// Get from environment variables (cloud), fallback to defaults (local)
$db_host = getenv('DB_HOST') ?: 'localhost';
$db_user = getenv('DB_USER') ?: 'root';
$db_pass = getenv('DB_PASS') ?: '';
$db_name = getenv('DB_NAME') ?: 'land_holdings';

define('DB_HOST', $db_host);
define('DB_USER', $db_user);
define('DB_PASS', $db_pass);
define('DB_NAME', $db_name);

// Create connection
mysqli_report(MYSQLI_REPORT_STRICT | MYSQLI_REPORT_ALL);
try {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS);
} catch (mysqli_sql_exception $e) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'error' => 'Database connection failed: ' . $e->getMessage()]);
    exit();
}

// Check connection
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Database connection failed: ' . $conn->connect_error]);
    exit();
}

// Create database if it does not exist
$conn->query("CREATE DATABASE IF NOT EXISTS `" . DB_NAME . "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
$conn->select_db(DB_NAME);

// Set charset to utf8
$conn->set_charset("utf8");

// Ensure the required table and columns exist
ensureDatabaseSchema($conn);

/**
 * Sanitize input
 */
function sanitize($input) {
    global $conn;
    return $conn->real_escape_string(trim($input));
}

/**
 * Ensure the land_holdings table exists with the fields used by the app.
 */
function ensureDatabaseSchema($conn) {
    $conn->query("CREATE TABLE IF NOT EXISTS land_holdings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        lhid VARCHAR(255),
        title VARCHAR(255),
        lot_no VARCHAR(255),
        survey_no VARCHAR(255),
        landholding VARCHAR(255),
        area_has DECIMAL(10,4),
        claimant_landowner VARCHAR(255),
        location VARCHAR(255),
        date_started VARCHAR(50),
        date_accomplished VARCHAR(50),
        accomplished TEXT,
        status VARCHAR(255),
        `request` TEXT,
        remarks TEXT,
        update_problem TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $requiredColumns = [
        'lhid' => 'VARCHAR(255)',
        'title' => 'VARCHAR(255)',
        'lot_no' => 'VARCHAR(255)',
        'survey_no' => 'VARCHAR(255)',
        'landholding' => 'VARCHAR(255)',
        'area_has' => 'DECIMAL(10,4)',
        'claimant_landowner' => 'VARCHAR(255)',
        'location' => 'VARCHAR(255)',
        'date_started' => 'VARCHAR(50)',
        'date_accomplished' => 'VARCHAR(50)',
        'accomplished' => 'TEXT',
        'status' => 'VARCHAR(255)',
        'request' => 'TEXT',
        'remarks' => 'TEXT',
        'update_problem' => 'TEXT',
        'created_at' => 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP',
        'updated_at' => 'TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'
    ];

    $result = $conn->query("SHOW COLUMNS FROM land_holdings");
    $existingColumns = [];
    while ($row = $result->fetch_assoc()) {
        $existingColumns[$row['Field']] = true;
    }

    foreach ($requiredColumns as $columnName => $columnDefinition) {
        if (!isset($existingColumns[$columnName])) {
            $conn->query("ALTER TABLE land_holdings ADD COLUMN `$columnName` $columnDefinition");
        }
    }
}

/**
 * Return JSON response
 */
function response($success, $message, $data = null) {
    $response = [
        'success' => $success,
        'error' => $message
    ];
    if ($data !== null) {
        $response['data'] = $data;
    }
    return json_encode($response);
}

// Set response header
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');
?>

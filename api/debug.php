<?php
/**
 * Debug endpoint - shows database structure and sample data
 */

header('Content-Type: application/json');
require 'config.php';

try {
    // Get table structure
    $result = $conn->query("DESCRIBE land_holdings");
    $columns = [];
    while ($row = $result->fetch_assoc()) {
        $columns[] = $row['Field'];
    }
    
    // Get sample data
    $result = $conn->query("SELECT * FROM land_holdings LIMIT 1");
    $sampleRow = $result->fetch_assoc();
    
    echo json_encode([
        'success' => true,
        'columns' => $columns,
        'sample_data' => $sampleRow,
        'column_count' => count($columns)
    ], JSON_PRETTY_PRINT);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>

<?php
/**
 * Get All Lands Endpoint
 * Returns all land records from database for synchronization
 */

header('Content-Type: application/json');
require 'config.php';

try {
    // Map database columns to app format
    // claimant_landowner -> owner
    // area_has -> area
    $result = $conn->query("SELECT 
        id,
        lhid,
        COALESCE(claimant_landowner, '') as owner,
        COALESCE(location, '') as location,
        COALESCE(area_has, 0) as area,
        COALESCE(status, '') as status,
        COALESCE(created_at, NOW()) as created_at,
        COALESCE(updated_at, NOW()) as updated_at
    FROM land_holdings 
    ORDER BY id DESC");

    if (!$result) {
        throw new Exception('Query failed: ' . $conn->error);
    }

    $lands = [];
    while ($row = $result->fetch_assoc()) {
        $lands[] = $row;
    }

    echo json_encode([
        'success' => true,
        'lands' => $lands,
        'count' => count($lands),
        'timestamp' => time() * 1000
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
    exit();
}
?>

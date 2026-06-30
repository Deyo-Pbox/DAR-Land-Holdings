<?php
header('Content-Type: application/json');
require 'db-connect.php';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $search = isset($_GET['search']) ? sanitize($_GET['search']) : '';
    $status = isset($_GET['status']) ? sanitize($_GET['status']) : '';
    $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
    $limit = 15;
    $offset = ($page - 1) * $limit;

    // Build WHERE clause
    $where = "1=1";
    
    if (!empty($search)) {
        $where .= " AND (lhid LIKE '%$search%' OR title LIKE '%$search%' OR claimant_landowner LIKE '%$search%' OR location LIKE '%$search%')";
    }
    
    if (!empty($status)) {
        $where .= " AND status = '$status'";
    }

    // Get total records
    $total_result = $conn->query("SELECT COUNT(*) as total FROM land_holdings WHERE $where");
    $total_row = $total_result->fetch_assoc();
    $total_records = $total_row['total'];
    $total_pages = ceil($total_records / $limit);

    // Get paginated records
    $sql = "SELECT * FROM land_holdings WHERE $where ORDER BY id DESC LIMIT $limit OFFSET $offset";
    $result = $conn->query($sql);

    if (!$result) {
        response(false, 'Error fetching records: ' . $conn->error);
    }

    $records = [];
    while ($row = $result->fetch_assoc()) {
        $records[] = $row;
    }

    echo json_encode([
        'success' => true,
        'data' => $records,
        'pagination' => [
            'current_page' => $page,
            'total_pages' => $total_pages,
            'total_records' => $total_records,
            'records_per_page' => $limit
        ]
    ]);
} else {
    response(false, 'Invalid request method');
}
?>

<?php
header('Content-Type: application/json');
require 'db-connect.php';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['id']) && intval($_GET['id']) > 0) {
        $id = intval($_GET['id']);
        $result = $conn->query("SELECT * FROM land_holdings WHERE id = $id LIMIT 1");

        if (!$result) {
            response(false, 'Error fetching record: ' . $conn->error);
        }

        if ($result->num_rows === 0) {
            response(false, 'Record not found');
        }

        $record = $result->fetch_assoc();
        echo json_encode([
            'success' => true,
            'data' => $record
        ]);
        exit();
    }

    $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
    $limit = 15;
    $offset = ($page - 1) * $limit;

    // Get total records
    $total_result = $conn->query("SELECT COUNT(*) as total FROM land_holdings");
    $total_row = $total_result->fetch_assoc();
    $total_records = $total_row['total'];
    $total_pages = ceil($total_records / $limit);

    // Get paginated records
    $sql = "SELECT * FROM land_holdings ORDER BY id DESC LIMIT $limit OFFSET $offset";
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

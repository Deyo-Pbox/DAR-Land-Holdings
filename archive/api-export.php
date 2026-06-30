<?php
require 'db-connect.php';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $status = isset($_GET['status']) ? sanitize($_GET['status']) : '';

    // Build WHERE clause
    $where = "1=1";
    if (!empty($status)) {
        $where .= " AND status = '$status'";
    }

    // Get all records
    $sql = "SELECT * FROM land_holdings WHERE $where ORDER BY id ASC";
    $result = $conn->query($sql);

    if (!$result) {
        die('Error fetching records: ' . $conn->error);
    }

    // Create CSV content
    $output = "LHID,TITLE,LOT NO.,SURVEY NO.,LANDHOLDING,ACCOMPLISHED,AREA (has),CLAIMANT/LANDOWNER,LOCATION,DATE STARTED,REQUEST,DATE ACCOMPLISHED,REMARKS,STATUS,UPDATE/PROBLEM\n";

    while ($row = $result->fetch_assoc()) {
        $output .= '"' . addslashes($row['lhid']) . '",';
        $output .= '"' . addslashes($row['title']) . '",';
        $output .= '"' . addslashes($row['lot_no']) . '",';
        $output .= '"' . addslashes($row['survey_no']) . '",';
        $output .= '"' . addslashes($row['landholding']) . '",';
        $output .= '"' . addslashes($row['accomplished']) . '",';
        $output .= '"' . addslashes($row['area_has']) . '",';
        $output .= '"' . addslashes($row['claimant_landowner']) . '",';
        $output .= '"' . addslashes($row['location']) . '",';
        $output .= '"' . addslashes($row['date_started']) . '",';
        $output .= '"' . addslashes($row['request']) . '",';
        $output .= '"' . addslashes($row['date_accomplished']) . '",';
        $output .= '"' . addslashes($row['remarks']) . '",';
        $output .= '"' . addslashes($row['status']) . '",';
        $output .= '"' . addslashes($row['update_problem']) . "\"\n";
    }

    // Set headers for download
    header('Content-Type: application/vnd.ms-excel');
    header('Content-Disposition: attachment; filename="land_holdings_' . date('Y-m-d') . '.csv"');
    header('Pragma: no-cache');
    header('Expires: 0');

    echo $output;
} else {
    die('Invalid request method');
}
?>

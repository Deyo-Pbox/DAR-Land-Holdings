<?php
header('Content-Type: application/json');
require 'db-connect.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id = isset($_POST['id']) ? intval($_POST['id']) : 0;

    if (empty($id)) {
        response(false, 'Record ID is required!');
    }

    // Check if record exists
    $check = $conn->query("SELECT id FROM land_holdings WHERE id = $id");
    if ($check->num_rows == 0) {
        response(false, 'Record not found!');
    }

    // Get POST data
    $lhid = isset($_POST['lhid']) ? sanitize($_POST['lhid']) : '';
    $title = isset($_POST['title']) ? sanitize($_POST['title']) : '';
    $lot_no = isset($_POST['lot_no']) ? sanitize($_POST['lot_no']) : '';
    $survey_no = isset($_POST['survey_no']) ? sanitize($_POST['survey_no']) : '';
    $landholding = isset($_POST['landholding']) ? intval($_POST['landholding']) : 0;
    $accomplished = isset($_POST['accomplished']) ? sanitize($_POST['accomplished']) : '';
    $area_has = isset($_POST['area_has']) ? floatval($_POST['area_has']) : 0;
    $claimant_landowner = isset($_POST['claimant_landowner']) ? sanitize($_POST['claimant_landowner']) : '';
    $location = isset($_POST['location']) ? sanitize($_POST['location']) : '';
    $date_started = isset($_POST['date_started']) ? sanitize($_POST['date_started']) : null;
    $request = isset($_POST['request']) ? sanitize($_POST['request']) : '';
    $date_accomplished = isset($_POST['date_accomplished']) ? sanitize($_POST['date_accomplished']) : null;
    $remarks = isset($_POST['remarks']) ? sanitize($_POST['remarks']) : '';
    $status = isset($_POST['status']) ? sanitize($_POST['status']) : '';
    $update_problem = isset($_POST['update_problem']) ? sanitize($_POST['update_problem']) : '';

    // Validation
    if (empty($title)) {
        response(false, 'Title is required!');
    }

    // Update query
    $sql = "UPDATE land_holdings SET 
            lhid = '$lhid',
            title = '$title',
            lot_no = '$lot_no',
            survey_no = '$survey_no',
            landholding = $landholding,
            accomplished = '$accomplished',
            area_has = $area_has,
            claimant_landowner = '$claimant_landowner',
            location = '$location',
            date_started = " . ($date_started ? "'$date_started'" : "NULL") . ",
            request = '$request',
            date_accomplished = " . ($date_accomplished ? "'$date_accomplished'" : "NULL") . ",
            remarks = '$remarks',
            status = '$status',
            update_problem = '$update_problem',
            updated_at = NOW()
            WHERE id = $id";

    if ($conn->query($sql) === TRUE) {
        response(true, 'Record updated successfully!');
    } else {
        response(false, 'Error updating record: ' . $conn->error);
    }
} else {
    response(false, 'Invalid request method');
}
?>

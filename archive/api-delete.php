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

    // Delete query
    $sql = "DELETE FROM land_holdings WHERE id = $id";

    if ($conn->query($sql) === TRUE) {
        response(true, 'Record deleted successfully!');
    } else {
        response(false, 'Error deleting record: ' . $conn->error);
    }
} else {
    response(false, 'Invalid request method');
}
?>

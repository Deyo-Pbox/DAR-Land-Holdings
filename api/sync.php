<?php
/**
 * Sync Endpoint
 * Receives changes from devices and updates the database
 */

header('Content-Type: application/json');
require 'config.php';

// Only accept POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed']);
    exit();
}

// Get JSON payload
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid JSON input']);
    exit();
}

$action = $input['action'] ?? null;
$data = $input['data'] ?? null;

if (!$action || !$data) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Missing action or data']);
    exit();
}

try {
    switch ($action) {
        case 'add':
            handleAdd($data);
            break;
        case 'update':
            handleUpdate($data);
            break;
        case 'delete':
            handleDelete($data);
            break;
        default:
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Unknown action: ' . $action]);
            exit();
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Server error: ' . $e->getMessage()]);
    exit();
}

/**
 * Handle add record
 */
function handleAdd($data) {
    global $conn;

    $lhid = sanitize($data['lhid'] ?? '');
    $title = sanitize($data['title'] ?? '');
    $lotNo = sanitize($data['lotNo'] ?? '');
    $surveyNo = sanitize($data['surveyNo'] ?? '');
    $landholding = sanitize($data['landholding'] ?? '');
    $accomplished = sanitize($data['accomplished'] ?? '');
    $owner = sanitize($data['owner'] ?? '');
    $location = sanitize($data['location'] ?? '');
    $area = sanitize($data['area'] ?? '');
    $dateStarted = sanitize($data['dateStarted'] ?? '');
    $request = sanitize($data['request'] ?? '');
    $dateAccomplished = sanitize($data['dateAccomplished'] ?? '');
    $remarks = sanitize($data['remarks'] ?? '');
    $status = sanitize($data['status'] ?? '');
    $updateProblem = sanitize($data['updateProblem'] ?? '');
    $timestamp = intval($data['timestamp'] ?? time() * 1000);

    if (!$owner) {
        throw new Exception('Owner name is required');
    }

    $sql = "INSERT INTO land_holdings (lhid, title, lot_no, survey_no, landholding, accomplished, claimant_landowner, location, area_has, date_started, `request`, date_accomplished, remarks, status, update_problem, created_at, updated_at) 
            VALUES ('$lhid', '$title', '$lotNo', '$surveyNo', '$landholding', '$accomplished', '$owner', '$location', '$area', NULLIF('$dateStarted', ''), '$request', NULLIF('$dateAccomplished', ''), '$remarks', '$status', '$updateProblem', FROM_UNIXTIME($timestamp/1000), FROM_UNIXTIME($timestamp/1000))";

    if (!$conn->query($sql)) {
        throw new Exception('Insert failed: ' . $conn->error);
    }

    $id = $conn->insert_id;
    echo json_encode([
        'success' => true,
        'action' => 'add',
        'result' => [
            'id' => $id,
            'lhid' => $lhid,
            'title' => $title,
            'lotNo' => $lotNo,
            'surveyNo' => $surveyNo,
            'landholding' => $landholding,
            'accomplished' => $accomplished,
            'owner' => $owner,
            'location' => $location,
            'area' => $area,
            'dateStarted' => $dateStarted,
            'request' => $request,
            'dateAccomplished' => $dateAccomplished,
            'remarks' => $remarks,
            'status' => $status,
            'updateProblem' => $updateProblem
        ]
    ]);
}

/**
 * Handle update record
 */
function handleUpdate($data) {
    global $conn;

    $id = intval($data['id'] ?? 0);
    if (!$id) {
        throw new Exception('Record ID is required');
    }

    $lhid = sanitize($data['lhid'] ?? '');
    $title = sanitize($data['title'] ?? '');
    $lotNo = sanitize($data['lotNo'] ?? '');
    $surveyNo = sanitize($data['surveyNo'] ?? '');
    $landholding = sanitize($data['landholding'] ?? '');
    $accomplished = sanitize($data['accomplished'] ?? '');
    $owner = sanitize($data['owner'] ?? '');
    $location = sanitize($data['location'] ?? '');
    $area = sanitize($data['area'] ?? '');
    $dateStarted = sanitize($data['dateStarted'] ?? '');
    $request = sanitize($data['request'] ?? '');
    $dateAccomplished = sanitize($data['dateAccomplished'] ?? '');
    $remarks = sanitize($data['remarks'] ?? '');
    $status = sanitize($data['status'] ?? '');
    $updateProblem = sanitize($data['updateProblem'] ?? '');
    $timestamp = intval($data['timestamp'] ?? time() * 1000);

    if (!$owner) {
        throw new Exception('Owner name is required');
    }

    // Check if record exists
    $checkResult = $conn->query("SELECT id FROM land_holdings WHERE id = $id LIMIT 1");
    if ($checkResult->num_rows === 0) {
        throw new Exception('Record not found');
    }

    $sql = "UPDATE land_holdings 
            SET lhid='$lhid', title='$title', lot_no='$lotNo', survey_no='$surveyNo', landholding='$landholding', accomplished='$accomplished', claimant_landowner='$owner', location='$location', area_has='$area', date_started=NULLIF('$dateStarted', ''), `request`='$request', date_accomplished=NULLIF('$dateAccomplished', ''), remarks='$remarks', status='$status', update_problem='$updateProblem', 
                updated_at=FROM_UNIXTIME($timestamp/1000)
            WHERE id = $id";

    if (!$conn->query($sql)) {
        throw new Exception('Update failed: ' . $conn->error);
    }

    echo json_encode([
        'success' => true,
        'action' => 'update',
        'result' => [
            'id' => $id,
            'lhid' => $lhid,
            'title' => $title,
            'lotNo' => $lotNo,
            'surveyNo' => $surveyNo,
            'landholding' => $landholding,
            'accomplished' => $accomplished,
            'owner' => $owner,
            'location' => $location,
            'area' => $area,
            'dateStarted' => $dateStarted,
            'request' => $request,
            'dateAccomplished' => $dateAccomplished,
            'remarks' => $remarks,
            'status' => $status,
            'updateProblem' => $updateProblem
        ]
    ]);
}

/**
 * Handle delete record
 */
function handleDelete($data) {
    global $conn;

    $id = intval($data['id'] ?? 0);
    if (!$id) {
        throw new Exception('Record ID is required');
    }

    // Check if record exists
    $checkResult = $conn->query("SELECT id FROM land_holdings WHERE id = $id LIMIT 1");
    if ($checkResult->num_rows === 0) {
        throw new Exception('Record not found');
    }

    $sql = "DELETE FROM land_holdings WHERE id = $id";

    if (!$conn->query($sql)) {
        throw new Exception('Delete failed: ' . $conn->error);
    }

    echo json_encode([
        'success' => true,
        'action' => 'delete',
        'result' => ['id' => $id]
    ]);
}
?>

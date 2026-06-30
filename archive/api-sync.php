<?php
header('Content-Type: application/json');
require 'db-connect.php';

function normalizeValue($value) {
    if ($value === null) return null;
    if (is_array($value)) return $value;
    return trim((string)$value);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['mode']) && $_GET['mode'] === 'records') {
    $result = $conn->query("SELECT * FROM land_holdings ORDER BY updated_at DESC, id DESC");
    $records = [];
    while ($row = $result->fetch_assoc()) {
        $records[] = $row;
    }
    echo json_encode(['success' => true, 'data' => $records]);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $actions = $input['actions'] ?? [];

    $results = [];

    foreach ($actions as $action) {
        $type = $action['action'] ?? '';
        $record = $action['record'] ?? [];
        $localId = $record['id'] ?? '';

        if ($type === 'create') {
            $lhid = normalizeValue($record['lhid'] ?? '');
            $title = normalizeValue($record['title'] ?? '');
            $lot_no = normalizeValue($record['lot_no'] ?? '');
            $survey_no = normalizeValue($record['survey_no'] ?? '');
            $landholding = isset($record['landholding']) ? intval($record['landholding']) : 0;
            $accomplished = normalizeValue($record['accomplished'] ?? '');
            $area_has = isset($record['area_has']) ? floatval($record['area_has']) : 0;
            $claimant_landowner = normalizeValue($record['claimant_landowner'] ?? '');
            $location = normalizeValue($record['location'] ?? '');
            $date_started = empty($record['date_started']) ? 'NULL' : "'" . $conn->real_escape_string($record['date_started']) . "'";
            $request = normalizeValue($record['request'] ?? '');
            $date_accomplished = empty($record['date_accomplished']) ? 'NULL' : "'" . $conn->real_escape_string($record['date_accomplished']) . "'";
            $remarks = normalizeValue($record['remarks'] ?? '');
            $status = normalizeValue($record['status'] ?? '');
            $update_problem = normalizeValue($record['update_problem'] ?? '');
            $sql = "INSERT INTO land_holdings (lhid, title, lot_no, survey_no, landholding, accomplished, area_has, claimant_landowner, location, date_started, request, date_accomplished, remarks, status, update_problem, created_at, updated_at)
                    VALUES ('" . $conn->real_escape_string($lhid) . "', '" . $conn->real_escape_string($title) . "', '" . $conn->real_escape_string($lot_no) . "', '" . $conn->real_escape_string($survey_no) . "', $landholding, '" . $conn->real_escape_string($accomplished) . "', $area_has, '" . $conn->real_escape_string($claimant_landowner) . "', '" . $conn->real_escape_string($location) . "', $date_started, '" . $conn->real_escape_string($request) . "', $date_accomplished, '" . $conn->real_escape_string($remarks) . "', '" . $conn->real_escape_string($status) . "', '" . $conn->real_escape_string($update_problem) . "', NOW(), NOW())";
            if ($conn->query($sql) === TRUE) {
                $results[] = ['localId' => $localId, 'serverId' => $conn->insert_id, 'status' => 'created'];
            } else {
                $results[] = ['localId' => $localId, 'status' => 'error', 'message' => $conn->error];
            }
        } elseif ($type === 'update') {
            $id = isset($record['id']) ? intval($record['id']) : 0;
            if ($id > 0) {
                $lhid = normalizeValue($record['lhid'] ?? '');
                $title = normalizeValue($record['title'] ?? '');
                $lot_no = normalizeValue($record['lot_no'] ?? '');
                $survey_no = normalizeValue($record['survey_no'] ?? '');
                $landholding = isset($record['landholding']) ? intval($record['landholding']) : 0;
                $accomplished = normalizeValue($record['accomplished'] ?? '');
                $area_has = isset($record['area_has']) ? floatval($record['area_has']) : 0;
                $claimant_landowner = normalizeValue($record['claimant_landowner'] ?? '');
                $location = normalizeValue($record['location'] ?? '');
                $date_started = empty($record['date_started']) ? 'NULL' : "'" . $conn->real_escape_string($record['date_started']) . "'";
                $request = normalizeValue($record['request'] ?? '');
                $date_accomplished = empty($record['date_accomplished']) ? 'NULL' : "'" . $conn->real_escape_string($record['date_accomplished']) . "'";
                $remarks = normalizeValue($record['remarks'] ?? '');
                $status = normalizeValue($record['status'] ?? '');
                $update_problem = normalizeValue($record['update_problem'] ?? '');
                $sql = "UPDATE land_holdings SET lhid = '" . $conn->real_escape_string($lhid) . "', title = '" . $conn->real_escape_string($title) . "', lot_no = '" . $conn->real_escape_string($lot_no) . "', survey_no = '" . $conn->real_escape_string($survey_no) . "', landholding = $landholding, accomplished = '" . $conn->real_escape_string($accomplished) . "', area_has = $area_has, claimant_landowner = '" . $conn->real_escape_string($claimant_landowner) . "', location = '" . $conn->real_escape_string($location) . "', date_started = $date_started, request = '" . $conn->real_escape_string($request) . "', date_accomplished = $date_accomplished, remarks = '" . $conn->real_escape_string($remarks) . "', status = '" . $conn->real_escape_string($status) . "', update_problem = '" . $conn->real_escape_string($update_problem) . "', updated_at = NOW() WHERE id = $id";
                if ($conn->query($sql) === TRUE) {
                    $results[] = ['localId' => $localId, 'serverId' => $id, 'status' => 'updated'];
                } else {
                    $results[] = ['localId' => $localId, 'status' => 'error', 'message' => $conn->error];
                }
            } else {
                $results[] = ['localId' => $localId, 'status' => 'error', 'message' => 'Invalid update id'];
            }
        } elseif ($type === 'delete') {
            $id = isset($record['id']) ? intval($record['id']) : 0;
            if ($id > 0) {
                $conn->query("DELETE FROM land_holdings WHERE id = $id");
                $results[] = ['localId' => $localId, 'serverId' => $id, 'status' => 'deleted'];
            } else {
                $results[] = ['localId' => $localId, 'status' => 'error', 'message' => 'Invalid delete id'];
            }
        }
    }

    echo json_encode(['success' => true, 'data' => $results]);
    exit();
}

echo json_encode(['success' => false, 'message' => 'Invalid request']);

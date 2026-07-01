<?php
/**
 * Get All Lands Endpoint
 * Returns all land records from database for synchronization
 */

header('Content-Type: application/json');
require 'config.php';

try {
    $rawInput = file_get_contents('php://input');
    $jsonInput = json_decode($rawInput, true);
    $postData = $_POST;
    if ((empty($postData) || isset($jsonInput)) && is_array($jsonInput)) {
        $postData = $jsonInput;
    }

    // Handle delete action
    if (($_GET['action'] ?? '' === 'delete' || ($postData['action'] ?? '') === 'delete') && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $id = $postData['id'] ?? null;
        if (!$id) {
            echo json_encode(['success' => false, 'message' => 'ID is required']);
            exit;
        }
        
        $stmt = $conn->prepare("DELETE FROM land_holdings WHERE id = ?");
        $stmt->bind_param("i", $id);
        $result = $stmt->execute();
        
        if ($result) {
            echo json_encode(['success' => true, 'message' => 'Record deleted']);
        } else {
            echo json_encode(['success' => false, 'message' => 'Delete failed: ' . $stmt->error]);
        }
        exit;
    }
    
    // Handle create and update via POST
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $action = $postData['action'] ?? 'create';
        
        // Sanitize inputs
        $lhid = $postData['lhid'] ?? '';
        $title = $postData['title'] ?? '';
        $lot_no = $postData['lot_no'] ?? '';
        $survey_no = $postData['survey_no'] ?? '';
        $landholding = $postData['landholding'] ?? '';
        $area_has = $postData['area_has'] ?? '';
        $claimant_landowner = $postData['claimant_landowner'] ?? '';
        $location = $postData['location'] ?? '';
        $date_started = $postData['date_started'] ?? null;
        $date_accomplished = $postData['date_accomplished'] ?? null;
        $accomplished = $postData['accomplished'] ?? '';
        $status = $postData['status'] ?? '';
        $request = $postData['request'] ?? '';
        $remarks = $postData['remarks'] ?? '';
        $update_problem = $postData['update_problem'] ?? '';
        
        if ($action === 'create') {
            $stmt = $conn->prepare("
                INSERT INTO land_holdings (
                    lhid, title, lot_no, survey_no, landholding, area_has,
                    claimant_landowner, location, date_started, date_accomplished,
                    accomplished, status, `request`, remarks, update_problem
                ) VALUES (?, ?, ?, ?, NULLIF(?, ''), NULLIF(?, ''), ?, ?, NULLIF(?, ''), NULLIF(?, ''), ?, ?, ?, ?, ?)
            ");
            
            $stmt->bind_param(
                "sssssssssssssss",
                $lhid, $title, $lot_no, $survey_no, $landholding, $area_has,
                $claimant_landowner, $location, $date_started, $date_accomplished,
                $accomplished, $status, $request, $remarks, $update_problem
            );
            
            if ($stmt->execute()) {
                echo json_encode(['success' => true, 'id' => $conn->insert_id, 'message' => 'Record created']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Create failed: ' . $stmt->error]);
            }
            exit;
        }
        
        if ($action === 'update') {
            $id = $postData['id'] ?? null;
            if (!$id) {
                echo json_encode(['success' => false, 'message' => 'ID is required']);
                exit;
            }
            
            $stmt = $conn->prepare("
                UPDATE land_holdings SET
                    lhid = ?, title = ?, lot_no = ?, survey_no = ?, landholding = NULLIF(?, ''), area_has = NULLIF(?, ''),
                    claimant_landowner = ?, location = ?, date_started = NULLIF(?, ''), date_accomplished = NULLIF(?, ''),
                    accomplished = ?, status = ?, `request` = ?, remarks = ?, update_problem = ?,
                    updated_at = NOW()
                WHERE id = ?
            ");
            
            $stmt->bind_param(
                "sssssssssssssssi",
                $lhid, $title, $lot_no, $survey_no, $landholding, $area_has,
                $claimant_landowner, $location, $date_started, $date_accomplished,
                $accomplished, $status, $request, $remarks, $update_problem, $id
            );
            
            if ($stmt->execute()) {
                echo json_encode(['success' => true, 'message' => 'Record updated']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Update failed: ' . $stmt->error]);
            }
            exit;
        }
    }
    
    // GET - Return all records (default action)
    $result = $conn->query("SELECT 
        id,
        lhid,
        COALESCE(title, '') as title,
        COALESCE(lot_no, '') as lot_no,
        COALESCE(survey_no, '') as survey_no,
        COALESCE(landholding, '') as landholding,
        COALESCE(accomplished, '') as accomplished,
        COALESCE(area_has, 0) as area_has,
        COALESCE(claimant_landowner, '') as claimant_landowner,
        COALESCE(location, '') as location,
        COALESCE(date_started, '') as date_started,
        COALESCE(`request`, '') as request,
        COALESCE(date_accomplished, '') as date_accomplished,
        COALESCE(remarks, '') as remarks,
        COALESCE(status, '') as status,
        COALESCE(update_problem, '') as update_problem,
        COALESCE(created_at, NOW()) as created_at,
        COALESCE(updated_at, NOW()) as updated_at
    FROM land_holdings 
    ORDER BY id DESC");

    if (!$result) {
        throw new Exception('Query failed: ' . $conn->error);
    }

    $data = [];
    while ($row = $result->fetch_assoc()) {
        $data[] = $row;
    }

    echo json_encode([
        'success' => true,
        'data' => $data,
        'count' => count($data),
        'timestamp' => time() * 1000
    ]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Error: ' . $e->getMessage()
    ]);
    exit();
}
?>

<?php
header('Content-Type: application/json');
require 'db-connect.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    response(false, 'Invalid request method');
}

$raw = file_get_contents('php://input');
if (!$raw) {
    response(false, 'Request body is empty.');
}

$data = json_decode($raw, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    response(false, 'Invalid JSON request payload.');
}

if (!isset($data['rows']) || !is_array($data['rows'])) {
    response(false, 'No spreadsheet rows were provided.');
}

$rows = $data['rows'];
if (count($rows) < 2) {
    response(false, 'The uploaded XLSX file must contain at least one header row and one data row.');
}

$header = array_map('trim', $rows[0]);
$expected = ['LHID','TITLE','LOT NO.','SURVEY NO.','LANDHOLDING','ACCOMPLISHED','AREA (has)','CLAIMANT/LANDOWNER','LOCATION','DATE STARTED','REQUEST','DATE ACCOMPLISHED','REMARKS','STATUS','UPDATE/PROBLEM'];
foreach ($expected as $index => $column) {
    if (!isset($header[$index]) || strtoupper(trim($header[$index])) !== strtoupper($column)) {
        response(false, 'XLSX header does not match expected format. Expected: ' . implode(', ', $expected));
    }
}

// Helpers
function normalizeDate($value) {
    $value = trim((string)$value);
    if ($value === '') return null;

    // Excel serial (may be float)
    if (is_numeric($value)) {
        $excelTimestamp = floatval($value);
        if ($excelTimestamp > 59) $excelTimestamp--; // Excel 1900 bug
        $unix = ($excelTimestamp - 25569) * 86400;
        return gmdate('Y-m-d', intval($unix));
    }

    // Try common formats
    $formats = [
        'Y-m-d', 'Y-m-d H:i:s', 'm/d/Y', 'm/d/y', 'n/j/Y', 'n/j/y', 'd-m-Y', 'd-m-y', 'm-d-Y', 'm-d-y'
    ];
    foreach ($formats as $fmt) {
        $dt = DateTime::createFromFormat($fmt, $value);
        if ($dt && $dt->format($fmt) === $value) return $dt->format('Y-m-d');
    }

    $ts = strtotime($value);
    if ($ts !== false) return date('Y-m-d', $ts);

    return null;
}

function nullOrEscape($val) {
    global $conn;
    if (!isset($val)) return null;
    $v = trim((string)$val);
    if ($v === '') return null;
    return $conn->real_escape_string($v);
}

$inserted = 0;
$updated = 0;
$failures = [];

// Fetch NOT NULL columns from DB to avoid inserting NULL into NOT NULL fields
function getNotNullColumns() {
    global $conn;
    $cols = [];
    $sql = "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'land_holdings' AND IS_NULLABLE = 'NO'";
    $res = $conn->query($sql);
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $cols[strtolower($row['COLUMN_NAME'])] = true;
        }
        $res->free();
    }
    return $cols;
}

$notNullCols = getNotNullColumns();

function colIsNotNull($name) {
    global $notNullCols;
    return isset($notNullCols[strtolower($name)]);
}

for ($i = 1; $i < count($rows); $i++) {
    $row = $rows[$i];
    if (!is_array($row) || empty(array_filter($row, fn($value) => trim((string)$value) !== ''))) {
        // allow blank rows but skip
        continue;
    }

    // Map columns to variables (empty cells -> null)
    $lhid = nullOrEscape($row[0] ?? null);
    $title = nullOrEscape($row[1] ?? null);
    $lot_no = nullOrEscape($row[2] ?? null);
    $survey_no = nullOrEscape($row[3] ?? null);
    $landholding = (isset($row[4]) && trim((string)$row[4]) !== '') ? intval($row[4]) : 'NULL';
    $accomplished = nullOrEscape($row[5] ?? null);
    $area_has = (isset($row[6]) && trim((string)$row[6]) !== '') ? floatval($row[6]) : 'NULL';
    $claimant_landowner = nullOrEscape($row[7] ?? null);
    $location = nullOrEscape($row[8] ?? null);
    $date_started = normalizeDate($row[9] ?? null);
    $request = nullOrEscape($row[10] ?? null);
    $date_accomplished = normalizeDate($row[11] ?? null);
    $remarks = nullOrEscape($row[12] ?? null);
    $status = nullOrEscape($row[13] ?? null);
    $update_problem = nullOrEscape($row[14] ?? null);

    // Require at least one identifier; if both missing still proceed but treat as NULLs (user requested carbon copy)

    // Build SQL values (use NULL for nulls)
    $v_lhid = $lhid !== null ? "'{$lhid}'" : 'NULL';
    $v_title = $title !== null ? "'{$title}'" : (colIsNotNull('title') ? "''" : 'NULL');
    $v_lot = $lot_no !== null ? "'{$lot_no}'" : (colIsNotNull('lot_no') ? "''" : 'NULL');
    $v_survey = $survey_no !== null ? "'{$survey_no}'" : (colIsNotNull('survey_no') ? "''" : 'NULL');
    $v_landholding = $landholding === 'NULL' ? 'NULL' : $landholding;
    $v_accomplished = $accomplished !== null ? "'{$accomplished}'" : (colIsNotNull('accomplished') ? "''" : 'NULL');
    $v_area = $area_has === 'NULL' ? 'NULL' : $area_has;
    $v_claimant = $claimant_landowner !== null ? "'{$claimant_landowner}'" : (colIsNotNull('claimant_landowner') ? "''" : 'NULL');
    $v_location = $location !== null ? "'{$location}'" : (colIsNotNull('location') ? "''" : 'NULL');
    $v_date_started = $date_started !== null ? "'{$date_started}'" : 'NULL';
    $v_request = $request !== null ? "'{$request}'" : (colIsNotNull('request') ? "''" : 'NULL');
    $v_date_accomplished = $date_accomplished !== null ? "'{$date_accomplished}'" : 'NULL';
    $v_remarks = $remarks !== null ? "'{$remarks}'" : (colIsNotNull('remarks') ? "''" : 'NULL');
    $v_status = $status !== null ? "'{$status}'" : (colIsNotNull('status') ? "''" : 'NULL');
    $v_update_problem = $update_problem !== null ? "'{$update_problem}'" : (colIsNotNull('update_problem') ? "''" : 'NULL');

    // Use INSERT ... ON DUPLICATE KEY UPDATE so existing rows are overwritten (carbon copy)
    $sql = "INSERT INTO land_holdings (lhid, title, lot_no, survey_no, landholding, accomplished, area_has, claimant_landowner, location, date_started, request, date_accomplished, remarks, status, update_problem, created_at, updated_at)
        VALUES ({$v_lhid}, {$v_title}, {$v_lot}, {$v_survey}, {$v_landholding}, {$v_accomplished}, {$v_area}, {$v_claimant}, {$v_location}, {$v_date_started}, {$v_request}, {$v_date_accomplished}, {$v_remarks}, {$v_status}, {$v_update_problem}, NOW(), NOW())
        ON DUPLICATE KEY UPDATE
            lhid = VALUES(lhid),
            title = VALUES(title),
            lot_no = VALUES(lot_no),
            survey_no = VALUES(survey_no),
            landholding = VALUES(landholding),
            accomplished = VALUES(accomplished),
            area_has = VALUES(area_has),
            claimant_landowner = VALUES(claimant_landowner),
            location = VALUES(location),
            date_started = VALUES(date_started),
            request = VALUES(request),
            date_accomplished = VALUES(date_accomplished),
            remarks = VALUES(remarks),
            status = VALUES(status),
            update_problem = VALUES(update_problem),
            updated_at = NOW();";

    if ($conn->query($sql) === TRUE) {
        // Determine whether it was an insert or update
        if ($conn->affected_rows > 1) {
            $updated++;
        } else {
            $inserted++;
        }
    } else {
        // Log failure but continue
        $failures[] = [
            'row' => $i + 1,
            'reason' => 'Query failed',
            'error' => $conn->error,
            'sql' => $sql,
            'data' => $row
        ];
    }
}

$resultData = [
    'inserted' => $inserted,
    'updated' => $updated,
    'failed' => count($failures),
    'failures' => $failures
];

response(true, "Import complete. $inserted inserted, $updated updated, " . count($failures) . " failed.", $resultData);

?>

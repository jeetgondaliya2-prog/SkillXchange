<?php

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');


if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed. Use POST.']);
    exit();
}
require_once 'db.php';

$input = json_decode(file_get_contents('php://input'), true);
if (!$input) {
    $input = $_POST; // fallback to form-data
}

$name       = trim($input['name']       ?? '');
$email      = trim($input['email']      ?? '');
$skill_have = trim($input['skill_have'] ?? '');
$skill_want = trim($input['skill_want'] ?? '');

if (empty($name) || empty($email) || empty($skill_have) || empty($skill_want)) {
    echo json_encode(['success' => false, 'message' => 'All fields are required.']);
    exit();
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['success' => false, 'message' => 'Invalid email address.']);
    exit();
}

$name       = htmlspecialchars($name,       ENT_QUOTES, 'UTF-8');
$email      = htmlspecialchars($email,      ENT_QUOTES, 'UTF-8');
$skill_have = htmlspecialchars($skill_have, ENT_QUOTES, 'UTF-8');
$skill_want = htmlspecialchars($skill_want, ENT_QUOTES, 'UTF-8');

$checkStmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
$checkStmt->bind_param('s', $email);
$checkStmt->execute();
$checkStmt->store_result();

if ($checkStmt->num_rows > 0) {
    $checkStmt->close();
    echo json_encode(['success' => false, 'message' => 'This email is already registered.']);
    exit();
}
$checkStmt->close();
$stmt = $conn->prepare(
    "INSERT INTO users (name, email, skill_have, skill_want) VALUES (?, ?, ?, ?)"
);
$stmt->bind_param('ssss', $name, $email, $skill_have, $skill_want);

if ($stmt->execute()) {
    $newId = $stmt->insert_id;
    $stmt->close();
    $conn->close();
    echo json_encode([
        'success' => true,
        'message' => 'User registered successfully!',
        'id'      => $newId
    ]);
} else {
    $stmt->close();
    $conn->close();
    echo json_encode(['success' => false, 'message' => 'Failed to register user. Please try again.']);
}
?>

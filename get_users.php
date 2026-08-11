<?php

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');  
header('Access-Control-Allow-Methods: GET');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed. Use GET.']);
    exit();
}

require_once 'db.php';

$search = trim($_GET['search'] ?? '');

if (!empty($search)) {
    $keyword = '%' . $conn->real_escape_string($search) . '%';
    $stmt = $conn->prepare(
        "SELECT id, name, email, skill_have, skill_want, created_at
         FROM users
         WHERE skill_have LIKE ? OR skill_want LIKE ?
         ORDER BY created_at DESC"
    );
    $stmt->bind_param('ss', $keyword, $keyword);
} else {
    $stmt = $conn->prepare(
        "SELECT id, name, email, skill_have, skill_want, created_at
         FROM users
         ORDER BY created_at DESC"
    );
}

$stmt->execute();
$result = $stmt->get_result();

$users = [];
while ($row = $result->fetch_assoc()) {
    $users[] = [
        'id'         => (int) $row['id'],
        'name'       => $row['name'],
        'email'      => $row['email'],
        'skill_have' => $row['skill_have'],
        'skill_want' => $row['skill_want'],
        'created_at' => $row['created_at']
    ];
}

$stmt->close();
$conn->close();

echo json_encode([
    'success' => true,
    'count'   => count($users),
    'users'   => $users
]);
?>

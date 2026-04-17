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


$userId = intval($_GET['user_id'] ?? 0);

if ($userId <= 0) {
    echo json_encode(['success' => false, 'message' => 'Invalid or missing user_id parameter.']);
    exit();
}
$targetStmt = $conn->prepare(
    "SELECT id, name, email, skill_have, skill_want FROM users WHERE id = ?"
);
$targetStmt->bind_param('i', $userId);
$targetStmt->execute();
$targetResult = $targetStmt->get_result();

if ($targetResult->num_rows === 0) {
    $targetStmt->close();
    echo json_encode(['success' => false, 'message' => 'User not found.']);
    exit();
}

$targetUser = $targetResult->fetch_assoc();
$targetStmt->close();

$skillHave = $targetUser['skill_have'];
$skillWant = $targetUser['skill_want'];
$sameStmt = $conn->prepare(
    "SELECT id, name, email, skill_have, skill_want
     FROM users
     WHERE skill_have LIKE ? AND id != ?
     ORDER BY name ASC"
);
$sameKeyword = '%' . $skillHave . '%';
$sameStmt->bind_param('si', $sameKeyword, $userId);
$sameStmt->execute();
$sameResult = $sameStmt->get_result();

$sameSkillMatches = [];
while ($row = $sameResult->fetch_assoc()) {
    $sameSkillMatches[] = [
        'id'         => (int) $row['id'],
        'name'       => $row['name'],
        'email'      => $row['email'],
        'skill_have' => $row['skill_have'],
        'skill_want' => $row['skill_want'],
        'match_type' => 'same_skill'
    ];
}
$sameStmt->close();

$compStmt = $conn->prepare(
    "SELECT id, name, email, skill_have, skill_want
     FROM users
     WHERE id != ?
       AND (
           skill_have LIKE ?    -- they have what I want
           OR skill_want LIKE ? -- they want what I have
       )
     ORDER BY name ASC"
);
$wantKeyword = '%' . $skillWant . '%';
$haveKeyword = '%' . $skillHave . '%';
$compStmt->bind_param('iss', $userId, $wantKeyword, $haveKeyword);
$compStmt->execute();
$compResult = $compStmt->get_result();

$complementaryMatches = [];
while ($row = $compResult->fetch_assoc()) {

    $reasons = [];
    if (stripos($row['skill_have'], $skillWant) !== false) {
        $reasons[] = "has '{$skillWant}' (what you want to learn)";
    }
    if (stripos($row['skill_want'], $skillHave) !== false) {
        $reasons[] = "wants to learn '{$skillHave}' (what you can teach)";
    }

    $complementaryMatches[] = [
        'id'         => (int) $row['id'],
        'name'       => $row['name'],
        'email'      => $row['email'],
        'skill_have' => $row['skill_have'],
        'skill_want' => $row['skill_want'],
        'match_type' => 'complementary',
        'reason'     => implode(' & ', $reasons)
    ];
}
$compStmt->close();
$conn->close();

echo json_encode([
    'success'               => true,
    'target_user'           => $targetUser,
    'same_skill_matches'    => $sameSkillMatches,
    'complementary_matches' => $complementaryMatches
]);
?>


<?php
require 'db.php';

$data = json_decode(file_get_contents('php://input'), true);

$status = $data['status'] ?? '';
$id = (int)($data['id'] ?? 0);

if (!in_array($status, ['Pending', 'Dispatched', 'Delivered'], true)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid status']);
    exit;
}

$stmt = $pdo->prepare(
    "UPDATE orders SET status = ? WHERE id = ?"
);

$stmt->execute([$status, $id]);

echo json_encode(['ok' => true]);

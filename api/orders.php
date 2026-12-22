
<?php
require 'db.php';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {

    $orders = $pdo->query(
        "SELECT id, customer_name, phone, address,
         delivery_date, total, status
         FROM orders ORDER BY id DESC"
    )->fetchAll();

    $items = $pdo->query(
        "SELECT order_id, plant_name, price, quantity
         FROM order_items"
    )->fetchAll();

    $byOrder = [];

    foreach ($items as $it) {
        $byOrder[$it['order_id']][] = [
            'name' => $it['plant_name'],
            'price' => (float)$it['price'],
            'quantity' => (int)$it['quantity']
        ];
    }

    $result = array_map(function ($o) use ($byOrder) {
        return [
            'id' => (int)$o['id'],
            'customer' => $o['customer_name'],
            'phone' => $o['phone'],
            'address' => $o['address'],
            'delivery_date' => $o['delivery_date'],
            'total' => (float)$o['total'],
            'status' => $o['status'],
            'items' => $byOrder[$o['id']] ?? []
        ];
    }, $orders);

    echo json_encode($result);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

$name = trim($data['customer_name'] ?? '');
$phone = trim($data['phone'] ?? '');
$address = trim($data['address'] ?? '');
$date = $data['delivery_date'] ?? '';
$items = $data['items'] ?? [];

if (
    $name === '' ||
    !preg_match('/^[0-9]{10}$/', $phone) ||
    $address === '' ||
    $date === '' ||
    empty($items)
) {
    http_response_code(400);
    echo json_encode(['error' => 'Please fill in all details correctly.']);
    exit;
}

try {
    $pdo->beginTransaction();

    $total = 0;
    $lines = [];

    foreach ($items as $item) {
        $plantId = (int)($item['plant_id'] ?? 0);
        $qty = (int)($item['quantity'] ?? 0);

        if ($qty < 1) {
            throw new Exception('Invalid quantity.');
        }

        $stmt = $pdo->prepare(
            "SELECT name, price, stock FROM plants
             WHERE id = ? FOR UPDATE"
        );

        $stmt->execute([$plantId]);
        $plant = $stmt->fetch();

        if (!$plant) {
            throw new Exception('Plant not found.');
        }

        if ((int)$plant['stock'] < $qty) {
            throw new Exception(
                $plant['name'] . ' has only ' .
                $plant['stock'] . ' left in stock.'
            );
        }

        $total += $plant['price'] * $qty;

        $lines[] = [
            $plantId,
            $plant['name'],
            $plant['price'],
            $qty
        ];
    }

    $stmt = $pdo->prepare(
        "INSERT INTO orders
         (customer_name, phone, address, delivery_date, total)
         VALUES (?, ?, ?, ?, ?)"
    );

    $stmt->execute([$name, $phone, $address, $date, $total]);

    $orderId = $pdo->lastInsertId();

    $itemStmt = $pdo->prepare(
        "INSERT INTO order_items
         (order_id, plant_id, plant_name, price, quantity)
         VALUES (?, ?, ?, ?, ?)"
    );

    $stockStmt = $pdo->prepare(
        "UPDATE plants SET stock = stock - ? WHERE id = ?"
    );

    foreach ($lines as $l) {
        $itemStmt->execute([
            $orderId, $l[0], $l[1], $l[2], $l[3]
        ]);

        $stockStmt->execute([$l[3], $l[0]]);
    }

    $pdo->commit();

    echo json_encode(['order_id' => (int)$orderId]);

} catch (Exception $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    http_response_code(400);
    echo json_encode(['error' => $e->getMessage()]);
}

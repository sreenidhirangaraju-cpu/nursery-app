
<?php
require 'db.php';

$rows = $pdo->query(
    "SELECT id, name, price, stock FROM plants ORDER BY name"
)->fetchAll();

$plants = array_map(function ($p) {
    return [
        'id' => (int)$p['id'],
        'name' => $p['name'],
        'price' => (float)$p['price'],
        'stock' => (int)$p['stock']
    ];
}, $rows);

echo json_encode($plants);

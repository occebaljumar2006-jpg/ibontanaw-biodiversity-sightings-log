
<?php

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

$data = json_in();
$providedToken = $data['token'] ?? '';

$expectedHash = '213c7c4613acd1d28f740da44557e3e6596f05ae43fd2f181a541d268acbf010';

if (
    !is_string($providedToken) ||
    !hash_equals($expectedHash, hash('sha256', $providedToken))
) {
    json_out(['error' => 'Unauthorized'], 401);
}

if (!unlink(__FILE__)) {
    json_out(['error' => 'Could not disable repair endpoint'], 500);
}

try {
    $pdo = db();
    $pdo->beginTransaction();

    $accounts = [
        [
            'name' => 'Jumar Ebal',
            'role' => 'volunteer',
            'email' => 'volunteer@123.com',
            'password' => 'Volunteer123!'
        ],
        [
            'name' => 'Maria Olaibar',
            'role' => 'biologist',
            'email' => 'biologist@123.com',
            'password' => 'Biologist123!'
        ]
    ];

    $find = $pdo->prepare(
        'SELECT user_id FROM users WHERE full_name = ? AND role = ?'
    );

    $update = $pdo->prepare(
        'UPDATE users
         SET email = ?, password_hash = ?
         WHERE user_id = ? AND full_name = ? AND role = ?'
    );

    foreach ($accounts as $account) {
        $find->execute([$account['name'], $account['role']]);
        $matches = $find->fetchAll();

        if (count($matches) !== 1) {
            throw new RuntimeException('Account match failed');
        }

        $passwordHash = password_hash(
            $account['password'],
            PASSWORD_DEFAULT
        );

        if ($passwordHash === false) {
            throw new RuntimeException('Password hashing failed');
        }

        $update->execute([
            $account['email'],
            $passwordHash,
            $matches[0]['user_id'],
            $account['name'],
            $account['role']
        ]);

        if ($update->rowCount() !== 1) {
            throw new RuntimeException('Account update failed');
        }
    }

    $pdo->commit();

    json_out([
        'success' => true,
        'message' => 'Both demo accounts were updated.'
    ]);

} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Demo account repair failed: ' . $e->getMessage());

    json_out([
        'error' => 'Repair failed. No partial changes were saved.'
    ], 500);
}

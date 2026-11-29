
<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/_auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

$data = json_in();

$email = trim($data['email'] ?? '');
$password = $data['password'] ?? '';

if ($email === '' || $password === '') {
    json_out(['error' => 'Email and password are required'], 422);
}

$stmt = db()->prepare(
    "SELECT user_id, full_name, email, password_hash, role
     FROM users
     WHERE email = ?"
);

$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    json_out(['error' => 'Invalid email or password'], 401);
}

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

unset($user['password_hash']);
$_SESSION['user'] = $user;

json_out([
    'message' => 'Login successful',
    'user' => $user
]);

<?php

require_once __DIR__ . '/db.php';

function current_user(): ?array {
    if (session_status() === PHP_SESSION_NONE) {
        session_start();
    }

    return $_SESSION['user'] ?? null;
}

function require_login(): array {
    $user = current_user();

    if (!$user) {
        json_out(['error' => 'Authentication required'], 401);
    }

    return $user;
}

function require_role(string $role): array {
    $user = require_login();

    if (($user['role'] ?? '') !== $role) {
        json_out(['error' => 'You do not have permission'], 403);
    }

    return $user;
}
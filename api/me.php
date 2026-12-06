
<?php

require_once __DIR__ . '/_auth.php';

$user = current_user();

if (!$user) {
    json_out(['user' => null], 200);
}

json_out(['user' => $user]);

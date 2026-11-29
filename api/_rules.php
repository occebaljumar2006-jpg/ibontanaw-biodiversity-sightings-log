
<?php

require_once __DIR__ . '/_auth.php';

// Only biologists can manage the species list.
function require_biologist(): array {
    return require_role('biologist');
}

// Only biologists can manage site information.
function require_site_manager(): array {
    return require_role('biologist');
}

// Volunteers can manage only their own pending sightings.
function require_own_pending_sighting(int $sighting_id, array $user): array {
    $stmt = db()->prepare(
        "SELECT * FROM sightings
         WHERE sighting_id = ?
         AND observer_id = ?
         AND verification_status = 'pending'"
    );

    $stmt->execute([$sighting_id, $user['user_id']]);
    $sighting = $stmt->fetch();

    if (!$sighting) {
        json_out(['error' => 'Sight­ing not found or cannot be modified'], 403);
    }

    return $sighting;
}

// Only biologists can verify or reject sightings.
function validate_verification_status(string $status): void {
    if (!in_array($status, ['verified', 'rejected'], true)) {
        json_out(['error' => 'Invalid verification status'], 422);
    }
}

// Sightings must have a count greater than zero.
function validate_sighting_count(int $count): void {
    if ($count <= 0) {
        json_out(['error' => 'Sight­ing count must be greater than zero'], 422);
    }
}

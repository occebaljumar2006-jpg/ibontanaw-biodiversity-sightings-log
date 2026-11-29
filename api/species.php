
<?php

require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // GET: View all species or one species.
    case 'GET':
        require_login();

        $id = (int)($_GET['id'] ?? 0);

        if ($id > 0) {
            $stmt = db()->prepare(
                "SELECT * FROM species WHERE species_id = ?"
            );
            $stmt->execute([$id]);
            $species = $stmt->fetch();

            if (!$species) {
                json_out(['error' => 'Species not found'], 404);
            }

            json_out($species);
        }

        $stmt = db()->query(
            "SELECT * FROM species ORDER BY species_id DESC"
        );

        json_out($stmt->fetchAll());


    // POST: Add a new species. Biologist only.
    case 'POST':
        require_biologist();

        $data = json_in();

        $common = trim($data['common_name'] ?? '');
        $scientific = trim($data['scientific_name'] ?? '');
        $description = trim($data['description'] ?? '');

        if ($common === '' || $scientific === '') {
            json_out(['error' => 'Common name and scientific name are required'], 422);
        }

        try {
            $stmt = db()->prepare(
                "INSERT INTO species (common_name, scientific_name, description)
                 VALUES (?, ?, ?)"
            );

            $stmt->execute([$common, $scientific, $description]);

            json_out([
                'message' => 'Species added successfully',
                'species_id' => (int)db()->lastInsertId()
            ], 201);

        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                json_out(['error' => 'Scientific name already exists'], 409);
            }
            throw $e;
        }


    // PUT: Update an existing species. Biologist only.
    case 'PUT':
        require_biologist();

        $id = (int)($_GET['id'] ?? 0);
        $data = json_in();

        $common = trim($data['common_name'] ?? '');
        $scientific = trim($data['scientific_name'] ?? '');
        $description = trim($data['description'] ?? '');

        if ($id <= 0) {
            json_out(['error' => 'Valid species ID is required'], 422);
        }

        if ($common === '' || $scientific === '') {
            json_out(['error' => 'Common name and scientific name are required'], 422);
        }

        try {
            $stmt = db()->prepare(
                "UPDATE species
                 SET common_name = ?, scientific_name = ?, description = ?
                 WHERE species_id = ?"
            );

            $stmt->execute([$common, $scientific, $description, $id]);

            if ($stmt->rowCount() === 0) {
                $check = db()->prepare(
                    "SELECT species_id FROM species WHERE species_id = ?"
                );
                $check->execute([$id]);

                if (!$check->fetch()) {
                    json_out(['error' => 'Species not found'], 404);
                }
            }

            json_out(['message' => 'Species updated successfully']);

        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                json_out(['error' => 'Scientific name already exists'], 409);
            }
            throw $e;
        }


    // DELETE: Remove a species. Biologist only.
    case 'DELETE':
        require_biologist();

        $id = (int)($_GET['id'] ?? 0);

        if ($id <= 0) {
            json_out(['error' => 'Valid species ID is required'], 422);
        }

        try {
            $stmt = db()->prepare(
                "DELETE FROM species WHERE species_id = ?"
            );
            $stmt->execute([$id]);

            if ($stmt->rowCount() === 0) {
                json_out(['error' => 'Species not found'], 404);
            }

            json_out(['message' => 'Species deleted successfully']);

        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                json_out(['error' => 'Cannot delete species because it is used by existing sightings'], 409);
            }
            throw $e;
        }


    default:
        json_out(['error' => 'Method not allowed'], 405);
}


<?php

require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // GET: View all sites or one site
    case 'GET':
        require_login();

        $id = (int)($_GET['id'] ?? 0);

        if ($id > 0) {
            $stmt = db()->prepare(
                "SELECT * FROM sites WHERE site_id = ?"
            );
            $stmt->execute([$id]);
            $site = $stmt->fetch();

            if (!$site) {
                json_out(['error' => 'Site not found'], 404);
            }

            json_out($site);
        }

        $stmt = db()->query(
            "SELECT * FROM sites ORDER BY site_id DESC"
        );

        json_out($stmt->fetchAll());


    // POST: Add a new site
    case 'POST':
        require_site_manager();

        $data = json_in();

        $site_name = trim($data['site_name'] ?? '');
        $location = trim($data['location'] ?? '');
        $description = trim($data['description'] ?? '');

        if ($site_name === '' || $location === '') {
            json_out([
                'error' => 'Site name and location are required'
            ], 422);
        }

        $stmt = db()->prepare(
            "INSERT INTO sites (site_name, location, description)
             VALUES (?, ?, ?)"
        );

        $stmt->execute([
            $site_name,
            $location,
            $description
        ]);

        json_out([
            'message' => 'Site added successfully',
            'site_id' => (int)db()->lastInsertId()
        ], 201);


    // PUT: Update an existing site
    case 'PUT':
        require_site_manager();

        $id = (int)($_GET['id'] ?? 0);

        if ($id <= 0) {
            json_out(['error' => 'Valid site ID is required'], 422);
        }

        $data = json_in();

        $site_name = trim($data['site_name'] ?? '');
        $location = trim($data['location'] ?? '');
        $description = trim($data['description'] ?? '');

        if ($site_name === '' || $location === '') {
            json_out([
                'error' => 'Site name and location are required'
            ], 422);
        }

        $stmt = db()->prepare(
            "UPDATE sites
             SET site_name = ?, location = ?, description = ?
             WHERE site_id = ?"
        );

        $stmt->execute([
            $site_name,
            $location,
            $description,
            $id
        ]);

        if ($stmt->rowCount() === 0) {
            $check = db()->prepare(
                "SELECT site_id FROM sites WHERE site_id = ?"
            );
            $check->execute([$id]);

            if (!$check->fetch()) {
                json_out(['error' => 'Site not found'], 404);
            }
        }

        json_out(['message' => 'Site updated successfully']);


    // DELETE: Delete a site
    case 'DELETE':
        require_site_manager();

        $id = (int)($_GET['id'] ?? 0);

        if ($id <= 0) {
            json_out(['error' => 'Valid site ID is required'], 422);
        }

        try {
            $stmt = db()->prepare(
                "DELETE FROM sites WHERE site_id = ?"
            );

            $stmt->execute([$id]);

            if ($stmt->rowCount() === 0) {
                json_out(['error' => 'Site not found'], 404);
            }

            json_out(['message' => 'Site deleted successfully']);

        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'Cannot delete site because it is used by existing sightings'
                ], 409);
            }

            throw $e;
        }


    default:
        json_out(['error' => 'Method not allowed'], 405);
}

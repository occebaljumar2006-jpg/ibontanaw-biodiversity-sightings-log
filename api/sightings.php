
<?php

require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // GET: View sightings
    case 'GET':
        $user = require_login();

                // Show verified species count per site
        if (($_GET['summary'] ?? '') === 'site') {

            $stmt = db()->query("
                SELECT
                    st.site_id,
                    st.site_name,
                    st.location,
                    COUNT(DISTINCT s.species_id) AS verified_species_count
                FROM sites st
                LEFT JOIN sightings s
                    ON st.site_id = s.site_id
                    AND s.verification_status = 'verified'
                GROUP BY st.site_id, st.site_name, st.location
                ORDER BY st.site_name
            ");

            json_out([
                'message' => 'Verified species count per site',
                'data' => $stmt->fetchAll()
            ]);
        }

        $page = max(1, (int)($_GET['page'] ?? 1));
        $per_page = min(100, max(1, (int)($_GET['per_page'] ?? 20)));
        $offset = ($page - 1) * $per_page;

        $where = [];
        $params = [];

        // Volunteers can only see their own sightings.
        if ($user['role'] === 'volunteer') {
            $where[] = 's.observer_id = ?';
            $params[] = $user['user_id'];
        }

        if (!empty($_GET['site_id'])) {
            $where[] = 's.site_id = ?';
            $params[] = (int)$_GET['site_id'];
        }

        if (!empty($_GET['species_id'])) {
            $where[] = 's.species_id = ?';
            $params[] = (int)$_GET['species_id'];
        }

        if (!empty($_GET['verification_status'])) {
            $where[] = 's.verification_status = ?';
            $params[] = $_GET['verification_status'];
        }

        $search = trim($_GET['search'] ?? '');

        if ($search !== '') {
            $where[] = '(sp.common_name LIKE ? OR st.site_name LIKE ?)';
            $params[] = "%$search%";
            $params[] = "%$search%";
        }

        $where_sql = $where
            ? 'WHERE ' . implode(' AND ', $where)
            : '';

        $sql = "
            SELECT
                s.*,
                sp.common_name,
                sp.scientific_name,
                st.site_name,
                u.full_name AS observer_name
            FROM sightings s
            JOIN species sp ON s.species_id = sp.species_id
            JOIN sites st ON s.site_id = st.site_id
            JOIN users u ON s.observer_id = u.user_id
            $where_sql
            ORDER BY s.sighting_id DESC
            LIMIT ? OFFSET ?
        ";

        $stmt = db()->prepare($sql);

        foreach ($params as $i => $value) {
            $stmt->bindValue($i + 1, $value);
        }

        $stmt->bindValue(count($params) + 1, $per_page, PDO::PARAM_INT);
        $stmt->bindValue(count($params) + 2, $offset, PDO::PARAM_INT);

        $stmt->execute();
        $sightings = $stmt->fetchAll();

        $count_stmt = db()->prepare("
            SELECT COUNT(*)
            FROM sightings s
            JOIN species sp ON s.species_id = sp.species_id
            JOIN sites st ON s.site_id = st.site_id
            $where_sql
        ");

        $count_stmt->execute($params);
        $total = (int)$count_stmt->fetchColumn();

        json_out([
            'data' => $sightings,
            'pagination' => [
                'page' => $page,
                'per_page' => $per_page,
                'total' => $total,
                'total_pages' => (int)ceil($total / $per_page)
            ]
        ]);


    // POST: Volunteer submits a sighting
    case 'POST':
        $user = require_role('volunteer');

        $data = json_in();

        $species_id = (int)($data['species_id'] ?? 0);
        $site_id = (int)($data['site_id'] ?? 0);
        $count = (int)($data['count'] ?? 0);
        $sighting_date = trim($data['sighting_date'] ?? '');
        $photo = trim($data['photo'] ?? '');

        if ($species_id <= 0 || $site_id <= 0 || $sighting_date === '') {
            json_out([
                'error' => 'Species, site, and sighting date are required'
            ], 422);
        }

        validate_sighting_count($count);

        $date = DateTime::createFromFormat('!Y-m-d', $sighting_date);

        if (!$date || $date->format('Y-m-d') !== $sighting_date) {
            json_out(['error' => 'Invalid sighting date'], 422);
        }

        try {
            $stmt = db()->prepare("
                INSERT INTO sightings
                    (observer_id, species_id, site_id, `count`,
                     sighting_date, photo, verification_status)
                VALUES (?, ?, ?, ?, ?, ?, 'pending')
            ");

            $stmt->execute([
                $user['user_id'],
                $species_id,
                $site_id,
                $count,
                $sighting_date,
                $photo !== '' ? $photo : null
            ]);

            json_out([
                'message' => 'Sighting submitted successfully',
                'sighting_id' => (int)db()->lastInsertId()
            ], 201);

        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'Invalid species or site'
                ], 422);
            }

            throw $e;
        }


    // PUT: Volunteer edits own pending sighting;
    // Biologist verifies or rejects a sighting.
    case 'PUT':
        $user = require_login();

        $id = (int)($_GET['id'] ?? 0);

        if ($id <= 0) {
            json_out(['error' => 'Valid sighting ID is required'], 422);
        }

        $data = json_in();

        if ($user['role'] === 'biologist') {

            $status = trim($data['verification_status'] ?? '');

            validate_verification_status($status);

            $stmt = db()->prepare("
                UPDATE sightings
                SET verification_status = ?,
                    verified_by = ?,
                    verified_at = NOW()
                WHERE sighting_id = ?
            ");

            $stmt->execute([
                $status,
                $user['user_id'],
                $id
            ]);

            if ($stmt->rowCount() === 0) {
                $check = db()->prepare(
                    "SELECT sighting_id FROM sightings WHERE sighting_id = ?"
                );
                $check->execute([$id]);

                if (!$check->fetch()) {
                    json_out(['error' => 'Sighting not found'], 404);
                }
            }

            json_out([
                'message' => 'Sighting ' . $status . ' successfully'
            ]);

        } elseif ($user['role'] === 'volunteer') {

            require_own_pending_sighting($id, $user);

            $species_id = (int)($data['species_id'] ?? 0);
            $site_id = (int)($data['site_id'] ?? 0);
            $count = (int)($data['count'] ?? 0);
            $sighting_date = trim($data['sighting_date'] ?? '');
            $photo = trim($data['photo'] ?? '');

            if ($species_id <= 0 || $site_id <= 0 || $sighting_date === '') {
                json_out([
                    'error' => 'Species, site, and sighting date are required'
                ], 422);
            }

            validate_sighting_count($count);

            $date = DateTime::createFromFormat('!Y-m-d', $sighting_date);

            if (!$date || $date->format('Y-m-d') !== $sighting_date) {
                json_out(['error' => 'Invalid sighting date'], 422);
            }

            try {
                $stmt = db()->prepare("
                    UPDATE sightings
                    SET species_id = ?,
                        site_id = ?,
                        `count` = ?,
                        sighting_date = ?,
                        photo = ?
                    WHERE sighting_id = ?
                      AND observer_id = ?
                      AND verification_status = 'pending'
                ");

                $stmt->execute([
                    $species_id,
                    $site_id,
                    $count,
                    $sighting_date,
                    $photo !== '' ? $photo : null,
                    $id,
                    $user['user_id']
                ]);

                json_out([
                    'message' => 'Sighting updated successfully'
                ]);

            } catch (PDOException $e) {
                if ($e->getCode() === '23000') {
                    json_out([
                        'error' => 'Invalid species or site'
                    ], 422);
                }

                throw $e;
            }

        } else {
            json_out(['error' => 'You do not have permission'], 403);
        }


    // DELETE: Volunteer deletes own pending sighting
    case 'DELETE':
        $user = require_role('volunteer');

        $id = (int)($_GET['id'] ?? 0);

        if ($id <= 0) {
            json_out(['error' => 'Valid sighting ID is required'], 422);
        }

        require_own_pending_sighting($id, $user);

        $stmt = db()->prepare("
            DELETE FROM sightings
            WHERE sighting_id = ?
              AND observer_id = ?
              AND verification_status = 'pending'
        ");

        $stmt->execute([
            $id,
            $user['user_id']
        ]);

        json_out(['message' => 'Sighting deleted successfully']);


    default:
        json_out(['error' => 'Method not allowed'], 405);
}

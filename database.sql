
-- =========================================
-- IBONTANAW: BIODIVERSITY SIGHTINGS LOG
-- ACTIVITY #3 - DATABASE
-- =========================================

-- Remove existing tables before recreating them.
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS sightings;
DROP TABLE IF EXISTS sites;
DROP TABLE IF EXISTS species;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;


-- =========================================
-- 1. USERS TABLE
-- Stores Volunteer Observer and Biologist accounts
-- =========================================

CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('volunteer', 'biologist') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- =========================================
-- 2. SPECIES TABLE
-- Stores bird species information
-- =========================================

CREATE TABLE species (
    species_id INT AUTO_INCREMENT PRIMARY KEY,
    common_name VARCHAR(100) NOT NULL,
    scientific_name VARCHAR(150) NOT NULL UNIQUE,
    description TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- =========================================
-- 3. SITES TABLE
-- Stores bird observation locations
-- =========================================

CREATE TABLE sites (
    site_id INT AUTO_INCREMENT PRIMARY KEY,
    site_name VARCHAR(100) NOT NULL,
    location VARCHAR(255) NOT NULL,
    description TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- =========================================
-- 4. SIGHTINGS TABLE
-- Stores bird sightings submitted by volunteers
-- =========================================

CREATE TABLE sightings (
    sighting_id INT AUTO_INCREMENT PRIMARY KEY,
    observer_id INT NOT NULL,
    species_id INT NOT NULL,
    site_id INT NOT NULL,
    count INT NOT NULL,
    sighting_date DATE NOT NULL,
    photo VARCHAR(255) DEFAULT NULL,

    verification_status ENUM(
        'pending',
        'verified',
        'rejected'
    ) NOT NULL DEFAULT 'pending',

    verified_by INT DEFAULT NULL,
    verified_at DATETIME DEFAULT NULL,

    CONSTRAINT chk_sighting_count CHECK (count > 0),

    FOREIGN KEY (observer_id)
        REFERENCES users(user_id),

    FOREIGN KEY (species_id)
        REFERENCES species(species_id),

    FOREIGN KEY (site_id)
        REFERENCES sites(site_id),

    FOREIGN KEY (verified_by)
        REFERENCES users(user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =========================================
-- SAMPLE USERS
-- =========================================

INSERT INTO users (full_name, email, password_hash, role) VALUES
('Jumar Ebal', 'volunteer@example.com', 'sample_hash_volunteer', 'volunteer'),
('Maria Olaibar', 'biologist@example.com', 'sample_hash_biologist', 'biologist');

INSERT INTO species (common_name, scientific_name, description) VALUES
('Philippine Eagle', 'Pithecophaga jefferyi', 'A large bird of prey endemic to the Philippines.'),
('Collared Kingfisher', 'Todiramphus chloris', 'A kingfisher commonly found near coastal areas.'),
('Philippine Bulbul', 'Hypsipetes philippinus', 'A bird species found in the Philippines.');

-- =========================================
-- SAMPLE OBSERVATION SITES
-- =========================================

INSERT INTO sites (site_name, location, description) VALUES
('Mangrove Forest', 'Bagong Tanaw', 'A coastal mangrove area where birds can be observed.'),
('Forest Park', 'Bagong Tanaw', 'A forest area for bird watching and biodiversity monitoring.'),
('Wetland Area', 'Bagong Tanaw', 'A wetland location where water birds can be observed.');

-- =========================================
-- SAMPLE BIRD SIGHTINGS
-- =========================================

INSERT INTO sightings
(observer_id, species_id, site_id, count, sighting_date, photo, verification_status, verified_by, verified_at)
VALUES

-- PASS: A verified sighting with a positive bird count
(1, 1, 1, 3, '2026-11-20', 'philippine-eagle.jpg', 'verified', 2, '2026-11-21 09:00:00'),

-- PASS: A pending sighting with a positive bird count
(1, 2, 2, 5, '2026-11-22', 'kingfisher.jpg', 'pending', NULL, NULL),

-- PASS: A rejected sighting
(1, 3, 3, 2, '2026-11-23', 'philippine-bulbul.jpg', 'rejected', 2, '2026-11-24 10:00:00');

-- FAIL TEST: Zero birds should not be allowed.
-- INSERT INTO sightings
-- (observer_id, species_id, site_id, count, sighting_date, photo, verification_status)
-- VALUES (1, 1, 1, 0, '2026-11-25', 'invalid-sighting.jpg', 'pending');





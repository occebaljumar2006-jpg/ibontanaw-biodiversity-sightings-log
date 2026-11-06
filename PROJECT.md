# IbonTanaw: Biodiversity Sightings Log

**Developer:** Jumar Ebal (BSIT-3C) · **Users:** Volunteer observer, Biologist  
**Final pull request deadline:** Friday, December 4

---

## Problem statement

Volunteer bird watchers in Bagong Tanaw's mangroves and forest park record sightings in notebooks, so the municipal
environment office has no reliable count of species per site.

## General objective

To develop a sightings log that the environment office can trust.

## Core modules (deliver all of them)

- Login for each role (Volunteer observer, Biologist), with pages and API checks per role
- Species: full CRUD
- Sites: full CRUD
- Sightings (count, date, photo): full CRUD
- Key feature: species count per site counting only sightings verified by a biologist, and a list of sightings waiting for verification
- Search or filter on the main list, with pagination once records pass 20

**Main CRUD resources (minimum):** Species, Sites, Sightings  
**Key feature beyond CRUD:** Species count per site counting only sightings verified by a biologist, and a list of sightings waiting for verification

## Who can do what

Observers log and edit only their own sightings before verification. Biologists manage the species list and verify or
reject sightings.

---

## Requirements for every IT304 system

| Area | Requirement |
| --- | --- |
| Stack | React (Vite) frontend + PHP API in `api/` + MySQL in `database.sql`, on the IT304 template |
| Login and roles | Login with hashed passwords; every PHP endpoint checks the user's role on the server |
| CRUD | Full create, read, update, delete on at least 3 resources |
| Key feature | The feature above works and is enforced in PHP, not only in React |
| Security | Prepared statements only (`?` placeholders), no passwords in the code |
| Data | `database.sql` creates all tables and sample data, and can be imported twice. Your live site is public: sample data only |
| Design | Works on a phone and a laptop |
| Workflow | Work on `dev`; every release goes through a pull request to `main` |

## How to build it: **P**roblems **R**equire **D**ata, **A**PIs, **F**rontends, **T**ests

| Step | Do this | By |
| --- | --- | --- |
| 1. Problem | List the pain points above and what your system must guarantee | Nov 11 |
| 2. Requirements | Write your roles, resources and rules (who can do what) in your README | Nov 11 |
| 3. Database | `database.sql`: one table per resource, foreign keys, sample data | Nov 18 |
| 4. API | `api/*.php`: login, roles, CRUD, the key feature | Nov 25 |
| 5. Frontend | React pages, one per task, phone-friendly | Nov 25 |
| 6. Test and deploy | Try to break each rule, build, push to `dev`, open a pull request | Dec 4 |

## How you'll be graded (100 points)

Graded on your **live site**, released from `main`, against this file. Full rubric: ask your instructor for the IT304 Final Project Rubric.

| Criterion | Points |
| --- | --- |
| Core modules: every module above works | 25 |
| Key feature: works and is enforced in PHP | 20 |
| Login and roles: hashed passwords, roles checked in PHP | 15 |
| Database: `database.sql` with tables, foreign keys, sample data | 10 |
| Security: prepared statements, no secrets in the code | 10 |
| Design: usable on a phone and a laptop | 10 |
| Workflow: steady commits, pull request by Dec 4 | 10 |

AI tools are allowed, but you must be able to explain any part of your code during the demo.

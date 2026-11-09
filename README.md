# My system: IbonTanaw: Biodiversity Sightings Log

**Developer:** Jumar Ebal (BSIT-3C)

### The problem in my own words

Volunteer bird watchers in Bagong Tanaw currently record bird sightings using notebooks, which makes it difficult to organize and track the information. The municipal environment office also has difficulty knowing how many bird species are present at each location because the records are not properly verified. IbonTanaw will provide an online system where volunteers can record their sightings and biologists can check and verify the submitted information.

### Roles

| Role | What they can do |
| --- | --- |
| Volunteer Observer | Log new bird sightings, view their own records, and edit or delete their sightings before they are verified. |
| Biologist | Manage the species list, view submitted sightings, verify or reject sightings, and manage site information. |

### Resources (my database tables)

| Resource | Fields |
| --- | --- |
| Species | species_id, common_name, scientific_name, description |
| Sites | site_id, site_name, location, description |
| Sightings | sighting_id, observer_id, species_id, site_id, count, sighting_date, photo, verification_status |

### Key feature

The system will display the number of verified species recorded at each site and provide a list of sightings waiting for verification. The PHP API must check the verification status and user role on the server to make sure that only valid and authorized records are included, instead of relying only on React.

### Rules (who can do what)

- Volunteer observers can create sightings and manage only their own sightings before a biologist verifies them.
- Biologists can manage the species list and review submitted sightings.
- Only biologists can verify or reject sightings.
- Only verified sightings are included in the species count per site.
- Users must log in before accessing pages and API functions that require authentication.
- Every PHP API endpoint must check the user's role and permissions before allowing an action.
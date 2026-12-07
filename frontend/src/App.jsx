
import { useEffect, useState } from 'react'
import { api } from './api.js'

function App() {
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const [sightings, setSightings] = useState([])
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dashboardLoading, setDashboardLoading] = useState(false)

  const [species, setSpecies] = useState([])
  const [showSpeciesForm, setShowSpeciesForm] = useState(false)
  const [editingSpeciesId, setEditingSpeciesId] = useState(null)
  const [speciesFormData, setSpeciesFormData] = useState({
    common_name: '',
    scientific_name: '',
    description: '',
  })
  const [sites, setSites] = useState([])
  const [siteSummary, setSiteSummary] = useState([])
  const [showSiteForm, setShowSiteForm] = useState(false)
  const [editingSiteId, setEditingSiteId] = useState(null)
  const [siteFormData, setSiteFormData] = useState({
    site_name: '',
    location: '',
    description: '',
  })
  const [showSightingForm, setShowSightingForm] = useState(false)

  const [formData, setFormData] = useState({
    species_id: '',
    site_id: '',
    count: 1,
    sighting_date: '',
    photo: '',
  })

  const isStaging = window.location.hostname.includes('-dev.')

  // Check existing login session
  useEffect(() => {
    api.get('me.php')
      .then((result) => {
        setUser(result.user)
      })
      .catch(() => {
        setUser(null)
      })
      .finally(() => {
        setCheckingSession(false)
      })
  }, [])

  // Login
  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await api.post('login.php', { email, password })
      setUser(result.user)
      setPassword('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Load volunteer sightings
  async function loadSightings() {
    setDashboardLoading(true)

    try {
      const result = await api.get(
        `sightings.php?page=${currentPage}&per_page=20`
      )

      setSightings(result.data || [])
      setTotalPages(result.pagination?.total_pages || 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setDashboardLoading(false)
    }
  }

  // Load verified species count per site
  async function loadSiteSummary() {
    try {
      const result = await api.get('sightings.php?summary=site')
      setSiteSummary(result.data || result || [])
    } catch (err) {
      setError(err.message)
    }
  }

  // Add or update a species
  async function handleSpeciesSubmit(e) {
    e.preventDefault()

    try {
      if (editingSpeciesId) {
        await api.put(
          `species.php?id=${editingSpeciesId}`,
          speciesFormData
        )
      } else {
        await api.post('species.php', speciesFormData)
      }

      const result = await api.get('species.php')
      setSpecies(result)

      setShowSpeciesForm(false)
      setEditingSpeciesId(null)
      setSpeciesFormData({
        common_name: '',
        scientific_name: '',
        description: '',
      })

      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  // Delete a species
  async function handleSpeciesDelete(speciesId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this species?'
    )

    if (!confirmed) return

    try {
      await api.del(`species.php?id=${speciesId}`)

      const result = await api.get('species.php')
      setSpecies(result)

      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  // Add or update a site
  async function handleSiteSubmit(e) {
    e.preventDefault()

    try {
      if (editingSiteId) {
        await api.put(
          `sites.php?id=${editingSiteId}`,
          siteFormData
        )
      } else {
        await api.post('sites.php', siteFormData)
      }

      const result = await api.get('sites.php')
      setSites(result)

      setShowSiteForm(false)
      setEditingSiteId(null)
      setSiteFormData({
        site_name: '',
        location: '',
        description: '',
      })

      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  // Delete a site
  async function handleSiteDelete(siteId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this site?'
    )

    if (!confirmed) return

    try {
      await api.del(`sites.php?id=${siteId}`)

      const result = await api.get('sites.php')
      setSites(result)

      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleVerification(sightingId, status) {
    try {
      await api.put(
        `sightings.php?id=${sightingId}`,
        { verification_status: status }
      )

      await loadSightings()
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  // Load species and sites
  async function loadFormOptions() {
    try {
      const [speciesResult, sitesResult] = await Promise.all([
        api.get('species.php'),
        api.get('sites.php'),
      ])

      setSpecies(speciesResult)
      setSites(sitesResult)
    } catch (err) {
      setError(err.message)
    }
  }

  // Load dashboard data after login
  useEffect(() => {
    if (user?.role === 'volunteer' || user?.role === 'biologist') {
      loadSightings()
      loadFormOptions()
    }

    if (user?.role === 'biologist') {
      loadSiteSummary()
    }
  }, [user, currentPage])

  // Logout
  async function handleLogout() {
    try {
      await api.post('logout.php', {})
      setUser(null)
      setSightings([])
      setEmail('')
      setPassword('')
      setError('')
      setShowSightingForm(false)
    } catch (err) {
      setError(err.message)
    }
  }

  // Submit a new sighting
  async function handleSightingSubmit(event) {
    event.preventDefault()
    setError('')

    try {
      await api.post('sightings.php', {
        ...formData,
        species_id: Number(formData.species_id),
        site_id: Number(formData.site_id),
        count: Number(formData.count),
      })

      setFormData({
        species_id: '',
        site_id: '',
        count: 1,
        sighting_date: '',
        photo: '',
      })

      setShowSightingForm(false)
      await loadSightings()

      alert('Sighting submitted successfully!')
    } catch (err) {
      setError(err.message)
    }
  }

  const pendingCount = sightings.filter(
    (item) => item.verification_status === 'pending'
  ).length

  const verifiedCount = sightings.filter(
    (item) => item.verification_status === 'verified'
  ).length

  // Session loading screen
  if (checkingSession) {
    return (
      <main className="dashboard-page">
        <div className="empty-message">
          Checking your session...
        </div>
      </main>
    )
  }

  // Login screen
  if (!user) {
    return (
      <main className="app">
        <section className="login-card">
          <div className="nature-panel">
            <div className="brand">
              <div className="brand-icon">✦</div>
              <div className="brand-text">
                <span>IbonTanaw:</span>
                <small>Biodiversity Sightings Log</small>
              </div>
            </div>

            <div className="nature-content">
              <span className="eyebrow">BIODIVERSITY SIGHTINGS LOG</span>
              <h1>
                Observe Nature.
                <br />
                <span>Discover Life.</span>
              </h1>
              <p>
                Documenting bird sightings, protecting biodiversity,
                and understanding the natural beauty of Bagong Tanaw.
              </p>
              <div className="nature-divider" />
              <p className="tagline">
                "Observe Nature. Record Biodiversity. Protect Our Wildlife."
              </p>
            </div>

            <div className="nature-footer">
              <span>WILDLIFE MONITORING SYSTEM</span>
              <span>EST. 2026</span>
            </div>
          </div>

          <div className="form-panel">
            <div className="form-heading">
              <span className="eyebrow">WELCOME TO IBONTANAW</span>
              <h2>Sign in to continue</h2>
              <p>Access your biodiversity monitoring workspace.</p>
            </div>

            <form onSubmit={handleLogin}>
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />

              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />

              {error && <p className="error">{error}</p>}

              <button type="submit" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign in'}
                {!loading && <span>→</span>}
              </button>
            </form>

            <div className="login-note">
              <p className="login-note-intro">
                Authorized access for volunteer observers and biologists.
              </p>

              <div className="demo-accounts">
                <h3>Demo Accounts</h3>

                <div className="demo-account">
                  <h4>Volunteer Observer</h4>
                  <p>Email: volunteer@123.com</p>
                  <p>Password: Volunteer123!</p>
                </div>

                <div className="demo-account">
                  <h4>Biologist</h4>
                  <p>Email: biologist@123.com</p>
                  <p>Password: Biologist123!</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    )
  }



  // Biologist dashboard
  if (user.role === 'biologist') {
    return (
      <main className="dashboard-page">
        <header className="dashboard-header">
          <div className="dashboard-brand">✦ IBONTANAW</div>
          <button className="logout-button" onClick={handleLogout}>
            Sign out
          </button>
        </header>

        <section className="dashboard-content">
          <span className="eyebrow">BIOLOGIST WORKSPACE</span>
          <h1>Welcome, {user.full_name}!</h1>
          <p>Review sightings and help protect our biodiversity.</p>

          <div className="stats-grid">
            {/* Total Sightings */}
            <article className="stat-card">
              <span>Total Sightings</span>
              <h2>{sightings.length}</h2>
            </article>

            {/* Pending Verification */}
            <article className="stat-card">
              <span>Pending Verification</span>
              <h2>
                {sightings.filter(
                  (sighting) => sighting.verification_status === 'pending'
                ).length}
              </h2>
            </article>

            {/* Verified Sightings */}
            <article className="stat-card">
              <span>Verified Sightings</span>
              <h2>
                {sightings.filter(
                  (sighting) => sighting.verification_status === 'verified'
                ).length}
              </h2>
            </article>
          </div>

          <div className="dashboard-section">
            <h2>Verified Species Count per Site</h2>

            {siteSummary.length === 0 ? (
              <p>No verified species records found yet.</p>
            ) : (
              <div className="table-wrapper">
                <table className="sightings-table">
                  <thead>
                    <tr>
                      <th>Site Name</th>
                      <th>Verified Species Count</th>
                    </tr>
                  </thead>

                  <tbody>
                    {siteSummary.map((item) => (
                      <tr key={item.site_id}>
                        <td>{item.site_name}</td>
                        <td>{item.verified_species_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="section-heading">
            <h2>Species Management</h2>
            <button
              onClick={() => {
                setShowSpeciesForm(!showSpeciesForm)
                setEditingSpeciesId(null)
                setSpeciesFormData({
                  common_name: '',
                  scientific_name: '',
                  description: '',
                })
              }}
            >
              Add Species
            </button>
          </div>

          {showSpeciesForm && (
            <form
              className="sighting-form"
              onSubmit={handleSpeciesSubmit}
            >
              <h3>{editingSpeciesId ? 'Edit Species' : 'Add New Species'}</h3>

              <input
                type="text"
                placeholder="Common Name"
                value={speciesFormData.common_name}
                onChange={(e) =>
                  setSpeciesFormData({
                    ...speciesFormData,
                    common_name: e.target.value,
                  })
                }
                required
              />

              <input
                type="text"
                placeholder="Scientific Name"
                value={speciesFormData.scientific_name}
                onChange={(e) =>
                  setSpeciesFormData({
                    ...speciesFormData,
                    scientific_name: e.target.value,
                  })
                }
                required
              />

              <textarea
                placeholder="Description"
                value={speciesFormData.description}
                onChange={(e) =>
                  setSpeciesFormData({
                    ...speciesFormData,
                    description: e.target.value,
                  })
                }
              />

              <button type="submit">
                {editingSpeciesId ? 'Update Species' : 'Save Species'}
              </button>

              <button
                type="button"
                onClick={() => setShowSpeciesForm(false)}
              >
                Cancel
              </button>
            </form>
          )}

          {species.length === 0 ? (
            <p>No species records found.</p>
          ) : (
            <div className="table-wrapper">
              <table className="sightings-table">
                <thead>
                  <tr>
                    <th>Common Name</th>
                    <th>Scientific Name</th>
                    <th>Description</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {species.map((item) => (
                    <tr key={item.species_id}>
                      <td>{item.common_name}</td>
                      <td>{item.scientific_name}</td>
                      <td>{item.description}</td>
                      <td>
                        <button
                          onClick={() => {
                            setEditingSpeciesId(item.species_id)
                            setSpeciesFormData({
                              common_name: item.common_name,
                              scientific_name: item.scientific_name,
                              description: item.description || '',
                            })
                            setShowSpeciesForm(true)
                          }}
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleSpeciesDelete(item.species_id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="dashboard-section">
            <div className="section-heading">
              <h2>Sites Management</h2>

              <button
                onClick={() => {
                  setShowSiteForm(!showSiteForm)
                  setEditingSiteId(null)
                  setSiteFormData({
                    site_name: '',
                    location: '',
                    description: '',
                  })
                }}
              >
                Add Site
              </button>
            </div>

            {showSiteForm && (
              <form
                className="sighting-form"
                onSubmit={handleSiteSubmit}
              >
                <h3>{editingSiteId ? 'Edit Site' : 'Add New Site'}</h3>

                <input
                  type="text"
                  placeholder="Site Name"
                  value={siteFormData.site_name}
                  onChange={(e) =>
                    setSiteFormData({
                      ...siteFormData,
                      site_name: e.target.value,
                    })
                  }
                  required
                />

                <input
                  type="text"
                  placeholder="Location"
                  value={siteFormData.location}
                  onChange={(e) =>
                    setSiteFormData({
                      ...siteFormData,
                      location: e.target.value,
                    })
                  }
                  required
                />

                <textarea
                  placeholder="Description"
                  value={siteFormData.description}
                  onChange={(e) =>
                    setSiteFormData({
                      ...siteFormData,
                      description: e.target.value,
                    })
                  }
                />

                <button type="submit">
                  {editingSiteId ? 'Update Site' : 'Save Site'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowSiteForm(false)}
                >
                  Cancel
                </button>
              </form>

            )}

            {/* Sites Management Table */}
            <div className="table-wrapper">
              <table className="sightings-table">
                <thead>
                  <tr>
                    <th>Site Name</th>
                    <th>Location</th>
                    <th>Description</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {sites.map((item) => (
                    <tr key={item.site_id}>
                      <td>{item.site_name}</td>
                      <td>{item.location}</td>
                      <td>{item.description}</td>
                      <td>
                        <button
                          onClick={() => {
                            setEditingSiteId(item.site_id)
                            setSiteFormData({
                              site_name: item.site_name,
                              location: item.location,
                              description: item.description || '',
                            })
                            setShowSiteForm(true)
                          }}
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => handleSiteDelete(item.site_id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>

          <h2>Sighting Verification</h2>


          {dashboardLoading ? (
            <p>Loading sightings...</p>
          ) : sightings.length === 0 ? (
            <p>No sightings have been submitted yet.</p>
          ) : (
            <div className="table-wrapper">
              <table className="sightings-table">
                <thead>
                  <tr>
                    <th>Species</th>
                    <th>Site</th>
                    <th>Observer</th>
                    <th>Count</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {sightings.map((sighting) => (
                    <tr key={sighting.sighting_id}>
                      <td>{sighting.common_name}</td>
                      <td>{sighting.site_name}</td>
                      <td>{sighting.observer_name}</td>
                      <td>{sighting.count}</td>
                      <td>{sighting.sighting_date}</td>
                      <td>{sighting.verification_status}</td>
                      <td>
                        {sighting.verification_status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleVerification(sighting.sighting_id, 'verified')}
                            >
                              Verify
                            </button>

                            <button
                              onClick={() => handleVerification(sighting.sighting_id, 'rejected')}
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </section >
      </main >
    )
  }

  const filteredSightings = sightings.filter((item) => {
    const matchesSearch =
      item.common_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.site_name?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus =
      statusFilter === 'all' ||
      item.verification_status === statusFilter

    return matchesSearch && matchesStatus
  })

  // Volunteer dashboard
  return (
    <main className="dashboard-page">
      {isStaging && (
        <div className="staging-banner">
          STAGING VERSION — IBONTANAW
        </div>
      )}

      <header className="dashboard-header">
        <div className="dashboard-brand">✦ IBONTANAW</div>

        <div className="user-menu">
          <span>{user.full_name}</span>
          <span className="role-label">Volunteer</span>
          <button className="logout-button" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </header>

      <section className="dashboard-content">
        <div className="dashboard-intro">
          <div>
            <span className="eyebrow">VOLUNTEER WORKSPACE</span>
            <h1>Good day, {user.full_name}!</h1>
            <p>
              Welcome to your biodiversity observation workspace.
            </p>
          </div>
          <div className="intro-icon">♧</div>
        </div>

        <div className="stats-grid">
          <article className="stat-card">
            <span className="stat-icon">🐦</span>
            <p>My Sightings</p>
            <h2>{sightings.length}</h2>
            <span>Total records loaded</span>
          </article>

          <article className="stat-card">
            <span className="stat-icon">◷</span>
            <p>Pending Review</p>
            <h2>{pendingCount}</h2>
            <span>Awaiting biologist review</span>
          </article>

          <article className="stat-card">
            <span className="stat-icon">✓</span>
            <p>Verified Sightings</p>
            <h2>{verifiedCount}</h2>
            <span>Approved records</span>
          </article>
        </div>

        <section className="records-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">YOUR OBSERVATIONS</span>
              <h2>My Recent Sightings</h2>
            </div>

            <button
              className="refresh-button"
              onClick={() => setShowSightingForm(!showSightingForm)}
            >
              + New Sighting
            </button>

            <button
              className="refresh-button"
              onClick={loadSightings}
              disabled={dashboardLoading}
            >
              {dashboardLoading ? 'Loading...' : '↻ Refresh'}
            </button>
          </div>

          <div className="filter-controls">
            <input
              type="text"
              placeholder="Search species or site..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {error && <p className="error">{error}</p>}

          {showSightingForm && (
            <form
              className="sighting-form"
              onSubmit={handleSightingSubmit}
            >
              <h3>Record a New Sighting</h3>

              <label>Bird Species</label>
              <select
                value={formData.species_id}
                onChange={(event) =>
                  setFormData({ ...formData, species_id: event.target.value })
                }
                required
              >
                <option value="">Select a species</option>
                {species.map((item) => (
                  <option key={item.species_id} value={item.species_id}>
                    {item.common_name}
                  </option>
                ))}
              </select>

              <label>Observation Site</label>
              <select
                value={formData.site_id}
                onChange={(event) =>
                  setFormData({ ...formData, site_id: event.target.value })
                }
                required
              >
                <option value="">Select a site</option>
                {sites.map((item) => (
                  <option key={item.site_id} value={item.site_id}>
                    {item.site_name}
                  </option>
                ))}
              </select>

              <label>Number of Birds</label>
              <input
                type="number"
                min="1"
                value={formData.count}
                onChange={(event) =>
                  setFormData({ ...formData, count: event.target.value })
                }
                required
              />

              <label>Date Observed</label>
              <input
                type="date"
                value={formData.sighting_date}
                onChange={(event) =>
                  setFormData({ ...formData, sighting_date: event.target.value })
                }
                required
              />

              <label>Photo URL (Optional)</label>
              <input
                type="text"
                placeholder="Paste a photo URL"
                value={formData.photo}
                onChange={(event) =>
                  setFormData({ ...formData, photo: event.target.value })
                }
              />

              <button type="submit">Submit Sighting</button>
            </form>
          )}

          {dashboardLoading ? (
            <p className="empty-message">Loading your sightings...</p>
          ) : sightings.length === 0 ? (
            <div className="empty-message">
              <span>🐦</span>
              <h3>No sightings yet</h3>
              <p>Your submitted bird sightings will appear here.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="sightings-table">
                <thead>
                  <tr>
                    <th>Species</th>
                    <th>Site</th>
                    <th>Count</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredSightings.map((item) => (
                    <tr key={item.sighting_id}>
                      <td>{item.common_name || 'Unknown species'}</td>
                      <td>{item.site_name || 'Unknown site'}</td>
                      <td>{item.count}</td>
                      <td>{item.sighting_date}</td>
                      <td>
                        <span className={`status ${item.verification_status}`}>
                          {item.verification_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="pagination-controls">
            <button
              onClick={() => setCurrentPage((page) => page - 1)}
              disabled={currentPage === 1 || dashboardLoading}
            >
              Previous
            </button>

            <span>
              Page {currentPage} of {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage((page) => page + 1)}
              disabled={currentPage === totalPages || dashboardLoading}
            >
              Next
            </button>
          </div>

        </section>
      </section>
    </main>
  )
}

export default App

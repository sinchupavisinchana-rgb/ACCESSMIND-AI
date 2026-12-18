
import { useState } from 'react'
import {
  ShieldCheck, LayoutDashboard, AlertTriangle, Image,
  ListTree, Settings, Globe, Search, Loader2,
  CheckCircle2, XCircle, Activity, ExternalLink,
  Accessibility, ChevronDown, ChevronUp
} from 'lucide-react'
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip
} from 'recharts'
import { scanWebsite } from './services/api'
import './App.css'

const navigation = [
  { id: 'Overview', icon: LayoutDashboard },
  { id: 'Violations', icon: AlertTriangle },
  { id: 'Image Analysis', icon: Image },
  { id: 'Heading Structure', icon: ListTree },
  { id: 'Settings', icon: Settings }
]

const asArray = (value) => {
  if (Array.isArray(value)) return value
  if (value && typeof value === 'object') {
    if (Array.isArray(value.items)) return value.items
    if (Array.isArray(value.results)) return value.results
    if (Array.isArray(value.data)) return value.data
  }
  return []
}

const getText = (value, fallback = '') => {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return fallback
}

function App() {
  const [page, setPage] = useState('Overview')
  const [url, setUrl] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState({})
  const [settings, setSettings] = useState({
    notifications: true,
    autoScan: false,
    detailedReports: true
  })

  // Safely handle different backend response formats.
  const scanData = result?.data || result?.result || result || {}

  const violations = asArray(
    scanData.violations ??
    scanData.results?.violations
  )

  const images = asArray(
    scanData.images ??
    scanData.image_analysis ??
    scanData.results?.images
  )

  const headings = asArray(
    scanData.headings ??
    scanData.heading_structure ??
    scanData.results?.headings
  )

  const rawScore =
    scanData.accessibility_score ??
    scanData.score ??
    scanData.results?.accessibility_score

  const score = Number(rawScore)
  const validScore = Number.isFinite(score) ? score : 0

  const critical = violations.filter(
    item => getText(item?.impact).toLowerCase() === 'critical'
  ).length

  const serious = violations.filter(
    item => getText(item?.impact).toLowerCase() === 'serious'
  ).length

  const moderate = violations.filter(
    item => getText(item?.impact).toLowerCase() === 'moderate'
  ).length

  const minor = violations.filter(
    item => getText(item?.impact).toLowerCase() === 'minor'
  ).length

  const missingAlt = images.filter(item => {
    const alt = getText(item?.alt)
    return !alt.trim()
  }).length

  const handleScan = async (event) => {
    event.preventDefault()

    if (!url.trim()) {
      setError('Please enter a website URL.')
      return
    }

    let website = url.trim()

    if (!/^https?:\/\//i.test(website)) {
      website = 'https://' + website
    }

    try {
      const parsed = new URL(website)
      if (!parsed.hostname.includes('.')) {
        throw new Error('Invalid website')
      }
    } catch {
      setError('Please enter a valid website URL.')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)
    setExpanded({})

    try {
      const data = await scanWebsite(website)

      if (!data || typeof data !== 'object') {
        throw new Error('The backend returned an invalid response.')
      }

      setResult(data)
      setPage('Overview')
    } catch (err) {
      console.error('ACCESSMIND scan error:', err)

      setError(
        err.response?.data?.detail ||
        err.message ||
        'Website scanning failed. Check that your backend is running.'
      )
    } finally {
      setLoading(false)
    }
  }

  const toggleExpanded = (index) => {
    setExpanded(previous => ({
      ...previous,
      [index]: !previous[index]
    }))
  }

  const toggleSetting = (key) => {
    setSettings(previous => ({
      ...previous,
      [key]: !previous[key]
    }))
  }

  const chartData = [
    { name: 'Critical', value: critical },
    { name: 'Serious', value: serious },
    { name: 'Moderate', value: moderate },
    { name: 'Minor', value: minor }
  ].filter(item => item.value > 0)

  const chartColors = [
    '#ef4444', '#f97316', '#eab308', '#3b82f6'
  ]

  const StatCard = ({ icon: Icon, label, value, description }) => (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className="stat-icon">
          <Icon size={18} />
        </div>
      </div>
      <h2>{value}</h2>
      <p>{description}</p>
    </div>
  )

  const EmptyState = ({ icon: Icon, title, description }) => (
    <div className="empty-state">
      <Icon size={35} />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  )

  const Welcome = ({ eyebrow, title, highlight, description }) => (
    <div className="welcome">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title} <span>{highlight}</span></h1>
        <p>{description}</p>
      </div>
      {page === 'Overview' && (
        <div className="welcome-icon">
          <Accessibility size={42} />
        </div>
      )}
    </div>
  )

  const renderOverview = () => (
    <>
      <Welcome
        eyebrow="ACCESSIBILITY INTELLIGENCE PLATFORM"
        title="Welcome to"
        highlight="ACCESSMIND AI"
        description="Discover accessibility issues and make the web inclusive for everyone."
      />

      <section className="scanner-box">
        <div className="scanner-heading">
          <div className="scanner-symbol">
            <Globe size={22} />
          </div>
          <div>
            <h3>Website Accessibility Scanner</h3>
            <p>Enter a publicly accessible website to begin analysis.</p>
          </div>
        </div>

        <form className="input-row" onSubmit={handleScan}>
          <div className="url-input">
            <Globe size={19} />
            <input
              type="text"
              value={url}
              onChange={event => setUrl(event.target.value)}
              placeholder="https://example.com"
              disabled={loading}
            />
          </div>

          <button
            className="scan-button"
            type="submit"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="spin" size={17} />
                Scanning...
              </>
            ) : (
              <>
                <Search size={17} />
                Scan Website
              </>
            )}
          </button>
        </form>

        {error && (
          <div className="error-message">
            <XCircle size={17} />
            {error}
          </div>
        )}

        {loading && (
          <div className="loading-message">
            <Loader2 className="spin" size={17} />
            Analyzing website accessibility. Please wait...
          </div>
        )}
      </section>

      <div className="stats-grid">
        <StatCard
          icon={Activity}
          label="Total Violations"
          value={result ? violations.length : '--'}
          description="Detected accessibility issues"
        />
        <StatCard
          icon={AlertTriangle}
          label="Critical Issues"
          value={result ? critical : '--'}
          description="Issues requiring attention"
        />
        <StatCard
          icon={Image}
          label="Images Analyzed"
          value={result ? images.length : '--'}
          description="Images checked for alt text"
        />
        <StatCard
          icon={CheckCircle2}
          label="Accessibility Score"
          value={result ? `${validScore}%` : '--'}
          description="Overall accessibility rating"
        />
      </div>

      <div className="content-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Violation Distribution</h3>
              <p>Severity breakdown of detected issues</p>
            </div>
            <Activity size={20} />
          </div>

          {chartData.length > 0 ? (
            <>
              <div className="chart-area">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                    >
                      {chartData.map(item => (
                        <Cell
                          key={item.name}
                          fill={chartColors[
                            ['Critical', 'Serious', 'Moderate', 'Minor']
                              .indexOf(item.name)
                          ]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="legend">
                {chartData.map(item => (
                  <div key={item.name}>
                    <span
                      style={{
                        background: chartColors[
                          ['Critical', 'Serious', 'Moderate', 'Minor']
                            .indexOf(item.name)
                        ]
                      }}
                    />
                    {item.name} <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              icon={Activity}
              title="No scan data yet"
              description="Scan a website to view its accessibility violation distribution."
            />
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Accessibility Summary</h3>
              <p>Key findings from your latest scan</p>
            </div>
            <ShieldCheck size={20} />
          </div>

          {result ? (
            <>
              <div className="category-row">
                <div>
                  <span>Critical issues</span>
                  <strong>{critical}</strong>
                </div>
              </div>
              <div className="category-row">
                <div>
                  <span>Serious issues</span>
                  <strong>{serious}</strong>
                </div>
              </div>
              <div className="category-row">
                <div>
                  <span>Images missing alt text</span>
                  <strong>{missingAlt}</strong>
                </div>
              </div>
              <div className="category-row">
                <div>
                  <span>Headings detected</span>
                  <strong>{headings.length}</strong>
                </div>
              </div>
            </>
          ) : (
            <EmptyState
              icon={ShieldCheck}
              title="Waiting for analysis"
              description="Your website accessibility findings will appear here after scanning."
            />
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Recent Accessibility Findings</h3>
            <p>Issues detected in your latest website scan</p>
          </div>
          <button
            className="text-button"
            onClick={() => setPage('Violations')}
          >
            View all <ExternalLink size={13} />
          </button>
        </div>

        {violations.length > 0 ? (
          violations.slice(0, 5).map((item, index) => (
            <div className="violation-row" key={index}>
              <AlertTriangle size={18} />
              <div>
                <strong>
                  {getText(item.description || item.help || item.id,
                    'Accessibility issue')}
                </strong>
                <small>
                  {getText(item.help || item.id,
                    'Review this accessibility finding')}
                </small>
              </div>
              <span className={`severity ${
                getText(item.impact, 'minor').toLowerCase()
              }`}>
                {getText(item.impact, 'Review')}
              </span>
            </div>
          ))
        ) : (
          <EmptyState
            icon={CheckCircle2}
            title="No findings available"
            description="Run a website scan to display detected accessibility issues."
          />
        )}
      </section>
    </>
  )

  const renderViolations = () => (
    <>
      <Welcome
        eyebrow="ACCESSIBILITY REPORT"
        title="Accessibility"
        highlight="Violations"
        description="Review detected issues and understand their impact."
      />

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Detected Issues ({violations.length})</h3>
            <p>Click an issue to view its details.</p>
          </div>
          <AlertTriangle size={21} />
        </div>

        {violations.length > 0 ? violations.map((item, index) => (
          <div className="violation-detail" key={index}>
            <button
              className="violation-toggle"
              onClick={() => toggleExpanded(index)}
            >
              <div>
                <AlertTriangle size={17} />
                <strong>
                  {getText(item.description || item.help || item.id,
                    'Accessibility issue')}
                </strong>
                <small>{getText(item.id, 'Accessibility rule')}</small>
              </div>

              <span className={`severity ${
                getText(item.impact, 'minor').toLowerCase()
              }`}>
                {getText(item.impact, 'Review')}
              </span>

              {expanded[index]
                ? <ChevronUp size={17} />
                : <ChevronDown size={17} />
              }
            </button>

            {expanded[index] && (
              <div className="violation-description">
                <p>
                  {getText(item.help || item.description,
                    'Review this element for accessibility.')}
                </p>

                {asArray(item.nodes).map((node, nodeIndex) => (
                  <div className="code-preview" key={nodeIndex}>
                    <small>Element</small>
                    <br />
                    <code>
                      {getText(node.html) ||
                        asArray(node.target).join(', ') ||
                        'Element details unavailable'}
                    </code>
                    {node.failureSummary && (
                      <p>{getText(node.failureSummary)}</p>
                    )}
                  </div>
                ))}

                {item.helpUrl && (
                  <a
                    href={item.helpUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Learn how to fix <ExternalLink size={13} />
                  </a>
                )}
              </div>
            )}
          </div>
        )) : (
          <EmptyState
            icon={AlertTriangle}
            title="No violations to display"
            description="Scan a website from the Overview page to see its accessibility violations."
          />
        )}
      </section>
    </>
  )

  const renderImages = () => (
    <>
      <Welcome
        eyebrow="VISUAL ACCESSIBILITY"
        title="Image"
        highlight="Analysis"
        description="Review image descriptions and alternative text."
      />

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Image Accessibility Report</h3>
            <p>{images.length} images detected</p>
          </div>
          <Image size={21} />
        </div>

        {images.length > 0 ? images.map((item, index) => {
          const alt = getText(item.alt)
          const source = getText(item.src || item.url)

          return (
            <div className="violation-row" key={index}>
              {alt
                ? <CheckCircle2 size={19} />
                : <XCircle size={19} />
              }
              <div>
                <strong>{alt || 'Missing alternative text'}</strong>
                <small>{source || 'Image source unavailable'}</small>
              </div>
              <span className={`severity ${
                alt ? 'minor' : 'critical'
              }`}>
                {alt ? 'Has alt text' : 'Missing alt'}
              </span>
            </div>
          )
        }) : (
          <EmptyState
            icon={Image}
            title="No image analysis available"
            description="Scan a website to inspect its images and alternative text."
          />
        )}
      </section>
    </>
  )

  const renderHeadings = () => (
    <>
      <Welcome
        eyebrow="PAGE STRUCTURE"
        title="Heading"
        highlight="Structure"
        description="Understand the structure and hierarchy of website headings."
      />

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>Heading Hierarchy</h3>
            <p>{headings.length} headings detected</p>
          </div>
          <ListTree size={21} />
        </div>

        {headings.length > 0 ? headings.map((item, index) => {
          const level = item.level || item.tag || item.type || 'H?'
          const label = typeof level === 'number'
            ? `H${level}`
            : getText(level, 'H?')

          return (
            <div className="heading-row" key={index}>
              <span>{label}</span>
              <strong>
                {getText(item.text || item.content || item.name,
                  'Empty heading')}
              </strong>
            </div>
          )
        }) : (
          <EmptyState
            icon={ListTree}
            title="No heading structure available"
            description="Scan a website to inspect its heading hierarchy."
          />
        )}
      </section>
    </>
  )

  const renderSettings = () => (
    <>
      <Welcome
        eyebrow="PREFERENCES"
        title="Dashboard"
        highlight="Settings"
        description="Manage your ACCESSMIND AI dashboard preferences."
      />

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>General Preferences</h3>
            <p>Change dashboard options.</p>
          </div>
          <Settings size={21} />
        </div>

        {[
          ['notifications', 'Notifications', 'Enable dashboard notifications.'],
          ['autoScan', 'Automatic scanning', 'Enable automatic scanning preference.'],
          ['detailedReports', 'Detailed reports', 'Show detailed accessibility reports.']
        ].map(([key, title, description]) => (
          <div className="category-row" key={key}>
            <div>
              <strong>{title}</strong>
              <span>{description}</span>
            </div>
            <input
              type="checkbox"
              checked={settings[key]}
              onChange={() => toggleSetting(key)}
              aria-label={title}
            />
          </div>
        ))}
      </section>

      <section className="panel">
        <h3>About ACCESSMIND AI</h3>
        <p className="muted">
          An AI-powered website accessibility intelligence platform.
          Its scanner uses the connected backend to analyze website accessibility.
        </p>
        <div className="notice">
          <CheckCircle2 size={17} />
          Dashboard preferences are active for this session.
        </div>
      </section>
    </>
  )

  const renderPage = () => {
    switch (page) {
      case 'Violations':
        return renderViolations()
      case 'Image Analysis':
        return renderImages()
      case 'Heading Structure':
        return renderHeadings()
      case 'Settings':
        return renderSettings()
      default:
        return renderOverview()
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <ShieldCheck size={25} />
          </div>
          <div>
            <h2>ACCESSMIND</h2>
            <span>AI ACCESSIBILITY</span>
          </div>
        </div>

        <p className="side-label">WORKSPACE</p>

        {navigation.slice(0, 1).map(item => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              className={`nav-item ${
                page === item.id ? 'active' : ''
              }`}
              onClick={() => setPage(item.id)}
            >
              <Icon size={18} /> {item.id}
            </button>
          )
        })}

        <p className="side-label">ANALYSIS</p>

        {navigation.slice(1, 4).map(item => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              className={`nav-item ${
                page === item.id ? 'active' : ''
              }`}
              onClick={() => setPage(item.id)}
            >
              <Icon size={18} /> {item.id}
            </button>
          )
        })}

        <p className="side-label settings-label">PREFERENCES</p>

        <button
          className={`nav-item ${
            page === 'Settings' ? 'active' : ''
          }`}
          onClick={() => setPage('Settings')}
        >
          <Settings size={18} /> Settings
        </button>

        <div className="sidebar-bottom">
          <div className="engine-status">
            <span className="online-dot" />
            <div>
              <strong>AI ENGINE</strong>
              <small>{loading ? 'Scanning...' : 'Ready to analyze'}</small>
            </div>
          </div>
          <p>ACCESSMIND AI · 2026</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / </span>
            <strong>{page}</strong>
          </div>

          <div className="top-right">
            <div className="live-status">
              <span className="online-dot" />
              System operational
            </div>
            <div className="avatar">A</div>
          </div>
        </header>

        <div className="page-content">
          {renderPage()}

          <footer>
            <span>© 2026 ACCESSMIND AI</span>
            <span>Making the web accessible for everyone.</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App

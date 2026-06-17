const VENDORS = [
  ["PowerSchool", "Software subscriptions", "2 docs", "Renewal review"],
  ["Amergis", "ESS staffing", "1 doc", "Scope review"],
  ["HIVE Strategy", "HubSpot implementation", "1 doc", "SOW"],
  ["Eagle One Protection", "School security", "1 doc", "Renewal"],
  ["365 Managed IT", "Hosted VoIP", "1 doc", "Quote"],
];

const EVIDENCE = [
  ["PowerSchool Quote", "Page 1", "Customer may be asked to enter into a new agreement upon expiration of the total contract term."],
  ["Master Services Agreement", "Page 13", "Support term, fees, suspension, and renewal language appear in the agreement."],
  ["Quote P-949863", "Page 1", "Purchase orders are for internal purposes and do not change agreement terms."],
];

const OPTION = new URLSearchParams(window.location.search).get("option") || "1";

function shell(title, subtitle, active, content, right = "") {
  return `
    <div class="frame option-${OPTION}">
      <aside class="sidebar">
        <div class="vertex-lockup">
          <div class="vertex-icon">V</div>
          <div>
            <strong>VERTEX</strong>
            <span>EDUCATION</span>
          </div>
        </div>
        <nav>
          ${["Dashboard", "Vendors", "Contract Library", "Ask Navigator", "Evidence Vault", "Renewals"].map((item) => `
            <div class="nav-item ${item === active ? "active" : ""}">
              <span class="nav-glyph">${item.slice(0, 1)}</span>
              <strong>${item}</strong>
            </div>
          `).join("")}
        </nav>
        <div class="user-card">
          <div class="avatar">KM</div>
          <div>
            <strong>Procurement</strong>
            <span>Contract intelligence</span>
          </div>
        </div>
      </aside>
      <section class="main">
        <header class="topbar">
          <div class="crumb">PROCUREMENT / <strong>${active.toUpperCase()}</strong></div>
          <div class="top-actions">
            <span class="sync-dot"></span>
            <span>Asana CLM Sync Ready</span>
            <button>AI Summary</button>
          </div>
        </header>
        <div class="hero-row">
          <div>
            <h1>${title}</h1>
            <p>${subtitle}</p>
          </div>
          <div class="search-pill">Ask about renewals, scope, responsibilities, or missing terms</div>
        </div>
        ${content}
      </section>
      ${right}
    </div>
  `;
}

function vendorCards() {
  return VENDORS.map((vendor, index) => `
    <article class="vendor-card ${index === 0 ? "selected" : ""}">
      <div class="mini-doc">${vendor[0].slice(0, 2).toUpperCase()}</div>
      <div>
        <strong>${vendor[0]}</strong>
        <span>${vendor[1]}</span>
      </div>
      <em>${vendor[2]}</em>
    </article>
  `).join("");
}

function evidenceCards() {
  return EVIDENCE.map((item) => `
    <article class="evidence-card">
      <div><strong>${item[0]}</strong><span>${item[1]}</span></div>
      <p>${item[2]}</p>
    </article>
  `).join("");
}

function answerBlock(label = "When does the PowerSchool contract renew?") {
  return `
    <section class="answer-block">
      <div class="answer-head">
        <div>
          <span class="kicker">ANSWER</span>
          <h2>${label}</h2>
        </div>
        <span class="confidence">High confidence</span>
      </div>
      <p class="answer-copy">The strongest match is PowerSchool. The quote and master services agreement include renewal, expiration, purchase order, and support-term language. Confirm whether the cited date is the contract term or a quote-validity date before action.</p>
      <div class="answer-grid">
        <div>
          <h3>Possible Concerns</h3>
          <p>One date may be quote validity rather than contract expiration. Procurement should confirm before renewal action.</p>
        </div>
        <div>
          <h3>Recommended Next Step</h3>
          <p>Review the cited source language and confirm final term details with Procurement.</p>
        </div>
      </div>
    </section>
  `;
}

function metrics() {
  return `
    <div class="metrics">
      ${[
        ["500+", "Vendor Records", "Asana CLM"],
        ["7", "Sample PDFs", "Prototype"],
        ["4", "Answer Sections", "Evidence based"],
        ["24h", "Sync Target", "Future state"],
      ].map((item) => `
        <article class="metric-card">
          <span>${item[1]}</span>
          <strong>${item[0]}</strong>
          <em>${item[2]}</em>
        </article>
      `).join("")}
    </div>
  `;
}

const options = {
  "1": () => shell(
    "Contract Workspace",
    "A clean three-panel command center for asking questions, selecting vendors, and verifying source evidence.",
    "Ask Navigator",
    `
      <div class="workspace-grid">
        <section class="panel vendor-list">
          <div class="panel-title"><h2>Vendor Records</h2><span>6 loaded</span></div>
          <div class="input-line">Search vendors, terms, scope, dates</div>
          ${vendorCards()}
        </section>
        <section class="panel question-area">
          <div class="question-card">
            <span class="kicker">QUESTION</span>
            <h2>What services is HIVE responsible for?</h2>
            <button>Find Answer</button>
          </div>
          ${answerBlock("What services is HIVE responsible for?")}
        </section>
        <section class="panel evidence-area">
          <div class="panel-title"><h2>Source Evidence</h2><span>3 matches</span></div>
          ${evidenceCards()}
        </section>
      </div>
    `
  ),

  "2": () => shell(
    "Contract Health Dashboard",
    "A dashboard-forward view for leaders who want status, renewals, and contract intelligence at a glance.",
    "Dashboard",
    `
      ${metrics()}
      <div class="dashboard-grid">
        <section class="panel chart-panel">
          <div class="panel-title"><h2>Contract Coverage</h2><button>View Vendors</button></div>
          <div class="bar-chart">
            <span style="height: 82%"></span>
            <span style="height: 54%"></span>
            <span style="height: 68%"></span>
            <span style="height: 38%"></span>
            <span style="height: 74%"></span>
          </div>
          <div class="axis-labels"><span>Software</span><span>Staffing</span><span>Services</span><span>Security</span><span>Curriculum</span></div>
        </section>
        <section class="panel action-panel">
          <h2>Action Items</h2>
          <article class="action-item"><strong>PowerSchool Renewal</strong><p>Review expiration and renewal language.</p><span>Needs confirmation</span></article>
          <article class="action-item"><strong>HIVE Scope</strong><p>Confirm deliverable detail and service ownership.</p><span>Scope review</span></article>
          <article class="action-item"><strong>Eagle One</strong><p>Long-term contract language with notice period.</p><span>Operational impact</span></article>
        </section>
      </div>
    `
  ),

  "3": () => shell(
    "Vendor Profile",
    "A profile-centered view where each Asana vendor task becomes a contract record with documents, dates, and Q&A.",
    "Vendors",
    `
      <div class="profile-grid">
        <section class="panel profile-card">
          <div class="profile-top">
            <div class="large-doc">PS</div>
            <div>
              <span class="kicker">VENDOR RECORD</span>
              <h2>PowerSchool</h2>
              <p>Education software and subscriptions</p>
            </div>
          </div>
          <div class="profile-facts">
            <div><span>Department</span><strong>Technology / School Systems</strong></div>
            <div><span>Documents</span><strong>2 attached files</strong></div>
            <div><span>Status</span><strong>Renewal review</strong></div>
            <div><span>Source</span><strong>Asana vendor task</strong></div>
          </div>
        </section>
        <section class="panel docs-table">
          <div class="panel-title"><h2>Attached Documents</h2><span>Grouped record</span></div>
          <div class="table-row"><strong>Quote P-949863</strong><span>Quote</span><em>1 page</em></div>
          <div class="table-row"><strong>Master Services Agreement</strong><span>MSA</span><em>25 pages</em></div>
          <div class="table-row"><strong>Future Asana attachments</strong><span>POs / invoices</span><em>Synced</em></div>
        </section>
      </div>
      ${answerBlock("Which party is responsible for purchase orders?")}
    `
  ),

  "4": () => shell(
    "Evidence Review",
    "A verification-heavy layout for contract questions where trust, citations, and source text are the main event.",
    "Evidence Vault",
    `
      <div class="review-grid">
        <section class="panel compact-search">
          <span class="kicker">SEARCH</span>
          <h2>Are any deliverables missing or unclear?</h2>
          <div class="result-stack">
            ${vendorCards()}
          </div>
        </section>
        <section class="panel evidence-reader">
          <div class="reader-toolbar"><strong>HIVE - Scope of Work.pdf</strong><span>Page 2 of 5</span></div>
          <div class="document-preview">
            <h3>Products & Services</h3>
            <p>Service Hub Implementation MVP Scope. Configure HubSpot Service Hub as the parent interaction hub for all campuses. Establish the core parent/student/family data structure.</p>
            <p class="highlight">If additional hours are needed, they will be scoped at $200 per hour in increments.</p>
          </div>
        </section>
        <section class="panel review-answer">
          ${answerBlock("Are any deliverables missing or unclear?")}
        </section>
      </div>
    `
  ),

  "5": () => shell(
    "Asana CLM Hub",
    "A future-state operations view showing sync status, vendor-task grouping, and the AI contract answer layer.",
    "Contract Library",
    `
      <div class="sync-grid">
        <section class="panel sync-panel">
          <span class="kicker">ASANA CLM</span>
          <h2>Vendor Task Sync</h2>
          <div class="sync-steps">
            <div class="done"><strong>Read vendor tasks</strong><span>500+ records</span></div>
            <div class="done"><strong>Extract attachments</strong><span>PDFs, POs, invoices</span></div>
            <div class="active-step"><strong>Build AI index</strong><span>Searchable contract text</span></div>
            <div><strong>Enforce access</strong><span>Director / department rules</span></div>
          </div>
        </section>
        <section class="panel library-map">
          <div class="panel-title"><h2>Contract Library Map</h2><span>Grouped by vendor task</span></div>
          <div class="map-line"><strong>Vendor Task</strong><span>Custom Fields</span><span>Attachments</span><span>AI Index</span></div>
          <div class="map-line"><strong>PowerSchool</strong><span>Renewal</span><span>2 docs</span><span>Ready</span></div>
          <div class="map-line"><strong>Amergis</strong><span>ESS staffing</span><span>1 doc</span><span>Ready</span></div>
          <div class="map-line"><strong>HIVE</strong><span>SOW</span><span>1 doc</span><span>Ready</span></div>
        </section>
      </div>
      <section class="panel ask-strip">
        <span class="kicker">ASK ACROSS ASANA CLM</span>
        <h2>Which contracts have unclear scope or deliverables?</h2>
        <button>Search Contract Index</button>
      </section>
    `
  ),
};

document.getElementById("mockupRoot").innerHTML = options[OPTION] ? options[OPTION]() : options["1"]();

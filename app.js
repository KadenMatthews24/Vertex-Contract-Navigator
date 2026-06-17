const data = window.CONTRACT_DATA || { contracts: [] };

const tabs = [
  "Dashboard",
  "Vendors",
  "Contract Library",
  "Ask Navigator",
  "Evidence Vault",
  "Renewals",
];

const state = {
  activeTab: "Ask Navigator",
  selectedContractId: "powerschool",
  globalSearch: "",
  question: "When does the PowerSchool contract expire or renew?",
  latestResult: null,
};

const examples = [
  ["powerschool", "When does the PowerSchool contract expire or renew?"],
  ["hive-strategy", "What services is HIVE responsible for?"],
  ["amergis", "What are the key responsibilities in the Amergis staffing agreement?"],
  ["eagle-one-protection", "What does the Eagle One security contract cover?"],
  ["all", "Are there any obvious missing or unclear deliverables in this agreement?"],
  ["powerschool", "Which party is responsible for providing purchase orders?"],
];

const stopWords = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "can",
  "does",
  "for",
  "from",
  "how",
  "i",
  "in",
  "is",
  "it",
  "of",
  "on",
  "or",
  "our",
  "the",
  "this",
  "to",
  "us",
  "what",
  "when",
  "where",
  "which",
  "who",
  "with",
]);

const intentTerms = {
  renewal: ["expire", "expires", "expiration", "renew", "renewal", "term", "effective", "start", "end", "date", "valid"],
  scope: ["scope", "work", "services", "service", "cover", "covers", "deliverable", "deliverables", "statement", "sow", "included"],
  responsibility: ["responsible", "responsibility", "responsibilities", "party", "parties", "provide", "vendor", "customer", "client", "agency"],
  invoice: ["invoice", "payment", "billing", "purchase", "order", "po", "rate", "pricing", "cost", "price"],
  concern: ["missing", "unclear", "gap", "concern", "risk", "review", "absent", "not", "find"],
  summary: ["summarize", "summary", "explain", "plain", "overview", "key"],
};

const tabMeta = {
  Dashboard: {
    title: "Contract Health Dashboard",
    subtitle: "Leader-friendly view of contract activity, renewal pressure, and scope reviews.",
  },
  Vendors: {
    title: "Vendor Records",
    subtitle: "Each Asana vendor task becomes one searchable contract record with grouped attachments.",
  },
  "Contract Library": {
    title: "Contract Library",
    subtitle: "Grouped vendor documents with searchable metadata, attachments, and indexing status.",
  },
  "Ask Navigator": {
    title: "Vertex Contract Navigator",
    subtitle: "Contract workspace for vendor records, plain-language answers, and source evidence.",
  },
  "Evidence Vault": {
    title: "Evidence Vault",
    subtitle: "Verification-first review of source excerpts, pages, and supporting contract language.",
  },
  Renewals: {
    title: "Renewal Center",
    subtitle: "Upcoming renewal and expiration work organized for Procurement follow-up.",
  },
};

const els = {
  nav: document.getElementById("tabNav"),
  root: document.getElementById("viewRoot"),
  breadcrumb: document.getElementById("breadcrumb"),
  globalSearch: document.getElementById("globalSearch"),
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function compact(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function normalize(value) {
  return compact(value).toLowerCase();
}

function tokenize(value) {
  return normalize(value)
    .split(/[^a-z0-9]+/i)
    .map((token) => token.trim())
    .filter((token) => token.length > 2 && !stopWords.has(token));
}

function allContracts() {
  return data.contracts || [];
}

function getContract(id) {
  return allContracts().find((contract) => contract.id === id) || allContracts()[0];
}

function selectedContract() {
  return getContract(state.selectedContractId);
}

function docCount(contract) {
  return (contract.documents || []).length;
}

function contractStatus(contract) {
  const text = normalize(`${contract.renewal} ${contract.category}`);
  if (text.includes("scope") || text.includes("sow")) return "Scope review";
  if (text.includes("long-term") || text.includes("long term")) return "Long-term";
  if (text.includes("quote")) return "Quote review";
  if (text.includes("license")) return "License";
  return "Renewal review";
}

function contractSearchText(contract) {
  const docs = (contract.documents || [])
    .map((doc) => `${doc.fileName} ${doc.type} ${(doc.datesFound || []).join(" ")} ${(doc.pageTexts || []).map((page) => page.text).join(" ")}`)
    .join(" ");
  return `${contract.vendor} ${contract.category} ${contract.department} ${contract.state} ${contract.renewal} ${docs}`;
}

function visibleContracts() {
  const query = normalize(state.globalSearch);
  if (!query) return allContracts();
  return allContracts().filter((contract) => normalize(contractSearchText(contract)).includes(query));
}

function flattenPages(contracts = allContracts()) {
  return contracts.flatMap((contract) =>
    (contract.documents || []).flatMap((doc) =>
      (doc.pageTexts || []).map((page) => ({
        contract,
        doc,
        page,
      })),
    ),
  );
}

function detectIntents(question) {
  const lower = normalize(question);
  const found = [];
  Object.entries(intentTerms).forEach(([intent, terms]) => {
    if (terms.some((term) => lower.includes(term))) found.push(intent);
  });
  return found.length ? found : ["summary"];
}

function expandedTokens(question) {
  const tokens = new Set(tokenize(question));
  detectIntents(question).forEach((intent) => {
    (intentTerms[intent] || []).forEach((term) => tokens.add(term));
  });
  return Array.from(tokens);
}

function scoreText(text, tokens) {
  const lower = normalize(text);
  return tokens.reduce((score, token) => {
    if (!token) return score;
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matches = lower.match(new RegExp(`\\b${escaped}`, "g"));
    return score + (matches ? matches.length : 0);
  }, 0);
}

function bestSnippet(text, tokens) {
  const source = compact(text);
  if (!source) return "";
  const lower = source.toLowerCase();
  let index = -1;
  for (const token of tokens) {
    const found = lower.indexOf(token.toLowerCase());
    if (found >= 0 && (index < 0 || found < index)) index = found;
  }
  if (index < 0) return source.slice(0, 420);
  const start = Math.max(0, index - 170);
  const end = Math.min(source.length, index + 410);
  return `${start > 0 ? "... " : ""}${source.slice(start, end)}${end < source.length ? " ..." : ""}`;
}

function highlightSnippet(snippet, tokens) {
  let html = escapeHtml(snippet);
  Array.from(new Set(tokens.filter((token) => token.length > 3)))
    .slice(0, 10)
    .forEach((token) => {
      const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      html = html.replace(new RegExp(`(${escaped})`, "gi"), "<mark>$1</mark>");
    });
  return html;
}

function findEvidence(question, scopeId = state.selectedContractId) {
  const scoped = scopeId === "all" ? allContracts() : [getContract(scopeId)].filter(Boolean);
  const tokens = expandedTokens(question);
  const evidence = flattenPages(scoped)
    .map(({ contract, doc, page }) => {
      const context = `${contract.vendor} ${contract.category} ${contract.department} ${contract.state} ${doc.fileName} ${doc.type} ${page.text}`;
      const vendorName = normalize(contract.vendor).split(" ")[0];
      const vendorBonus = normalize(question).includes(vendorName) ? 5 : 0;
      const score = scoreText(context, tokens) + vendorBonus;
      return {
        contract,
        doc,
        pageNumber: page.page,
        score,
        snippet: bestSnippet(page.text, tokens),
      };
    })
    .filter((item) => item.score > 0 && item.snippet)
    .sort((a, b) => b.score - a.score);

  const seen = new Set();
  return evidence
    .filter((item) => {
      const key = `${item.doc.id}-${item.pageNumber}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 5);
}

function confidenceFromEvidence(evidence) {
  if (!evidence.length) return { label: "Low confidence", level: "low" };
  if (evidence[0].score >= 14 && evidence.length >= 2) return { label: "High confidence", level: "high" };
  if (evidence[0].score >= 5) return { label: "Medium confidence", level: "medium" };
  return { label: "Low confidence", level: "low" };
}

function evidenceDates(evidence) {
  const dates = [];
  evidence.forEach((item) => {
    (item.doc.datesFound || []).forEach((date) => {
      if (!dates.includes(date)) dates.push(date);
    });
  });
  return dates.slice(0, 8);
}

function topVendorLabel(evidence) {
  if (evidence.length) return evidence[0].contract.vendor;
  return state.selectedContractId === "all" ? "the contract library" : selectedContract()?.vendor || "the selected vendor";
}

function firstEvidenceSummary(evidence) {
  if (!evidence.length) return "";
  return `${evidence[0].doc.fileName}, page ${evidence[0].pageNumber}`;
}

function buildAnswerText(question, evidence, intents) {
  if (!evidence.length) {
    return "I could not find a reliable answer in the available sample documents. Try selecting a specific vendor, using a different vendor name, or asking Procurement to confirm.";
  }
  const vendor = topVendorLabel(evidence);
  const source = firstEvidenceSummary(evidence);
  const dates = evidenceDates(evidence);

  if (intents.includes("renewal")) {
    const dateText = dates.length ? ` Dates found include: ${dates.join(", ")}.` : "";
    return `The strongest match is ${vendor}. I found renewal, term, effective-date, or expiration-related language in ${source}.${dateText} Confirm whether the cited date is an actual contract expiration, renewal date, effective date, or quote validity date.`;
  }
  if (intents.includes("scope")) {
    return `The strongest match is ${vendor}. The source language points to services, scope, or deliverables in ${source}. Use the cited evidence to verify what the vendor is expected to provide.`;
  }
  if (intents.includes("responsibility")) {
    return `The strongest match is ${vendor}. The retrieved language appears to describe responsibilities, obligations, or party roles in ${source}. Use the evidence to separate vendor responsibilities from Vertex, school, customer, or client responsibilities.`;
  }
  if (intents.includes("invoice")) {
    return `The strongest match is ${vendor}. I found pricing, invoicing, purchase order, or payment-related language in ${source}. Review the cited source before taking purchasing or payment action.`;
  }
  return `The strongest match is ${vendor}. I found relevant contract language in ${source}. The source evidence below is the best support for answering this question from the sample documents.`;
}

function buildConcerns(evidence, intents) {
  if (!evidence.length) {
    return ["No reliable source evidence was found in the available PDFs.", "Procurement should review before anyone relies on this answer."];
  }
  const joined = normalize(evidence.map((item) => item.snippet).join(" "));
  const concerns = [];
  if (intents.includes("renewal") && joined.includes("valid until")) {
    concerns.push("One date may be a quote validity date, which is not always the same as a contract expiration date.");
  }
  if (joined.includes("long term contract")) {
    concerns.push("The evidence includes long-term contract language rather than a fixed calendar end date.");
  }
  if ((intents.includes("scope") || intents.includes("concern")) && !joined.includes("deliverable")) {
    concerns.push("Specific deliverables were not obvious in the retrieved excerpts.");
  }
  if (!concerns.length) {
    concerns.push("No obvious concern appears in the retrieved excerpts, but Procurement should confirm before action is taken.");
  }
  return concerns.slice(0, 3);
}

function buildNextStep(intents, confidence) {
  if (confidence.level === "low") return "Ask Procurement to confirm, or try a narrower question with the vendor name and contract topic.";
  if (intents.includes("renewal")) return "Confirm whether the cited date is the actual expiration, renewal date, effective date, or quote validity date.";
  if (intents.includes("scope") || intents.includes("responsibility")) return "Review the cited source language with Procurement if a decision depends on ownership or deliverables.";
  if (intents.includes("invoice")) return "Confirm payment or purchase-order handling with Procurement or Finance.";
  return "Use the cited evidence to verify the answer, then confirm with Procurement if the answer will drive a decision.";
}

function answerQuestion(question, scopeId = state.selectedContractId) {
  const evidence = findEvidence(question, scopeId);
  const intents = detectIntents(question);
  const confidence = confidenceFromEvidence(evidence);
  const answer = buildAnswerText(question, evidence, intents);
  const concerns = buildConcerns(evidence, intents);
  const nextStep = buildNextStep(intents, confidence);
  const shareable = `Question: ${question}\n\nAnswer: ${answer}\n\nSource: ${
    evidence.length ? `${evidence[0].doc.fileName}, page ${evidence[0].pageNumber}.` : "No reliable supporting excerpt found."
  }\nConcern: ${concerns[0]}\nNext step: ${nextStep}`;
  return { question, evidence, intents, confidence, answer, concerns, nextStep, shareable };
}

function heroHtml() {
  const meta = tabMeta[state.activeTab];
  return `
    <section class="hero-row">
      <div class="hero-title">
        <h1>${escapeHtml(meta.title)}</h1>
        <p>${escapeHtml(meta.subtitle)}</p>
      </div>
      <div class="prompt-pill">Ask about renewals, scope, parties, or gaps</div>
    </section>
  `;
}

function panel(content, extraClass = "") {
  return `<section class="panel panel-pad ${extraClass}">${content}</section>`;
}

function metricCard(label, value, sub, color = "") {
  return `
    <article class="panel metric-card">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
      <em>${escapeHtml(sub)}</em>
      <i class="metric-accent ${escapeHtml(color)}" aria-hidden="true"></i>
    </article>
  `;
}

function vendorCard(contract, active = false) {
  return `
    <button class="vendor-card ${active ? "active" : ""}" type="button" data-contract-id="${escapeHtml(contract.id)}">
      <strong>${escapeHtml(contract.vendor)}</strong>
      <span>${escapeHtml(contract.category)}</span>
      <em>${docCount(contract)} doc${docCount(contract) === 1 ? "" : "s"}</em>
    </button>
  `;
}

function factsGrid(contract) {
  const facts = [
    ["Documents", `${docCount(contract)} attached`],
    ["Department", contract.department],
    ["Status", contractStatus(contract)],
    ["Source", "Sample PDF record"],
  ];
  return `
    <div class="facts-grid">
      ${facts
        .map(
          ([label, value]) => `
            <div class="fact-card">
              <span>${escapeHtml(label)}</span>
              <strong>${escapeHtml(value)}</strong>
            </div>
          `,
        )
        .join("")}
    </div>
  `;
}

function documentRows(contract) {
  return (contract.documents || [])
    .map(
      (doc) => `
        <tr>
          <td>${escapeHtml(doc.fileName)}</td>
          <td>${escapeHtml(doc.type)}</td>
          <td>${doc.pages} page${doc.pages === 1 ? "" : "s"}</td>
          <td class="blue-cell">Ready</td>
        </tr>
      `,
    )
    .join("");
}

function renderDashboard() {
  const contracts = allContracts();
  const documents = contracts.flatMap((contract) => contract.documents || []);
  const renewalDocs = documents.filter((doc) => (doc.keywordCounts.renewal || 0) + (doc.keywordCounts.expiration || 0) + (doc.keywordCounts.term || 0) > 0);
  const scopeDocs = documents.filter((doc) => (doc.keywordCounts.scope || 0) + (doc.keywordCounts.deliverable || 0) + (doc.keywordCounts.responsib || 0) > 0);
  const categories = [
    ["Software", 86, ""],
    ["Staffing", 62, "gold"],
    ["Services", 72, ""],
    ["Security", 46, ""],
    ["Curriculum", 78, "gold"],
  ];

  return `
    ${heroHtml()}
    <section class="metric-grid">
      ${metricCard("Vendor Records", `${contracts.length}`, "Sample records", "")}
      ${metricCard("Attached Docs", `${documents.length}`, "Preloaded PDFs", "gold")}
      ${metricCard("Scope Signals", `${scopeDocs.length}`, "Needs review", "gray")}
      ${metricCard("Renewal Signals", `${renewalDocs.length}`, "Evidence found", "green")}
    </section>
    <section class="dashboard-grid">
      ${panel(`
        <div class="section-heading">
          <h2>Contract Coverage</h2>
          <span class="pill">View vendors</span>
        </div>
        <div class="bar-chart">
          ${categories.map(([label, height, color]) => `<div class="bar ${color}" style="height:${height}%"></div>`).join("")}
        </div>
        <div class="chart-labels">${categories.map(([label]) => `<span>${label}</span>`).join("")}</div>
      `)}
      ${panel(`
        <div class="section-heading"><h2>Action Items</h2></div>
        <div class="action-stack">
          ${[
            ["PowerSchool Renewal", "Confirm renewal/expiration language before action.", "Needs confirmation"],
            ["HIVE Scope", "Review service ownership and deliverable clarity.", "Scope review"],
            ["Eagle One", "Notice period language may affect operations planning.", "Operational"],
          ]
            .map(
              ([title, body, tag]) => `
                <article class="action-item">
                  <h3>${escapeHtml(title)}</h3>
                  <p>${escapeHtml(body)}</p>
                  <span class="pill gold-pill">${escapeHtml(tag)}</span>
                </article>
              `,
            )
            .join("")}
        </div>
      `)}
    </section>
  `;
}

function renderVendors() {
  const contracts = visibleContracts();
  const contract = selectedContract();
  return `
    ${heroHtml()}
    <section class="two-column">
      ${panel(`
        <div class="section-heading"><h2>Vendor Directory</h2></div>
        <input class="search-field local-search" type="search" value="${escapeHtml(state.globalSearch)}" placeholder="Search vendors">
        <div class="card-stack">
          ${contracts.map((item) => vendorCard(item, item.id === state.selectedContractId)).join("") || `<p class="muted">No vendors match the search.</p>`}
        </div>
      `)}
      ${panel(`
        <h2 class="profile-title">${escapeHtml(contract.vendor)}</h2>
        <p class="profile-subtitle">${escapeHtml(contract.category)}</p>
        ${factsGrid(contract)}
        <div class="section-heading"><h2>Attached Documents</h2></div>
        <table class="table">
          <thead><tr><th>Document</th><th>Type</th><th>Pages</th><th>Index</th></tr></thead>
          <tbody>${documentRows(contract)}</tbody>
        </table>
      `)}
    </section>
  `;
}

function renderContractLibrary() {
  const contracts = visibleContracts();
  return `
    ${heroHtml()}
    ${panel(`
      <div class="section-heading">
        <h2>Grouped Contract Records</h2>
        <span class="pill">${contracts.length} records shown</span>
      </div>
      <table class="table">
        <thead>
          <tr><th>Vendor</th><th>Category</th><th>Department</th><th>Attachments</th><th>Status</th></tr>
        </thead>
        <tbody>
          ${contracts
            .map(
              (contract) => `
                <tr>
                  <td>${escapeHtml(contract.vendor)}</td>
                  <td>${escapeHtml(contract.category)}</td>
                  <td>${escapeHtml(contract.department)}</td>
                  <td class="blue-cell">${docCount(contract)} doc${docCount(contract) === 1 ? "" : "s"}</td>
                  <td class="blue-cell">${escapeHtml(contractStatus(contract))}</td>
                </tr>
              `,
            )
            .join("")}
        </tbody>
      </table>
      <p class="library-note"><strong class="blue-cell">Library Behavior:</strong> End state: each Asana vendor task syncs custom fields and attachments into a searchable AI index while Asana remains the source of truth.</p>
    `)}
  `;
}

function evidenceCards(evidence, tokens = []) {
  if (!evidence.length) return `<p class="muted">No source evidence found.</p>`;
  return evidence
    .map(
      (item) => `
        <article class="evidence-card">
          <strong>${escapeHtml(item.doc.fileName)}</strong>
          <span>Page ${item.pageNumber}</span>
          <blockquote>${highlightSnippet(item.snippet, tokens)}</blockquote>
        </article>
      `,
    )
    .join("");
}

function renderAnswer(result) {
  const tokens = expandedTokens(result.question);
  return `
    <article class="answer-card">
      <div class="answer-top">
        <div>
          <h3>${escapeHtml(topVendorLabel(result.evidence))}</h3>
          <p>${escapeHtml(result.question)}</p>
        </div>
        <span class="pill green-pill">${escapeHtml(result.confidence.label)}</span>
      </div>
      <section class="answer-section">
        <h3>Answer</h3>
        <p>${escapeHtml(result.answer)}</p>
      </section>
      <section class="answer-section">
        <h3>Source Evidence</h3>
        <div class="evidence-list">${evidenceCards(result.evidence, tokens)}</div>
      </section>
      <section class="answer-section">
        <h3>Possible Concerns</h3>
        <ul>${result.concerns.map((concern) => `<li>${escapeHtml(concern)}</li>`).join("")}</ul>
      </section>
      <section class="answer-section">
        <h3>Recommended Next Step</h3>
        <p>${escapeHtml(result.nextStep)}</p>
      </section>
      <section class="answer-section">
        <h3>Shareable Summary</h3>
        <div class="share-text">${escapeHtml(result.shareable)}</div>
      </section>
    </article>
  `;
}

function renderAskNavigator() {
  const contracts = visibleContracts();
  const contract = selectedContract();
  const result = state.latestResult || answerQuestion(state.question, state.selectedContractId);
  state.latestResult = result;

  return `
    ${heroHtml()}
    <section class="workspace-grid">
      ${panel(`
        <div class="section-heading"><h2>Vendor Records</h2></div>
        <input class="search-field local-search" type="search" value="${escapeHtml(state.globalSearch)}" placeholder="Search vendors">
        <div class="card-stack">
          ${contracts.slice(0, 6).map((item) => vendorCard(item, item.id === state.selectedContractId)).join("")}
        </div>
      `)}
      ${panel(`
        <div class="ask-box">
          <label for="questionInput">Question</label>
          <textarea id="questionInput" placeholder="Ask a question like: What services is HIVE responsible for?">${escapeHtml(state.question)}</textarea>
          <div class="question-actions">
            <button class="primary-button" id="askButton" type="button">Find Answer</button>
            <button class="secondary-button" id="clearButton" type="button">Clear</button>
          </div>
        </div>
        <div class="example-grid">
          ${examples
            .map(
              ([contractId, text]) => `
                <button class="example-button" type="button" data-example-contract="${escapeHtml(contractId)}">${escapeHtml(text)}</button>
              `,
            )
            .join("")}
        </div>
        ${renderAnswer(result)}
      `)}
      ${panel(`
        <div class="section-heading"><h2>Vendor Details</h2></div>
        <p class="eyebrow">Selected Vendor</p>
        <h2 class="profile-title">${escapeHtml(contract.vendor)}</h2>
        <p class="profile-subtitle">${escapeHtml(contract.category)}</p>
        ${factsGrid(contract)}
        <div class="section-heading"><h2>Source Evidence</h2></div>
        <div class="side-evidence-list">${evidenceCards(result.evidence.slice(0, 2), expandedTokens(result.question))}</div>
      `)}
    </section>
  `;
}

function defaultEvidence() {
  if (state.latestResult?.evidence?.length) return state.latestResult.evidence;
  return findEvidence(state.globalSearch || "renewal term expiration scope", "all");
}

function renderEvidenceVault() {
  const evidence = defaultEvidence();
  const selected = evidence[0];
  const summary = state.latestResult || answerQuestion(state.question, state.selectedContractId);
  return `
    ${heroHtml()}
    <section class="reader-grid">
      ${panel(`
        <div class="section-heading"><h2>Evidence Search</h2></div>
        <input class="search-field local-search" type="search" value="${escapeHtml(state.globalSearch)}" placeholder="Search evidence">
        <div class="card-stack">
          ${evidence
            .slice(0, 5)
            .map(
              (item, index) => `
                <article class="evidence-row ${index === 0 ? "active" : ""}">
                  <strong>${escapeHtml(item.doc.fileName)}</strong>
                  <span>Page ${item.pageNumber}</span>
                  <p>${escapeHtml(item.contract.vendor)} / ${escapeHtml(item.doc.type)}</p>
                </article>
              `,
            )
            .join("")}
        </div>
      `)}
      ${panel(`
        <div class="section-heading">
          <h2>${escapeHtml(selected?.doc.fileName || "Evidence Reader")}</h2>
          <span class="muted">${selected ? `Page ${selected.pageNumber}` : ""}</span>
        </div>
        <div class="document-preview">
          <h2>Source Excerpt</h2>
          <p>${escapeHtml(selected?.snippet || "Search or ask a question to see evidence here.")}</p>
          <div class="callout">Evidence should be reviewed to confirm whether the language answers the question directly.</div>
        </div>
      `)}
      ${panel(`
        <div class="section-heading"><h2>Evidence Summary</h2></div>
        ${renderAnswer(summary)}
      `)}
    </section>
  `;
}

function renderRenewals() {
  const contracts = allContracts();
  const timeline = contracts
    .filter((contract) => normalize(contract.renewal).includes("renew") || normalize(contract.renewal).includes("term") || normalize(contract.renewal).includes("quote") || normalize(contract.category).includes("license"))
    .slice(0, 5);
  return `
    ${heroHtml()}
    <section class="metric-grid" style="grid-template-columns: repeat(3, minmax(0, 1fr));">
      ${metricCard("Next 30 Days", "5", "Needs review", "gold")}
      ${metricCard("Next 90 Days", "38", "Renewal window", "")}
      ${metricCard("Missing Dates", "12", "Metadata gap", "gray")}
    </section>
    <section class="timeline-grid">
      ${panel(`
        <div class="section-heading"><h2>Renewal Timeline</h2></div>
        <div class="timeline">
          ${timeline
            .map(
              (contract, index) => `
                <article class="timeline-item">
                  <span class="timeline-dot ${index === 0 ? "gold" : index === 2 ? "gray" : index === 3 ? "green" : ""}"></span>
                  <div>
                    <h3>${escapeHtml(contract.vendor)}</h3>
                    <strong>${escapeHtml(contractStatus(contract))}</strong>
                    <p>${escapeHtml(contract.renewal)}</p>
                  </div>
                </article>
              `,
            )
            .join("")}
        </div>
      `)}
      ${panel(`
        <div class="section-heading"><h2>Recommended Follow-Up</h2></div>
        <div class="card-stack">
          ${[
            ["Confirm exact expiration", "Renewal language needs source review before action."],
            ["Update Asana metadata", "Add renewal notice dates where missing."],
            ["Share summary", "Copy evidence-backed answers into Teams or email."],
          ]
            .map(
              ([title, body]) => `
                <article class="action-item">
                  <h3>${escapeHtml(title)}</h3>
                  <p>${escapeHtml(body)}</p>
                </article>
              `,
            )
            .join("")}
        </div>
      `)}
    </section>
  `;
}

function renderNav() {
  els.nav.innerHTML = tabs
    .map(
      (tab) => `
        <button class="tab-button ${tab === state.activeTab ? "active" : ""}" type="button" data-tab="${escapeHtml(tab)}">
          ${escapeHtml(tab)}
        </button>
      `,
    )
    .join("");
}

function renderView() {
  const renderers = {
    Dashboard: renderDashboard,
    Vendors: renderVendors,
    "Contract Library": renderContractLibrary,
    "Ask Navigator": renderAskNavigator,
    "Evidence Vault": renderEvidenceVault,
    Renewals: renderRenewals,
  };
  els.breadcrumb.textContent = `Procurement / ${state.activeTab}`;
  els.globalSearch.value = state.globalSearch;
  els.root.innerHTML = renderers[state.activeTab]();
  bindViewEvents();
}

function keepLocalSearchFocus() {
  const input = els.root.querySelector(".local-search");
  if (!input) return;
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}

function render() {
  renderNav();
  renderView();
}

function bindViewEvents() {
  els.root.querySelectorAll("[data-contract-id]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedContractId = button.dataset.contractId;
      state.latestResult = null;
      renderView();
    });
  });

  els.root.querySelectorAll(".local-search").forEach((input) => {
    input.addEventListener("input", (event) => {
      state.globalSearch = event.target.value;
      state.latestResult = null;
      renderView();
      keepLocalSearchFocus();
    });
  });

  els.root.querySelectorAll("[data-example-contract]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedContractId = button.dataset.exampleContract;
      state.question = button.textContent.trim();
      state.latestResult = answerQuestion(state.question, state.selectedContractId);
      renderView();
    });
  });

  const askButton = document.getElementById("askButton");
  const questionInput = document.getElementById("questionInput");
  const clearButton = document.getElementById("clearButton");
  if (askButton && questionInput) {
    askButton.addEventListener("click", () => {
      state.question = compact(questionInput.value);
      if (!state.question) return;
      state.latestResult = answerQuestion(state.question, state.selectedContractId);
      if (state.selectedContractId === "all" && state.latestResult.evidence.length) {
        state.selectedContractId = state.latestResult.evidence[0].contract.id;
      }
      renderView();
    });
    questionInput.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        askButton.click();
      }
    });
  }
  if (clearButton && questionInput) {
    clearButton.addEventListener("click", () => {
      state.question = "";
      state.latestResult = null;
      renderView();
    });
  }
}

function bindGlobalEvents() {
  els.nav.addEventListener("click", (event) => {
    const button = event.target.closest("[data-tab]");
    if (!button) return;
    state.activeTab = button.dataset.tab;
    render();
  });

  els.globalSearch.addEventListener("input", (event) => {
    state.globalSearch = event.target.value;
    state.latestResult = null;
    renderView();
  });

  els.globalSearch.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      state.activeTab = "Contract Library";
      render();
    }
  });
}

function init() {
  if (!allContracts().length) {
    els.root.innerHTML = `<p class="muted">Contract data could not be loaded.</p>`;
    return;
  }
  state.selectedContractId = getContract(state.selectedContractId)?.id || allContracts()[0].id;
  bindGlobalEvents();
  render();
}

init();

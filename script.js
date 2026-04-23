/* ════════════════════════════════════════════════════
   TRUTHCHAIN — Complete Application Logic
   Blockchain · AI · IPFS · Verification · Chatbot
════════════════════════════════════════════════════ */

'use strict';

/* ─── MOCK DATABASE ─── */
const MOCK_DB = [
  { username: 'satoshi_real', platform: 'twitter', wallet: '0x4e9ce36e442e55ecd9025b9a6e0d88485d628a67', followers: 482000, age: '8 years', reports: 0, linked: ['instagram', 'telegram'], trustScore: 97, status: 'verified' },
  { username: 'vitalik_eth', platform: 'twitter', wallet: '0xd8da6bf26964af9d7eed9e03e53415d37aa96045', followers: 5100000, age: '10 years', reports: 0, linked: ['discord'], trustScore: 99, status: 'verified' },
  { username: 'elonmusk_nft', platform: 'instagram', wallet: '0x1234abcd5678ef901234abcd5678ef9012345678', followers: 120, age: '3 days', reports: 47, linked: [], trustScore: 8, status: 'flagged' },
  { username: 'crypto_whale99', platform: 'telegram', wallet: '0xabcdef1234567890abcdef1234567890abcdef12', followers: 880, age: '6 months', reports: 12, linked: ['twitter'], trustScore: 42, status: 'suspicious' },
  { username: 'NFT_dropper_free', platform: 'discord', wallet: '0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef', followers: 301, age: '2 weeks', reports: 33, linked: [], trustScore: 15, status: 'flagged' },
  { username: 'alice_blockchain', platform: 'twitter', wallet: '0xf1f2f3f4f5f6f7f8f9fafbfcfdfeff0001020304', followers: 12300, age: '4 years', reports: 1, linked: ['instagram'], trustScore: 88, status: 'verified' },
  { username: 'web3_influencer', platform: 'instagram', wallet: '0xaaabbbcccdddeeefffaaabbbcccdddeeefffaaab', followers: 4500, age: '1 year', reports: 8, linked: ['telegram'], trustScore: 58, status: 'suspicious' },
  { username: 'nft_scammer_2024', platform: 'twitter', wallet: '0x0101010101010101010101010101010101010101', followers: 55, age: '5 days', reports: 61, linked: [], trustScore: 4, status: 'flagged' },
];

/* ─── WALLET ADDRESSES POOL ─── */
const WALLET_POOL = [
  '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
  '0x2B5AD5c4795c026514f8317c7a215E218DcCD6cF',
  '0x6E0d01A76C3Cf4288372a29124A26D4353EE51BE',
  '0xE44FfED72710dE624FeE8DC2Ca7d22c2A68A7660',
  '0xACa94ef8bD5ffEE41947b4585a84BdA5a3d3DA6E',
];

/* ─── GLOBAL STATE ─── */
const state = {
  currentProfile: null,
  walletConnected: false,
  walletAddress: '',
  reportCounts: JSON.parse(localStorage.getItem('tc_reports') || '{}'),
  history: JSON.parse(localStorage.getItem('tc_history') || '[]'),
  dashboardStats: JSON.parse(localStorage.getItem('tc_dash') || JSON.stringify({ total: 0, verified: 0, fake: 0, suspicious: 0 })),
  blocks: JSON.parse(localStorage.getItem('tc_blocks') || '[]'),
  liveDetections: JSON.parse(localStorage.getItem('tc_live') || '[]'),
  selectedPlatforms: ['twitter'],
  compareRows: 2,
};

/* ─── UTILITY FUNCTIONS ─── */
function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function genHash(prefix = '0x', len = 64) {
  const chars = '0123456789abcdef';
  let h = prefix;
  for (let i = 0; i < len; i++) h += chars[Math.floor(Math.random() * 16)];
  return h;
}

function genIPFS() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let h = 'Qm';
  for (let i = 0; i < 44; i++) h += chars[Math.floor(Math.random() * chars.length)];
  return h;
}

function genBlockHash() { return genHash('0x', 40); }
function genTxHash() { return genHash('0x', 64); }

function timeAgo(ts) {
  const diff = (Date.now() - ts) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function getInitials(name) {
  return name.replace('@', '').slice(0, 2).toUpperCase();
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

/* ─── TOAST NOTIFICATIONS ─── */
function showToast(message, type = 'info', duration = 3500) {
  const icons = { success: '✅', error: '🚨', warn: '⚠️', info: 'ℹ️' };
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  toast.onclick = () => removeToast(toast);
  container.appendChild(toast);
  setTimeout(() => removeToast(toast), duration);
}

function removeToast(el) {
  el.style.animation = 'toastOut 0.3s ease forwards';
  setTimeout(() => el.remove(), 300);
}

/* ─── NAVIGATION ─── */
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const target = document.getElementById(`page-${page}`);
  if (target) { target.classList.add('active'); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  const navLink = document.querySelector(`[data-page="${page}"]`);
  if (navLink) navLink.classList.add('active');
  if (page === 'dashboard') refreshDashboard();
  // Close mobile menu
  document.getElementById('navLinks').classList.remove('open');
}

document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    navigateTo(link.dataset.page);
  });
});

document.getElementById('hamburger').addEventListener('click', () => {
  document.getElementById('navLinks').classList.toggle('open');
});

/* ─── THEME TOGGLE ─── */
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
let isDark = true;
themeToggle.addEventListener('click', () => {
  isDark = !isDark;
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  themeIcon.textContent = isDark ? '☾' : '☀';
});

/* ─── WALLET CONNECT ─── */
document.getElementById('walletBtn').addEventListener('click', () => {
  if (state.walletConnected) {
    state.walletConnected = false;
    state.walletAddress = '';
    document.getElementById('walletText').textContent = 'Connect Wallet';
    showToast('Wallet disconnected', 'warn');
    return;
  }
  const addr = WALLET_POOL[rand(0, WALLET_POOL.length - 1)];
  state.walletConnected = true;
  state.walletAddress = addr;
  const short = addr.slice(0, 6) + '…' + addr.slice(-4);
  document.getElementById('walletText').textContent = short;
  showToast(`Wallet connected: ${short}`, 'success');
});

/* ─── STAT COUNTER ANIMATION ─── */
function animateCounters() {
  document.querySelectorAll('[data-target]').forEach(el => {
    const target = parseInt(el.dataset.target);
    let current = 0;
    const step = Math.ceil(target / 60);
    const timer = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = current.toLocaleString();
      if (current >= target) clearInterval(timer);
    }, 16);
  });
}
setTimeout(animateCounters, 400);

/* ─── DASHBOARD STAT COUNTERS ─── */
function animateDashStat(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let cur = 0;
  const step = Math.ceil(target / 40);
  const t = setInterval(() => {
    cur = Math.min(cur + step, target);
    el.textContent = cur.toLocaleString();
    if (cur >= target) clearInterval(t);
  }, 20);
}

/* ─── TICKER SETUP ─── */
const TICKER_DATA = [
  { user: '@crypto_alice', platform: 'Twitter', status: 'verified' },
  { user: '@nft_scam99', platform: 'Instagram', status: 'flagged' },
  { user: '@blockchain_bob', platform: 'Discord', status: 'verified' },
  { user: '@metaverse_fake', platform: 'Telegram', status: 'suspicious' },
  { user: '@defi_wizard', platform: 'Twitter', status: 'verified' },
  { user: '@pump_dump42', platform: 'Instagram', status: 'flagged' },
  { user: '@web3_anna', platform: 'Discord', status: 'verified' },
  { user: '@free_nft_now', platform: 'Telegram', status: 'flagged' },
  { user: '@satoshi_clone', platform: 'Twitter', status: 'suspicious' },
  { user: '@hodl_forever', platform: 'Twitter', status: 'verified' },
];

function buildTicker() {
  const icons = { verified: '✅', flagged: '🚨', suspicious: '⚠️' };
  const html = TICKER_DATA.map(t =>
    `<div class="ticker-item">
      ${icons[t.status]}
      <span>${t.user}</span>
      <span style="color:var(--text3)">·</span>
      <span>${t.platform}</span>
      <span style="color:var(--text3)">·</span>
      <span class="t-status ${t.status}">${t.status.toUpperCase()}</span>
    </div>`
  ).join('');
  ['tickerItems', 'tickerItems2'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  });
}
buildTicker();

/* ─── PLATFORM PILLS ─── */
document.querySelectorAll('.platform-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    const p = pill.dataset.platform;
    if (state.selectedPlatforms.includes(p)) {
      if (state.selectedPlatforms.length === 1) return;
      state.selectedPlatforms = state.selectedPlatforms.filter(x => x !== p);
      pill.classList.remove('active');
    } else {
      state.selectedPlatforms.push(p);
      pill.classList.add('active');
    }
  });
});

/* ─── FAKE PROFILE DETECTION LOGIC ─── */
function detectFakeProfile(query, platform) {
  const normalized = query.toLowerCase().replace(/[@\s]/g, '');

  // Check mock DB first
  const dbMatch = MOCK_DB.find(p =>
    p.username.toLowerCase() === normalized ||
    p.wallet.toLowerCase() === normalized ||
    (query.endsWith('.eth') && p.username.includes(normalized.replace('.eth', '')))
  );

  if (dbMatch) {
    // Apply report counts from localStorage
    const reportCount = state.reportCounts[dbMatch.username] || 0;
    const adjustedScore = Math.max(0, dbMatch.trustScore - (reportCount * 5));
    let adjustedStatus = dbMatch.status;
    if (reportCount >= 3 && adjustedStatus === 'verified') adjustedStatus = 'suspicious';
    if (reportCount >= 6) adjustedStatus = 'flagged';
    return { ...dbMatch, trustScore: adjustedScore, status: adjustedStatus, isNew: false };
  }

  // AI simulation for unknown profiles
  const suspiciousKeywords = ['free', 'nft', 'giveaway', 'airdrop', 'scam', 'clone', 'real', 'official', 'fake', 'drop', 'pump', 'dump'];
  const hasSuspiciousName = suspiciousKeywords.some(k => normalized.includes(k));
  const hasNumberSuffix = /\d{3,}$/.test(normalized);
  const isNewLooking = normalized.length < 5 || normalized.length > 20;
  const reports = rand(0, 15);
  let trustScore = rand(50, 95);
  let status = 'verified';

  if (hasSuspiciousName) { trustScore -= 30; }
  if (hasNumberSuffix) { trustScore -= 15; }
  if (isNewLooking) { trustScore -= 10; }
  if (reports > 8) { trustScore -= 20; }

  trustScore = Math.max(2, Math.min(99, trustScore));
  if (trustScore < 30) status = 'flagged';
  else if (trustScore < 60) status = 'suspicious';

  return {
    username: query,
    platform: platform,
    wallet: genHash('0x', 40),
    followers: rand(50, 500000),
    age: `${rand(1, 8)} ${rand(0,1) ? 'days' : 'months'}`,
    reports: reports,
    linked: [],
    trustScore,
    status,
    isNew: true,
  };
}

/* ─── RISK FLAGS GENERATOR ─── */
function generateRiskFlags(profile) {
  const flags = [];
  if (profile.reports > 5) flags.push(`${profile.reports} community reports filed`);
  if (profile.trustScore < 50) flags.push('Trust score critically low');
  if (profile.age.includes('day') || profile.age.includes('week')) flags.push('Account created very recently');
  if (profile.followers < 200) flags.push('Unusually low follower count');
  if (!profile.linked || profile.linked.length === 0) flags.push('No cross-platform presence');
  if (/\d{3,}/.test(profile.username)) flags.push('Username contains suspicious numeric suffix');
  const suspWords = ['free', 'nft', 'giveaway', 'real', 'official', 'clone'];
  if (suspWords.some(w => profile.username.toLowerCase().includes(w))) flags.push('Username contains impersonation keywords');
  if (profile.status === 'flagged') flags.push('Profile matches known fake account patterns');
  return flags.length ? flags : ['Minor inconsistencies detected in metadata'];
}

function generatePositiveEvidence(profile) {
  const positive = [];
  if (profile.trustScore > 70) positive.push('High community trust rating');
  if (profile.reports === 0) positive.push('Zero community reports');
  if (profile.age.includes('year')) positive.push('Long-standing account history');
  if (profile.followers > 10000) positive.push(`Strong follower base (${(profile.followers / 1000).toFixed(1)}K)`);
  if (profile.linked && profile.linked.length > 0) positive.push(`Verified on ${profile.linked.length} additional platform(s)`);
  if (profile.wallet) positive.push('On-chain identity record found');
  if (profile.trustScore > 85) positive.push('Behavioral patterns match genuine user');
  return positive.length ? positive : ['Identity record found in blockchain'];
}

function generateWhyFlagged(profile) {
  const reasons = [];
  if (profile.status === 'flagged') {
    reasons.push('This profile exhibits multiple high-confidence indicators of fake identity: ');
    if (profile.reports > 10) reasons.push(`• <strong>${profile.reports} community reports</strong> have been filed, far exceeding the safe threshold of 5.`);
    if (profile.trustScore < 30) reasons.push(`• AI trust score of <strong>${profile.trustScore}/100</strong> indicates severe metadata anomalies.`);
    if (profile.age && (profile.age.includes('day') || profile.age.includes('week'))) reasons.push('• Account is too new to have established a credible social footprint.');
    reasons.push('• Cross-platform identity verification failed across all checked platforms.');
    reasons.push('• Blockchain lookup found no prior verified activity for this identity.');
  } else if (profile.status === 'suspicious') {
    reasons.push('This profile shows some warning signs that require further investigation:');
    if (profile.reports > 3) reasons.push(`• ${profile.reports} reports received — above average for genuine accounts.`);
    reasons.push('• Behavioral patterns show inconsistencies with verified accounts in this category.');
    reasons.push('• Limited cross-platform presence reduces confidence score.');
  }
  return reasons.join('<br/>');
}

/* ─── AI VERIFICATION FLOW ─── */
async function runVerification() {
  const input = document.getElementById('verifyInput').value.trim();
  if (!input) { showToast('Please enter a username, wallet, or ENS domain', 'warn'); return; }

  const btn = document.getElementById('verifyBtn');
  const btnText = document.getElementById('verifyBtnText');
  btn.disabled = true;
  btnText.textContent = 'Analyzing…';

  document.getElementById('resultCard').style.display = 'none';
  const aiPanel = document.getElementById('aiStatePanel');
  aiPanel.style.display = 'block';

  const steps = [
    { el: 'step1', text: 'Fetching metadata from platforms…' },
    { el: 'step2', text: 'Analyzing behavioral patterns…' },
    { el: 'step3', text: 'Cross-checking blockchain identity…' },
    { el: 'step4', text: 'Scoring identity with AI model…' },
    { el: 'step5', text: 'Anchoring result to blockchain…' },
  ];

  const statusEl = document.getElementById('aiStatusText');
  const loadingBar = document.getElementById('loadingBar');

  // Reset steps
  steps.forEach(s => {
    const el = document.getElementById(s.el);
    el.className = 'ai-step-item pending';
    el.textContent = el.textContent.replace('✓ ', '').replace('⟳ ', '');
  });
  loadingBar.style.width = '0%';

  const aiMessages = [
    'Scanning metadata…',
    'Analyzing behavior patterns…',
    'Cross-checking blockchain identity…',
    'Computing trust score…',
    'Finalizing blockchain anchor…',
  ];

  for (let i = 0; i < steps.length; i++) {
    statusEl.textContent = aiMessages[i];
    const stepEl = document.getElementById(steps[i].el);
    stepEl.className = 'ai-step-item running';
    stepEl.textContent = `⟳ ${stepEl.textContent.replace('⟳ ', '')}`;
    loadingBar.style.width = `${((i + 0.5) / steps.length) * 100}%`;
    await sleep(rand(500, 900));
    stepEl.className = 'ai-step-item done';
    const origText = stepEl.textContent.replace('⟳ ', '').replace('✓ ', '');
    stepEl.textContent = `✓ ${origText}`;
  }

  loadingBar.style.width = '100%';
  statusEl.textContent = 'Analysis complete ✓';
  await sleep(400);

  const platform = state.selectedPlatforms[0] || 'twitter';
  const profile = detectFakeProfile(input, platform);
  state.currentProfile = profile;

  // Store in history
  const historyEntry = {
    username: profile.username,
    platform: profile.platform,
    status: profile.status,
    trustScore: profile.trustScore,
    timestamp: Date.now(),
    txHash: genTxHash(),
  };
  state.history.unshift(historyEntry);
  if (state.history.length > 50) state.history.pop();
  localStorage.setItem('tc_history', JSON.stringify(state.history));

  // Update dashboard stats
  state.dashboardStats.total++;
  if (profile.status === 'verified') state.dashboardStats.verified++;
  else if (profile.status === 'flagged') state.dashboardStats.fake++;
  else state.dashboardStats.suspicious++;
  localStorage.setItem('tc_dash', JSON.stringify(state.dashboardStats));

  // Add to live detections
  state.liveDetections.unshift({ ...historyEntry, blockHash: genBlockHash() });
  if (state.liveDetections.length > 20) state.liveDetections.pop();
  localStorage.setItem('tc_live', JSON.stringify(state.liveDetections));

  await sleep(200);
  aiPanel.style.display = 'none';
  displayResult(profile, historyEntry.txHash);

  btn.disabled = false;
  btnText.textContent = 'Run Verification';
}

/* ─── DISPLAY RESULT ─── */
function displayResult(profile, txHash) {
  const card = document.getElementById('resultCard');
  card.style.display = 'block';

  // Avatar
  const avatar = document.getElementById('resultAvatar');
  avatar.textContent = getInitials(profile.username);

  // Identity
  document.getElementById('resultUsername').textContent = '@' + profile.username.replace('@', '');
  document.getElementById('resultPlatform').textContent = `📡 ${profile.platform.charAt(0).toUpperCase() + profile.platform.slice(1)}`;

  // Status badge
  const badge = document.getElementById('resultStatusBadge');
  const badgeMap = {
    verified: { cls: 'badge-verified', text: '✅ VERIFIED' },
    suspicious: { cls: 'badge-suspicious', text: '⚠ SUSPICIOUS' },
    flagged: { cls: 'badge-flagged', text: '🚨 FLAGGED' },
  };
  const bm = badgeMap[profile.status] || badgeMap.suspicious;
  badge.className = 'result-status-badge ' + bm.cls;
  badge.textContent = bm.text;

  // Trust score ring
  const score = profile.trustScore;
  const ringFill = document.getElementById('trustRingFill');
  const circumference = 327;
  const offset = circumference - (score / 100) * circumference;
  ringFill.style.strokeDashoffset = circumference; // reset
  const colorMap = score >= 70 ? '#34d399' : score >= 40 ? '#f59e0b' : '#ff4e6a';
  ringFill.style.stroke = colorMap;
  setTimeout(() => { ringFill.style.strokeDashoffset = offset; }, 100);

  // Animate score number
  const scoreNumEl = document.getElementById('trustScoreNum');
  scoreNumEl.style.color = colorMap;
  let cur = 0;
  const step = Math.ceil(score / 40);
  const timer = setInterval(() => {
    cur = Math.min(cur + step, score);
    scoreNumEl.textContent = cur;
    if (cur >= score) clearInterval(timer);
  }, 20);

  // Meta
  document.getElementById('rFollowers').textContent = profile.followers >= 1000 ? (profile.followers / 1000).toFixed(1) + 'K' : profile.followers;
  document.getElementById('rAge').textContent = profile.age;
  document.getElementById('rReports').textContent = profile.reports;
  const riskEl = document.getElementById('rRisk');
  const riskLevels = { verified: ['Low', 'risk-low'], suspicious: ['Medium', 'risk-medium'], flagged: ['High', 'risk-high'] };
  const [rl, rc] = riskLevels[profile.status] || ['Medium', 'risk-medium'];
  riskEl.textContent = rl;
  riskEl.className = `meta-val risk-badge ${rc}`;

  // Risk flags
  const riskList = document.getElementById('riskList');
  riskList.innerHTML = generateRiskFlags(profile).map(f => `<li>${f}</li>`).join('');

  // Positive evidence
  const positiveList = document.getElementById('positiveList');
  positiveList.innerHTML = generatePositiveEvidence(profile).map(e => `<li>${e}</li>`).join('');

  // Why flagged
  const whyFlagged = document.getElementById('whyFlagged');
  if (profile.status !== 'verified') {
    whyFlagged.style.display = 'block';
    document.getElementById('whyFlaggedBody').innerHTML = generateWhyFlagged(profile);
  } else {
    whyFlagged.style.display = 'none';
  }

  // Tx info
  const blockNum = rand(18000000, 21000000);
  document.getElementById('txHash').textContent = txHash;
  document.getElementById('txBlock').textContent = `Block #${blockNum.toLocaleString()} · ${new Date().toLocaleString()}`;

  // Toast
  const toastMap = { verified: ['Identity verified on-chain ✅', 'success'], suspicious: ['Profile flagged as suspicious ⚠️', 'warn'], flagged: ['Fake profile detected 🚨', 'error'] };
  const [tm, tt] = toastMap[profile.status] || ['Analysis complete', 'info'];
  showToast(tm, tt);

  // Duplicate check
  const dupCheck = MOCK_DB.filter(p =>
    p.username.toLowerCase() !== profile.username.toLowerCase().replace('@', '') &&
    (p.followers === profile.followers || p.age === profile.age)
  );
  if (dupCheck.length > 0) {
    showToast(`⚠ Duplicate metadata detected with ${dupCheck[0].username}`, 'warn', 5000);
  }

  // Multiple accounts check
  if (profile.linked && profile.linked.length > 0) {
    showToast(`This user has ${profile.linked.length + 1} linked accounts across platforms`, 'info', 4000);
  }

  // New identity
  if (profile.isNew) showToast('New identity — added to verification registry', 'info');
}

/* ─── VERIFY HISTORY ─── */
function toggleVerifyHistory() {
  const panel = document.getElementById('historyPanel');
  if (panel.style.display === 'none') {
    panel.style.display = 'block';
    renderHistory();
  } else {
    panel.style.display = 'none';
  }
}

function renderHistory() {
  const list = document.getElementById('historyList');
  if (!state.history.length) {
    list.innerHTML = '<div style="padding:16px 20px;color:var(--text3);font-size:0.83rem;">No verifications yet.</div>';
    return;
  }
  list.innerHTML = state.history.map(h =>
    `<div class="history-item" onclick="loadHistoryItem('${h.username}', '${h.platform}')">
      <div>
        <div class="hi-user">@${h.username.replace('@', '')}</div>
        <div class="hi-time">${timeAgo(h.timestamp)} · ${h.platform}</div>
      </div>
      <span class="hi-badge ${h.status}">${h.status}</span>
    </div>`
  ).join('');
}

function loadHistoryItem(username, platform) {
  document.getElementById('verifyInput').value = username;
  state.selectedPlatforms = [platform];
  document.querySelectorAll('.platform-pill').forEach(p => {
    p.classList.toggle('active', p.dataset.platform === platform);
  });
  runVerification();
}

function clearHistory() {
  state.history = [];
  localStorage.removeItem('tc_history');
  renderHistory();
  showToast('History cleared', 'info');
}

/* ─── REPORT PROFILE ─── */
function reportProfile() {
  if (!state.currentProfile) return;
  const key = state.currentProfile.username;
  state.reportCounts[key] = (state.reportCounts[key] || 0) + 1;
  localStorage.setItem('tc_reports', JSON.stringify(state.reportCounts));
  const reportCount = state.reportCounts[key];
  showToast(`Profile reported (${reportCount} total reports). Trust score updated.`, 'warn', 4000);

  // Update score live
  const newScore = Math.max(0, state.currentProfile.trustScore - 8);
  state.currentProfile.trustScore = newScore;
  const colorMap = newScore >= 70 ? '#34d399' : newScore >= 40 ? '#f59e0b' : '#ff4e6a';
  const ringFill = document.getElementById('trustRingFill');
  ringFill.style.stroke = colorMap;
  const circumference = 327;
  ringFill.style.strokeDashoffset = circumference - (newScore / 100) * circumference;
  document.getElementById('trustScoreNum').textContent = newScore;
  document.getElementById('trustScoreNum').style.color = colorMap;
}

/* ─── PROFILE COMPARISON ─── */
let compareRowCount = 2;

function addCompareRow() {
  compareRowCount++;
  const group = document.getElementById('compareInputGroup');
  const row = document.createElement('div');
  row.className = 'compare-input-row';
  row.innerHTML = `
    <span class="compare-num">${compareRowCount}</span>
    <input type="text" class="form-input compare-field" placeholder="@username or wallet…" />
    <select class="platform-select compare-platform">
      <option value="twitter">𝕏 Twitter</option>
      <option value="instagram">📷 Instagram</option>
      <option value="telegram">✈️ Telegram</option>
      <option value="discord">🎮 Discord</option>
    </select>
    <button onclick="this.parentElement.remove()" style="background:none;border:none;color:var(--danger);cursor:pointer;font-size:1.1rem;">✕</button>
  `;
  group.appendChild(row);
}

async function runComparison() {
  const fields = document.querySelectorAll('.compare-field');
  const platforms = document.querySelectorAll('.compare-platform');
  const inputs = [];
  fields.forEach((f, i) => {
    if (f.value.trim()) inputs.push({ name: f.value.trim(), platform: platforms[i]?.value || 'twitter' });
  });
  if (inputs.length < 2) { showToast('Enter at least 2 profiles to compare', 'warn'); return; }

  showToast('Running AI comparison analysis…', 'info');
  await sleep(1200);

  const profiles = inputs.map(i => detectFakeProfile(i.name, i.platform));

  // Compute similarities
  const uSim = computeUsernameSimilarity(profiles[0].username, profiles[1].username);
  const fSim = computeFollowerSimilarity(profiles[0].followers, profiles[1].followers);
  const pSim = computePlatformOverlap(profiles[0], profiles[1]);
  const mSim = Math.round((uSim + fSim + pSim) / 3);

  const resultDiv = document.getElementById('compareResult');
  resultDiv.style.display = 'block';

  // Verdict
  const verdict = document.getElementById('compareVerdict');
  let vClass, vText;
  if (mSim > 70) {
    vClass = 'verdict-same';
    vText = '🚨 Likely Same Identity — Possible Duplicate/Impersonation Detected';
  } else if (mSim > 40) {
    vClass = 'verdict-suspicious';
    vText = '⚠️ Suspicious Overlap — Some Shared Attributes Found';
  } else {
    vClass = 'verdict-diff';
    vText = '✅ Different Users — No Significant Identity Overlap';
  }
  verdict.className = `compare-verdict ${vClass}`;
  verdict.textContent = vText;

  // Similarity bars
  const barsData = [
    { label: 'Username Similarity', pct: uSim },
    { label: 'Follower Pattern', pct: fSim },
    { label: 'Platform Overlap', pct: pSim },
    { label: 'Metadata Match', pct: mSim },
  ];
  const barsEl = document.getElementById('similarityBars');
  barsEl.innerHTML = barsData.map(b =>
    `<div class="sim-bar-row">
      <span class="sim-bar-label">${b.label}</span>
      <div class="sim-bar-track"><div class="sim-bar-fill" data-pct="${b.pct}"></div></div>
      <span class="sim-bar-pct">${b.pct}%</span>
    </div>`
  ).join('');
  // Animate bars
  setTimeout(() => {
    document.querySelectorAll('.sim-bar-fill').forEach(el => {
      el.style.width = el.dataset.pct + '%';
    });
  }, 100);

  // Comparison table
  const attrs = ['username', 'platform', 'followers', 'age', 'status', 'trustScore'];
  const attrLabels = { username: 'Username', platform: 'Platform', followers: 'Followers', age: 'Account Age', status: 'Status', trustScore: 'Trust Score' };
  const tableEl = document.getElementById('compareTable');
  tableEl.innerHTML = `<table>
    <thead><tr><th>Attribute</th>${profiles.map((p, i) => `<th>Profile ${i + 1}</th>`).join('')}<th>Match?</th></tr></thead>
    <tbody>
      ${attrs.map(attr => {
        const vals = profiles.map(p => p[attr]);
        const match = vals.every(v => v === vals[0]);
        return `<tr>
          <td><strong>${attrLabels[attr]}</strong></td>
          ${vals.map(v => `<td>${v}</td>`).join('')}
          <td class="${match ? 'match-cell' : 'nomatch-cell'}">${match ? '⚠ Match' : '✓ Differ'}</td>
        </tr>`;
      }).join('')}
    </tbody>
  </table>`;

  showToast(`Comparison complete — ${mSim}% overall similarity`, mSim > 70 ? 'error' : mSim > 40 ? 'warn' : 'success');
}

function computeUsernameSimilarity(a, b) {
  a = a.toLowerCase().replace('@', '');
  b = b.toLowerCase().replace('@', '');
  if (a === b) return 100;
  let common = 0;
  const shorter = a.length < b.length ? a : b;
  for (const ch of shorter) if (b.includes(ch) || a.includes(ch)) common++;
  return Math.round((common / Math.max(a.length, b.length)) * 100);
}

function computeFollowerSimilarity(f1, f2) {
  const ratio = Math.min(f1, f2) / Math.max(f1, f2);
  return Math.round(ratio * 100);
}

function computePlatformOverlap(p1, p2) {
  if (p1.platform === p2.platform) return 80;
  const l1 = [p1.platform, ...(p1.linked || [])];
  const l2 = [p2.platform, ...(p2.linked || [])];
  const overlap = l1.filter(p => l2.includes(p)).length;
  return Math.round((overlap / Math.max(l1.length, l2.length)) * 100);
}

/* ─── FILE UPLOAD ─── */
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');

if (dropzone && fileInput) {

  dropzone.addEventListener('dragover', e => {
    e.preventDefault();
    dropzone.classList.add('drag-over');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('drag-over');
  });

  dropzone.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    handleFileSelect(e.dataTransfer.files);
  });

  dropzone.addEventListener('click', () => fileInput.click());

}

/* ─── HANDLE FILE SELECT ─── */
function handleFileSelect(files) {
  const list = document.getElementById('uploadFilesList');
  if (!list) return;

  Array.from(files).forEach(file => {
    const ext = file.name.split('.').pop().toLowerCase();

    const icons = {
      png: '🖼',
      jpg: '🖼',
      jpeg: '🖼',
      pdf: '📄',
      json: '📋',
      mp4: '🎥',
      gif: '🎞'
    };

    const icon = icons[ext] || '📁';
    const id = 'file_' + Date.now() + Math.random();

    const size =
      file.size > 1024 * 1024
        ? (file.size / (1024 * 1024)).toFixed(2) + ' MB'
        : (file.size / 1024).toFixed(1) + ' KB';

    const item = document.createElement('div');
    item.className = 'file-item';
    item.id = id;

    item.innerHTML = `
      <span class="file-icon">${icon}</span>
      <div class="file-meta">
        <div class="file-name">${file.name}</div>
        <div class="file-size">${size}</div>
      </div>
      <span class="file-status hashing" id="status_${id}">Hashing…</span>
      <button class="file-remove" onclick="document.getElementById('${id}').remove()">✕</button>
    `;

    list.appendChild(item);

    simulateFileHash(file, id);
  });
}

/* ─── SIMULATED HASH FUNCTION ─── */
async function simulateFileHash(file, id) {
  await sleep(rand(800, 1800));

  const statusEl = document.getElementById(`status_${id}`);
  if (!statusEl) return;

  statusEl.textContent = '✓ Hashed';
  statusEl.className = 'file-status done';

  const hash = genHash('0x', 64);
  const ipfs = genIPFS();
  const block = rand(18000000, 21000000);
  const tx = genTxHash();

  const resultDiv = document.getElementById('uploadResult');
  if (resultDiv) resultDiv.style.display = 'block';

  const urHash = document.getElementById('urHash');
  const urIPFS = document.getElementById('urIPFS');
  const urBlock = document.getElementById('urBlock');
  const urTx = document.getElementById('urTx');

  if (urHash) urHash.textContent = hash;
  if (urIPFS) urIPFS.textContent = ipfs;
  if (urBlock) urBlock.textContent = `#${block.toLocaleString()}`;
  if (urTx) urTx.textContent = tx;

  /* ─── BLOCKCHAIN VISUAL ─── */
  const txVis = document.getElementById('blockchainTxVisual');
  if (txVis) {
    txVis.innerHTML = `
      <div style="font-size:0.75rem;color:var(--text3);margin-bottom:12px;font-family:var(--font-mono);text-transform:uppercase;letter-spacing:0.1em;">
        Blockchain Record
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
        ${[
          ['Status', '<span style="color:var(--accent3)">✓ Confirmed</span>'],
          ['Confirmations', `${rand(12, 200)}`],
          ['Gas Used', `${rand(21000, 85000).toLocaleString()}`],
          ['Timestamp', new Date().toLocaleString()],
        ]
          .map(([k, v]) => `
            <div>
              <div style="font-size:0.7rem;color:var(--text3);margin-bottom:4px;">${k}</div>
              <div style="font-size:0.82rem;font-family:var(--font-mono);">${v}</div>
            </div>
          `)
          .join('')}
      </div>
    `;
  }

  if (typeof showToast === "function") {
    showToast(`File anchored: ${file.name}`, 'success');
  }
}
/* ─── DASHBOARD ─── */
function refreshDashboard() {
  const s = state.dashboardStats;
  const base = { total: 48291, verified: 28173, fake: 12847, suspicious: 7271 };
  animateDashStat('dsTotalScans', base.total + s.total);
  animateDashStat('dsVerified', base.verified + s.verified);
  animateDashStat('dsFake', base.fake + s.fake);
  animateDashStat('dsSuspicious', base.suspicious + s.suspicious);
  renderLiveDetections();
  renderBlocks();
  renderDistribution(base.total + s.total, base.verified + s.verified, base.fake + s.fake, base.suspicious + s.suspicious);
  showToast('Dashboard refreshed', 'info', 2000);
}

const FAKE_USERNAMES = [
  'crypto_alice99', 'nft_dropper', 'satoshi_2024', 'web3_guru', 'defi_whale',
  'metaverse_john', 'blockchain_jane', 'eth_master', 'btc_holder', 'pump_king',
  'free_nft_now', 'airdrop_bot99', 'elon_real_eth', 'vitalik_clone', 'hodl_legend',
];

function renderLiveDetections() {
  const list = document.getElementById('detectionsList');
  const allDetections = [
    ...state.liveDetections.slice(0, 5),
    ...generateFakeDetections(10),
  ].slice(0, 15);

  const badgeMap = {
    verified: { cls: 'badge-verified', text: '✅ VERIFIED' },
    suspicious: { cls: 'badge-suspicious', text: '⚠ SUSPICIOUS' },
    flagged: { cls: 'badge-flagged', text: '🚨 FLAGGED' },
  };
  const platforms = ['Twitter', 'Instagram', 'Telegram', 'Discord'];

  list.innerHTML = allDetections.map((d, i) => {
    const user = d.username || FAKE_USERNAMES[i % FAKE_USERNAMES.length];
    const platform = d.platform || platforms[i % platforms.length];
    const status = d.status || ['verified', 'suspicious', 'flagged'][i % 3];
    const bm = badgeMap[status] || badgeMap.suspicious;
    const time = d.timestamp ? timeAgo(d.timestamp) : `${rand(1, 59)}m ago`;
    return `<div class="detection-item">
      <div class="det-avatar">${getInitials(user)}</div>
      <div class="det-info">
        <div class="det-user">@${user.replace('@', '')}</div>
        <div class="det-platform">${platform}</div>
      </div>
      <span class="det-badge ${bm.cls.replace('badge-', 'hi-badge ')}">${status}</span>
      <span class="det-time">${time}</span>
    </div>`;
  }).join('');
}

function generateFakeDetections(count) {
  const statuses = ['verified', 'verified', 'suspicious', 'flagged'];
  const platforms = ['twitter', 'instagram', 'telegram', 'discord'];
  return Array.from({ length: count }, (_, i) => ({
    username: FAKE_USERNAMES[(i * 3) % FAKE_USERNAMES.length],
    platform: platforms[i % platforms.length],
    status: statuses[i % statuses.length],
    timestamp: Date.now() - rand(60000, 3600000),
  }));
}

function renderDistribution(total, verified, fake, suspicious) {
  const barsEl = document.getElementById('distBars');
  const data = [
    { label: '✅ Verified', count: verified, color: 'var(--accent3)', pct: Math.round((verified / total) * 100) },
    { label: '🚨 Flagged', count: fake, color: 'var(--danger)', pct: Math.round((fake / total) * 100) },
    { label: '⚠ Suspicious', count: suspicious, color: 'var(--warn)', pct: Math.round((suspicious / total) * 100) },
  ];
  barsEl.innerHTML = data.map(d =>
    `<div class="dist-row">
      <span class="dist-label">${d.label}</span>
      <div class="dist-bar-track">
        <div class="dist-bar-fill" style="width:0%;background:${d.color}" data-pct="${d.pct}"></div>
      </div>
      <span class="dist-pct" style="color:${d.color}">${d.pct}%</span>
    </div>`
  ).join('');
  setTimeout(() => {
    document.querySelectorAll('.dist-bar-fill').forEach(el => { el.style.width = el.dataset.pct + '%'; });
  }, 100);
}

function renderBlocks() {
  const chain = document.getElementById('blocksChain');
  const baseBlock = 21000000;
  const blocks = Array.from({ length: 8 }, (_, i) => ({
    num: baseBlock - i,
    hash: genBlockHash(),
    txCount: rand(2, 15),
    ts: new Date(Date.now() - i * 12000).toLocaleTimeString(),
    status: ['verified', 'flagged', 'suspicious'][i % 3],
  }));

  const statusColors = { verified: 'var(--accent3)', flagged: 'var(--danger)', suspicious: 'var(--warn)' };
  chain.innerHTML = blocks.map((b, i) =>
    `<div class="b-block">
      <div class="b-inner">
        <div class="b-num">Block #${b.num.toLocaleString()}</div>
        <div class="b-hash">${b.hash.slice(0, 18)}…</div>
        <div class="b-tx">${b.txCount} verification tx</div>
        <div class="b-ts">${b.ts}</div>
        <div style="margin-top:6px;height:3px;border-radius:2px;background:${statusColors[b.status]};opacity:0.6"></div>
      </div>
      ${i < blocks.length - 1 ? '<div class="b-arrow">→</div>' : ''}
    </div>`
  ).join('');
}

function addNewBlock() {
  const chain = document.getElementById('blocksChain');
  const newBlock = {
    num: 21000001 + rand(1, 5),
    hash: genBlockHash(),
    txCount: rand(1, 10),
    ts: new Date().toLocaleTimeString(),
  };
  const el = document.createElement('div');
  el.className = 'b-block';
  el.style.opacity = '0';
  el.style.transform = 'translateX(-20px)';
  el.innerHTML = `
    <div class="b-inner" style="border-color:var(--accent)">
      <div class="b-num">Block #${newBlock.num.toLocaleString()}</div>
      <div class="b-hash">${newBlock.hash.slice(0, 18)}…</div>
      <div class="b-tx">${newBlock.txCount} verification tx</div>
      <div class="b-ts">${newBlock.ts} · NEW</div>
      <div style="margin-top:6px;height:3px;border-radius:2px;background:var(--accent);opacity:0.8"></div>
    </div>
    <div class="b-arrow">→</div>
  `;
  chain.insertBefore(el, chain.firstChild);
  setTimeout(() => { el.style.transition = 'all 0.4s ease'; el.style.opacity = '1'; el.style.transform = 'translateX(0)'; }, 10);
  showToast(`New block #${newBlock.num.toLocaleString()} mined!`, 'success');
}

/* ─── CHATBOT ─── */
const BOT_RESPONSES = {
  'why is this profile fake': 'Great question! A profile is flagged as fake when our AI detects a combination of signals: new account creation (< 7 days), high community reports (> 5), low follower count, suspicious username patterns (keywords like "real", "official", "free"), and failed cross-platform identity verification. Any profile scoring below 30/100 on our trust engine is automatically flagged.',
  'why fake': 'Profiles get flagged when our AI detects red flags: new accounts, suspicious usernames, many reports, low trust scores, and failed blockchain identity verification. Any score below 30/100 is auto-flagged.',
  'how does verification work': 'Here\'s the full TruthChain verification flow:\n1️⃣ You submit a username or wallet address.\n2️⃣ Our AI engine scans metadata, behavioral patterns, and cross-platform signals.\n3️⃣ We check the blockchain for existing identity records.\n4️⃣ A trust score (0–100) is computed and a verdict is issued.\n5️⃣ The result is anchored immutably on-chain with a unique transaction hash.',
  'how it works': 'TruthChain works in 4 steps: Submit a profile → AI analyzes 40+ signals → Blockchain identity lookup → Result anchored on-chain with a unique hash. The entire pipeline runs in under 5 seconds.',
  'what is a trust score': 'The Trust Score (0–100) is a dynamic reputation metric calculated by our AI engine. It weighs: account age, follower authenticity, community reports, cross-platform presence, behavioral patterns, and blockchain history. Below 30 = Flagged 🚨, 30–60 = Suspicious ⚠️, above 60 = Verified ✅.',
  'trust score': 'Trust Score is our AI-computed reputation metric (0–100). It considers account age, reports, followers, behavioral patterns, and on-chain data. Higher is safer!',
  'how is blockchain used': 'Blockchain is the backbone of TruthChain\'s trust infrastructure:\n• Every verified identity is anchored as an on-chain transaction\n• Verification verdicts are immutable — they can\'t be tampered with\n• Evidence files are pinned to IPFS and referenced in blockchain records\n• Trust score updates are tracked as blockchain events\n• Anyone can audit any verification using the transaction hash',
  'blockchain': 'We use blockchain to anchor every verification verdict as an immutable on-chain record. Once written, it cannot be altered. Evidence is stored on IPFS. Transaction hashes let you audit any verification publicly.',
  'what is ipfs': 'IPFS (InterPlanetary File System) is a decentralized storage protocol. We use it to store evidence files (screenshots, reports) in a tamper-proof, distributed way. Each file gets a unique content-addressed hash (CID) that\'s referenced in the blockchain record.',
  'what platforms': 'TruthChain supports verification across Twitter/X, Instagram, Telegram, and Discord. Our cross-platform matching can detect coordinated fake networks operating across multiple platforms simultaneously.',
  'how to report': 'Found a fake profile? Click the 🚨 Report Profile button on the result card after verification. Reports are tallied in real-time and immediately affect the profile\'s trust score. Community-driven reporting is a core part of our trust model.',
  'hello': 'Hey! I\'m TruthBot, TruthChain\'s AI assistant. I can explain how our verification system works, what fake profile signals look like, how blockchain anchoring works, and more. What would you like to know?',
  'hi': 'Hi there! 👋 I\'m TruthBot. Ask me anything about TruthChain — verification, trust scores, blockchain anchoring, or IPFS storage.',
  'default': 'I\'m still learning about that specific topic! Try asking me: "Why is a profile flagged?", "How does verification work?", "What is a trust score?", or "How is blockchain used?" — I can explain all of those in detail!',
};

let isChatbotOpen = false;

function toggleChatbot() {
  isChatbotOpen = !isChatbotOpen;
  const window = document.getElementById('chatbotWindow');
  window.style.display = isChatbotOpen ? 'block' : 'none';
  if (isChatbotOpen && document.getElementById('chatbotMessages').children.length === 0) {
    addBotMessage('Hey! I\'m **TruthBot** 🤖 — your AI guide to TruthChain. Ask me anything about fake profile detection, trust scores, blockchain anchoring, or how our verification works!');
  }
}

function addBotMessage(text) {
  const messages = document.getElementById('chatbotMessages');
  const el = document.createElement('div');
  el.className = 'chat-msg bot';
  el.innerHTML = `<div class="msg-avatar">AI</div><div class="msg-bubble" id="typing_${Date.now()}"></div>`;
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;

  // Typing animation
  const bubble = el.querySelector('.msg-bubble');
  bubble.innerHTML = `<div class="typing-bubble"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>`;

  setTimeout(() => {
    bubble.textContent = text.replace(/\*\*(.*?)\*\*/g, '$1');
    messages.scrollTop = messages.scrollHeight;
  }, rand(600, 1200));
}

function addUserMessage(text) {
  const messages = document.getElementById('chatbotMessages');
  const el = document.createElement('div');
  el.className = 'chat-msg user';
  el.innerHTML = `<div class="msg-avatar">U</div><div class="msg-bubble">${text}</div>`;
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
}

function getBotResponse(query) {
  const q = query.toLowerCase().trim();
  for (const [key, response] of Object.entries(BOT_RESPONSES)) {
    if (key === 'default') continue;
    if (q.includes(key)) return response;
  }
  return BOT_RESPONSES['default'];
}

function sendChat() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  addUserMessage(text);
  const response = getBotResponse(text);
  setTimeout(() => addBotMessage(response), 300);
}

function askBot(question) {
  addUserMessage(question);
  const response = getBotResponse(question);
  setTimeout(() => addBotMessage(response), 400);
  // Hide suggestions after first use
  document.getElementById('chatbotSuggestions').style.display = 'none';
}

/* ─── CARD TILT EFFECT ─── */
document.querySelectorAll('[data-tilt]').forEach(card => {
  card.addEventListener('mousemove', e => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `translateY(-4px) rotateX(${-y * 8}deg) rotateY(${x * 8}deg)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });
});

/* ─── BUTTON RIPPLE ─── */
document.querySelectorAll('.btn-primary, .btn-ghost, .btn-danger').forEach(btn => {
  btn.addEventListener('click', function(e) {
    const ripple = document.createElement('span');
    const rect = this.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    ripple.style.cssText = `
      position:absolute;width:${size}px;height:${size}px;
      left:${e.clientX - rect.left - size / 2}px;
      top:${e.clientY - rect.top - size / 2}px;
      background:rgba(255,255,255,0.15);border-radius:50%;
      transform:scale(0);animation:ripple 0.5s ease-out forwards;pointer-events:none;
    `;
    this.style.position = 'relative';
    this.style.overflow = 'hidden';
    this.appendChild(ripple);
    setTimeout(() => ripple.remove(), 500);
  });
});

// Ripple animation keyframes (inject if not present)
if (!document.getElementById('ripple-style')) {
  const style = document.createElement('style');
  style.id = 'ripple-style';
  style.textContent = '@keyframes ripple { to { transform: scale(2); opacity: 0; } }';
  document.head.appendChild(style);
}

/* ─── NAVBAR SCROLL EFFECT ─── */
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  navbar.style.boxShadow = window.scrollY > 20 ? '0 4px 30px rgba(0,0,0,0.3)' : '';
});

/* ─── LIVE DASHBOARD AUTO-UPDATE ─── */
function startDashboardLiveUpdate() {
  setInterval(() => {
    if (document.getElementById('page-dashboard').classList.contains('active')) {
      // Add a new random detection silently
      const status = ['verified', 'verified', 'suspicious', 'flagged'][rand(0, 3)];
      const user = FAKE_USERNAMES[rand(0, FAKE_USERNAMES.length - 1)];
      const newDetection = {
        username: user + rand(10, 99),
        platform: ['twitter', 'instagram', 'telegram', 'discord'][rand(0, 3)],
        status,
        timestamp: Date.now(),
      };
      state.liveDetections.unshift(newDetection);
      if (state.liveDetections.length > 20) state.liveDetections.pop();
      renderLiveDetections();
    }
  }, 8000);
}
startDashboardLiveUpdate();

/* ─── INIT ─── */
document.addEventListener('DOMContentLoaded', () => {
  // Render blocks on load
  renderBlocks();
  // Render initial detections
  renderLiveDetections();
});

// Log load
console.log('%cTruthChain v1.0 — Niral Thiruvizha 3.0', 'color:#00e5ff;font-weight:bold;font-size:14px;');
console.log('%cBlockchain Identity Verification Engine', 'color:#bf5af2;font-size:11px;');

const campaignKey = "novidia-campaign-v1";
const caseKey = id => `novidia-case-${id}-v1`;

const initialCampaign = () => ({
  security: 70, reputation: 60,
  trust: { Isabella: 0, Anika: 0, Lena: 0, Maya: 0, Sofia: 0, Clara: 0, Tess: 0 },
  orchid: [],
});
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function loadCase(id) {
  return read(caseKey(id));
}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
}

export function loadCampaign() {
  const legacy = loadCase("02");
  return {
    settings: legacy.settings,
    activeCase: legacy.state ? "02" : undefined,
    screen: legacy.atTitle === false || (legacy.state && !legacy.atTitle) ? "case" : "title",
    completed: {},
    ...read(campaignKey),
  };
}

export function mergeCompletions(completed) {
  return { ...completed, ...read(campaignKey).completed };
}

export function persistCase(id, state, archive) {
  localStorage.setItem(caseKey(id), JSON.stringify({ state, archive }));
}

export function persistCampaign(campaign) {
  const completed = mergeCompletions(campaign.completed);
  localStorage.setItem(campaignKey, JSON.stringify({ ...campaign, completed }));
  return completed;
}

export function campaignForRun(completed, caseId) {
  const campaign = initialCampaign();
  for (const id of Object.keys(completed).sort()) {
    if (id === caseId) continue;
    const earned = completed[id];
    campaign.security = clamp(campaign.security + earned.security, 0, 100);
    campaign.reputation = clamp(campaign.reputation + earned.reputation, 0, 100);
    for (const [name, change] of Object.entries(earned.trust)) {
      campaign.trust[name] = clamp((campaign.trust[name] || 0) + change, -2, 2);
    }
    campaign.orchid = [...new Set([...campaign.orchid, ...earned.orchid])];
  }
  return campaign;
}

export function recordCompletion(completed, id, state) {
  if (!state?.outcome || completed[id]) return;
  const { security, reputation, trust, orchid } = state.campaign;
  const base = state.campaignStart || initialCampaign();
  completed[id] = {
    security: security - base.security,
    reputation: reputation - base.reputation,
    trust: Object.fromEntries(Object.entries(trust).map(([name, value]) => [name, value - (base.trust[name] || 0)])),
    orchid: orchid.filter(link => !base.orchid.includes(link)),
  };
}

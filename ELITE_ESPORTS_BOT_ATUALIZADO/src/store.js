const fs = require("node:fs");
const path = require("node:path");
const file = path.join(__dirname, "..", "data", "state.json");
const defaults = () => ({
  queues: {}, matches: {}, panels: {},
  pixKey: process.env.PIX_KEY || "",
  pixBeneficiary: process.env.PIX_BENEFICIARY || "ELITE E-SPORTS",
  logChannels: { analista: "", tickets: "", analises: "", telagem: "", fila: "" }
});
function load() {
  try {
    const saved = JSON.parse(fs.readFileSync(file, "utf8"));
    const base = defaults();
    return {
      ...base, ...saved,
      queues: saved.queues || {}, matches: saved.matches || {}, panels: saved.panels || {},
      logChannels: { ...base.logChannels, ...(saved.logChannels || {}) }
    };
  } catch { return defaults(); }
}
const state = load();
function save() {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(state, null, 2));
}
module.exports = { state, save };

import { DEFAULTS, OFFERS, solve } from "./model.mjs";

const byId = (id) => document.getElementById(id);
const form = byId("play-form");
const prediction = byId("prediction");
const result = byId("result");
const controls = Object.keys(DEFAULTS);
const format = new Intl.NumberFormat("en", { maximumFractionDigits: 3 }).format;
let played = null;

for (const [index, offer] of OFFERS.entries()) {
  const label = document.createElement("label");
  label.className = "offer";
  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = "offer";
  radio.value = offer.id;
  radio.checked = index === 0;
  const text = document.createElement("span");
  const title = document.createElement("strong");
  title.textContent = offer.label;
  const description = document.createElement("small");
  description.textContent = offer.summary;
  text.append(title, description);
  label.append(radio, text);
  byId("offers").append(label);
}

const getOffer = () => form.elements.offer.value;

function syncPrediction() {
  prediction.disabled = getOffer() === "wait";
  if (prediction.disabled) prediction.value = "";
}

function render() {
  const assumptions = Object.fromEntries(controls.map((id) => [id, byId(id).valueAsNumber]));
  for (const id of controls) byId(id + "-value").value = format(assumptions[id]);

  if (!played) return;
  const { branches, bestOffers, privateThreshold } = solve(assumptions);
  const chosen = branches.find(({ id }) => id === played.id);
  const response = chosen.response === "accept" ? "Accepts" : "Rejects";
  const decision = chosen.response === "wait"
    ? "Washington makes no offer. The standoff continues this round."
    : `Moscow ${response.toLowerCase()} (${format(chosen.deal.moscow)} vs. ${format(assumptions.standoff)} for waiting).`;
  const forecast = played.prediction
    ? (played.prediction === chosen.response ? "Your prediction matches the model." : "Your prediction differs from the model.")
    : "";
  result.textContent = [decision, forecast].filter(Boolean).join(" ");
  result.hidden = false;
  byId("before-solving").hidden = true;
  byId("solution").hidden = false;

  const best = bestOffers.map(({ label }) => label);
  const allStandoff = bestOffers.every(({ response }) => response !== "accept");
  byId("equilibrium").textContent = allStandoff
    ? "No agreement this round · best moves: " + best.join(", ")
    : (best.length > 1 ? "Tied best moves · " : "Equilibrium offer · ") + best.join(", ");
  byId("tree").replaceChildren(...branches.map((branch) => createBranch(branch, chosen.id, bestOffers.includes(branch), assumptions.standoff)));

  byId("inequality").textContent = `1 + 4q ≥ r ⟺ q ≥ (r − 1) / 4 = ${format(privateThreshold)}`;
  const privateBranch = branches.find(({ id }) => id === "private");
  byId("threshold-explanation").textContent =
    `At q = ${format(assumptions.credibility)}, Moscow compares ${format(privateBranch.deal.moscow)} from accepting with ${format(assumptions.standoff)} from waiting. ` +
    (privateBranch.indifferent ? "The values tie, so Moscow accepts by convention." :
      privateBranch.response === "accept" ? "Moscow accepts." : "Moscow rejects.");
}

function createBranch(branch, chosenId, optimal, standoff) {
  const row = document.createElement("div");
  row.className = "branch";
  row.classList.toggle("optimal", optimal);
  row.classList.toggle("chosen", branch.id === chosenId);
  const title = document.createElement("strong");
  title.textContent = branch.label;
  const comparison = document.createElement("span");
  if (branch.deal) {
    const verdict = branch.response === "accept" ? "Moscow accepts" : "Moscow rejects";
    comparison.textContent = `${verdict} · ${format(branch.deal.moscow)} vs. ${format(standoff)}${branch.indifferent ? " (tie)" : ""}`;
  } else {
    comparison.textContent = "Standoff continues";
  }
  const payoff = document.createElement("span");
  payoff.className = "branch-payoff";
  payoff.textContent = `Washington ${format(branch.payoff.washington)} · Moscow ${format(branch.payoff.moscow)}`;
  row.append(title, comparison, payoff);
  return row;
}

form.addEventListener("change", syncPrediction);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  played = { id: getOffer(), prediction: prediction.value };
  render();
});
for (const id of controls) byId(id).addEventListener("input", render);
byId("reset").addEventListener("click", () => {
  for (const id of controls) byId(id).value = DEFAULTS[id];
  render();
});
syncPrediction();
render();

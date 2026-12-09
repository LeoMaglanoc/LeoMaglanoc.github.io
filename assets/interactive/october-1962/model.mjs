export const DEFAULTS = Object.freeze({ publicCost: 5, credibility: 0.75, standoff: 3 });

export const OFFERS = Object.freeze([
  { id: "pledge", label: "Non-invasion pledge", summary: "Pledge publicly that the U.S. will not invade Cuba." },
  { id: "public", label: "Public Turkey commitment", summary: "Add a public commitment to remove U.S. missiles from Turkey." },
  { id: "private", label: "Private Turkey commitment", summary: "Give Moscow the same commitment in private." },
  { id: "wait", label: "Make no offer", summary: "Continue the standoff for this round." },
]);

const TOLERANCE = 1e-9;

export function solve({ publicCost, credibility, standoff }) {
  const parameters = [publicCost, credibility, standoff];
  if (!parameters.every(Number.isFinite) || publicCost < 0 || credibility < 0 || credibility > 1 || standoff < 0) {
    throw new RangeError("Expected finite nonnegative costs and standoff payoff, and credibility between 0 and 1.");
  }

  const acceptance = [
    { washington: 6, moscow: 1 },
    { washington: 4 - publicCost, moscow: 5 },
    { washington: 4, moscow: 1 + 4 * credibility },
  ];
  const continuation = { washington: 0, moscow: standoff };

  const branches = OFFERS.map((offer, index) => {
    const deal = acceptance[index] ?? null;
    const margin = deal ? deal.moscow - standoff : null;
    const indifferent = margin !== null && Math.abs(margin) <= TOLERANCE;
    const response = deal ? (indifferent || margin > 0 ? "accept" : "reject") : "wait";
    return { ...offer, deal, response, indifferent, payoff: response === "accept" ? deal : continuation };
  });

  const bestPayoff = Math.max(...branches.map(({ payoff }) => payoff.washington));
  return {
    branches,
    bestOffers: branches.filter(({ payoff }) => Math.abs(payoff.washington - bestPayoff) <= TOLERANCE),
    privateThreshold: (standoff - 1) / 4,
  };
}

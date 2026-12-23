// The machine learning model of the symptom checker. The backend has the same one in Java:
// com.emedical.smart.SymptomModel. It is called logistic regression.
// It learns one weight for every piece of text and every department.
export const NOT_A_SYMPTOM = "Not a symptom";
const ROUNDS = 60;
const STEP = 2;
const SHRINK = 0.0005; // keeps weights small, so one rare word cannot decide alone

// "[Department]" starts a part, every line below it is one example, # starts a note
export function readExamples(file) {
  const examples = [];
  let label = null;
  for (const raw of file.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("[")) label = line.slice(1, -1);
    else examples.push({ label, text: line });
  }
  return examples;
}

// Letters of any language, Hindi vowel signs and numbers stay. Everything else becomes one space.
export const normal = (text) => text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

// Whole words, pairs of words, and pieces of 3 and 4 letters.
// The pieces help with spelling mistakes and Hinglish: "bukhar" and "bukhaar" share most of them.
function features(text) {
  const words = normal(text).split(" ").filter(Boolean);
  const found = new Set();
  words.forEach((word, i) => {
    found.add(`w:${word}`);
    if (i > 0) found.add(`p:${words[i - 1]} ${word}`);
    const letters = ` ${word} `;
    for (const size of [3, 4]) {
      for (let start = 0; start + size <= letters.length; start++) found.add(`c:${letters.slice(start, start + size)}`);
    }
  });
  return [...found];
}

export function train(examples) {
  const labels = [...new Set(examples.map((e) => e.label))];
  const weights = new Map(); // piece of text -> one weight per label
  const rows = examples.map((e) => ({ found: features(e.text), answer: labels.indexOf(e.label) }));
  for (const row of rows) for (const f of row.found) if (!weights.has(f)) weights.set(f, new Array(labels.length).fill(0));

  const chances = (found) => {
    const known = found.filter((f) => weights.has(f));
    const size = 1 / Math.sqrt(Math.max(1, found.length)); // long and short texts count the same
    const scores = labels.map((_, k) => known.reduce((sum, f) => sum + weights.get(f)[k] * size, 0));
    const top = Math.max(...scores);
    const powers = scores.map((s) => Math.exp(s - top));
    const total = powers.reduce((a, b) => a + b, 0);
    return { known, size, values: powers.map((p) => p / total) };
  };
  // Guess, compare with the answer, move the weights a little. The order is fixed, so the result is always the same.
  for (let round = 0; round < ROUNDS; round++) {
    const step = STEP / (1 + round * 0.05);
    for (let i = 0; i < rows.length; i++) {
      const row = rows[(i * 97) % rows.length]; // mixes the departments
      const { known, size, values } = chances(row.found);
      for (const f of known) {
        const w = weights.get(f);
        for (let k = 0; k < w.length; k++) w[k] -= step * ((values[k] - (k === row.answer ? 1 : 0)) * size + SHRINK * w[k]);
      }
    }
  }
  // Returns [{ label, chance }], best first
  return (text) =>
    chances(features(text)).values.map((chance, k) => ({ label: labels[k], chance })).sort((a, b) => b.chance - a.chance);
}

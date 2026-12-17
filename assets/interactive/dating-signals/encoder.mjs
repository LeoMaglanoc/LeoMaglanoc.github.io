import { REASONS } from './model.mjs';

const TRANSFORMERS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
let extractor;
let references;

async function getExtractor() {
  const { env, pipeline } = await import(TRANSFORMERS);
  env.allowLocalModels = false;
  env.backends.onnx.wasm.numThreads = 1;
  return pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
    device: 'wasm',
    dtype: 'q8',
    revision: 'cb3d680149bf9a3209564e1b27ab3bb355b65707',
  });
}

async function vectorize(model, texts) {
  const output = await model(texts, { pooling: 'mean', normalize: true });
  return output.tolist();
}

self.onmessage = async ({ data }) => {
  try {
    extractor ??= getExtractor();
    const model = await extractor;
    references ??= await vectorize(model, REASONS.map(reason => reason.example));
    const [query] = await vectorize(model, [data.reason]);
    const scores = references.map((vector, i) => ({
      id: REASONS[i].id,
      score: vector.reduce((sum, component, d) => sum + component * query[d], 0),
    })).sort((a, b) => b.score - a.score);
    self.postMessage({ ids: scores.map(s => s.id), suggested: scores[0].score >= 0.32 ? scores[0].id : null });
  } catch {
    extractor = undefined;
    self.postMessage({ error: true });
  }
};

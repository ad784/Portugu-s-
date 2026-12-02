const {
  fingerprint,
  readCache,
  writeCache,
  singleFlight,
} = require("../services/evaluation-cache");
const { acquireCorrection } = require("../middleware/correction-limits");
const {
  validateRevisionInput,
  createRevisionGenerator,
} = require("../services/revision-example");
function createRevisionHandler({
  apiKey,
  model = "openai/gpt-oss-120b",
  generate,
  acquire = acquireCorrection,
} = {}) {
  const prepare = generate || createRevisionGenerator({ apiKey, model });
  return async (req, res) => {
    try {
      const input = validateRevisionInput(req.body);
      const key = fingerprint([
        "revision-example-v1",
        req.supabaseUser.id,
        model,
        input,
      ]);
      const example = await singleFlight(key, async () => {
        const cached = readCache(key)?.revisionExample;
        if (cached) return cached;
        const release = await acquire(req);
        try {
          const result = await prepare(input);
          writeCache(key, { revisionExample: result });
          return result;
        } finally {
          await release();
        }
      });
      res.json({ example });
    } catch (error) {
      if (error.retryAfterSeconds)
        res.set("Retry-After", String(error.retryAfterSeconds));
      res
        .status(error.status || 503)
        .json({
          erro: error.status
            ? error.message
            : "Não foi possível preparar o exemplo. Sua avaliação foi mantida.",
          retryAfterSeconds: error.retryAfterSeconds || null,
        });
    }
  };
}
module.exports = { createRevisionHandler };

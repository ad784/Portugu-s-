const {
  schema: handwritingSchema,
  instruction: handwritingInstruction,
  addHandwriting,
} = require("./handwriting");
const PHOTO_MAX_BYTES = 3 * 1024 * 1024;
const { recordUsage } = require("./groq-metrics");
const { providerLimit } = require("./provider-limits");
const PHOTO_DATA_URL = /^data:image\/(png|jpe?g|webp);base64,([a-z\d+/]+=*)$/i;

function parsePhotoDataUrl(value) {
  if (typeof value !== "string") throw new Error("Selecione uma foto válida.");
  const match = value.match(PHOTO_DATA_URL);
  if (!match) throw new Error("Envie uma foto PNG, JPG ou WEBP válida.");

  const mime = `image/${match[1].toLowerCase() === "jpg" ? "jpeg" : match[1].toLowerCase()}`;
  const buffer = Buffer.from(match[2], "base64");
  if (!buffer.length || buffer.length > PHOTO_MAX_BYTES) {
    throw new Error(
      "A foto deve ter no máximo 3 MB após a preparação. Selecione uma imagem menor.",
    );
  }
  const signatures = {
    "image/png": buffer
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    "image/jpeg":
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer.at(-2) === 0xff &&
      buffer.at(-1) === 0xd9,
    "image/webp":
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP",
  };
  if (!signatures[mime])
    throw new Error("O formato da foto não corresponde ao arquivo enviado.");
  return {
    mime,
    buffer,
    extension: mime === "image/jpeg" ? "jpg" : mime.slice(6),
  };
}

function normalizeCompetence(value) {
  const score = Number(value);
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(200, Math.floor(score / 40) * 40));
}

function fold(value) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function removeRepeatedPhraseLoops(value) {
  const words = value.match(/\S+/g) || [];
  const normalized = words.map((word) =>
    fold(word).replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, ""),
  );
  const cleaned = [];

  for (let index = 0; index < words.length;) {
    let best = null;
    const maxPhraseLength = Math.min(
      24,
      Math.floor((words.length - index) / 3),
    );
    for (
      let phraseLength = maxPhraseLength;
      phraseLength >= 5;
      phraseLength -= 1
    ) {
      let repeats = 1;
      while (index + (repeats + 1) * phraseLength <= words.length) {
        let matches = true;
        for (let offset = 0; offset < phraseLength; offset += 1) {
          if (
            normalized[index + offset] !==
            normalized[index + repeats * phraseLength + offset]
          ) {
            matches = false;
            break;
          }
        }
        if (!matches) break;
        repeats += 1;
      }
      const removed = phraseLength * (repeats - 1);
      if (repeats >= 3 && removed >= 10 && (!best || removed > best.removed)) {
        best = { phraseLength, repeats, removed };
      }
    }

    if (best) {
      cleaned.push(...words.slice(index, index + best.phraseLength));
      index += best.phraseLength * best.repeats;
    } else {
      cleaned.push(words[index]);
      index += 1;
    }
  }
  return cleaned.join(" ");
}

function formatPhotoCorrection(response) {
  const scores = Array(5).fill(null),
    errors = [],
    suggestions = [],
    transcript = [];
  let section = "";
  for (const line of response.split(/\r?\n/)) {
    const normalized = fold(line.trim());
    if (/^competencias\s*:/.test(normalized)) {
      section = "competencies";
      continue;
    }
    if (/^erros\s*:/.test(normalized)) {
      section = "errors";
      continue;
    }
    if (/^sugestoes\s*:/.test(normalized)) {
      section = "suggestions";
      continue;
    }
    if (/^redacao transcrita\s*:/.test(normalized)) {
      section = "transcript";
      const colon = line.indexOf(":");
      if (line.slice(colon + 1).trim())
        transcript.push(line.slice(colon + 1).trim());
      continue;
    }
    if (section === "competencies") {
      const match = line
        .trim()
        .replace(/[‐‑‒–—]/g, "-")
        .match(/^c([1-5])\s*:\s*(\d{1,3})(?:\s*-\s*(.*))?$/i);
      if (match)
        scores[Number(match[1]) - 1] = {
          nota: normalizeCompetence(match[2]),
          comentario: match[3] || "",
        };
    } else if (section === "errors" || section === "suggestions") {
      const value = line.replace(/^\s*[-*]\s*/, "").trim();
      if (value) (section === "errors" ? errors : suggestions).push(value);
    } else if (section === "transcript") transcript.push(line);
  }
  const essay = removeRepeatedPhraseLoops(transcript.join("\n").trim());
  if (scores.some((item) => !item) || essay.length < 30) return null;
  const total = scores.reduce((sum, item) => sum + item.nota, 0);
  const competencyLines = scores.map(
    (item, index) =>
      String(index + 1) +
      ": " +
      item.nota +
      (item.comentario ? " - " + item.comentario : ""),
  );
  return [
    "Nota: " + total,
    "",
    "Competências:",
    ...competencyLines,
    "",
    "Erros:",
    ...(errors.length
      ? errors
      : ["Nenhum erro específico foi identificado."]
    ).map((item) => "- " + item),
    "",
    "Sugestões:",
    ...(suggestions.length
      ? suggestions
      : ["Revise o texto e continue praticando."]
    ).map((item) => "- " + item),
    "",
    "Redação:",
    essay,
  ].join("\n");
}

async function analyzePhoto({
  image,
  apiKey,
  model = "qwen/qwen3.8-27b",
  textModel = model,
  tema = "",
  fetchImpl = fetch,
}) {
  const { mime } = parsePhotoDataUrl(image);
  // Separate handwriting recognition from scoring. This avoids asking the
  // vision model to read the image and judge all five competencies at once.
  return require("./photo-split").analyzeSplitPhoto({
    image,
    apiKey,
    model,
    textModel,
    tema,
    fetchImpl,
    mime,
  });

}

async function uploadPhoto(userId, image, getSupabaseClient) {
  const parsed = parsePhotoDataUrl(image);
  const imagePath = `${userId}/${require("crypto").randomUUID()}.${parsed.extension}`;
  const { error } = await getSupabaseClient()
    .storage.from("redacoes")
    .upload(imagePath, parsed.buffer, {
      contentType: parsed.mime,
      upsert: false,
    });
  if (error)
    throw new Error(`Não foi possível salvar a foto: ${error.message}`);
  return imagePath;
}

module.exports = {
  PHOTO_MAX_BYTES,
  parsePhotoDataUrl,
  formatPhotoCorrection,
  analyzePhoto,
  uploadPhoto,
};

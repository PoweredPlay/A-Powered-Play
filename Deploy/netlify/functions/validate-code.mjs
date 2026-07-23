// Netlify Function: validate-code
// Path: /.netlify/functions/validate-code
// Method: POST
// Body: { code: "ABC12345", quiz: "domme" | "sub" }
// Returns: { valid: true, usesRemaining: N } or { valid: false, reason: "..." }

import { getStore } from "@netlify/blobs";

export default async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ valid: false, reason: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body;
  try {
    body = await req.json();
  } catch (err) {
    return new Response(JSON.stringify({ valid: false, reason: "Invalid request" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { code, quiz } = body;

  if (!code || typeof code !== "string" || code.length !== 8) {
    return new Response(JSON.stringify({ valid: false, reason: "Please enter your 8-character code." }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  const cleanCode = code.trim().toUpperCase();

  // If quiz type specified, check that store. If "auto", check both.
  let quizType = quiz;
  let store;
  let record;

  if (quizType && quizType !== "auto") {
    store = getStore(`codes-${quizType}`);
    try {
      record = await store.get(cleanCode, { type: "json" });
    } catch (err) {
      record = null;
    }
  } else {
    // Auto-detect: check domme first, then sub
    const dommeStore = getStore("codes-domme");
    const subStore = getStore("codes-sub");
    try {
      record = await dommeStore.get(cleanCode, { type: "json" });
      if (record) {
        quizType = "domme";
        store = dommeStore;
      }
    } catch (err) {
      record = null;
    }
    if (!record) {
      try {
        record = await subStore.get(cleanCode, { type: "json" });
        if (record) {
          quizType = "sub";
          store = subStore;
        }
      } catch (err) {
        record = null;
      }
    }
  }

  if (!record) {
    return new Response(JSON.stringify({ valid: false, reason: "Code not recognized. Check for typos, or contact support." }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (record.uses >= 2) {
    return new Response(JSON.stringify({ valid: false, reason: "This code has been used 2 times and is no longer active.", expired: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Increment usage
  const updatedRecord = { ...record, uses: record.uses + 1, lastUsed: new Date().toISOString() };
  await store.setJSON(cleanCode, updatedRecord);

  return new Response(JSON.stringify({
    valid: true,
    usesRemaining: 2 - updatedRecord.uses,
    quiz: quizType,
  }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};

export const config = {
  path: "/api/validate-code",
};

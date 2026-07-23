// Netlify Function: init-codes
// One-time initialization: loads codes from initialization data into Netlify Blobs
// Call this ONCE after first deploy, then delete or secure this endpoint
// Method: POST with header "x-init-secret: YOUR_SECRET"

import { getStore } from "@netlify/blobs";

// Import the codes directly
import { DOMME_CODES, SUB_CODES } from "./codes-data.mjs";

const INIT_SECRET = process.env.INIT_SECRET || "CHANGE_THIS_SECRET_BEFORE_DEPLOY";

export default async (req) => {
  const secret = req.headers.get("x-init-secret");
  if (secret !== INIT_SECRET) {
    return new Response("Unauthorized", { status: 401 });
  }

  const dommeStore = getStore("codes-domme");
  const subStore = getStore("codes-sub");

  let dommeCount = 0;
  let subCount = 0;

  for (const code of DOMME_CODES) {
    await dommeStore.setJSON(code, { uses: 0, product: "domme", createdAt: new Date().toISOString() });
    dommeCount++;
  }

  for (const code of SUB_CODES) {
    await subStore.setJSON(code, { uses: 0, product: "sub", createdAt: new Date().toISOString() });
    subCount++;
  }

  return new Response(JSON.stringify({
    success: true,
    dommeCount,
    subCount,
    message: "Codes initialized. Delete or secure this function.",
  }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};

export const config = {
  path: "/api/init-codes",
};

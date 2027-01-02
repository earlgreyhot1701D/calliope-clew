// Job: POST /api/save/source: save a source on one of a signed-in speaker's segments, as the speaker.
import { handleSave } from "../../../../server/save-route.js";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = (request: Request) => handleSave(request, "source");

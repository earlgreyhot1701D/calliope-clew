// Job: POST /api/save/outline: save a signed-in speaker's outline, as the speaker.
import { handleSave } from "../../../../server/save-route.js";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = (request: Request) => handleSave(request, "outline");

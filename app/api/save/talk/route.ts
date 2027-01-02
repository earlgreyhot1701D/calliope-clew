// Job: POST /api/save/talk: save a signed-in speaker's confirmed proposal in one transaction, as the speaker.
import { handleSave } from "../../../../server/save-route.js";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = (request: Request) => handleSave(request, "talk");

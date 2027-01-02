// Job: /api/save/gig: POST saves a new or edited gig with its ratings in one transaction, DELETE removes one; both as the speaker.
import { handleSave } from "../../../../server/save-route.js";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = (request: Request) => handleSave(request, "gig");
export const DELETE = (request: Request) => handleSave(request, "gig-delete");

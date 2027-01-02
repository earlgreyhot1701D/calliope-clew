// Job: The plain sentences the Build screen shows for tapes, reasons and empty states.
export const PICK_REASONS: Record<string, string> = {
  CAP: "this build's call limit was reached",
  TIMEOUT: "it took too long",
  NETWORK: "the model could not be reached",
  NO_CREDENTIALS: "the model could not be reached",
  DENIED: "the model could not be reached",
  THROTTLED: "the model could not be reached",
  MODEL_ERROR: "the model could not be reached",
  NO_TEXT: "the answer was empty",
  BAD_ORIGIN: "the model could not be reached",
  NOT_JSON: "the answer could not be checked",
  BAD_SHAPE: "the answer could not be checked",
  BAD_WHY: "the answer could not be checked",
  QUOTES_TEXT: "the answer could not be checked",
  BAD_GAPS: "the answer could not be checked",
  BAD_RESPONSE: "the answer could not be checked",
};
export const reasonOf = (reason: string | undefined): string => PICK_REASONS[reason ?? ""] ?? "the model could not be reached";
// The guard's reasons get a whole sentence of their own in place of the fallback tape (Block 7).
export const GUARD_TAPES: Record<string, string> = {
  CAP: "Today's model allowance is used up, so these were picked by rating. It comes back tomorrow.",
  RATE: "That's a lot of builds in the last hour, so these were picked by rating. Try again in a few minutes.",
  GUARD_DOWN: "The model is resting right now, so these were picked by rating.",
};
export const guardTape = (reason: string | undefined): string | null => GUARD_TAPES[reason ?? ""] ?? null;
export const FALLBACK_TAPE = 'Picked by rating. The stagehand did not answer this time, so no "why" notes. Try again in a minute.';
export const EMPTY_LINE = "The model found nothing that fits and named no gaps. Try Build it again or edit the invite.";
export const REUSED_TAPE = "Same invite and same segments as last time, so no new call was made.";
export const ZERO_FIT_LINE = "Nothing you own fits this invite.";
export const ERROR_TAPE = "Something went wrong building this outline. Nothing was changed. Try again.";
export const trimmedTape = (count: number, minutes: number) => `${count} ${count === 1 ? "pick" : "picks"} did not fit in ${minutes} min and ${count === 1 ? "was" : "were"} left out.`;

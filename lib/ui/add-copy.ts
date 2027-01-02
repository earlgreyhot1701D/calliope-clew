// Job: The plain sentences the Add a talk screen shows for reader errors, simple-split reasons and save errors.
export const READER_ERRORS: Record<string, string> = {
  TOO_BIG: "That file is over 20 MB. Save it smaller and try again.",
  TOO_MANY_SLIDES: "That deck has more than 200 slides. Save a shorter copy and try again.",
  NOT_PPTX: "That file is not a .pptx we can read.",
  NOT_ZIP: "That file is not a .pptx we can read.",
  CORRUPT: "That file is not a .pptx we can read.",
  UNSUPPORTED: "That file is not a .pptx we can read.",
  EMPTY: "No readable text found.",
  TOO_LONG: "That draft is over 100,000 characters.",
  TOO_LONG_COMBINED: "The draft and the deck together are over 100,000 characters.",
  READ_FAILED: "We could not read that file. Nothing was kept.",
};
export const SPLIT_REASONS: Record<string, string> = {
  NOT_JSON: "the answer could not be checked",
  BAD_SHAPE: "the answer could not be checked",
  BAD_TITLE: "the answer could not be checked",
  UNKNOWN_ID: "the answer could not be checked",
  DUPLICATE_ID: "the answer could not be checked",
  SKIPPED_ID: "the answer could not be checked",
  NOT_CONTIGUOUS: "the answer could not be checked",
  ONE_GROUP: "it put the whole talk in one segment",
  BAD_GROUPS: "the answer could not be checked",
  BAD_RESPONSE: "the answer could not be checked",
  NO_TEXT: "the answer was empty",
  TIMEOUT: "it took too long",
  CAP: "this build's call limit was reached",
  TOO_SHORT: "there was nothing to group",
  TOO_MANY: "there are too many paragraphs to send",
  TOO_LONG: "the text is too long to send",
  NO_CREDENTIALS: "the model could not be reached",
  DENIED: "the model could not be reached",
  THROTTLED: "the model could not be reached",
  MODEL_ERROR: "the model could not be reached",
  NETWORK: "the model could not be reached",
  BAD_ORIGIN: "the model could not be reached",
};
// The guard's reasons get a whole sentence of their own (Block 7).
export const SPLIT_GUARD: Record<string, string> = {
  CAP: "Today's model allowance is used up, so we split by slide and heading. It comes back tomorrow.",
  RATE: "That's a lot of talks in the last hour, so we split by slide and heading. Try again in a few minutes.",
  GUARD_DOWN: "The model is resting right now, so we split by slide and heading.",
};
export const SAVE_ERRORS: Record<string, string> = {
  BAD_TITLE: "Give the talk a title of 1 to 60 characters.",
  NO_SEGMENTS: "There are no segments to save.",
  INVALID: "Something in this proposal did not check out, so nothing was saved.",
  STORAGE: "This browser would not let us save. Nothing was changed.",
  UNREADABLE: "Your earlier saved talks could not be read. Use Clear what I added, then save again.",
  ALREADY_SAVED: "This version is already saved.",
};
export const reasonText = (reason: string | undefined): string => SPLIT_REASONS[reason ?? ""] ?? "the model could not be reached";

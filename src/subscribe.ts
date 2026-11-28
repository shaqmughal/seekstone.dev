/**
 * Master switch for the email list (SHA-682).
 *
 * Off because the Buttondown account behind BUTTONDOWN_API_KEY now runs the
 * shaqmughal.com memos newsletter, so a Seekstone signup would land on the
 * wrong list. With it off: no form renders, /api/subscribe returns 410 without
 * calling Buttondown, /subscribe/confirmed/ redirects home, and the privacy
 * page drops the email-list sections.
 *
 * To turn it back on, see "Email list" in the README.
 */
export const SUBSCRIBE_ENABLED = false;

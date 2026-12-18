// The knowledge document is markdown, so the model often echoes **bold** markers
// and * bullets. The chat bubble renders plain text, so those characters would
// show up literally — strip them and keep readable bullets.
export function sanitizeChatText(text: string): string {
  if (!text) return "";

  return text
    .replace(/\r\n/g, "\n")
    // bold / italic markers
    .replace(/\*\*/g, "")
    .replace(/__/g, "")
    // list bullets: "* item" -> "• item"
    .replace(/^([ \t]*)\*[ \t]+/gm, "$1• ")
    // any asterisk left over was an emphasis marker
    .replace(/\*/g, "")
    // _emphasis_ around a word
    .replace(/(^|[\s(])_([^_\n]+)_(?=$|[\s).,;:!?])/g, "$1$2")
    // tidy trailing spaces and empty runs
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

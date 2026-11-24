import sanitizeHtml from "sanitize-html";
import { catalogText } from "./catalogService.js";

const richTextTags = /<(?:\/?[a-z][a-z\d:-]*(?:\s|\/?>)|!)/i;
const alignment = /^(left|center|right|justify)$/;

export function productDescription(value?: string | null) {
    const description = catalogText(value, "Description", 20000);
    if (!description || !richTextTags.test(description)) return description;
    return sanitizeHtml(description, {
        allowedTags: ["p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "del",
            "code", "pre", "ul", "ol", "li", "blockquote", "hr", "a"],
        allowedAttributes: {
            a: ["href"],
            ol: ["start"],
            p: ["style"],
            h2: ["style"], h3: ["style"], h4: ["style"],
        },
        allowedStyles: { "*": { "text-align": [alignment] } },
        allowedSchemes: ["http", "https", "mailto"],
        allowProtocolRelative: false,
    }).trim() || null;
}

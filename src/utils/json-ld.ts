/**
 * Serialize structured data for a `<script type="application/ld+json">` body.
 *
 * JSON.stringify leaves "<" untouched, so a post title or description that
 * contains "</script>" (or "<!--") would end the element early and the rest
 * would be parsed as HTML. "<" is the same character to a JSON parser.
 */
export function serializeJsonLd(data: unknown): string {
	return JSON.stringify(data).replace(/</g, "\\u003c");
}

// Author-controlled values that end up inside inline <script> elements must not
// be able to close the element or the JavaScript string they sit in.
import assert from "node:assert/strict";
import { test } from "node:test";

import { GithubCardComponent } from "../src/plugins/rehype-component-github-card.mjs";
import { serializeJsonLd } from "../src/utils/json-ld.ts";

test("JSON-LD cannot close its script element", () => {
	const data = {
		headline: "Why </script><script>alert(1)</script> breaks <!-- pages",
		keywords: ["<b>", "a<b"],
	};
	const out = serializeJsonLd(data);
	assert.ok(!out.includes("<"), out);
	assert.deepEqual(JSON.parse(out), data);
});

test("GitHub card renders for valid owner/repo names", () => {
	for (const repo of ["withastro/astro", "a/b", "my-org/repo.name_x"]) {
		assert.equal(GithubCardComponent({ repo }, []).tagName, "a", repo);
	}
});

test("GitHub card refuses repo values that could escape its inline script", () => {
	for (const repo of [
		undefined,
		"",
		"noslash",
		"a/b');alert(1);//",
		"a/b</script><script>alert(1)",
		"a/b\\",
		"a b/c",
		"a/b/c",
		"-owner/repo",
	]) {
		const card = GithubCardComponent({ repo }, []);
		assert.equal(card.tagName, "div", String(repo));
		assert.equal(card.properties.className.join(" "), "hidden", String(repo));
	}
});

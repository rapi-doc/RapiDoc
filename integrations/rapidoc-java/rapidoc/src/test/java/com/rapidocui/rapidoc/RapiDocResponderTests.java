package com.rapidocui.rapidoc;

import java.nio.charset.StandardCharsets;
import java.util.Map;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

class RapiDocResponderTests {

	private static final RapiDocBundle BUNDLE = RapiDocBundle.get();

	private static RapiDocResponder.Response get(RapiDocResponder responder, String path, String mount) {
		return responder.respond(new RapiDocResponder.Request("GET", path, mount, null, null));
	}

	private static String body(RapiDocResponder.Response response) {
		return new String(response.body(), StandardCharsets.UTF_8);
	}

	@Test
	void bundleMatchesItsManifest() throws java.io.IOException {
		String expected = java.nio.file.Files.readString(java.nio.file.Paths.get("..", "RAPIDOC_VERSION")).strip();
		assertEquals(expected, BUNDLE.version());
		assertTrue(BUNDLE.integrity(RapiDocContract.SCRIPT_FILE).startsWith("sha384-"));
		Object files = BUNDLE.manifest().get("files");
		Object bytes = ((Map<?, ?>) ((Map<?, ?>) files).get(RapiDocContract.SCRIPT_FILE)).get("bytes");
		assertEquals(((Number) bytes).intValue(), BUNDLE.file(RapiDocContract.SCRIPT_FILE).length);
	}

	@Test
	void servesThePageWithAndWithoutTrailingSlash() {
		RapiDocResponder responder = new RapiDocResponder(Map.of("specUrl", "/v3/api-docs"), null, true, BUNDLE);
		for (String path : new String[] { "/docs", "/docs/" }) {
			RapiDocResponder.Response response = get(responder, path, "");
			assertEquals(200, response.status());
			assertEquals("text/html; charset=utf-8", response.headers().get("content-type"));
			assertEquals("no-cache", response.headers().get("cache-control"));
			assertEquals("nosniff", response.headers().get("x-content-type-options"));
			assertTrue(body(response).contains("spec-url=\"/v3/api-docs\""));
			assertTrue(body(response).contains("src=\"/docs/rapidoc-min.js\""));
		}
		assertNull(get(responder, "/doc", ""));
		assertNull(responder.respond(new RapiDocResponder.Request("POST", "/docs", "", null, null)));
	}

	@Test
	void putsTheMountInFrontOfThePageAndTheSpecUrl() {
		RapiDocResponder responder = new RapiDocResponder(Map.of("specUrl", "/v3/api-docs"), null, true, BUNDLE);
		String html = body(get(responder, "/docs", "/api"));
		assertTrue(html.contains("src=\"/api/docs/rapidoc-min.js\""));
		assertTrue(html.contains("oauth-receiver=\"/api/docs/oauth-receiver.html\""));
		assertTrue(html.contains("spec-url=\"/api/v3/api-docs\""));
		// Another mount renders another page, not the cached one
		assertTrue(body(get(responder, "/docs", "")).contains("spec-url=\"/v3/api-docs\""));
	}

	@Test
	void leavesAbsoluteSpecUrlsAlone() {
		RapiDocResponder responder = new RapiDocResponder(Map.of("specUrl", "https://example.com/openapi.json"),
				null, true, BUNDLE);
		assertTrue(body(get(responder, "/docs", "/api")).contains("spec-url=\"https://example.com/openapi.json\""));
	}

	@Test
	void publicUiPathReplacesMountAndPath() {
		RapiDocResponder responder = new RapiDocResponder(Map.of(), "/gateway/reference/", true, BUNDLE);
		assertTrue(body(get(responder, "/docs", "/api")).contains("src=\"/gateway/reference/rapidoc-min.js\""));
	}

	@Test
	void servesTheBundleWithEtag() {
		RapiDocResponder responder = new RapiDocResponder(Map.of(), null, true, BUNDLE);
		RapiDocResponder.Response response = get(responder, "/docs/rapidoc-min.js", "");
		assertEquals(200, response.status());
		String etag = response.headers().get("etag");
		assertEquals("\"" + BUNDLE.integrity(RapiDocContract.SCRIPT_FILE) + "\"", etag);
		assertEquals("text/javascript; charset=utf-8", response.headers().get("content-type"));
		assertArrayEquals(BUNDLE.file(RapiDocContract.SCRIPT_FILE), response.body());

		for (String ifNoneMatch : new String[] { etag, "\"other\", W/" + etag, "*" }) {
			RapiDocResponder.Response cached = responder
				.respond(new RapiDocResponder.Request("GET", "/docs/rapidoc-min.js", "", ifNoneMatch, null));
			assertEquals(304, cached.status());
			assertNull(cached.body());
			assertEquals(etag, cached.headers().get("etag"));
		}
		RapiDocResponder.Response license = get(responder, "/docs/rapidoc-min.js.LICENSE.txt", "");
		assertEquals("text/plain; charset=utf-8", license.headers().get("content-type"));
	}

	@Test
	void servesTheLanguagePackOfThePage() {
		assumeTrue(BUNDLE.has("lang/de.js"), "this rapidoc release has no language packs");
		RapiDocResponder responder = new RapiDocResponder(Map.of("options", Map.of("language", "de")), null, true,
				BUNDLE);
		RapiDocResponder.Response response = get(responder, "/docs/lang/de.js", "");
		assertEquals("text/javascript; charset=utf-8", response.headers().get("content-type"));
		assertArrayEquals(BUNDLE.file("lang/de.js"), response.body());
		// Only the page's own language
		assertNull(get(responder, "/docs/lang/fr.js", ""));
	}

	@Test
	void showsThePageInALanguageWithoutAPack() {
		RapiDocResponder responder = new RapiDocResponder(Map.of("options", Map.of("language", "xx")), null, true,
				BUNDLE);
		assertEquals(200, get(responder, "/docs", "").status());
		assertNull(get(responder, "/docs/lang/xx.js", ""));
	}

	@Test
	void cdnServesNoBundle() {
		RapiDocResponder responder = new RapiDocResponder(Map.of("assets", "cdn"), null, true, BUNDLE);
		assertNull(get(responder, "/docs/rapidoc-min.js", ""));
		String html = body(get(responder, "/docs", ""));
		assertTrue(html.contains("https://cdn.jsdelivr.net/npm/rapidoc@" + BUNDLE.version() + "/dist/rapidoc-min.js"));
		assertTrue(html.contains("integrity=\"" + BUNDLE.integrity(RapiDocContract.SCRIPT_FILE) + "\""));
		assertNotNull(get(responder, "/docs/oauth-receiver.html", ""));
	}

	@Test
	void rootPath() {
		RapiDocResponder responder = new RapiDocResponder(Map.of("uiPath", "/"), null, true, BUNDLE);
		assertEquals(200, get(responder, "/", "").status());
		assertEquals(200, get(responder, "/rapidoc-min.js", "").status());
		assertTrue(body(get(responder, "", "/api")).contains("src=\"/api/rapidoc-min.js\""));
	}

	@Test
	void nonceIsPerRequest() {
		RapiDocResponder responder = new RapiDocResponder(Map.of(), null, true, BUNDLE);
		String html = body(responder.respond(new RapiDocResponder.Request("GET", "/docs", "", null, "abc")));
		assertTrue(html.contains("nonce=\"abc\""));
		assertTrue(!body(get(responder, "/docs", "")).contains("nonce="));
	}

	@Test
	void rejectsABadAttributeName() {
		assertThrows(IllegalArgumentException.class,
				() -> new RapiDocResponder(Map.of("options", Map.of("bad name", 1)), null, true, BUNDLE));
	}

}

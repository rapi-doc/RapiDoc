package com.rapidocui.rapidoc;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Runs the conformance fixtures of {@code @rapidoc/embed} against the Java port of the contract. */
class ConformanceTests {

	// In the monorepo the fixtures are a few folders up; in a repository of its own, point
	// RAPIDOC_CONFORMANCE_DIR at a copy of node_modules/@rapidoc/embed/conformance/fixtures.
	static final Path FIXTURES = findFixtures();

	private static final String SPEC_OPEN = "<script type=\"application/json\" slot=\"rapidoc-spec\">";

	private static final String SPEC_CLOSE = "</script>";

	private static Path findFixtures() {
		String fromEnvironment = System.getenv("RAPIDOC_CONFORMANCE_DIR");
		if (fromEnvironment != null && !fromEnvironment.isEmpty()) {
			return Paths.get(fromEnvironment);
		}
		for (Path folder = Paths.get("").toAbsolutePath(); folder != null; folder = folder.getParent()) {
			Path candidate = folder.resolve("packages/rapidoc-embed/conformance/fixtures");
			if (Files.isDirectory(candidate)) {
				return candidate;
			}
		}
		throw new IllegalStateException("No conformance fixtures found; set RAPIDOC_CONFORMANCE_DIR");
	}

	static Stream<String> cases() throws IOException {
		try (Stream<Path> folders = Files.list(FIXTURES)) {
			return folders.filter((folder) -> Files.isRegularFile(folder.resolve("input.json")))
				.map((folder) -> folder.getFileName().toString())
				.sorted()
				.toList()
				.stream();
		}
	}

	@Test
	void findsTheFixtures() throws IOException {
		assertTrue(cases().count() >= 24, "no conformance fixtures in " + FIXTURES);
	}

	@Test
	void contractVersion() {
		assertEquals(2, RapiDocContract.CONTRACT_VERSION);
	}

	@SuppressWarnings("unchecked")
	@ParameterizedTest
	@MethodSource("cases")
	void fixture(String name) throws IOException {
		Path folder = FIXTURES.resolve(name);
		Map<String, Object> input = (Map<String, Object>) RapiDocJson.parse(read(folder.resolve("input.json")));
		Map<String, Object> options = (Map<String, Object>) input.get("options");
		String page = (String) input.get("page");

		if (page.equals("routes")) {
			Object expected = RapiDocJson.parse(read(folder.resolve("expected.json")));
			List<Object> actual = new ArrayList<>();
			for (RapiDocContract.Route route : RapiDocContract.embedRoutes(options)) {
				Map<String, Object> item = new LinkedHashMap<>();
				item.put("path", route.path());
				item.put("kind", route.kind());
				if (route.file() != null) {
					item.put("file", route.file());
				}
				item.put("contentType", route.contentType());
				actual.add(item);
			}
			assertTrue(jsonEquals(expected, actual), "routes differ: " + RapiDocJson.write(actual));
			return;
		}

		String html = page.equals("host") ? RapiDocContract.renderHostPage(options)
				: RapiDocContract.renderOAuthReceiverPage(options);
		assertSamePage(read(folder.resolve("expected.html")), html);
	}

	private static String read(Path file) throws IOException {
		return Files.readString(file, StandardCharsets.UTF_8);
	}

	/** The page without its inline spec, and the inline spec's text (null when there is none). */
	private static String[] splitPage(String html) {
		int start = html.indexOf(SPEC_OPEN);
		if (start < 0) {
			return new String[] { html, null };
		}
		int begin = start + SPEC_OPEN.length();
		int end = html.indexOf(SPEC_CLOSE, begin);
		return new String[] { html.substring(0, begin) + html.substring(end), html.substring(begin, end) };
	}

	/** The contract's comparison: byte for byte, except the inline spec, which is compared as parsed JSON. */
	static void assertSamePage(String expectedHtml, String actualHtml) {
		String[] expected = splitPage(expectedHtml);
		String[] actual = splitPage(actualHtml);
		assertEquals(expected[0], actual[0]);
		if (expected[1] == null) {
			assertEquals(null, actual[1]);
			return;
		}
		assertNotNull(actual[1], "no inline spec in the page");
		for (String forbidden : List.of("<", ">", "&", "\u2028", "\u2029", "\n", "\r")) {
			assertFalse(actual[1].contains(forbidden), "inline spec holds " + RapiDocJson.write(forbidden));
		}
		assertTrue(jsonEquals(RapiDocJson.parse(expected[1]), RapiDocJson.parse(actual[1])),
				"inline spec differs: " + actual[1]);
	}

	/** JSON equality: objects without regard to key order, numbers by value. */
	static boolean jsonEquals(Object a, Object b) {
		if (a instanceof Map<?, ?> x && b instanceof Map<?, ?> y) {
			if (x.size() != y.size()) {
				return false;
			}
			for (Map.Entry<?, ?> entry : x.entrySet()) {
				if (!y.containsKey(entry.getKey()) || !jsonEquals(entry.getValue(), y.get(entry.getKey()))) {
					return false;
				}
			}
			return true;
		}
		if (a instanceof List<?> x && b instanceof List<?> y) {
			if (x.size() != y.size()) {
				return false;
			}
			for (int i = 0; i < x.size(); i++) {
				if (!jsonEquals(x.get(i), y.get(i))) {
					return false;
				}
			}
			return true;
		}
		if (a instanceof Number x && b instanceof Number y) {
			return new BigDecimal(x.toString()).compareTo(new BigDecimal(y.toString())) == 0;
		}
		return a == null ? b == null : a.equals(b);
	}

}

package com.rapidocui.rapidoc;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * The RapiDoc integration contract, version 2, in Java: a port of {@code src/core.js} of
 * {@code @rapidoc/embed}, function for function, checked against its conformance fixtures.
 * <p>
 * The options are a {@code Map} with the contract's own names ({@code uiPath}, {@code specUrl},
 * {@code spec}, {@code title}, {@code assets}, {@code manifest}, {@code options}, {@code head}, {@code css},
 * {@code lang}, {@code nonce}), so the fixtures are read as they are. A value that is null or an empty
 * string is an absent option. Language-style names belong to the integration that calls this class.
 */
public final class RapiDocContract {

	/**
	 * Version of the contract: the options, routes and HTML the fixtures fix. Not this package's version and not
	 * the {@code contract} field of rapidoc's {@code integration.json}.
	 */
	public static final int CONTRACT_VERSION = 2;

	/** Path of the page when {@code uiPath} is absent. */
	public static final String DEFAULT_UI_PATH = "/docs";

	/** Title of the page when {@code title} is absent. */
	public static final String DEFAULT_TITLE = "API Reference";

	/** The bundle's file name under the page's path. */
	public static final String SCRIPT_FILE = "rapidoc-min.js";

	/** The bundle's third-party notices, served next to it. */
	public static final String LICENSE_FILE = "rapidoc-min.js.LICENSE.txt";

	/** The OAuth return page under the page's path. */
	public static final String OAUTH_RECEIVER_FILE = "oauth-receiver.html";

	private static final String BASE_STYLE = "html,body{height:100%;margin:0}rapi-doc{height:100vh;width:100%}";

	private static final String HTML_TYPE = "text/html; charset=utf-8";

	private static final Pattern ATTRIBUTE_NAME = Pattern.compile("[a-z][a-z0-9-]*");

	private static final Pattern LANGUAGE_CODE = Pattern.compile("[a-z]{2,3}");

	private static final Pattern STYLE_CLOSE = Pattern.compile("</(style)", Pattern.CASE_INSENSITIVE);

	private RapiDocContract() {
	}

	/**
	 * One route an integration serves.
	 *
	 * @param path the route's path
	 * @param kind {@code page}, {@code oauth-receiver} or {@code file}
	 * @param file for a {@code file} route, the file of rapidoc's {@code dist/}; otherwise null
	 * @param contentType the response's content type
	 */
	public record Route(String path, String kind, String file, String contentType) {
	}

	/**
	 * Where the page, the bundle and the OAuth return page are.
	 *
	 * @param page the page's path ({@code /} at the site root)
	 * @param script the bundle's URL
	 * @param integrity the bundle's SRI hash, or null
	 * @param oauthReceiver the OAuth return page's path
	 */
	public record EmbedUrls(String page, String script, String integrity, String oauthReceiver) {
	}

	/** An option's value: null and the empty string are absent. */
	static Object given(Object value) {
		return value == null || "".equals(value) ? null : value;
	}

	private static Object option(Map<String, ?> options, String name) {
		return options == null ? null : given(options.get(name));
	}

	private static String text(Object value) {
		if (value instanceof Number number) {
			return RapiDocJson.number(number);
		}
		return String.valueOf(value);
	}

	/** Escapes text for HTML content and double-quoted attribute values. */
	public static String escapeHtml(Object value) {
		String text = text(value);
		StringBuilder out = new StringBuilder(text.length() + 16);
		for (int i = 0; i < text.length(); i++) {
			char c = text.charAt(i);
			switch (c) {
				case '&' -> out.append("&amp;");
				case '<' -> out.append("&lt;");
				case '>' -> out.append("&gt;");
				case '"' -> out.append("&quot;");
				default -> out.append(c);
			}
		}
		return out.toString();
	}

	/**
	 * Compact JSON that cannot end the {@code <script>} element it is written into. JSON text is parsed and
	 * written again; a {@code Map} or {@code List} tree is written; any other object is read as the JSON its
	 * {@code toString()} gives (a Jackson {@code JsonNode}, for example).
	 */
	public static String inlineJson(Object spec) {
		Object tree = spec instanceof CharSequence || !(spec instanceof Map || spec instanceof java.util.Collection
				|| spec instanceof Number || spec instanceof Boolean) ? RapiDocJson.parse(String.valueOf(spec)) : spec;
		String json = RapiDocJson.write(tree);
		StringBuilder out = new StringBuilder(json.length() + 16);
		for (int i = 0; i < json.length(); i++) {
			char c = json.charAt(i);
			switch (c) {
				case '<' -> out.append("\\u003c");
				case '>' -> out.append("\\u003e");
				case '&' -> out.append("\\u0026");
				case '\u2028' -> out.append("\\u2028");
				case '\u2029' -> out.append("\\u2029");
				default -> out.append(c);
			}
		}
		return out.toString();
	}

	/** The {@code uiPath} option, or its default. The site root is {@code /}. */
	public static String uiPathOf(Map<String, ?> options) {
		Object path = option(options, "uiPath");
		return path == null ? DEFAULT_UI_PATH : text(path);
	}

	/** A public URL path without a trailing slash; the site root is the empty string. */
	public static String normalizePath(String path) {
		String trimmed = (path == null ? DEFAULT_UI_PATH : path).strip();
		int end = trimmed.length();
		while (end > 0 && trimmed.charAt(end - 1) == '/') {
			end--;
		}
		trimmed = trimmed.substring(0, end);
		if (trimmed.isEmpty()) {
			return "";
		}
		return trimmed.startsWith("/") ? trimmed : "/" + trimmed;
	}

	/** {@code allowTry} becomes {@code allow-try}; names already in kebab-case pass through. */
	public static String attributeName(String key) {
		StringBuilder name = new StringBuilder(key.length() + 4);
		for (int i = 0; i < key.length(); i++) {
			char c = key.charAt(i);
			if (c >= 'A' && c <= 'Z') {
				name.append('-').append((char) (c + ('a' - 'A')));
			}
			else {
				name.append(c);
			}
		}
		String result = name.toString();
		if (!ATTRIBUTE_NAME.matcher(result).matches()) {
			throw new IllegalArgumentException("RapiDoc: \"" + key + "\" is not a valid attribute name");
		}
		return result;
	}

	private static String attributeValue(Object value) {
		if (value instanceof Map || value instanceof java.util.Collection || value instanceof Object[]) {
			return RapiDocJson.write(value);
		}
		return text(value);
	}

	/**
	 * Where the page, the bundle and the OAuth return page are, and how the bundle is loaded. {@code uiPath} is
	 * used as given: pass the public path, with the mount's prefix in front.
	 */
	public static EmbedUrls embedUrls(Map<String, ?> options) {
		String path = normalizePath(uiPathOf(options));
		Object assets = option(options, "assets");
		if (assets == null) {
			assets = "bundled";
		}
		String script = path + "/" + SCRIPT_FILE;
		String integrity = null;
		if ("cdn".equals(assets)) {
			Object manifest = options == null ? null : options.get("manifest");
			Object cdn = manifest instanceof Map<?, ?> m ? m.get("cdn") : null;
			Object files = manifest instanceof Map<?, ?> m ? m.get("files") : null;
			Object file = files instanceof Map<?, ?> f ? f.get(SCRIPT_FILE) : null;
			if (cdn == null || "".equals(cdn) || !(file instanceof Map<?, ?> fileEntry)) {
				throw new IllegalArgumentException("RapiDoc: assets \"cdn\" needs the integration manifest of rapidoc");
			}
			script = text(cdn) + SCRIPT_FILE;
			Object hash = given(fileEntry.get("integrity"));
			integrity = hash == null ? null : text(hash);
		}
		else if (assets instanceof Map<?, ?> custom) {
			Object scriptUrl = given(custom.get("scriptUrl"));
			if (scriptUrl == null) {
				throw new IllegalArgumentException("RapiDoc: assets.scriptUrl is required");
			}
			script = text(scriptUrl);
			Object hash = given(custom.get("integrity"));
			integrity = hash == null ? null : text(hash);
		}
		else if (!"bundled".equals(assets)) {
			throw new IllegalArgumentException("RapiDoc: assets must be \"bundled\", \"cdn\" or { scriptUrl }");
		}
		return new EmbedUrls(path.isEmpty() ? "/" : path, script, integrity, path + "/" + OAUTH_RECEIVER_FILE);
	}

	/**
	 * The attributes of {@code <rapi-doc>} as name and value, sorted by name. {@code spec-url} and
	 * {@code oauth-receiver} come first; {@code options} adds to them and wins, and null removes one.
	 */
	public static List<Map.Entry<String, String>> toAttributes(Map<String, ?> options) {
		Map<String, Object> attributes = new LinkedHashMap<>();
		Object specUrl = option(options, "specUrl");
		if (specUrl != null) {
			attributes.put("spec-url", specUrl);
		}
		attributes.put("oauth-receiver", embedUrls(options).oauthReceiver());
		Object extra = options == null ? null : options.get("options");
		if (extra instanceof Map<?, ?> map) {
			for (Map.Entry<?, ?> entry : map.entrySet()) {
				attributes.put(attributeName(String.valueOf(entry.getKey())), entry.getValue());
			}
		}
		List<Map.Entry<String, String>> result = new ArrayList<>();
		for (Map.Entry<String, Object> entry : attributes.entrySet()) {
			if (entry.getValue() != null) {
				result.add(Map.entry(entry.getKey(), attributeValue(entry.getValue())));
			}
		}
		result.sort(Map.Entry.comparingByKey());
		return result;
	}

	private static String scriptTag(EmbedUrls urls, Object nonce) {
		StringBuilder tag = new StringBuilder("<script type=\"module\" src=\"").append(escapeHtml(urls.script()))
			.append('"');
		if (urls.integrity() != null) {
			tag.append(" integrity=\"").append(escapeHtml(urls.integrity())).append("\" crossorigin=\"anonymous\"");
		}
		if (given(nonce) != null) {
			tag.append(" nonce=\"").append(escapeHtml(nonce)).append('"');
		}
		return tag.append("></script>").toString();
	}

	private static String styleText(Object css) {
		return STYLE_CLOSE.matcher(text(css)).replaceAll("<\\\\/$1");
	}

	private static String lang(Map<String, ?> options) {
		Object lang = option(options, "lang");
		return escapeHtml(lang == null ? "en" : lang);
	}

	/**
	 * The HTML page that hosts {@code <rapi-doc>}. {@code head} and {@code css} are written as given: they are
	 * the developer's own markup.
	 */
	public static String renderHostPage(Map<String, ?> options) {
		EmbedUrls urls = embedUrls(options);
		Object nonceValue = option(options, "nonce");
		String nonce = nonceValue == null ? "" : " nonce=\"" + escapeHtml(nonceValue) + "\"";
		Object title = option(options, "title");
		List<String> lines = new ArrayList<>();
		lines.add("<!doctype html>");
		lines.add("<html lang=\"" + lang(options) + "\">");
		lines.add("  <head>");
		lines.add("    <meta charset=\"utf-8\">");
		lines.add("    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">");
		lines.add("    <title>" + escapeHtml(title == null ? DEFAULT_TITLE : title) + "</title>");
		lines.add("    <style" + nonce + ">" + BASE_STYLE + "</style>");
		Object css = option(options, "css");
		if (css != null) {
			lines.add("    <style" + nonce + ">" + styleText(css) + "</style>");
		}
		lines.add("    " + scriptTag(urls, nonceValue));
		Object head = option(options, "head");
		if (head != null) {
			lines.add("    " + text(head));
		}
		lines.add("  </head>");
		lines.add("  <body>");

		List<Map.Entry<String, String>> attributes = toAttributes(options);
		Object spec = option(options, "spec");
		boolean hasSpec = spec != null;
		if (attributes.isEmpty()) {
			lines.add(hasSpec ? "    <rapi-doc>" : "    <rapi-doc></rapi-doc>");
		}
		else {
			lines.add("    <rapi-doc");
			for (Map.Entry<String, String> attribute : attributes) {
				lines.add("      " + attribute.getKey() + "=\"" + escapeHtml(attribute.getValue()) + "\"");
			}
			lines.add(hasSpec ? "    >" : "    ></rapi-doc>");
		}
		if (hasSpec) {
			lines.add("      <script type=\"application/json\" slot=\"rapidoc-spec\">" + inlineJson(spec) + "</script>");
			lines.add("    </rapi-doc>");
		}
		lines.add("  </body>");
		lines.add("</html>");
		lines.add("");
		return String.join("\n", lines);
	}

	/**
	 * The page the OAuth provider sends the sign-in popup back to. Served from the same origin as the host
	 * page, also when the bundle comes from a CDN.
	 */
	public static String renderOAuthReceiverPage(Map<String, ?> options) {
		return String.join("\n", List.of("<!doctype html>", "<html lang=\"" + lang(options) + "\">", "  <head>",
				"    <meta charset=\"utf-8\">", "    <title>OAuth sign-in</title>",
				"    " + scriptTag(embedUrls(options), option(options, "nonce")), "  </head>", "  <body>",
				"    <oauth-receiver></oauth-receiver>", "  </body>", "</html>", ""));
	}

	/**
	 * The routes an integration serves: the page, the OAuth return page and, when the bundle is served by the
	 * app, the bundle and its license file.
	 */
	public static List<Route> embedRoutes(Map<String, ?> options) {
		String path = normalizePath(uiPathOf(options));
		EmbedUrls urls = embedUrls(options);
		List<Route> routes = new ArrayList<>();
		routes.add(new Route(urls.page(), "page", null, HTML_TYPE));
		routes.add(new Route(urls.oauthReceiver(), "oauth-receiver", null, HTML_TYPE));
		Object assets = option(options, "assets");
		if (assets == null || "bundled".equals(assets)) {
			routes.add(new Route(urls.script(), "file", SCRIPT_FILE, "text/javascript; charset=utf-8"));
			routes.add(new Route(path + "/" + LICENSE_FILE, "file", LICENSE_FILE, "text/plain; charset=utf-8"));
			String language = languageFile(options);
			if (language != null) {
				routes.add(new Route(path + "/" + language, "file", language, "text/javascript; charset=utf-8"));
			}
		}
		return routes;
	}

	/**
	 * The language pack the page loads for its {@code language} attribute: {@code lang/pt.js} for
	 * {@code pt-BR}. Null for English, which is in the bundle, and for what is not a language.
	 */
	public static String languageFile(Map<String, ?> options) {
		Object language = option(options, "options") instanceof Map<?, ?> attributes ? attributes.get("language") : null;
		String code = language == null ? ""
				: String.valueOf(language).strip().toLowerCase(Locale.ROOT).split("[-_]", 2)[0];
		return LANGUAGE_CODE.matcher(code).matches() && !code.equals("en") ? "lang/" + code + ".js" : null;
	}

}

package com.rapidocui.rapidoc;

import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * What a server integration does with a request, apart from the framework's own calls: matches the path
 * against the contract's routes and produces status, headers and body, like {@code createResponder} of
 * {@code @rapidoc/embed}. A framework adapter passes the request's values in and copies the response out.
 * <p>
 * Pages and the bundle are sent with {@code cache-control: no-cache}; the bundle also with an {@code ETag}
 * (its SRI hash) and a {@code 304} when {@code If-None-Match} names it. Every response has
 * {@code x-content-type-options: nosniff}.
 */
public final class RapiDocResponder {

	// A page is cached per public path and spec URL; more keys than this means they come from requests
	private static final int MAX_CACHED_PAGES = 32;

	private final Map<String, Object> options;

	private final String uiPath;

	private final String publicUiPath;

	private final boolean appRelativeSpecUrl;

	private final RapiDocBundle bundle;

	private final Map<String, RapiDocContract.Route> routes = new HashMap<>();

	private final Map<String, byte[]> pages = new ConcurrentHashMap<>();

	/**
	 * A request, as the adapter sees it.
	 *
	 * @param method the HTTP method
	 * @param path the path within the mount (the app, servlet or base path)
	 * @param mount the prefix in front of {@code path} in the browser's URL; empty at the top of the app
	 * @param ifNoneMatch the {@code If-None-Match} header, or null
	 * @param nonce the request's Content-Security-Policy nonce, or null
	 */
	public record Request(String method, String path, String mount, String ifNoneMatch, String nonce) {
	}

	/**
	 * A response. {@code body} is null for a {@code 304}; for {@code HEAD} it is the body a {@code GET} would
	 * send, which the adapter leaves out.
	 *
	 * @param status the HTTP status
	 * @param headers the response headers, lower-case names
	 * @param body the body, or null
	 */
	public record Response(int status, Map<String, String> headers, byte[] body) {
	}

	/**
	 * @param options the contract's options ({@code uiPath} is the path within the mount)
	 * @param publicUiPath the page's whole public path, behind a proxy that strips a prefix the app never sees;
	 * null otherwise
	 * @param appRelativeSpecUrl whether a {@code specUrl} starting with {@code /} is a path of the app, so the
	 * mount goes in front of it
	 * @param bundle the rapidoc release to serve; needed when {@code assets} is {@code bundled} or {@code cdn}
	 */
	public RapiDocResponder(Map<String, ?> options, String publicUiPath, boolean appRelativeSpecUrl,
			RapiDocBundle bundle) {
		this.options = new LinkedHashMap<>(options);
		this.uiPath = RapiDocContract.normalizePath(RapiDocContract.uiPathOf(options));
		this.options.put("uiPath", this.uiPath.isEmpty() ? "/" : this.uiPath);
		Object assets = RapiDocContract.given(options.get("assets"));
		if (assets == null || "bundled".equals(assets) || "cdn".equals(assets)) {
			if (bundle == null) {
				throw new IllegalArgumentException("RapiDoc: the bundle is needed for assets \"bundled\" or \"cdn\"");
			}
			if ("cdn".equals(assets)) {
				this.options.put("manifest", bundle.manifest());
			}
		}
		this.publicUiPath = publicUiPath == null || publicUiPath.isEmpty() ? null
				: RapiDocContract.normalizePath(publicUiPath);
		this.appRelativeSpecUrl = appRelativeSpecUrl;
		this.bundle = bundle;
		// Checks the options now rather than on the first request
		RapiDocContract.toAttributes(this.options);
		for (RapiDocContract.Route route : RapiDocContract.embedRoutes(this.options)) {
			// A language RapiDoc has no pack for: the page shows English and does not ask for it
			if (route.file() == null || !route.file().startsWith("lang/") || bundle.has(route.file())) {
				this.routes.put(route.path(), route);
			}
		}
	}

	/** The routes, with paths within the mount. */
	public List<RapiDocContract.Route> routes() {
		return List.copyOf(this.routes.values());
	}

	/** Whether a path within the mount is one of the routes; a trailing slash is ignored. */
	public boolean handles(String path) {
		return this.routes.containsKey(trim(path));
	}

	private static String trim(String path) {
		if (path == null || path.isEmpty()) {
			return "/";
		}
		int end = path.length();
		while (end > 1 && path.charAt(end - 1) == '/') {
			end--;
		}
		return path.substring(0, end);
	}

	/** True when an {@code If-None-Match} header names {@code etag}: a list, weak tags and {@code *} count. */
	public static boolean etagMatches(String ifNoneMatch, String etag) {
		if (ifNoneMatch == null || ifNoneMatch.isEmpty()) {
			return false;
		}
		for (String tag : ifNoneMatch.split(",")) {
			String value = tag.strip();
			if (value.startsWith("W/")) {
				value = value.substring(2);
			}
			if (value.equals(etag) || value.equals("*")) {
				return true;
			}
		}
		return false;
	}

	/** The response to a request, or null when it is not for RapiDoc. */
	public Response respond(Request request) {
		String method = request.method() == null ? "GET" : request.method();
		if (!method.equals("GET") && !method.equals("HEAD")) {
			return null;
		}
		RapiDocContract.Route route = this.routes.get(trim(request.path()));
		if (route == null) {
			return null;
		}

		Map<String, String> headers = new LinkedHashMap<>();
		headers.put("content-type", route.contentType());
		headers.put("cache-control", "no-cache");
		if ("file".equals(route.kind())) {
			String integrity = this.bundle.integrity(route.file());
			String etag = "\"" + (integrity != null ? integrity : route.file()) + "\"";
			headers.put("etag", etag);
			headers.put("x-content-type-options", "nosniff");
			if (etagMatches(request.ifNoneMatch(), etag)) {
				return new Response(304, headers, null);
			}
			return new Response(200, headers, this.bundle.file(route.file()));
		}
		headers.put("x-content-type-options", "nosniff");

		// The URLs written into the pages are public ones: the mount's prefix goes in front of uiPath, or
		// publicUiPath replaces both behind a proxy
		String mount = request.mount() == null || request.mount().isEmpty() ? ""
				: RapiDocContract.normalizePath(request.mount());
		String pagePath = this.publicUiPath != null ? this.publicUiPath : mount + this.uiPath;
		Object specUrl = RapiDocContract.given(this.options.get("specUrl"));
		if (this.appRelativeSpecUrl && specUrl instanceof String url && url.startsWith("/") && !url.startsWith("//")) {
			specUrl = mount + url;
		}
		String nonce = request.nonce() == null || request.nonce().isEmpty() ? null : request.nonce();
		String key = route.kind() + "\n" + pagePath + "\n" + specUrl;
		byte[] body = nonce == null ? this.pages.get(key) : null;
		if (body == null) {
			Map<String, Object> pageOptions = new LinkedHashMap<>(this.options);
			pageOptions.put("uiPath", pagePath.isEmpty() ? "/" : pagePath);
			pageOptions.put("specUrl", specUrl);
			pageOptions.put("nonce", nonce);
			String html = "page".equals(route.kind()) ? RapiDocContract.renderHostPage(pageOptions)
					: RapiDocContract.renderOAuthReceiverPage(pageOptions);
			body = html.getBytes(StandardCharsets.UTF_8);
			if (nonce == null && this.pages.size() < MAX_CACHED_PAGES) {
				this.pages.putIfAbsent(key, body);
			}
		}
		return new Response(200, headers, body);
	}

}

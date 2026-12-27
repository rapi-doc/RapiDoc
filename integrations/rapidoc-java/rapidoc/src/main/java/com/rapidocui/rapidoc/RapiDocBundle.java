package com.rapidocui.rapidoc;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * The rapidoc release inside this jar: {@code rapidoc-min.js}, its license file, its language packs and
 * {@code integration.json}, all from one release, under {@code META-INF/rapidoc/}. That path is outside {@code META-INF/resources}, so
 * a servlet container or Spring does not also serve the files as plain static resources, without the
 * contract's caching headers.
 */
public final class RapiDocBundle {

	/** Where the files are on the class path. */
	public static final String LOCATION = "META-INF/rapidoc/";

	private static final RapiDocBundle INSTANCE = load();

	private final Map<String, byte[]> files;

	private final Map<String, Object> manifest;

	private RapiDocBundle(Map<String, byte[]> files, Map<String, Object> manifest) {
		this.files = files;
		this.manifest = manifest;
	}

	/** The bundle of this jar. Fails if the jar was built without its three files. */
	public static RapiDocBundle get() {
		return INSTANCE;
	}

	@SuppressWarnings("unchecked")
	private static RapiDocBundle load() {
		byte[] script = read(RapiDocContract.SCRIPT_FILE);
		byte[] license = read(RapiDocContract.LICENSE_FILE);
		byte[] manifestJson = read("integration.json");
		Object manifest = RapiDocJson.parse(new String(manifestJson, StandardCharsets.UTF_8));
		if (!(manifest instanceof Map<?, ?>)) {
			throw new IllegalStateException("RapiDoc: integration.json is not a JSON object");
		}
		Map<String, byte[]> files = new HashMap<>();
		files.put(RapiDocContract.SCRIPT_FILE, script);
		files.put(RapiDocContract.LICENSE_FILE, license);
		// The language packs, by name: a jar has no folder listing
		if (((Map<?, ?>) manifest).get("files") instanceof Map<?, ?> released) {
			for (Object name : released.keySet()) {
				if (String.valueOf(name).startsWith("lang/")) {
					files.put(String.valueOf(name), read(String.valueOf(name)));
				}
			}
		}
		return new RapiDocBundle(files, (Map<String, Object>) manifest);
	}

	private static byte[] read(String file) {
		String name = LOCATION + file;
		ClassLoader loader = RapiDocBundle.class.getClassLoader();
		try (InputStream in = loader.getResourceAsStream(name)) {
			if (in == null) {
				throw new IllegalStateException(
						"RapiDoc: " + name + " is missing from the class path; build the jar with scripts/sync-assets.sh");
			}
			return in.readAllBytes();
		}
		catch (IOException ex) {
			throw new UncheckedIOException("RapiDoc: cannot read " + name, ex);
		}
	}

	/** Whether the release has a file. */
	public boolean has(String name) {
		return this.files.containsKey(name);
	}

	/** A file of the release: {@code rapidoc-min.js}, its license file or a language pack ({@code lang/de.js}). */
	public byte[] file(String name) {
		byte[] content = this.files.get(name);
		if (content == null) {
			throw new IllegalArgumentException("RapiDoc: no file " + name + " in the bundle");
		}
		return content;
	}

	/** The release's {@code integration.json}: version, CDN base URL, and each file's size and SRI hash. */
	public Map<String, Object> manifest() {
		return this.manifest;
	}

	/** The rapidoc version of the bundle, from {@code integration.json}. */
	public String version() {
		return String.valueOf(this.manifest.get("version"));
	}

	/** The SRI hash of a file, from {@code integration.json}, or null. */
	public String integrity(String name) {
		if (this.manifest.get("files") instanceof Map<?, ?> filesMap
				&& filesMap.get(name) instanceof Map<?, ?> entry && entry.get("integrity") != null) {
			return String.valueOf(entry.get("integrity"));
		}
		return null;
	}

}

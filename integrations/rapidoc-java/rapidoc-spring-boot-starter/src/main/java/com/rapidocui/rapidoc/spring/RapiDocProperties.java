package com.rapidocui.rapidoc.spring;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The options of every RapiDoc integration, as Spring properties under {@code rapidoc.*}. An empty string
 * counts as a property that is not set.
 */
@ConfigurationProperties("rapidoc")
public class RapiDocProperties {

	/** Whether to serve the API reference. When false, no routes are registered. */
	private boolean enabled = true;

	/**
	 * URL path of the reference page within the app. The servlet context path, the servlet path, the WebFlux
	 * base path and a forwarded prefix go in front of it.
	 */
	private String uiPath = "/docs";

	/**
	 * The page's whole path as the browser sees it. Only needed behind a proxy that strips a prefix without
	 * telling the app.
	 */
	private String publicUiPath;

	/**
	 * URL of the OpenAPI document, which the browser fetches when the page opens. A path starting with "/" is a
	 * path of the app. Defaults to springdoc's "springdoc.api-docs.path", which is "/v3/api-docs" unless
	 * changed.
	 */
	private String specUrl;

	/**
	 * The OpenAPI document itself, written into the page so the browser makes no request for it: JSON text, or
	 * from a {@link RapiDocCustomizer} a Map/List tree or an object whose toString() is JSON. With both, the
	 * spec is shown and spec-url is the download link.
	 */
	private Object spec;

	/** Page title. Defaults to "API Reference", after the application name when one is set. */
	private String title;

	/** Where the browser loads rapidoc-min.js from. */
	private Assets assets = Assets.BUNDLED;

	/** URL of rapidoc-min.js, when it comes from somewhere of your own. Wins over "assets". */
	private String scriptUrl;

	/** SRI hash of the script at "script-url". */
	private String integrity;

	/**
	 * Attributes of {@code <rapi-doc>} by name, for example "rapidoc.attributes.render-style=focused". They win
	 * over the starter's own, and an empty value is written as an empty attribute.
	 */
	private Map<String, Object> attributes = new LinkedHashMap<>();

	/** HTML added at the end of the page's head, as given. */
	private String head;

	/** CSS added to the page in a style element, as given. */
	private String css;

	/** Language of the page. */
	private String lang;

	/**
	 * Name of the request attribute that holds the request's Content-Security-Policy nonce. When set, the
	 * nonce is put on every script and style element of the page.
	 */
	private String nonceAttribute;

	/** Where the browser loads the RapiDoc bundle from. */
	public enum Assets {

		/** The app serves rapidoc-min.js from this jar, under the page's path. */
		BUNDLED,

		/** The browser loads the same rapidoc version from jsDelivr, checked against its SRI hash. */
		CDN

	}

	/** @return whether the reference is served */
	public boolean isEnabled() {
		return this.enabled;
	}

	/** @param enabled whether the reference is served */
	public void setEnabled(boolean enabled) {
		this.enabled = enabled;
	}

	/** @return the page's path within the app */
	public String getUiPath() {
		return this.uiPath;
	}

	/** @param uiPath the page's path within the app */
	public void setUiPath(String uiPath) {
		this.uiPath = uiPath;
	}

	/** @return the page's whole public path, or null */
	public String getPublicUiPath() {
		return this.publicUiPath;
	}

	/** @param publicUiPath the page's whole public path */
	public void setPublicUiPath(String publicUiPath) {
		this.publicUiPath = publicUiPath;
	}

	/** @return the OpenAPI document's URL, or null for the default */
	public String getSpecUrl() {
		return this.specUrl;
	}

	/** @param specUrl the OpenAPI document's URL */
	public void setSpecUrl(String specUrl) {
		this.specUrl = specUrl;
	}

	/** @return the OpenAPI document written into the page, or null */
	public Object getSpec() {
		return this.spec;
	}

	/** @param spec the OpenAPI document to write into the page */
	public void setSpec(Object spec) {
		this.spec = spec;
	}

	/** @return the page title, or null for the default */
	public String getTitle() {
		return this.title;
	}

	/** @param title the page title */
	public void setTitle(String title) {
		this.title = title;
	}

	/** @return where the bundle loads from */
	public Assets getAssets() {
		return this.assets;
	}

	/** @param assets where the bundle loads from */
	public void setAssets(Assets assets) {
		this.assets = assets;
	}

	/** @return the script URL of your own, or null */
	public String getScriptUrl() {
		return this.scriptUrl;
	}

	/** @param scriptUrl a script URL of your own */
	public void setScriptUrl(String scriptUrl) {
		this.scriptUrl = scriptUrl;
	}

	/** @return the SRI hash of the script URL, or null */
	public String getIntegrity() {
		return this.integrity;
	}

	/** @param integrity the SRI hash of the script URL */
	public void setIntegrity(String integrity) {
		this.integrity = integrity;
	}

	/** @return the attributes of {@code <rapi-doc>} */
	public Map<String, Object> getAttributes() {
		return this.attributes;
	}

	/** @param attributes the attributes of {@code <rapi-doc>} */
	public void setAttributes(Map<String, Object> attributes) {
		this.attributes = attributes;
	}

	/** @return the HTML added to the head, or null */
	public String getHead() {
		return this.head;
	}

	/** @param head HTML added to the head */
	public void setHead(String head) {
		this.head = head;
	}

	/** @return the CSS added to the page, or null */
	public String getCss() {
		return this.css;
	}

	/** @param css CSS added to the page */
	public void setCss(String css) {
		this.css = css;
	}

	/** @return the page's language, or null for "en" */
	public String getLang() {
		return this.lang;
	}

	/** @param lang the page's language */
	public void setLang(String lang) {
		this.lang = lang;
	}

	/** @return the request attribute that holds the CSP nonce, or null */
	public String getNonceAttribute() {
		return this.nonceAttribute;
	}

	/** @param nonceAttribute the request attribute that holds the CSP nonce */
	public void setNonceAttribute(String nonceAttribute) {
		this.nonceAttribute = nonceAttribute;
	}

}

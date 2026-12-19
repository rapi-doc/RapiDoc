package com.rapidocui.rapidoc.spring;

/**
 * Changes the RapiDoc options from code, after the {@code rapidoc.*} properties are bound: to write the
 * OpenAPI document into the page ({@link RapiDocProperties#setSpec}), or to set attributes of
 * {@code <rapi-doc>} with typed values. Every customizer bean runs once, in bean order, when the app starts.
 */
@FunctionalInterface
public interface RapiDocCustomizer {

	/**
	 * Changes the options.
	 * @param properties the options, already bound from {@code rapidoc.*}
	 */
	void customize(RapiDocProperties properties);

}

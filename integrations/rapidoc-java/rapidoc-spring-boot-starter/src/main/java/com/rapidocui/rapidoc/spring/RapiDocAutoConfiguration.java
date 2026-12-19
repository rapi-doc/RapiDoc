package com.rapidocui.rapidoc.spring;

import java.util.LinkedHashMap;
import java.util.Map;

import com.rapidocui.rapidoc.RapiDocBundle;
import com.rapidocui.rapidoc.RapiDocContract;
import com.rapidocui.rapidoc.RapiDocResponder;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.util.StringUtils;

/**
 * Serves the RapiDoc API reference at {@code /docs} (or {@code rapidoc.ui-path}) in a Spring MVC or WebFlux
 * app, with the OAuth return page and, unless the bundle comes from a CDN, {@code rapidoc-min.js} under it.
 */
@AutoConfiguration
@ConditionalOnWebApplication
@ConditionalOnProperty(prefix = "rapidoc", name = "enabled", havingValue = "true", matchIfMissing = true)
@EnableConfigurationProperties(RapiDocProperties.class)
public class RapiDocAutoConfiguration {

	/** springdoc's default path of the OpenAPI document. */
	static final String SPRINGDOC_API_DOCS_PATH = "/v3/api-docs";

	/** Name of the route bean; define a bean of this name to replace the starter's routes. */
	public static final String ROUTER_FUNCTION_BEAN = "rapiDocRouterFunction";

	/**
	 * The responder that matches requests against the contract's routes and renders the pages.
	 * @param properties the bound {@code rapidoc.*} properties
	 * @param customizers the customizers to apply first
	 * @param environment the environment, for springdoc's path and the application name
	 * @return the responder
	 */
	@Bean
	@ConditionalOnMissingBean
	public RapiDocResponder rapiDocResponder(RapiDocProperties properties,
			ObjectProvider<RapiDocCustomizer> customizers, Environment environment) {
		customizers.orderedStream().forEach((customizer) -> customizer.customize(properties));
		return new RapiDocResponder(contractOptions(properties, environment),
				properties.getPublicUiPath(), true, RapiDocBundle.get());
	}

	/** The contract's options, under the contract's names, from the Spring properties. */
	static Map<String, Object> contractOptions(RapiDocProperties properties, Environment environment) {
		Map<String, Object> options = new LinkedHashMap<>();
		options.put("uiPath", properties.getUiPath());
		Object spec = properties.getSpec();
		String specUrl = properties.getSpecUrl();
		if (specUrl == null && (spec == null || "".equals(spec))) {
			// springdoc's document, at the path springdoc serves it; springdoc need not be present
			specUrl = environment.getProperty("springdoc.api-docs.path", SPRINGDOC_API_DOCS_PATH);
		}
		options.put("specUrl", specUrl);
		options.put("spec", spec);
		String title = properties.getTitle();
		if (title == null) {
			String application = environment.getProperty("spring.application.name");
			title = StringUtils.hasText(application) ? application + " - " + RapiDocContract.DEFAULT_TITLE
					: RapiDocContract.DEFAULT_TITLE;
		}
		options.put("title", title);
		if (StringUtils.hasLength(properties.getScriptUrl())) {
			Map<String, Object> assets = new LinkedHashMap<>();
			assets.put("scriptUrl", properties.getScriptUrl());
			assets.put("integrity", properties.getIntegrity());
			options.put("assets", assets);
		}
		else {
			options.put("assets", properties.getAssets() == RapiDocProperties.Assets.CDN ? "cdn" : "bundled");
		}
		options.put("options", new LinkedHashMap<>(properties.getAttributes()));
		options.put("head", properties.getHead());
		options.put("css", properties.getCss());
		options.put("lang", properties.getLang());
		return options;
	}

	/** The routes in a Spring MVC app. */
	@Configuration(proxyBeanMethods = false)
	@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
	@ConditionalOnClass(name = "org.springframework.web.servlet.function.RouterFunction")
	static class WebMvcConfiguration {

		@Bean(ROUTER_FUNCTION_BEAN)
		@ConditionalOnMissingBean(name = ROUTER_FUNCTION_BEAN)
		org.springframework.web.servlet.function.RouterFunction<org.springframework.web.servlet.function.ServerResponse> rapiDocRouterFunction(
				RapiDocResponder responder, RapiDocProperties properties) {
			return RapiDocWebMvc.routerFunction(responder, properties.getNonceAttribute());
		}

	}

	/** The routes in a WebFlux app. */
	@Configuration(proxyBeanMethods = false)
	@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.REACTIVE)
	@ConditionalOnClass(name = "org.springframework.web.reactive.function.server.RouterFunction")
	static class WebFluxConfiguration {

		@Bean(ROUTER_FUNCTION_BEAN)
		@ConditionalOnMissingBean(name = ROUTER_FUNCTION_BEAN)
		org.springframework.web.reactive.function.server.RouterFunction<org.springframework.web.reactive.function.server.ServerResponse> rapiDocRouterFunction(
				RapiDocResponder responder, RapiDocProperties properties) {
			return RapiDocWebFlux.routerFunction(responder, properties.getNonceAttribute());
		}

	}

}

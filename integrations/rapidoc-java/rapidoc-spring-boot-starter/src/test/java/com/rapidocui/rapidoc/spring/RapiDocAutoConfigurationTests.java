package com.rapidocui.rapidoc.spring;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;

import com.rapidocui.rapidoc.RapiDocResponder;
import org.junit.jupiter.api.Test;

import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.test.context.runner.ReactiveWebApplicationContextRunner;
import org.springframework.boot.test.context.runner.WebApplicationContextRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import static org.assertj.core.api.Assertions.assertThat;

class RapiDocAutoConfigurationTests {

	private final WebApplicationContextRunner servlet = new WebApplicationContextRunner()
		.withConfiguration(AutoConfigurations.of(RapiDocAutoConfiguration.class));

	private final ReactiveWebApplicationContextRunner reactive = new ReactiveWebApplicationContextRunner()
		.withConfiguration(AutoConfigurations.of(RapiDocAutoConfiguration.class));

	private static String page(RapiDocResponder responder) {
		RapiDocResponder.Response response = responder
			.respond(new RapiDocResponder.Request("GET", "/docs", "", null, null));
		return new String(response.body(), StandardCharsets.UTF_8);
	}

	@Test
	void servletAppGetsTheMvcRoutes() {
		this.servlet.run((context) -> {
			assertThat(context).hasSingleBean(RapiDocResponder.class);
			assertThat(context.getBean(RapiDocAutoConfiguration.ROUTER_FUNCTION_BEAN))
				.isInstanceOf(org.springframework.web.servlet.function.RouterFunction.class);
		});
	}

	@Test
	void reactiveAppGetsTheWebFluxRoutes() {
		this.reactive.run((context) -> {
			assertThat(context).hasSingleBean(RapiDocResponder.class);
			assertThat(context.getBean(RapiDocAutoConfiguration.ROUTER_FUNCTION_BEAN))
				.isInstanceOf(org.springframework.web.reactive.function.server.RouterFunction.class);
		});
	}

	@Test
	void nonWebAppGetsNothing() {
		new ApplicationContextRunner().withConfiguration(AutoConfigurations.of(RapiDocAutoConfiguration.class))
			.run((context) -> assertThat(context).doesNotHaveBean(RapiDocResponder.class));
	}

	@Test
	void disabledRegistersNothing() {
		this.servlet.withPropertyValues("rapidoc.enabled=false").run((context) -> {
			assertThat(context).doesNotHaveBean(RapiDocResponder.class);
			assertThat(context).doesNotHaveBean(RapiDocAutoConfiguration.ROUTER_FUNCTION_BEAN);
		});
	}

	@Test
	void specUrlDefaultsToSpringdocsPath() {
		this.servlet.run((context) -> assertThat(page(context.getBean(RapiDocResponder.class)))
			.contains("spec-url=\"/v3/api-docs\"")
			.contains("<title>API Reference</title>"));
		this.servlet.withPropertyValues("springdoc.api-docs.path=/openapi")
			.run((context) -> assertThat(page(context.getBean(RapiDocResponder.class)))
				.contains("spec-url=\"/openapi\""));
		this.servlet.withPropertyValues("springdoc.api-docs.path=/openapi", "rapidoc.spec-url=/static/pets.json")
			.run((context) -> assertThat(page(context.getBean(RapiDocResponder.class)))
				.contains("spec-url=\"/static/pets.json\""));
	}

	@Test
	void bindsTheProperties() {
		this.servlet
			.withPropertyValues("spring.application.name=pets", "rapidoc.ui-path=/reference",
					"rapidoc.attributes.render-style=focused", "rapidoc.attributes.allow-try=false",
					"rapidoc.lang=de", "rapidoc.css=rapi-doc{color:red}", "rapidoc.assets=cdn")
			.run((context) -> {
				RapiDocResponder responder = context.getBean(RapiDocResponder.class);
				assertThat(responder.handles("/reference")).isTrue();
				assertThat(responder.handles("/reference/rapidoc-min.js")).isFalse();
				String html = new String(responder
					.respond(new RapiDocResponder.Request("GET", "/reference", "", null, null))
					.body(), StandardCharsets.UTF_8);
				assertThat(html).contains("<title>pets - API Reference</title>")
					.contains("render-style=\"focused\"")
					.contains("allow-try=\"false\"")
					.contains("<html lang=\"de\">")
					.contains("<style>rapi-doc{color:red}</style>")
					.contains("src=\"https://cdn.jsdelivr.net/npm/rapidoc@");
			});
	}

	@Test
	void scriptUrlOfYourOwn() {
		this.servlet.withPropertyValues("rapidoc.script-url=/js/rapidoc.js", "rapidoc.integrity=sha384-x")
			.run((context) -> assertThat(page(context.getBean(RapiDocResponder.class)))
				.contains("src=\"/js/rapidoc.js\" integrity=\"sha384-x\" crossorigin=\"anonymous\""));
	}

	@Test
	void customizerWritesTheSpecIntoThePage() {
		this.servlet.withUserConfiguration(SpecCustomizer.class)
			.run((context) -> assertThat(page(context.getBean(RapiDocResponder.class)))
				.contains("{\"openapi\":\"3.1.0\",\"info\":{\"title\":\"Pets \\u003cbeta\\u003e\",\"version\":\"1\"}}")
				.contains("schema-expand-level=\"2\"")
				.doesNotContain("spec-url="));
	}

	@Test
	void specAsAJacksonTree() {
		this.servlet
			.withBean(RapiDocCustomizer.class,
					() -> (properties) -> properties.setSpec(tools.jackson.databind.json.JsonMapper.builder()
						.build()
						.readTree("{\"openapi\":\"3.1.0\",\"paths\":{\"/a&b\":{}}}")))
			.run((context) -> assertThat(page(context.getBean(RapiDocResponder.class)))
				.contains("{\"openapi\":\"3.1.0\",\"paths\":{\"/a\\u0026b\":{}}}"));
	}

	@Test
	void aBeanOfTheSameNameReplacesTheRoutes() {
		this.servlet.withUserConfiguration(OwnRoutes.class)
			.run((context) -> assertThat(context.getBean(RapiDocAutoConfiguration.ROUTER_FUNCTION_BEAN))
				.isSameAs(context.getBean(OwnRoutes.class).routes));
	}

	@Configuration(proxyBeanMethods = false)
	static class SpecCustomizer {

		@Bean
		RapiDocCustomizer specCustomizer() {
			return (properties) -> {
				Map<String, Object> spec = new LinkedHashMap<>();
				spec.put("openapi", "3.1.0");
				spec.put("info", new TreeMap<>(Map.of("title", "Pets <beta>", "version", "1")));
				properties.setSpec(spec);
				properties.getAttributes().put("schemaExpandLevel", 2);
			};
		}

	}

	@Configuration(proxyBeanMethods = false)
	static class OwnRoutes {

		final org.springframework.web.servlet.function.RouterFunction<org.springframework.web.servlet.function.ServerResponse> routes = org.springframework.web.servlet.function.RouterFunctions
			.route()
			.GET("/own", (request) -> org.springframework.web.servlet.function.ServerResponse.ok().build())
			.build();

		@Bean(RapiDocAutoConfiguration.ROUTER_FUNCTION_BEAN)
		org.springframework.web.servlet.function.RouterFunction<org.springframework.web.servlet.function.ServerResponse> rapiDocRouterFunction() {
			return this.routes;
		}

	}

}

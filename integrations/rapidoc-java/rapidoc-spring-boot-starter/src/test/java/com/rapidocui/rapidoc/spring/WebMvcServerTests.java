package com.rapidocui.rapidoc.spring;

import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;

import org.springframework.boot.WebApplicationType;
import org.springframework.context.ConfigurableApplicationContext;

import static org.assertj.core.api.Assertions.assertThat;

class WebMvcServerTests extends ServerTests {

	@Override
	WebApplicationType type() {
		return WebApplicationType.SERVLET;
	}

	@Override
	String prefixProperty() {
		return "server.servlet.context-path";
	}

	@Override
	Class<?> nonceApp() {
		return ServletNonceApp.class;
	}

	@Test
	void underADispatcherServletPath() throws Exception {
		try (ConfigurableApplicationContext context = start(App.class, "spring.mvc.servlet.path=/app")) {
			HttpResponse<String> page = get(base(context) + "/app/docs");
			assertThat(page.statusCode()).isEqualTo(200);
			assertThat(page.body()).contains("src=\"/app/docs/rapidoc-min.js\"")
				.contains("spec-url=\"/app/v3/api-docs\"");
		}
	}

}

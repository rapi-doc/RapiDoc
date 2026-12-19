package com.example.pets;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;

import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;

import static org.assertj.core.api.Assertions.assertThat;

class PetsApplicationTests {

	private static final HttpClient CLIENT = HttpClient.newHttpClient();

	private static HttpResponse<String> get(ConfigurableApplicationContext context, String path) throws Exception {
		String url = "http://localhost:" + context.getEnvironment().getProperty("local.server.port") + path;
		return CLIENT.send(HttpRequest.newBuilder(URI.create(url)).build(), HttpResponse.BodyHandlers.ofString());
	}

	@Test
	void referenceReadsSpringdocsDocument() throws Exception {
		try (ConfigurableApplicationContext context = new SpringApplicationBuilder(PetsApplication.class)
			.run("--server.port=0")) {
			HttpResponse<String> page = get(context, "/docs");
			assertThat(page.statusCode()).isEqualTo(200);
			assertThat(page.body()).contains("<title>Pets - API Reference</title>")
				.contains("spec-url=\"/v3/api-docs\"")
				.contains("render-style=\"focused\"");

			HttpResponse<String> document = get(context, "/v3/api-docs");
			assertThat(document.statusCode()).isEqualTo(200);
			assertThat(document.body()).contains("\"/pets/{id}\"")
				// The reference's own routes are not operations of the API
				.doesNotContain("/docs")
				.doesNotContain("oauth-receiver")
				.doesNotContain("rapidoc-min.js");

			assertThat(get(context, "/pets").statusCode()).isEqualTo(401);
			assertThat(get(context, "/docs/rapidoc-min.js").statusCode()).isEqualTo(200);
		}
	}

	@Test
	void springSecurityKeepsTheReferenceClosedUntilTheAppOpensIt() throws Exception {
		try (ConfigurableApplicationContext context = new SpringApplicationBuilder(NoFilterChain.class)
			.run("--server.port=0")) {
			assertThat(get(context, "/docs").statusCode()).isEqualTo(401);
		}
	}

	/** The app without its filter chain: Spring Security's default one guards everything. */
	@SpringBootConfiguration
	@EnableAutoConfiguration
	static class NoFilterChain {

	}

}

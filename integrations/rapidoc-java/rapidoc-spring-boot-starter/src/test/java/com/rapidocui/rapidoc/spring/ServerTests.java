package com.rapidocui.rapidoc.spring;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.List;

import com.rapidocui.rapidoc.RapiDocBundle;
import com.rapidocui.rapidoc.RapiDocContract;
import org.junit.jupiter.api.Test;
import reactor.core.publisher.Mono;

import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.web.server.WebFilter;

import static org.assertj.core.api.Assertions.assertThat;

/** The routes on a real server, once with Spring MVC and once with WebFlux. */
abstract class ServerTests {

	private static final HttpClient CLIENT = HttpClient.newHttpClient();

	abstract WebApplicationType type();

	/** The property that serves the whole app under a prefix. */
	abstract String prefixProperty();

	abstract Class<?> nonceApp();

	ConfigurableApplicationContext start(Class<?> app, String... properties) {
		List<String> all = new ArrayList<>(List.of(properties));
		all.add("server.port=0");
		return new SpringApplicationBuilder(app).web(type()).properties(all.toArray(String[]::new)).run();
	}

	static String base(ConfigurableApplicationContext context) {
		return "http://localhost:" + context.getEnvironment().getProperty("local.server.port");
	}

	static HttpResponse<String> send(String method, String url, String... headers) throws IOException,
			InterruptedException {
		HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(url))
			.method(method, HttpRequest.BodyPublishers.noBody());
		for (int i = 0; i < headers.length; i += 2) {
			request.header(headers[i], headers[i + 1]);
		}
		return CLIENT.send(request.build(), HttpResponse.BodyHandlers.ofString());
	}

	/** The content type without spaces: Tomcat writes "text/html;charset=utf-8", Netty keeps the space. */
	static String type(HttpResponse<String> response) {
		return response.headers().firstValue("content-type").orElse("").replace(" ", "").toLowerCase();
	}

	static HttpResponse<String> get(String url, String... headers) throws IOException, InterruptedException {
		return send("GET", url, headers);
	}

	@Test
	void servesThePageAndItsFiles() throws Exception {
		try (ConfigurableApplicationContext context = start(App.class)) {
			String base = base(context);
			for (String path : List.of("/docs", "/docs/")) {
				HttpResponse<String> page = get(base + path);
				assertThat(page.statusCode()).isEqualTo(200);
				assertThat(type(page)).isEqualTo("text/html;charset=utf-8");
				assertThat(page.headers().firstValue("cache-control")).hasValue("no-cache");
				assertThat(page.headers().firstValue("x-content-type-options")).hasValue("nosniff");
				assertThat(page.body()).contains("spec-url=\"/v3/api-docs\"")
					.contains("<script type=\"module\" src=\"/docs/rapidoc-min.js\"></script>");
			}

			HttpResponse<String> head = send("HEAD", base + "/docs");
			assertThat(head.statusCode()).isEqualTo(200);
			assertThat(head.body()).isEmpty();
			assertThat(type(head)).isEqualTo("text/html;charset=utf-8");

			HttpResponse<String> oauth = get(base + "/docs/oauth-receiver.html");
			assertThat(oauth.body()).contains("<oauth-receiver></oauth-receiver>");

			HttpResponse<String> script = get(base + "/docs/rapidoc-min.js");
			assertThat(script.statusCode()).isEqualTo(200);
			assertThat(type(script)).isEqualTo("text/javascript;charset=utf-8");
			assertThat(script.headers().firstValue("cache-control")).hasValue("no-cache");
			String etag = "\"" + RapiDocBundle.get().integrity(RapiDocContract.SCRIPT_FILE) + "\"";
			assertThat(script.headers().firstValue("etag")).hasValue(etag);
			assertThat(script.body().length())
				.isEqualTo(new String(RapiDocBundle.get().file(RapiDocContract.SCRIPT_FILE),
						java.nio.charset.StandardCharsets.UTF_8).length());

			HttpResponse<String> cached = get(base + "/docs/rapidoc-min.js", "If-None-Match", "\"x\", W/" + etag);
			assertThat(cached.statusCode()).isEqualTo(304);
			assertThat(cached.body()).isEmpty();

			HttpResponse<String> license = get(base + "/docs/rapidoc-min.js.LICENSE.txt");
			assertThat(type(license)).isEqualTo("text/plain;charset=utf-8");
			assertThat(license.headers().firstValue("x-content-type-options")).hasValue("nosniff");

			assertThat(send("POST", base + "/docs").statusCode()).isNotEqualTo(200);
			assertThat(get(base + "/docs/other").statusCode()).isEqualTo(404);
		}
	}

	@Test
	void underAPrefix() throws Exception {
		try (ConfigurableApplicationContext context = start(App.class, prefixProperty() + "=/api")) {
			HttpResponse<String> page = get(base(context) + "/api/docs");
			assertThat(page.statusCode()).isEqualTo(200);
			assertThat(page.body()).contains("src=\"/api/docs/rapidoc-min.js\"")
				.contains("oauth-receiver=\"/api/docs/oauth-receiver.html\"")
				.contains("spec-url=\"/api/v3/api-docs\"");
			assertThat(get(base(context) + "/api/docs/rapidoc-min.js").statusCode()).isEqualTo(200);
		}
	}

	@Test
	void behindAProxyThatSendsXForwardedPrefix() throws Exception {
		// Spring Boot 4.0 and 4.1 name the strategy server.forward-headers-strategy; 4.2 renamed it, reads
		// X-Forwarded-Prefix only with use-prefix, and refuses the old name next to the new one
		String version = org.springframework.boot.SpringBootVersion.getVersion();
		String[] forwarded = (version.startsWith("4.0.") || version.startsWith("4.1."))
				? new String[] { "server.forward-headers-strategy=framework" }
				: new String[] { "server.request.header.forwarded.strategy=framework",
						"server.request.header.forwarded.use-prefix=true" };
		try (ConfigurableApplicationContext context = start(App.class, forwarded)) {
			HttpResponse<String> page = get(base(context) + "/docs", "X-Forwarded-Prefix", "/gateway");
			assertThat(page.body()).contains("src=\"/gateway/docs/rapidoc-min.js\"")
				.contains("spec-url=\"/gateway/v3/api-docs\"");
		}
	}

	@Test
	void publicUiPath() throws Exception {
		try (ConfigurableApplicationContext context = start(App.class, "rapidoc.public-ui-path=/edge/reference")) {
			assertThat(get(base(context) + "/docs").body()).contains("src=\"/edge/reference/rapidoc-min.js\"");
		}
	}

	@Test
	void cdnServesNoBundle() throws Exception {
		try (ConfigurableApplicationContext context = start(App.class, "rapidoc.assets=cdn")) {
			assertThat(get(base(context) + "/docs").body()).contains("https://cdn.jsdelivr.net/npm/rapidoc@");
			assertThat(get(base(context) + "/docs/rapidoc-min.js").statusCode()).isEqualTo(404);
			assertThat(get(base(context) + "/docs/oauth-receiver.html").statusCode()).isEqualTo(200);
		}
	}

	@Test
	void rootPath() throws Exception {
		try (ConfigurableApplicationContext context = start(App.class, "rapidoc.ui-path=/")) {
			assertThat(get(base(context) + "/").body()).contains("src=\"/rapidoc-min.js\"");
			assertThat(get(base(context) + "/rapidoc-min.js").statusCode()).isEqualTo(200);
		}
	}

	@Test
	void nonceFromARequestAttribute() throws Exception {
		try (ConfigurableApplicationContext context = start(nonceApp(), "rapidoc.nonce-attribute=cspNonce")) {
			assertThat(get(base(context) + "/docs").body()).contains("<style nonce=\"n0nce\">")
				.contains("src=\"/docs/rapidoc-min.js\" nonce=\"n0nce\"");
		}
	}

	@SpringBootConfiguration
	@EnableAutoConfiguration
	static class App {

	}

	@SpringBootConfiguration
	@EnableAutoConfiguration
	static class ServletNonceApp {

		@Bean
		jakarta.servlet.Filter nonceFilter() {
			return (request, response, chain) -> {
				request.setAttribute("cspNonce", "n0nce");
				chain.doFilter(request, response);
			};
		}

	}

	@SpringBootConfiguration
	@EnableAutoConfiguration
	static class ReactiveNonceApp {

		@Bean
		WebFilter nonceFilter() {
			return (exchange, chain) -> {
				exchange.getAttributes().put("cspNonce", "n0nce");
				return chain.filter(exchange).then(Mono.empty());
			};
		}

	}

}

package com.rapidocui.rapidoc.spring;

import com.rapidocui.rapidoc.RapiDocResponder;
import reactor.core.publisher.Mono;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.server.RequestPath;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.server.RequestPredicate;
import org.springframework.web.reactive.function.server.RouterFunction;
import org.springframework.web.reactive.function.server.RouterFunctions;
import org.springframework.web.reactive.function.server.ServerRequest;
import org.springframework.web.reactive.function.server.ServerResponse;

/** The contract's routes as a WebFlux router function. */
public final class RapiDocWebFlux {

	private RapiDocWebFlux() {
	}

	/**
	 * A router function that serves the reference's routes for {@code GET} and {@code HEAD}.
	 * @param responder the responder
	 * @param nonceAttribute the exchange attribute that holds the CSP nonce, or null
	 * @return the router function
	 */
	public static RouterFunction<ServerResponse> routerFunction(RapiDocResponder responder, String nonceAttribute) {
		RequestPredicate matches = (request) -> {
			HttpMethod method = request.method();
			return (HttpMethod.GET.equals(method) || HttpMethod.HEAD.equals(method))
					&& responder.handles(request.requestPath().pathWithinApplication().value());
		};
		return RouterFunctions.route(matches, (request) -> handle(responder, nonceAttribute, request));
	}

	private static Mono<ServerResponse> handle(RapiDocResponder responder, String nonceAttribute,
			ServerRequest request) {
		RequestPath path = request.requestPath();
		String nonce = nonceAttribute == null ? null
				: request.attribute(nonceAttribute).map(String::valueOf).orElse(null);
		String within = path.pathWithinApplication().value();
		RapiDocResponder.Response response = responder.respond(new RapiDocResponder.Request(request.method().name(),
				within, mount(path), request.headers().firstHeader(HttpHeaders.IF_NONE_MATCH), nonce));
		if (response == null) {
			return ServerResponse.notFound().build();
		}
		ServerResponse.BodyBuilder builder = ServerResponse.status(response.status())
			.headers((headers) -> response.headers().forEach(headers::set));
		if (response.body() == null) {
			return builder.build();
		}
		builder.contentLength(response.body().length);
		return HttpMethod.HEAD.equals(request.method()) ? builder.build()
				: builder.body(BodyInserters.fromValue(response.body()));
	}

	/**
	 * What the browser's path has in front of the path within the app: the context path, and in Spring MVC
	 * also the servlet path; a forwarded prefix is part of both once Spring has applied it.
	 */
	private static String mount(RequestPath path) {
		String full = path.value();
		String within = path.pathWithinApplication().value();
		return full.endsWith(within) ? full.substring(0, full.length() - within.length()) : path.contextPath().value();
	}

}

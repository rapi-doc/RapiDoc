package com.rapidocui.rapidoc.spring;

import org.springframework.boot.WebApplicationType;

class WebFluxServerTests extends ServerTests {

	@Override
	WebApplicationType type() {
		return WebApplicationType.REACTIVE;
	}

	@Override
	String prefixProperty() {
		return "spring.webflux.base-path";
	}

	@Override
	Class<?> nonceApp() {
		return ReactiveNonceApp.class;
	}

}

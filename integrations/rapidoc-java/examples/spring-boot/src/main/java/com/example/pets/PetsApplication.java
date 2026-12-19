package com.example.pets;

import java.util.List;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** A small API with springdoc's OpenAPI document and the RapiDoc reference at /docs. */
@SpringBootApplication
public class PetsApplication {

	public static void main(String[] args) {
		SpringApplication.run(PetsApplication.class, args);
	}

	/** The reference and the document it reads are open; the API itself needs a sign-in. */
	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
		http.authorizeHttpRequests((requests) -> requests.requestMatchers("/docs", "/docs/**", "/v3/api-docs/**")
			.permitAll()
			.anyRequest()
			.authenticated()).httpBasic(Customizer.withDefaults());
		return http.build();
	}

	/** A pet. */
	public record Pet(long id, String name) {
	}

	@RestController
	static class PetsController {

		@GetMapping("/pets")
		List<Pet> pets() {
			return List.of(new Pet(1, "Rex"), new Pet(2, "Mia"));
		}

		@GetMapping("/pets/{id}")
		Pet pet(@PathVariable long id) {
			return new Pet(id, "Rex");
		}

	}

}

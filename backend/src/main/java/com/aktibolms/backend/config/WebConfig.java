package com.aktibolms.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Cross-Origin Resource Sharing (CORS) configuration.
 *
 * Allows the React frontend (localhost / 127.0.0.1 / configured origins)
 * to call this backend. CORS is configured here as a single
 * {@link CorsConfigurationSource} bean used by Spring Security's
 * {@code .cors(Customizer.withDefaults())} in {@code ApiSecurityConfig}.
 * The Spring MVC {@code WebMvcConfigurer} CORS mapping is intentionally
 * not used here — having both would register two CorsFilters that can
 * suppress the {@code Access-Control-Allow-Origin} response header on
 * preflight (OPTIONS) requests.
 */
@Configuration
public class WebConfig {

    @Value("${app.cors.allowed-origins:http://localhost:5173}")
    private String allowedOrigins;

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(resolveAllowedOriginPatterns());
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With", "Accept", "Origin"));
        configuration.setExposedHeaders(List.of("Authorization", "Content-Type"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", configuration);
        return source;
    }

    private List<String> resolveAllowedOriginPatterns() {
        Set<String> patterns = new LinkedHashSet<>();
        Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .forEach(patterns::add);

        boolean hasLocalOrigin = patterns.stream()
                .anyMatch(origin -> origin.contains("localhost") || origin.contains("127.0.0.1"));
        if (hasLocalOrigin) {
            patterns.add("http://localhost:*");
            patterns.add("http://127.0.0.1:*");
            patterns.add("http://[::1]:*");
        }
        return new ArrayList<>(patterns);
    }
}

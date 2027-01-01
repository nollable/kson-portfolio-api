package nu.kson.portfolio.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.web.HeaderBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.firewall.StrictHttpFirewall;

import java.util.Collection;

/**
 * Checks the token from Cloudflare Access on everything under /api/admin. Access has already stopped
 * everyone else at the edge, so this is the second lock: it holds even if a request reaches the backend another way.
 *
 * <p>Only /api/admin goes through the chain. The public endpoints get no login, CSRF check or extra headers.</p>
 */
@Configuration
public class AdminSecurityConfig {

    static final String TOKEN_HEADER = "Cf-Access-Jwt-Assertion";

    private static final Logger log = LoggerFactory.getLogger(AdminSecurityConfig.class);

    @Bean
    SecurityFilterChain adminSecurity(HttpSecurity http, AdminAccessProperties access) {
        http.securityMatcher("/api/admin/**")
                .cors(Customizer.withDefaults())
                .csrf(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
        if (!access.enabled()) {
            log.warn("The login check for /api/admin is off (admin.access.enabled=false)");
            return http.authorizeHttpRequests(requests -> requests.anyRequest().permitAll()).build();
        }
        if (!access.isConfigured()) {
            log.error("CF_ACCESS_TEAM_URL or CF_ACCESS_AUD is missing, so every request to /api/admin is denied");
            return http.authorizeHttpRequests(requests -> requests.anyRequest().denyAll()).build();
        }
        return http.authorizeHttpRequests(requests -> requests.anyRequest().authenticated())
                .oauth2ResourceServer(server -> server
                        .bearerTokenResolver(new HeaderBearerTokenResolver(TOKEN_HEADER))
                        .jwt(jwt -> jwt.decoder(accessTokenDecoder(access))))
                .build();
    }

    /**
     * Spring Security refuses header values with control characters. Cloudflare sends the visitor's city as UTF-8,
     * which the servlet API reads as Latin-1, and then the second byte of Å, Ä and Ö is such a character.
     * Without this, visits from Örebro would fail.
     */
    @Bean
    StrictHttpFirewall httpFirewall() {
        StrictHttpFirewall firewall = new StrictHttpFirewall();
        firewall.setAllowedHeaderValues(value -> true);
        return firewall;
    }

    /** Signature, expiry, issuer and audience. The keys are fetched on the first login, not at startup. */
    private static JwtDecoder accessTokenDecoder(AdminAccessProperties access) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(access.teamUrl() + "/cdn-cgi/access/certs").build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer(access.teamUrl()),
                new JwtClaimValidator<Collection<String>>(JwtClaimNames.AUD,
                        audience -> audience != null && audience.stream().anyMatch(access.audiences()::contains))));
        return decoder;
    }
}

package nu.kson.portfolio.config;

import com.github.tomakehurst.wiremock.WireMockServer;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import jakarta.servlet.Filter;
import nu.kson.portfolio.TestcontainersConfiguration;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.Instant;
import java.util.Date;

import static com.github.tomakehurst.wiremock.client.WireMock.okJson;
import static com.github.tomakehurst.wiremock.client.WireMock.urlEqualTo;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.wireMockConfig;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The real filter chain with the check on, and WireMock in the place of Cloudflare. */
@SpringBootTest(properties = {"admin.access.enabled=true", "admin.access.audiences=admin-app, other-admin-app"})
@Import(TestcontainersConfiguration.class)
class AdminSecurityTest {

    private static final String ADMIN = "/api/admin/projects";
    private static final Instant FAR_FUTURE = Instant.parse("2100-01-01T10:00:00Z");
    private static final Instant PAST = Instant.parse("2026-01-01T10:00:00Z");

    private static final RSAKey KEY = newKey();
    private static final WireMockServer CLOUDFLARE = startCloudflare();

    private final MockMvc mockMvc;

    @Autowired
    AdminSecurityTest(WebApplicationContext context, @Qualifier("springSecurityFilterChain") Filter security) {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
    }

    @DynamicPropertySource
    static void teamUrl(DynamicPropertyRegistry registry) {
        registry.add("admin.access.team-url", CLOUDFLARE::baseUrl);
    }

    @AfterAll
    static void stopCloudflare() {
        CLOUDFLARE.stop();
    }

    private static RSAKey newKey() {
        try {
            return new RSAKeyGenerator(2048).keyID("access-key").generate();
        } catch (JOSEException e) {
            throw new IllegalStateException(e);
        }
    }

    private static WireMockServer startCloudflare() {
        WireMockServer server = new WireMockServer(wireMockConfig().dynamicPort());
        server.start();
        server.stubFor(com.github.tomakehurst.wiremock.client.WireMock.get(urlEqualTo("/cdn-cgi/access/certs"))
                .willReturn(okJson(new JWKSet(KEY.toPublicJWK()).toString())));
        return server;
    }

    private static String token(RSAKey key, String issuer, String audience, Instant expires) throws JOSEException {
        SignedJWT jwt = new SignedJWT(
                new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("access-key").build(),
                new JWTClaimsSet.Builder().issuer(issuer).audience(audience).subject("owner")
                        .expirationTime(Date.from(expires)).build());
        jwt.sign(new RSASSASigner(key));
        return jwt.serialize();
    }

    private void expectAdminStatus(String token, int expected) throws Exception {
        mockMvc.perform(get(ADMIN).header(AdminSecurityConfig.TOKEN_HEADER, token)).andExpect(status().is(expected));
    }

    @Test
    void rejectsAdminWithoutToken() throws Exception {
        mockMvc.perform(get(ADMIN)).andExpect(status().isUnauthorized());
    }

    @Test
    void acceptsAValidToken() throws Exception {
        expectAdminStatus(token(KEY, CLOUDFLARE.baseUrl(), "admin-app", FAR_FUTURE), 200);
    }

    @Test
    void acceptsEveryConfiguredAudience() throws Exception {
        expectAdminStatus(token(KEY, CLOUDFLARE.baseUrl(), "other-admin-app", FAR_FUTURE), 200);
    }

    @Test
    void rejectsATokenForAnotherAccessApp() throws Exception {
        expectAdminStatus(token(KEY, CLOUDFLARE.baseUrl(), "some-other-app", FAR_FUTURE), 401);
    }

    @Test
    void rejectsATokenFromAnotherTeam() throws Exception {
        expectAdminStatus(token(KEY, "https://evil.cloudflareaccess.com", "admin-app", FAR_FUTURE), 401);
    }

    @Test
    void rejectsAnExpiredToken() throws Exception {
        expectAdminStatus(token(KEY, CLOUDFLARE.baseUrl(), "admin-app", PAST), 401);
    }

    @Test
    void rejectsATokenSignedWithAnotherKey() throws Exception {
        expectAdminStatus(token(newKey(), CLOUDFLARE.baseUrl(), "admin-app", FAR_FUTURE), 401);
    }

    @Test
    void rejectsWritesWithoutToken() throws Exception {
        mockMvc.perform(post(ADMIN).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
    }

    /** Spring MVC ignores ;x when it picks a controller, so a path rule in front of the app may miss it. */
    @Test
    void rejectsAPathParameterInTheAdminPath() throws Exception {
        mockMvc.perform(get(java.net.URI.create("/api/admin;x/projects"))).andExpect(status().isBadRequest());
    }

    @Test
    void publicReadsNeedNoTokenAndGetNoSecurityHeaders() throws Exception {
        mockMvc.perform(get("/api/projects"))
                .andExpect(status().isOk())
                .andExpect(header().doesNotExist("X-Frame-Options"));
    }

    @Test
    void publicPostsWorkWithoutTokenOrCsrf() throws Exception {
        mockMvc.perform(post("/api/visitors").header("User-Agent", "Mozilla/5.0"))
                .andExpect(status().is2xxSuccessful());
    }

    /** Örebro as UTF-8 bytes read as Latin-1, which is how the city header arrives. */
    @Test
    void aCityWithSwedishLettersIsLetThrough() throws Exception {
        mockMvc.perform(post("/api/visitors").header("User-Agent", "Mozilla/5.0").header("cf-ipcity", "\u00c3\u0096rebro"))
                .andExpect(status().is2xxSuccessful());
    }
}

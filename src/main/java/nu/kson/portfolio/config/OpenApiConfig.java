package nu.kson.portfolio.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** API metadata for the generated spec at {@code /v3/api-docs}. Paths and schemas come from the controllers. */
@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI portfolioOpenApi() {
        return new OpenAPI().info(new Info()
                .title("kson portfolio-api")
                .version("v1")
                .description("""
                        Backend for the kson portfolio: projects and a live homelab summary. \
                        Errors are ProblemDetail (RFC 9457). \
                        Admin endpoints are unprotected in v1, authentication comes in a later phase."""));
    }
}

package nu.kson.portfolio.config;

import nu.kson.portfolio.adapter.out.github.GitHubActionsProperties;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.source.ConfigurationPropertySources;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.env.PropertySource;
import org.springframework.core.io.FileSystemResource;

import java.io.IOException;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DeployConfigTest {

    private static GitHubActionsProperties bind(List<PropertySource<?>> sources) {
        return new Binder(ConfigurationPropertySources.from(sources))
                .bind("deploys.github", GitHubActionsProperties.class).get();
    }

    private static List<PropertySource<?>> yaml() throws IOException {
        return new YamlPropertySourceLoader().load("application", new FileSystemResource("src/main/resources/application.yaml"));
    }

    @Test
    void theSiteAndTheRentalSiteAreConfigured() throws IOException {
        assertThat(bind(yaml()).repositories()).containsExactly(
                new GitHubActionsProperties.Repository("nollable", "kson-portfolio-api", "deploy.yml", "main", "tests", "images"),
                new GitHubActionsProperties.Repository("nollable", "kson-rental", "ci.yml", "main",
                        "test-backend,test-frontend", "build"));
    }
}

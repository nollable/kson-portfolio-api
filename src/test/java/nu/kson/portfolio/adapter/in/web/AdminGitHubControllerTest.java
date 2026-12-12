package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.application.project.RepoNotFoundException;
import nu.kson.portfolio.application.project.port.in.SuggestFromGitHubUseCase;
import nu.kson.portfolio.application.project.port.out.RepoInfoUnavailableException;
import nu.kson.portfolio.domain.project.GitHubRepoRef;
import nu.kson.portfolio.domain.project.RepoInfo;
import nu.kson.portfolio.domain.project.RepoSuggestion;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class AdminGitHubControllerTest {

    private static MockMvc mockMvc(SuggestFromGitHubUseCase useCase) {
        return MockMvcBuilders.standaloneSetup(new AdminGitHubController(useCase))
                .setControllerAdvice(new ApiExceptionHandler())
                .build();
    }

    @Test
    void returnsTheSuggestion() throws Exception {
        SuggestFromGitHubUseCase useCase = url -> RepoSuggestion.from(new RepoInfo(GitHubRepoRef.parse(url),
                "Portfolio", null, List.of("Java", "TypeScript")));

        mockMvc(useCase).perform(get("/api/admin/github/suggestion").param("url", "https://github.com/nollable/kson-portfolio-api"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Kson portfolio api"))
                .andExpect(jsonPath("$.slug").value("kson-portfolio-api"))
                .andExpect(jsonPath("$.summary").value("Portfolio"))
                .andExpect(jsonPath("$.techStack[1]").value("TypeScript"))
                .andExpect(jsonPath("$.repoUrl").value("https://github.com/nollable/kson-portfolio-api"))
                .andExpect(jsonPath("$.demoUrl").doesNotExist())
                .andExpect(jsonPath("$.imageUrl").value("https://opengraph.githubassets.com/1/nollable/kson-portfolio-api"));
    }

    @Test
    void invalidLinkReturns400() throws Exception {
        mockMvc(url -> RepoSuggestion.from(new RepoInfo(GitHubRepoRef.parse(url), null, null, null))).perform(get("/api/admin/github/suggestion").param("url", "https://gitlab.com/a/b"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.field").value("repoUrl"));
    }

    @Test
    void unknownRepositoryReturns404() throws Exception {
        SuggestFromGitHubUseCase useCase = url -> {
            throw new RepoNotFoundException(GitHubRepoRef.parse(url));
        };

        mockMvc(useCase).perform(get("/api/admin/github/suggestion").param("url", "https://github.com/a/b"))
                .andExpect(status().isNotFound());
    }

    @Test
    void gitHubDownReturns502() throws Exception {
        SuggestFromGitHubUseCase useCase = url -> {
            throw new RepoInfoUnavailableException("down", new RuntimeException("rate limit"));
        };

        mockMvc(useCase).perform(get("/api/admin/github/suggestion").param("url", "https://github.com/a/b"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.detail").value("GitHub could not be reached. Try again in a while."));
    }
}

package nu.kson.portfolio.domain.project;

import nu.kson.portfolio.domain.DomainValidationException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SlugTest {

    @Test
    void of_returnsSlugWithValue() {
        Slug slug = Slug.of("kson-rental");
        
        assertThat(slug.value()).isEqualTo("kson-rental");
        assertThat(slug.toString()).isEqualTo("kson-rental");
    }

    @Test
    void acceptsValidSlugs() {
        Slug.of("abc");
        Slug.of("a1-b2");
        Slug.of("a".repeat(60));
    }

    @Test
    void rejectsNullSlug() {
        assertThatThrownBy(() -> Slug.of(null))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "slug");
    }

    @Test
    void rejectsEmptySlug() {
        assertThatThrownBy(() -> Slug.of(""))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "slug");
    }

    @Test
    void rejectsTooShortSlug() {
        assertThatThrownBy(() -> Slug.of("ab"))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "slug");
    }

    @Test
    void rejectsTooLongSlug() {
        assertThatThrownBy(() -> Slug.of("a".repeat(61)))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "slug");
    }

    @Test
    void rejectsUppercaseSlug() {
        assertThatThrownBy(() -> Slug.of("Kson"))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "slug");
    }

    @Test
    void rejectsSlugWithUnderscore() {
        assertThatThrownBy(() -> Slug.of("kson_rental"))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "slug");
    }

    @Test
    void rejectsSlugStartingWithHyphen() {
        assertThatThrownBy(() -> Slug.of("-kson"))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "slug");
    }

    @Test
    void rejectsSlugEndingWithHyphen() {
        assertThatThrownBy(() -> Slug.of("kson-"))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "slug");
    }

    @Test
    void rejectsSlugWithDoubleHyphen() {
        assertThatThrownBy(() -> Slug.of("kson--rental"))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "slug");
    }

    @Test
    void rejectsSlugWithSpace() {
        assertThatThrownBy(() -> Slug.of("kson rental"))
                .isInstanceOf(DomainValidationException.class)
                .hasFieldOrPropertyWithValue("field", "slug");
    }

    @Test
    void equalSlugsAreEqual() {
        Slug slug1 = Slug.of("test-slug");
        Slug slug2 = Slug.of("test-slug");
        
        assertThat(slug1).isEqualTo(slug2);
        assertThat(slug1.hashCode()).isEqualTo(slug2.hashCode());
    }
}

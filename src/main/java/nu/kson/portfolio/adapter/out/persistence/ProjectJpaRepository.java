package nu.kson.portfolio.adapter.out.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ProjectJpaRepository extends JpaRepository<ProjectJpaEntity, UUID> {
    Optional<ProjectJpaEntity> findBySlug(String slug);
    boolean existsBySlug(String slug);
    void deleteBySlug(String slug);
}

package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.project.SlugAlreadyExistsException;
import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;
import org.hibernate.exception.ConstraintViolationException;
import nu.kson.portfolio.application.project.ProjectVersionConflictException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Component
public class ProjectPersistenceAdapter implements ProjectRepository {

    /** Postgres default name for the {@code unique} on {@code project.slug} in V1. */
    static final String SLUG_CONSTRAINT = "project_slug_key";

    private final ProjectJpaRepository projectJpaRepository;

    public ProjectPersistenceAdapter(ProjectJpaRepository projectJpaRepository) {
        this.projectJpaRepository = projectJpaRepository;
    }

    @Override
    public Optional<Project> findBySlug(Slug slug) {
        return projectJpaRepository.findBySlug(slug.value())
                .map(ProjectEntityMapper::toDomain);
    }

    @Override
    public List<Project> findAll() {
        return projectJpaRepository.findAll().stream()
                .map(ProjectEntityMapper::toDomain)
                .toList();
    }

    @Override
    public boolean existsBySlug(Slug slug) {
        return projectJpaRepository.existsBySlug(slug.value());
    }

    /**
     * Flushes immediately so that a unique-constraint violation surfaces here, where it can be
     * translated, instead of at commit time. {@code existsBySlug} in the service is only a fast
     * path: two concurrent creates can both pass it, and then the database decides.
     * <p>
     * The same goes for the version: the service compares it first, but two updates can both pass that
     * check. Hibernate's merge() then refuses a stale version, and if two transactions get past that too,
     * {@code UPDATE ... WHERE id = ? AND version = ?} matches 0 rows for the loser. Both end up here.
     */
    @Override
    @Transactional
    public Project save(Project project) {
        ProjectJpaEntity entity = ProjectEntityMapper.toEntity(project);
        try {
            ProjectJpaEntity savedEntity = projectJpaRepository.saveAndFlush(entity);
            return ProjectEntityMapper.toDomain(savedEntity);
        } catch (ObjectOptimisticLockingFailureException e) {
            throw new ProjectVersionConflictException(project.slug(), project.version(), null);
        } catch (DataIntegrityViolationException e) {
            if (violates(e, SLUG_CONSTRAINT)) {
                throw new SlugAlreadyExistsException(project.slug());
            }
            throw e;
        }
    }

    @Override
    @Transactional
    public void deleteBySlug(Slug slug) {
        projectJpaRepository.deleteBySlug(slug.value());
    }

    private static boolean violates(Throwable e, String constraint) {
        for (Throwable t = e; t != null; t = t.getCause()) {
            if (t instanceof ConstraintViolationException cve
                    && constraint.equalsIgnoreCase(cve.getConstraintName())) {
                return true;
            }
            if (t.getMessage() != null && t.getMessage().contains(constraint)) {
                return true;
            }
        }
        return false;
    }
}

package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.domain.project.Project;
import nu.kson.portfolio.domain.project.Slug;
import nu.kson.portfolio.application.project.port.out.ProjectRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Component
public class ProjectPersistenceAdapter implements ProjectRepository {
    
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
                .collect(Collectors.toList());
    }
    
    @Override
    public boolean existsBySlug(Slug slug) {
        return projectJpaRepository.existsBySlug(slug.value());
    }
    
    @Override
    @Transactional
    public Project save(Project project) {
        ProjectJpaEntity entity = ProjectEntityMapper.toEntity(project);
        ProjectJpaEntity savedEntity = projectJpaRepository.save(entity);
        return ProjectEntityMapper.toDomain(savedEntity);
    }
    
    @Override
    @Transactional
    public void deleteBySlug(Slug slug) {
        projectJpaRepository.deleteBySlug(slug.value());
    }
}

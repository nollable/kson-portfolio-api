package nu.kson.portfolio;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import static com.tngtech.archunit.base.DescribedPredicate.not;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.assignableTo;
import static com.tngtech.archunit.core.domain.JavaClass.Predicates.resideInAPackage;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

/**
 * Architecture rules for the hexagonal structure. Do not edit (agent rule).
 * No allowEmptyShould: a rule whose package no longer matches anything fails instead of
 * silently passing, for example after a package rename.
 */
@AnalyzeClasses(packages = "nu.kson.portfolio", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

    @ArchTest
    static final ArchRule domainIsPlainJava = classes()
            .that().resideInAPackage("..portfolio.domain..")
            .should().onlyDependOnClassesThat().resideInAnyPackage("..portfolio.domain..", "java..");

    @ArchTest
    static final ArchRule applicationDependsOnlyOnDomain = classes()
            .that().resideInAPackage("..portfolio.application..")
            .should().onlyDependOnClassesThat()
            .resideInAnyPackage("..portfolio.application..", "..portfolio.domain..", "java..");

    @ArchTest
    static final ArchRule adaptersDoNotDependOnEachOther = slices()
            .matching("..portfolio.adapter.(*).(*)..")
            .should().notDependOnEachOther();

    @ArchTest
    static final ArchRule adaptersDoNotDependOnConfig = classes()
            .that().resideInAPackage("..portfolio.adapter..")
            .should().onlyDependOnClassesThat().resideOutsideOfPackage("..portfolio.config..");

    /**
     * The web adapter talks to the application through its inbound ports only. It may also see
     * application exceptions (for the exception handler), but never services or outbound ports.
     */
    @ArchTest
    static final ArchRule webAdapterUsesOnlyInboundPorts = noClasses()
            .that().resideInAPackage("..portfolio.adapter.in.web..")
            .should().dependOnClassesThat(
                    resideInAPackage("..portfolio.application..")
                            .and(not(resideInAPackage("..portfolio.application..port.in..")))
                            .and(not(assignableTo(RuntimeException.class))));

    @ArchTest
    static final ArchRule controllersOnlyInWebAdapter = classes()
            .that().areAnnotatedWith(org.springframework.web.bind.annotation.RestController.class)
            .should().resideInAPackage("..portfolio.adapter.in.web..");

    @ArchTest
    static final ArchRule entitiesOnlyInPersistenceAdapter = classes()
            .that().areAnnotatedWith(jakarta.persistence.Entity.class)
            .should().resideInAPackage("..portfolio.adapter.out.persistence..");
}

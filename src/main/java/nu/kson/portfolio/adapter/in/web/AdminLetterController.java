package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.jobs.port.in.LetterTemplateUseCase;
import nu.kson.portfolio.domain.Language;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Behind Cloudflare Access in production, like everything under /api/admin. The letters are never public. */
@Tag(name = "Admin: Jobs", description = "The owner's job applications, with history and interviews.")
@RestController
@RequestMapping("/api/admin/job-letters")
public class AdminLetterController {

    private final LetterTemplateUseCase letters;

    public AdminLetterController(LetterTemplateUseCase letters) {
        this.letters = letters;
    }

    @Operation(summary = "The general cover letters, in Swedish and English")
    @GetMapping
    public ResponseEntity<LetterTemplates> get() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(new LetterTemplates(letters.letter(Language.SV), letters.letter(Language.EN)));
    }

    @Operation(summary = "Save the letter in one language, sv or en")
    @PutMapping("/{language}")
    public ResponseEntity<LetterTemplates> save(@PathVariable("language") String language, @RequestBody LetterTemplateRequest body) {
        letters.saveLetter(Language.of(language), body.text());
        return get();
    }
}

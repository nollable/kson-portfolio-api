package nu.kson.portfolio.adapter.in.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import nu.kson.portfolio.application.motorcycle.port.in.SoundQueryUseCase;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Garage sounds", description = "What is heard in the garage, except the engines")
@RestController
@RequestMapping("/api/garage-sounds")
public class SoundController {

    private final SoundQueryUseCase sounds;

    public SoundController(SoundQueryUseCase sounds) {
        this.sounds = sounds;
    }

    @Operation(summary = "The music, effects and ambience that are placed in the garage, by name")
    @GetMapping
    public List<SoundClipResponse> list() {
        return sounds.listGarageSounds().stream().map(SoundClipResponse::of).toList();
    }
}

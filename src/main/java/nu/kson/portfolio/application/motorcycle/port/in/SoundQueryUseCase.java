package nu.kson.portfolio.application.motorcycle.port.in;

import nu.kson.portfolio.domain.motorcycle.SoundClip;

import java.util.List;

public interface SoundQueryUseCase {
    /** The music, effects and ambience that are placed in the garage. The engines come with their motorcycles. */
    List<SoundClip> listGarageSounds();
}

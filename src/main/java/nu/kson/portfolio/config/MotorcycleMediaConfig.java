package nu.kson.portfolio.config;

import nu.kson.portfolio.adapter.out.filesystem.FileSystemImageStore;
import nu.kson.portfolio.application.motorcycle.EngineRecordingService;
import nu.kson.portfolio.application.motorcycle.MotorcycleFiles;
import nu.kson.portfolio.application.motorcycle.MotorcycleImageService;
import nu.kson.portfolio.application.motorcycle.MotorcycleLogService;
import nu.kson.portfolio.application.motorcycle.MotorcycleSpriteService;
import nu.kson.portfolio.application.motorcycle.port.out.EngineRecordingStore;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleGalleryStore;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleLogStore;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleReader;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleSpriteStore;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.file.Path;
import java.time.Clock;
import java.util.UUID;

/** The gallery, sprite, log and engine sounds of the motorcycles in admin. */
@Configuration
public class MotorcycleMediaConfig {

    /** The files land in the same folder WebConfig serves under /api/images/**. */
    @Bean
    public MotorcycleFiles motorcycleFiles(ImageProperties images) {
        return new MotorcycleFiles(new FileSystemImageStore(Path.of(images.dir()), "motorcycles"), UUID::randomUUID,
                images.maxUploadSize().toBytes(), "/api/images/motorcycles/");
    }

    @Bean
    public MotorcycleImageService motorcycleImageService(MotorcycleReader reader, MotorcycleGalleryStore gallery,
                                                         MotorcycleFiles files, Clock clock) {
        return new MotorcycleImageService(reader, gallery, files, clock, UUID::randomUUID);
    }

    @Bean
    public MotorcycleSpriteService motorcycleSpriteService(MotorcycleReader reader, MotorcycleSpriteStore sprites,
                                                           MotorcycleFiles files, Clock clock) {
        return new MotorcycleSpriteService(reader, sprites, files, clock, UUID::randomUUID);
    }

    @Bean
    public MotorcycleLogService motorcycleLogService(MotorcycleReader reader, MotorcycleLogStore log, Clock clock) {
        return new MotorcycleLogService(reader, log, clock, UUID::randomUUID);
    }

    /** In the image folder, so that the sounds are served and backed up like the photos. */
    @Bean
    public EngineRecordingService engineRecordingService(EngineRecordingStore recordings, ImageProperties images, Clock clock) {
        MotorcycleFiles files = new MotorcycleFiles(new FileSystemImageStore(Path.of(images.dir()), "engine-sounds"),
                UUID::randomUUID, images.maxUploadSize().toBytes(), "/api/images/engine-sounds/");
        return new EngineRecordingService(recordings, files, clock, UUID::randomUUID);
    }
}

package nu.kson.portfolio.config;

import nu.kson.portfolio.adapter.out.filesystem.FileSystemImageStore;
import nu.kson.portfolio.application.motorcycle.MotorcycleFiles;
import nu.kson.portfolio.application.motorcycle.MotorcycleImageService;
import nu.kson.portfolio.application.motorcycle.MotorcycleLogService;
import nu.kson.portfolio.application.motorcycle.MotorcycleSpriteService;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleGalleryStore;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleLogStore;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleReader;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleSpriteStore;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.file.Path;
import java.time.Clock;
import java.util.UUID;

/** The gallery, sprite and log of the motorcycles in admin. */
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
}

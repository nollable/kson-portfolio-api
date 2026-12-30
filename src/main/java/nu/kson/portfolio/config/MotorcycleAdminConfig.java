package nu.kson.portfolio.config;

import nu.kson.portfolio.adapter.out.filesystem.FileSystemImageStore;
import nu.kson.portfolio.application.motorcycle.MotorcycleAdminService;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleReader;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleWriter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.nio.file.Path;
import java.time.Clock;
import java.util.UUID;

@Configuration
public class MotorcycleAdminConfig {

    @Bean
    public MotorcycleAdminService motorcycleAdminService(MotorcycleReader reader, MotorcycleWriter writer,
                                                         ImageProperties images, Clock clock) {
        return new MotorcycleAdminService(reader, writer, new FileSystemImageStore(Path.of(images.dir()), "motorcycles"),
                "/api/images/motorcycles/", clock, UUID::randomUUID);
    }
}

package nu.kson.portfolio.application.motorcycle;

import nu.kson.portfolio.application.motorcycle.port.in.MotorcycleSpriteAdminUseCase;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleReader;
import nu.kson.portfolio.application.motorcycle.port.out.MotorcycleSpriteStore;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.motorcycle.Lamp;
import nu.kson.portfolio.domain.motorcycle.Sprite;
import nu.kson.portfolio.domain.motorcycle.Wheels;
import nu.kson.portfolio.domain.project.ImageFormat;
import nu.kson.portfolio.domain.project.Slug;

import java.nio.ByteBuffer;
import java.time.Clock;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Supplier;

public class MotorcycleSpriteService implements MotorcycleSpriteAdminUseCase {

    /** A PNG starts with an 8 byte signature and the IHDR block: length, name, then width and height. */
    private static final int IHDR_NAME = 12;
    private static final int IHDR_WIDTH = 16;
    private static final int IHDR_HEIGHT = 20;
    private static final int IHDR_END = 33;
    private static final int IHDR = 0x49484452;

    private final MotorcycleReader reader;
    private final MotorcycleSpriteStore sprites;
    private final MotorcycleFiles files;
    private final Clock clock;
    private final Supplier<UUID> idGenerator;

    public MotorcycleSpriteService(MotorcycleReader reader, MotorcycleSpriteStore sprites, MotorcycleFiles files,
                                   Clock clock, Supplier<UUID> idGenerator) {
        this.reader = reader;
        this.sprites = sprites;
        this.files = files;
        this.clock = clock;
        this.idGenerator = idGenerator;
    }

    @Override
    public Sprite replaceSprite(Slug slug, byte[] content, Lamp lamp) {
        UUID motorcycleId = motorcycleId(slug);
        files.requireValidSize(content);
        requireSpritePng(content);
        AtomicReference<Sprite> current = new AtomicReference<>();
        files.save(content, ImageFormat.PNG.extension(), imageUrl -> {
            current.set(new Sprite(imageUrl, lamp, null));
            sprites.addCurrent(idGenerator.get(), motorcycleId, current.get(), clock.instant());
        });
        return current.get();
    }

    @Override
    public void moveLamp(Slug slug, Lamp lamp) {
        if (!sprites.updateLamp(motorcycleId(slug), lamp)) {
            throw MotorcyclePartNotFoundException.sprite(slug);
        }
    }

    @Override
    public void moveWheels(Slug slug, Wheels wheels) {
        if (!sprites.updateWheels(motorcycleId(slug), wheels)) {
            throw MotorcyclePartNotFoundException.sprite(slug);
        }
    }

    @Override
    public void removeSprite(Slug slug) {
        sprites.clearCurrent(motorcycleId(slug));
    }

    private UUID motorcycleId(Slug slug) {
        return reader.findBySlug(slug).orElseThrow(() -> new MotorcycleNotFoundException(slug)).motorcycle().id();
    }

    private static void requireSpritePng(byte[] content) {
        ByteBuffer png = ByteBuffer.wrap(content);
        if (ImageFormat.detect(content).orElse(null) != ImageFormat.PNG || content.length < IHDR_END
                || png.getInt(IHDR_NAME) != IHDR) {
            throw new DomainValidationException("file", "The sprite must be a PNG image");
        }
        int width = png.getInt(IHDR_WIDTH);
        int height = png.getInt(IHDR_HEIGHT);
        if (width != Sprite.WIDTH || height != Sprite.HEIGHT) {
            throw new DomainValidationException("file", "The sprite must be exactly " + Sprite.WIDTH + "x" + Sprite.HEIGHT
                    + " pixels, not " + width + "x" + height);
        }
    }
}

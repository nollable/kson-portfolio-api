package nu.kson.portfolio.adapter.in.web;

import nu.kson.portfolio.domain.motorcycle.GarageMotorcycle;
import nu.kson.portfolio.domain.motorcycle.Lamp;
import nu.kson.portfolio.domain.motorcycle.LatestLogEntry;
import nu.kson.portfolio.domain.motorcycle.LogEntry;
import nu.kson.portfolio.domain.motorcycle.MotorcycleDetails;
import nu.kson.portfolio.domain.motorcycle.MotorcycleImage;
import nu.kson.portfolio.domain.motorcycle.MotorcycleProfile;
import nu.kson.portfolio.domain.motorcycle.Sprite;

final class MotorcycleWebMapper {

    private MotorcycleWebMapper() {
    }

    static MotorcycleCardResponse toCard(GarageMotorcycle garage) {
        MotorcycleDetails d = garage.motorcycle().details();
        return new MotorcycleCardResponse(garage.motorcycle().slug().value(), d.name(), d.modelYear(), d.summary(),
                d.summaryEn(), d.status().name(), d.acquiredYear(), d.soldYear(), d.onLift(), d.fallbackShape().name(),
                toSprite(garage.sprite()));
    }

    static MotorcycleDetailResponse toDetail(MotorcycleProfile profile) {
        MotorcycleCardResponse card = toCard(profile.garage());
        MotorcycleDetails d = profile.motorcycle().details();
        return new MotorcycleDetailResponse(card.slug(), card.name(), card.modelYear(), card.summary(), card.summaryEn(),
                card.status(), card.acquiredYear(), card.soldYear(), card.onLift(), card.fallbackShape(), card.sprite(),
                d.description(), d.descriptionEn(), d.fuseBox(),
                d.specs().stream().map(s -> new SpecRowResponse(s.label(), s.labelEn(), s.value(), s.valueEn())).toList(),
                profile.images().stream().map(MotorcycleWebMapper::toImage).toList(),
                profile.log().stream().map(MotorcycleWebMapper::toLogEntry).toList());
    }

    /** Null means the drawing for the fallback shape. */
    static SpriteResponse toSprite(Sprite sprite) {
        return sprite == null ? null : new SpriteResponse(sprite.imageUrl(), toLamp(sprite.lamp()));
    }

    static LampResponse toLamp(Lamp lamp) {
        return lamp == null ? null : new LampResponse(lamp.x(), lamp.y(), lamp.w(), lamp.h());
    }

    static MotorcycleImageResponse toImage(MotorcycleImage i) {
        return new MotorcycleImageResponse(i.id(), i.imageUrl(), i.width(), i.height(), i.alt(), i.altEn(), i.cover());
    }

    static LogEntryResponse toLogEntry(LogEntry e) {
        return new LogEntryResponse(e.id(), e.date(), e.category().name(), e.title(), e.titleEn(), e.body(), e.bodyEn(),
                e.images().stream().map(i -> new LogImageResponse(toImage(i.image()), i.role().name())).toList(),
                e.version());
    }

    static LatestLogEntryResponse toLatest(LatestLogEntry e) {
        return new LatestLogEntryResponse(e.id(), e.date(), e.title(), e.titleEn(), e.motorcycleSlug().value(),
                e.motorcycleName());
    }
}

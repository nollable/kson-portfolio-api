package nu.kson.portfolio.adapter.out.homeassistant;

import nu.kson.portfolio.application.jobs.port.out.InterviewNotifier;
import nu.kson.portfolio.domain.jobs.InterviewReminder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Reminds the owner's phone about an interview, a day and an hour before. */
@Component
public class HomeAssistantInterviewNotifier implements InterviewNotifier {

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("EEEE HH:mm", Locale.of("sv", "SE"));

    private final HomeAssistantPush push;
    private final ZoneId zone;

    public HomeAssistantInterviewNotifier(HomeAssistantProperties properties,
                                          @Value("${stats.zone:Europe/Stockholm}") String zone) {
        this.push = new HomeAssistantPush(properties, "Interview");
        this.zone = ZoneId.of(zone);
    }

    @Override
    public boolean enabled() {
        return push.enabled();
    }

    @Override
    public boolean remind(InterviewReminder reminder) {
        return push.send(title(reminder), message(reminder));
    }

    static String title(InterviewReminder r) {
        return r.reminder() == InterviewReminder.Kind.HOUR_BEFORE
                ? "Snart intervju med " + r.company() : "Intervju med " + r.company() + " om ett dygn";
    }

    String message(InterviewReminder r) {
        return Stream.of(TIME.format(r.startsAt().atZone(zone)), r.role(), r.kind(), r.place())
                .filter(Objects::nonNull).collect(Collectors.joining(" · "));
    }
}

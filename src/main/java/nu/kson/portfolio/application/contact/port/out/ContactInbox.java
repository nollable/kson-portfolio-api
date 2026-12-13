package nu.kson.portfolio.application.contact.port.out;

import nu.kson.portfolio.domain.contact.ReceivedContactMessage;

import java.time.Instant;
import java.util.List;

public interface ContactInbox {
    List<ReceivedContactMessage> findAll();
    boolean setReadAt(long id, Instant readAt);
    boolean delete(long id);
}

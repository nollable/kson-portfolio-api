package nu.kson.portfolio.application.contact.port.in;

import nu.kson.portfolio.domain.contact.ReceivedContactMessage;

import java.util.List;

public interface ContactInboxUseCase {
    List<ReceivedContactMessage> list();
    void markRead(long id, boolean read);
    void delete(long id);
}

package nu.kson.portfolio.application.homelab;

public class MachineNotFoundException extends RuntimeException {

    public MachineNotFoundException(String id) {
        super("Machine not found: " + id);
    }
}

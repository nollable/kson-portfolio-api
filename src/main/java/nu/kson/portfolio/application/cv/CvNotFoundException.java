package nu.kson.portfolio.application.cv;

public class CvNotFoundException extends RuntimeException {
    public CvNotFoundException() {
        super("No CV has been uploaded");
    }
}

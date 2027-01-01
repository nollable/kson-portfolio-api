package nu.kson.portfolio.domain.site;

/**
 * The looks of the homelab section. The machines themselves have a table of their own.
 *
 * @param visitorsCanSwitch whether visitors can choose another view for themselves. Off by default
 */
public record HomelabSettings(HomelabView view, DeployView deployView, Boolean visitorsCanSwitch) {

    public HomelabSettings {
        view = view == null ? HomelabView.GAUGES : view;
        deployView = deployView == null ? DeployView.ROCKETS : deployView;
        visitorsCanSwitch = visitorsCanSwitch != null && visitorsCanSwitch;
    }
}

package nu.kson.portfolio.adapter.out.persistence;

import nu.kson.portfolio.application.homelab.MachineVersionConflictException;
import nu.kson.portfolio.application.homelab.port.out.MachineStore;
import nu.kson.portfolio.application.homelab.port.out.MachineWriter;
import nu.kson.portfolio.domain.DomainValidationException;
import nu.kson.portfolio.domain.homelab.Machine;
import nu.kson.portfolio.domain.homelab.MachineAddress;
import nu.kson.portfolio.domain.homelab.MachineKind;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.function.Function;

/** Tables {@code machine} and {@code machine_import} from Flyway V31 and V32, and the history of a machine that is removed. */
@Component
public class MachineJdbcAdapter implements MachineStore, MachineWriter {

    private final JdbcClient jdbc;

    public MachineJdbcAdapter(DataSource dataSource) {
        this.jdbc = JdbcClient.create(dataSource);
    }

    @Override
    public List<Machine> all() {
        return jdbc.sql("select * from machine order by position, id").query(MachineJdbcAdapter::toMachine).list();
    }

    @Override
    public boolean imported() {
        return jdbc.sql("select exists (select 1 from machine_import)").query(Boolean.class).single();
    }

    /** The row in machine_import is added first, so of two starts at the same time only one adds the machines. */
    @Override
    @Transactional
    public void importAll(List<Machine> machines, Instant at) {
        int added = jdbc.sql("insert into machine_import (id, imported_at) values (1, :at) on conflict do nothing")
                .param("at", Timestamp.from(at)).update();
        if (added == 1) {
            machines.forEach(this::insert);
        }
    }

    /** The lock lets everyone read, but of two that add a machine at the same time the second one waits. */
    @Override
    @Transactional
    public Machine insert(Function<List<Machine>, Machine> newMachine) {
        jdbc.sql("lock table machine in share row exclusive mode").update();
        Machine machine = newMachine.apply(all());
        insert(machine);
        return machine;
    }

    @Override
    @Transactional
    public void update(Machine machine) {
        int updated = withSettings("""
                        update machine set display_name = :displayName, role_sv = :role, role_en = :roleEn, kind = :kind,
                            address = :address, port = :port, disk_mount = :diskMount, temp_sensor = :tempSensor,
                            may_sleep = :maySleep, visible = :visible, on_map = :onMap, temp_warn = :tempWarn,
                            version = version + 1
                        where id = :id and version = :version""", machine)
                .update();
        if (updated == 0) {
            throw new MachineVersionConflictException(machine.id(), machine.version(), null);
        }
    }

    @Override
    @Transactional
    public boolean delete(String id) {
        int deleted = jdbc.sql("delete from machine where id = :id").param("id", id).update();
        if (deleted == 0) {
            return false;
        }
        jdbc.sql("delete from uptime_sample where node_id = :id").param("id", id).update();
        jdbc.sql("delete from node_metric_sample where node_id = :id").param("id", id).update();
        return true;
    }

    /** One statement for all of them. A machine that was added or removed in the meantime undoes the whole change. */
    @Override
    @Transactional
    public void saveOrder(List<String> ids) {
        int updated = jdbc.sql("""
                        update machine m set position = o.position - 1
                        from unnest(cast(:ids as text[])) with ordinality as o(id, position)
                        where m.id = o.id""")
                .param("ids", ids.toArray(String[]::new))
                .update();
        int total = jdbc.sql("select count(*) from machine").query(Integer.class).single();
        if (updated != ids.size() || total != ids.size()) {
            throw new DomainValidationException("ids", "The machines have changed. Load the list again");
        }
    }

    private void insert(Machine machine) {
        withSettings("""
                        insert into machine (id, display_name, role_sv, role_en, kind, address, port, disk_mount, temp_sensor,
                                             may_sleep, visible, on_map, temp_warn, position, version)
                        values (:id, :displayName, :role, :roleEn, :kind, :address, :port, :diskMount, :tempSensor,
                                :maySleep, :visible, :onMap, :tempWarn, :position, :version)""", machine)
                .param("position", machine.position())
                .update();
    }

    private JdbcClient.StatementSpec withSettings(String sql, Machine machine) {
        return jdbc.sql(sql)
                .param("id", machine.id())
                .param("displayName", machine.displayName())
                .param("role", machine.role())
                .param("roleEn", machine.roleEn())
                .param("kind", machine.kind().name())
                .param("address", machine.address().host())
                .param("port", machine.address().port())
                .param("diskMount", machine.diskMount())
                .param("tempSensor", machine.tempSensor())
                .param("maySleep", machine.maySleep())
                .param("visible", machine.visible())
                .param("onMap", machine.onMap())
                .param("tempWarn", machine.tempWarn())
                .param("version", machine.version());
    }

    private static Machine toMachine(ResultSet rs, int row) throws SQLException {
        return new Machine(rs.getString("id"), rs.getString("display_name"), rs.getString("role_sv"), rs.getString("role_en"),
                MachineKind.valueOf(rs.getString("kind")), new MachineAddress(rs.getString("address"), rs.getInt("port")),
                rs.getString("disk_mount"), rs.getString("temp_sensor"), rs.getBoolean("may_sleep"), rs.getBoolean("visible"),
                rs.getBoolean("on_map"), rs.getInt("temp_warn"), rs.getInt("position"), rs.getLong("version"),
                rs.getLong("uid"));
    }
}

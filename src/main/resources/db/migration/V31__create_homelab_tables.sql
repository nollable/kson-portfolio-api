-- Everything docs/PLAN-homelab.md needs in the database, so that the parts built at the same time never
-- compete for a migration number.

-- The machines on the front page. The same rules are checked in domain/homelab/Machine, which gives the readable errors.
-- They are filled from the configuration in code (MachineImport) and not here, because migrations are public.
create table machine (
    id           varchar(64)  primary key,
    display_name varchar(60)  not null,
    role_sv      varchar(120) not null default '',
    role_en      varchar(120),
    kind         varchar(10)  not null check (kind in ('PI', 'LAPTOP', 'SERVER')),
    address      varchar(15)  not null,
    port         integer      not null default 61208 check (port between 1024 and 65535),
    disk_mount   varchar(200),
    temp_sensor  varchar(100),
    may_sleep    boolean      not null default false,
    visible      boolean      not null default true,
    on_map       boolean      not null default false,
    temp_warn    integer      not null default 65 check (temp_warn between 40 and 100),
    position     integer      not null default 0 check (position >= 0),
    version      bigint       not null default 0
);

-- One row once the machines have been moved from application.yaml. Then it never happens again.
create table machine_import (
    id          smallint    primary key check (id = 1),
    imported_at timestamptz not null
);

-- CPU, memory and temperature over time. temp is null when the machine has no sensor.
create table node_metric_sample (
    node_id    varchar(64)      not null,
    sampled_at timestamptz      not null,
    cpu        double precision not null,
    mem        double precision not null,
    temp       double precision
);
create index node_metric_sample_node_at on node_metric_sample (node_id, sampled_at);

-- Finished runs of the deploy workflows. run_id is GitHub's own id, so a run can never be saved twice.
create table deploy_run (
    run_id      bigint       primary key,
    repo        varchar(100) not null,
    sha         varchar(64)  not null,
    message     text         not null default '',
    started_at  timestamptz  not null,
    duration_s  integer      not null check (duration_s >= 0),
    outcome     varchar(20)  not null check (outcome in ('SUCCEEDED', 'FAILED', 'CANCELLED')),
    failed_step text,
    url         text,
    tests_s     integer check (tests_s >= 0),
    build_s     integer check (build_s >= 0)
);

#!/bin/sh
# Körs i containern "backup": en gång vid start och sedan varje natt efter kl 03.
# 1. Databasen, bilderna och CV:t sparas i deploy/backups.
# 2. Kopian skickas till en Samba-mapp på en annan maskin, om BACKUP_SMB_PASSWORD är satt.
# Går något fel görs ett nytt försök var tionde minut. Efter tre fel i rad kommer en push till mobilen.
umask 077
KEEP_DAYS=14
RETRY_SECONDS=${RETRY_SECONDS:-600}
AUTH=/tmp/smb.auth

smb() {
  smbclient "//$BACKUP_SMB_HOST/$BACKUP_SMB_SHARE" -A "$AUTH" -m SMB3 -t 60 -c "$1"
}

# Skriver till en .tmp-fil först, så att en avbruten kopia aldrig ser ut som en hel.
save_local() {
  pg_dump --format=custom --file="/backups/$dump.tmp" && mv "/backups/$dump.tmp" "/backups/$dump" || return 1
  tar -czf "/backups/$files.tmp" -C /data images cv && mv "/backups/$files.tmp" "/backups/$files" || return 1
  # Samma ägare som mappen, så att filerna går att hämta utan sudo.
  chown "$(stat -c %u:%g /backups)" "/backups/$dump" "/backups/$files"
  # Gamla kopior rensas bara när en ny har lyckats.
  find /backups -name 'portfolio-*' -mtime +$KEEP_DAYS -delete
}

# Filen hämtas tillbaka och jämförs innan den räknas som sparad.
upload() {
  smb "cd $BACKUP_SMB_DIR; put /backups/$1 $1.tmp; get $1.tmp /tmp/check" >/dev/null || return 1
  cmp -s "/backups/$1" /tmp/check || return 1
  rm -f /tmp/check
  smb "cd $BACKUP_SMB_DIR; rename $1.tmp $1 -f" >/dev/null
  smb "cd $BACKUP_SMB_DIR; ls $1" | grep -q "$1"
}

save_remote() {
  if [ -z "$BACKUP_SMB_PASSWORD" ]; then
    echo "BACKUP_SMB_PASSWORD är tom: kopian finns bara på den här maskinen"
    return 0
  fi
  command -v smbclient >/dev/null || apk add --no-cache --quiet samba-client || return 1
  printf 'username = %s\npassword = %s\n' "$BACKUP_SMB_USER" "$BACKUP_SMB_PASSWORD" > "$AUTH"
  # Finns mappen redan ger mkdir ett fel som inte spelar någon roll.
  smb "mkdir $BACKUP_SMB_DIR" >/dev/null 2>&1
  upload "$dump" && upload "$files" || return 1
  # Datumet i namnet avgör vad som är gammalt.
  oldest=$(date -d "@$(($(date +%s) - KEEP_DAYS * 86400))" +%F)
  smb "cd $BACKUP_SMB_DIR; ls portfolio-*" | awk '{print $1}' | while read -r name; do
    day=$(echo "$name" | grep -oE '[0-9]{4}-[0-9]{2}-[0-9]{2}') || continue
    if expr "$day" '<' "$oldest" >/dev/null; then
      smb "cd $BACKUP_SMB_DIR; del $name" >/dev/null
    fi
  done
  return 0
}

push() {
  [ -n "$HA_TOKEN" ] && [ -n "$HA_NOTIFY_SERVICE" ] || return 0
  wget -q -T 10 -O /dev/null \
    --header "Authorization: Bearer $HA_TOKEN" --header 'Content-Type: application/json' \
    --post-data "{\"title\":\"kson.nu\",\"message\":\"$1\"}" \
    "$HA_URL/api/services/notify/$HA_NOTIFY_SERVICE"
}

seconds_until_night() {
  h=$(date +%H); m=$(date +%M)
  now=$((${h#0} * 60 + ${m#0}))
  echo $((((180 - now + 1440 - 1) % 1440 + 1) * 60))
}

failures=0
told=no
while true; do
  today=$(date +%F)
  dump="portfolio-$today.dump"
  files="portfolio-filer-$today.tar.gz"
  if save_local && save_remote; then
    echo "Backup klar: $dump och $files"
    if [ "$told" = yes ]; then push "Backupen fungerar igen."; fi
    failures=0
    told=no
    sleep "$(seconds_until_night)"
  else
    rm -f /backups/*.tmp /tmp/check
    failures=$((failures + 1))
    echo "Backupen misslyckades ($failures i rad), försöker igen om $RETRY_SECONDS sekunder"
    if [ "$failures" -ge 3 ] && [ "$told" = no ] && push "Backupen misslyckas. Kör: docker compose logs backup"; then
      told=yes
    fi
    sleep "$RETRY_SECONDS"
  fi
done

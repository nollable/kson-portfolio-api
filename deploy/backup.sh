#!/bin/sh
# Körs i containern "backup". Skriver först till en .tmp-fil, så att en avbruten kopia aldrig ser ut som en hel.
umask 077
while true; do
  file="/backups/portfolio-$(date +%F).dump"
  if pg_dump --format=custom --file="$file.tmp" && mv "$file.tmp" "$file"; then
    # Samma ägare som mappen, så att filen går att hämta utan sudo.
    chown "$(stat -c %u:%g /backups)" "$file"
    # Gamla kopior rensas bara när en ny har lyckats.
    find /backups -name 'portfolio-*.dump' -mtime +14 -delete
    echo "Backup klar: $file"
    sleep 86400
  else
    rm -f "$file.tmp"
    echo "Backupen misslyckades, försöker igen om 10 minuter"
    sleep 600
  fi
done

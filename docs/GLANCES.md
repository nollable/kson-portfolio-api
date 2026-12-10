# Glances i portfolio-api: körguide

Live-status per Raspberry Pi (CPU, RAM, disk, temp, load, uptime, containrar) från Glances, som en tredje källa i `/api/homelab/summary` bredvid Home Assistant och Prometheus. Spec: `SPEC.md` 3.6–3.8. Tasks: `PLAN.md` T31–T37.

Allt som annars måste gissas är redan bestämt: klassnamn, signaturer, felmeddelanden, JSON-fält, config-nycklar och alla tester. Modellen fyller bara i logik.

## Vad som finns i repot

| Var | Vad |
|---|---|
| `blocks/src/main/...` | Skelett med `TODO(loop)` för nya filer, och färdiga filer (records, properties, port) |
| `blocks/src/test/...` | Alla tester, färdiga och skrivskyddade (given tests) |
| `blocks/facit/` | Komplett lösning för alla filer i T31–T37. Bara för jämförelse när något kör fast |
| `tools/prepare-task.ps1` | Förbereder en task för att köras för hand i aider |
| `tools/verify-facit.ps1` | Bygger facit i en tillfällig worktree, rör inte din arbetsyta |

`blocks/` ligger i `.aiderignore`, så modellen ser varken skelett eller facit i repo-kartan.

## Innan du börjar

1. **Byt branch.** Du står på `main`, och loopen vägrar köra där.
   ```powershell
   git add -A; git commit -m "Glances: spec, plan, blocks"
   git switch -c agent/glances
   ```
2. **Verifiera facit en gång.** Då vet du att testerna och lösningen stämmer innan modellen börjar. Docker måste vara igång.
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\tools\verify-facit.ps1
   ```
   Rött? Säg till Claude: loggen ligger i `.loop\facit-verify.log`.
3. **Hämta riktig Glances-data** och kolla mount point och sensorlabel per nod. Värdena i `SPEC.md` 3.8 är gissningar.
   ```powershell
   curl.exe -s http://192.168.0.161:61208/api/4/fs
   curl.exe -s http://192.168.0.161:61208/api/4/sensors
   curl.exe -s http://192.168.0.227:61208/api/4/fs
   curl.exe -s http://192.168.0.227:61208/api/4/sensors
   ```
   Leta efter `mnt_point` för huvuddisken och `label` för CPU-temperaturen. Avviker de: ändra i `SPEC.md` 3.8 innan T37, så skriver modellen rätt värden i `application.yaml`.

## Två sätt att köra

**A. Loopen (automatiskt, t.ex. över natten)**
```powershell
powershell -ExecutionPolicy Bypass -File .\run-loop.ps1 -NoPush
```
Den gör allt nedan själv: ny aider-session per task (så `/clear` behövs inte), kopierar blocks, kör bygget och bockar av. Stannar den finns `.loop\HELP.md`.

**B. För hand (prompt engineering-övning)**
```powershell
powershell -ExecutionPolicy Bypass -File .\tools\prepare-task.ps1 T31
```
Skriptet lägger in skelett och tester och skriver ut tre saker: aider-kommandot (med rätt `--file` och `--read`), prompten att klistra in, och `/test`-kommandot för taskens tester. Bocka av i `PLAN.md` (`[ ]` till `[x]`) och committa själv när `.\mvnw.cmd -B -q verify` är grönt.

## Tasks

Alla tasks körs med **qwen3-coder:30b**. Det är bara Java-logik, så gemma4 behövs inte här (den är för UI). Claude behövs bara om en task kör fast.

| Task | Modellen gör | `--file` (redigerbara) | Given tests | Svårighet |
|---|---|---|---|---|
| T31 Node domain | Validering och tre små metoder | `NodeMetrics`, `NodeStatus` | `NodeDomainTest` | Lätt |
| T32 Nodes i summary | Lägger till ett fält och ändrar två rader på andra ställen | `HomelabSummary`, `HomelabSummaryService`, `HomelabControllerTest` | `HomelabDomainTest` | Lätt, men tre filer |
| T33 Parser + mapper | Regex-parsning och mappning | 8 filer i `adapter/out/glances` (6 är redan klara) | `GlancesUptimeParserTest`, `GlancesMapperTest` | Medel |
| T34 Node reader | HTTP-anrop och parallell läsning | `NodeStatusReader`, `GlancesNodeReader` | `GlancesNodeReaderTest` (WireMock) | Svårast för modellen |
| T35 Tre källor | Klistrar in given kod i servicen, en parameter i config | `SensorReader`, `ClusterStatusReader`, `HomelabSummaryService`, `ApplicationConfig` | 4 servicetester + `FakeNodeReader` | Medel: koden står i tasken, men stor ändring i befintlig fil |
| T36 Webbsvar | Ny record och mapper | `HomelabSummaryResponse`, `HomelabWebMapper` | `HomelabControllerTest`, `HomelabWebMapperTest` | Lätt |
| T37 Av/på + config | Två små metoder, texter, yaml | 2 readers, `HomelabController`, `application.yaml` | `SourceEnabledTest`, `EndToEndTest` | Lätt |

Läsfiler (`--read`) för varje task står under **Read:** i `PLAN.md`, och `prepare-task.ps1` lägger till dem. `AGENTS.md`, `SPEC.md` och `.loop/current-task.md` är alltid med.

### Tips per task

- **T32:** Tre filer ändras, men bara några rader i varje. Om modellen skriver om hela `HomelabSummaryService`: `/undo` och lägg till i prompten `Change only the lines listed in the task, keep everything else exactly as it is.`
- **T34:** Om WireMock-testerna hänger eller tar lång tid har modellen glömt timeouten eller fångar fel undantag. Konstruktorn är färdig, så timeouten finns redan där. Kolla att `readNode` fångar `RestClientException`.
- **T35:** Hela `fetch` står ordagrant i tasken. Ber modellen om att "förbättra" den: säg `Use the code in the task exactly as written.`

## När du ska köra `/clear` (för hand)

- **Alltid mellan tasks.** Enklast är att avsluta aider (`/exit`) och starta det nya kommandot från `prepare-task.ps1`, eftersom filerna skiljer sig mellan tasks.
- **Inte** medan modellen rättar ett fel den just orsakade inom samma task. Den behöver sitt eget förra svar och felutskriften för att rätta.
- **Ja, inom tasken** när något av detta händer:
  - modellen har försökt samma rättning två gånger utan att det blir bättre
  - den börjar ändra filer som inte står i tasken
  - aider visar att chatten närmar sig 20k tokens (av 32k)

  Gör då så här: `/undo` tills filerna är som före tasken, `/clear`, klistra in prompten igen och kör `/test` en gång så att felet kommer med.
- Använd `/clear`, inte `/reset`. `/clear` rensar bara chatten, och filerna från `--file` och `--read` ligger kvar. `/reset` tar bort filerna också.

## Kontroller efter varje svar

- Aider ska skriva **Applied edit to ...**. Annars har modellen bara pratat, och då har inget ändrats.
- Kör `/test`-kommandot. Grönt: kör `.\mvnw.cmd -B -q verify` utanför aider innan du bockar av.
- Givna tester får aldrig ändras. Om modellen har rört dem: `git checkout -- <fil>`, eller kör `prepare-task.ps1` igen.

## Om det kör fast

1. Jämför med `blocks/facit/<samma sökväg>`.
2. Ger det inget: skicka `.loop\HELP.md` (loopen) eller felutskriften och tasknumret (för hand) till Claude.

## Efteråt

- Ta bort HA-sensorn `sensor.raspberry_pi_cpu_temperature` ur `application.yaml` när Glances visar rätt temp för HA Pi4. Samma värde finns då redan som `tempC` på noden.
- Kör Prometheus inte (inget k3s än)? Ta bort `homelab.prometheus.base-url` (eller sätt env `HOMELAB_PROMETHEUS_BASE_URL=` tomt). Annars står status alltid på `DEGRADED`.
